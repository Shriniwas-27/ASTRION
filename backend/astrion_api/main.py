from __future__ import annotations

import json
import math
import os
import sqlite3
import sys
import time
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, PositiveInt

ROOT = Path(os.environ.get("ASTRION_HOME", Path(__file__).resolve().parents[1])).resolve()
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

import database  # noqa: E402

DB_PATH = ROOT / "database" / "astrion.db"
MODEL_DIR = ROOT / "models_calibrated" / "E_no_diameter" / "xgb_bootstrap_ensemble"
SCHEMA_PATH = MODEL_DIR / "feature_schema.json"
DISCLAIMER = (
    "ASTRION is an academic research prototype. This score estimates the dataset-defined "
    "hazardous/PHA label; it is not an impact probability, collision probability, or official NASA/ESA assessment."
)

if not DB_PATH.exists():
    raise FileNotFoundError(f"ASTRION database not found: {DB_PATH}")
if not SCHEMA_PATH.exists():
    raise FileNotFoundError(f"Calibrated model schema not found: {SCHEMA_PATH}")

SCHEMA = json.loads(SCHEMA_PATH.read_text())
FEATURES: list[str] = SCHEMA["feature_names"]
MODEL_FILES = sorted(MODEL_DIR.glob("ensemble_member_*.joblib"))
if len(MODEL_FILES) != 12:
    raise RuntimeError(f"Expected 12 bootstrap ensemble models, found {len(MODEL_FILES)}")
MODELS = [joblib.load(path) for path in MODEL_FILES]
CALIBRATOR = joblib.load(MODEL_DIR / "platt_calibrator.joblib")
SHAP_MODEL = MODELS[0].named_steps["clf"]

app = FastAPI(
    title="ASTRION Research API",
    version="0.1.0",
    description="Research inference service for the diameter-excluded E configuration.",
)
origins = [x.strip() for x in os.environ.get("ASTRION_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def _is_finite_number(value: Any) -> bool:
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(float(value))
    except (OverflowError, TypeError, ValueError):
        return False


def _validate_evaluation_payload(payload: Any) -> None:
    """Reject malformed dashboard artifacts before serving them to the UI."""
    if not isinstance(payload, dict):
        raise ValueError("Evaluation payload must be an object")
    required = {"source", "cohort", "disclosure", "unavailable", "results", "ablations", "calibration", "sourceHashes"}
    if not required.issubset(payload):
        raise ValueError("Evaluation payload is missing required fields")
    cohort = payload["cohort"]
    if not isinstance(cohort, dict) or not {
        "designation", "observations", "asteroids", "trainingAsteroids", "processedSha256"
    }.issubset(cohort):
        raise ValueError("Evaluation cohort metadata is malformed")
    if (cohort["designation"] != "Matched orbital cohort" or cohort["trainingAsteroids"] != 4418
            or not isinstance(cohort["designation"], str) or not isinstance(cohort["trainingAsteroids"], int)
            or isinstance(cohort["trainingAsteroids"], bool) or cohort["trainingAsteroids"] <= 0):
        raise ValueError("Evaluation cohort description is invalid")
    if (cohort["observations"], cohort["asteroids"], cohort["processedSha256"]) != (
        7265, 1103, "52e96c4c7b880e9eeaab3fc08ca1e5af3fbbb6803f45b729578fdf0fe781725b"
    ):
        raise ValueError("Evaluation cohort provenance mismatch")
    if not all(isinstance(payload[key], str) for key in ("source", "disclosure")):
        raise ValueError("Evaluation source metadata is malformed")
    unavailable = payload["unavailable"]
    if not isinstance(unavailable, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in unavailable.items()):
        raise ValueError("Unavailable configuration metadata is malformed")
    if not all(config in unavailable for config in ("B", "C")):
        raise ValueError("Unavailable configuration disclosures are missing")

    def validate_curve(curve: Any, x_name: str, y_name: str) -> None:
        if not isinstance(curve, dict):
            raise ValueError("Evaluation curve is malformed")
        xs, ys = curve.get(x_name), curve.get(y_name)
        if (not isinstance(xs, list) or not isinstance(ys, list) or not xs or len(xs) != len(ys)
                or not all(_is_finite_number(v) and 0 <= v <= 1 for v in xs + ys)):
            raise ValueError("Evaluation curve coordinates are invalid")
        thresholds = curve.get("thresholds")
        if thresholds is not None and (not isinstance(thresholds, list) or not all(
            v is None or (_is_finite_number(v) and 0 <= v <= 1) for v in thresholds
        )):
            raise ValueError("Evaluation curve thresholds are invalid")

    def validate_row(row: Any, ablation: bool) -> None:
        required_row = {"config", "model", "modelName", "observations", "asteroids", "rocAuc", "averagePrecision",
                        "roc", "pr", "sourceFile", "sourceSha256"}
        if not isinstance(row, dict) or not required_row.issubset(row):
            raise ValueError("Evaluation comparison is malformed")
        if row["observations"] != 7265 or row["asteroids"] != 1103:
            raise ValueError("Evaluation comparison cohort counts are invalid")
        if not all(isinstance(row[k], str) and row[k] for k in ("config", "model", "modelName", "sourceFile")):
            raise ValueError("Evaluation comparison identifiers are invalid")
        if not isinstance(row["sourceSha256"], str) or len(row["sourceSha256"]) != 64 or any(
            ch not in "0123456789abcdef" for ch in row["sourceSha256"].lower()
        ):
            raise ValueError("Evaluation prediction hash is invalid")
        for key in ("rocAuc", "averagePrecision"):
            if not _is_finite_number(row[key]) or not 0 <= row[key] <= 1:
                raise ValueError("Evaluation ranking metric is invalid")
        validate_curve(row["roc"], "fpr", "tpr")
        validate_curve(row["pr"], "recall", "precision")
        if ablation:
            if "threshold" in row or "confusion" in row:
                raise ValueError("Ablation comparisons must remain rank-only")
            return
        scalar_metrics = ("threshold", "precision", "recall", "f1", "accuracy", "balancedAccuracy", "falseNegativeRate")
        if not all(_is_finite_number(row.get(key)) and 0 <= row[key] <= 1 for key in scalar_metrics):
            raise ValueError("Standard comparison threshold or metric is invalid")
        if not isinstance(row.get("thresholdSource"), str) or not row["thresholdSource"]:
            raise ValueError("Standard comparison threshold source is missing")
        confusion = row.get("confusion")
        if not isinstance(confusion, dict) or not {"tn", "fp", "fn", "tp"}.issubset(confusion):
            raise ValueError("Standard comparison confusion matrix is malformed")
        if not all(isinstance(confusion[k], int) and not isinstance(confusion[k], bool) and confusion[k] >= 0
                   for k in ("tn", "fp", "fn", "tp")) or sum(confusion[k] for k in ("tn", "fp", "fn", "tp")) != 7265:
            raise ValueError("Standard comparison confusion counts are invalid")
        if row.get("falseNegativeCount") != confusion["fn"]:
            raise ValueError("Standard comparison false-negative count is inconsistent")

    results, ablations = payload["results"], payload["ablations"]
    if not isinstance(results, list) or len(results) != 12 or not isinstance(ablations, list) or len(ablations) != 8:
        raise ValueError("Evaluation result set is incomplete")
    for row in results:
        validate_row(row, False)
    for row in ablations:
        validate_row(row, True)
    expected_models = {"logreg", "rf", "xgb", "lgbm"}
    if {(row["config"], row["model"]) for row in results} != {
        (config, model) for config in "ADE" for model in expected_models
    }:
        raise ValueError("Standard evaluation comparison identifiers are incomplete")
    if {(row["config"], row["model"]) for row in ablations} != {
        (config, model) for config in ("D_no_diameter", "E_no_diameter") for model in expected_models
    }:
        raise ValueError("Ablation comparison identifiers are incomplete")

    calibration = payload["calibration"]
    if not isinstance(calibration, dict) or not {"variants", "cohortAsteroids", "method", "limitations", "sourceFile", "predictionSha256"}.issubset(calibration):
        raise ValueError("Calibration metadata is malformed")
    if (calibration["cohortAsteroids"] != 1103
            or not all(isinstance(calibration[k], str) for k in ("method", "limitations", "sourceFile"))):
        raise ValueError("Calibration cohort or description is invalid")
    calibration_hash = calibration["predictionSha256"]
    if not isinstance(calibration_hash, str) or len(calibration_hash) != 64 or any(
        ch not in "0123456789abcdef" for ch in calibration_hash.lower()
    ):
        raise ValueError("Calibration prediction hash is invalid")
    if not isinstance(calibration["variants"], list) or not calibration["variants"]:
        raise ValueError("Calibration variants are missing")
    for variant in calibration["variants"]:
        if not isinstance(variant, dict) or not {"variant", "asteroids", "rocAuc", "averagePrecision", "brierScore", "logLoss", "ece"}.issubset(variant):
            raise ValueError("Calibration variant is malformed")
        if (not isinstance(variant["variant"], str) or variant["asteroids"] != 1103
                or not all(_is_finite_number(variant.get(k)) for k in ("rocAuc", "averagePrecision", "brierScore", "logLoss", "ece"))
                or any(not 0 <= variant[k] <= 1 for k in ("rocAuc", "averagePrecision", "brierScore", "ece"))
                or variant["logLoss"] < 0):
            raise ValueError("Calibration metrics are invalid")

    hashes = payload["sourceHashes"]
    if not isinstance(hashes, list) or not hashes:
        raise ValueError("Evaluation source hashes are missing")
    hash_map = {}
    for item in hashes:
        if not isinstance(item, dict) or not isinstance(item.get("file"), str) or not isinstance(item.get("sha256"), str):
            raise ValueError("Evaluation source hash record is malformed")
        digest = item["sha256"]
        if len(digest) != 64 or any(ch not in "0123456789abcdef" for ch in digest.lower()):
            raise ValueError("Evaluation source hash is invalid")
        hash_map[item["file"]] = digest.lower()
    for row in results + ablations:
        if hash_map.get(row["sourceFile"]) != row["sourceSha256"].lower():
            raise ValueError("Evaluation prediction hash mismatch")


@app.get("/api/v1/evaluation/matched-cohort")
def matched_cohort_evaluation() -> dict[str, Any]:
    """Serve the checked-in, reproducible evaluation artifact without filesystem inputs."""
    artifact = ROOT / "results" / "evaluation" / "matched_cohort" / "dashboard_data.json"
    try:
        payload = json.loads(artifact.read_text(encoding="utf-8-sig"))
        _validate_evaluation_payload(payload)
        return payload
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="Matched-cohort evaluation artifacts are unavailable or invalid") from exc


class ClassificationRequest(BaseModel):
    asteroid_id: PositiveInt = Field(..., description="Asteroid ID from the ASTRION SQLite catalogue")
    model_id: str = Field(default="E_no_diameter_xgb_bootstrap12", description="Fixed research model release")


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def _entropy(p: float) -> float:
    p = min(max(float(p), 1e-12), 1 - 1e-12)
    return float(-(p * math.log(p) + (1 - p) * math.log(1 - p)))


def _asteroid_features(asteroid_id: int) -> tuple[pd.DataFrame, dict[str, Any]]:
    conn = _connect()
    try:
        asteroid = conn.execute(
            "SELECT asteroid_id, asteroid_name FROM asteroids WHERE asteroid_id = ?",
            (asteroid_id,),
        ).fetchone()
        if asteroid is None:
            raise HTTPException(status_code=404, detail={"status": "not_found", "message": f"Asteroid {asteroid_id} is not in the catalogue."})

        obs = conn.execute(
            """SELECT record_id, diameter_min, diameter_max, relative_velocity,
                      miss_distance, absolute_magnitude, hazardous_label
               FROM asteroid_records WHERE asteroid_id = ? ORDER BY record_id""",
            (asteroid_id,),
        ).fetchall()
        if not obs:
            raise HTTPException(status_code=404, detail={"status": "not_available", "message": "No source observations are available."})

        orbit = conn.execute(
            """SELECT moid, eccentricity, inclination, semi_major_axis,
                      perihelion_distance, orbital_period, orbit_epoch, source, retrieved_at
               FROM orbital_parameters WHERE asteroid_id = ?""",
            (asteroid_id,),
        ).fetchone()
        if orbit is None:
            raise HTTPException(status_code=422, detail={"status": "missing_features", "message": "This research model requires verified orbital elements; no orbital record is available for this asteroid."})

        orbital = dict(orbit)
        required_orbit = ["eccentricity", "inclination", "semi_major_axis", "perihelion_distance", "orbital_period"]
        missing_orbit = [c for c in required_orbit if orbital.get(c) is None or not np.isfinite(float(orbital[c]))]
        if missing_orbit:
            raise HTTPException(status_code=422, detail={"status": "missing_features", "missing_features": missing_orbit, "message": "One or more required orbital parameters are unavailable; no values were imputed."})

        records = [dict(row) for row in obs]
        rows = []
        for rec in records:
            velocity_kmh = rec.get("relative_velocity")
            miss_km = rec.get("miss_distance")
            if velocity_kmh is None or miss_km is None or not np.isfinite(float(velocity_kmh)) or not np.isfinite(float(miss_km)) or float(miss_km) <= 0:
                raise HTTPException(status_code=422, detail={"status": "missing_features", "message": "An observation has missing or invalid relative velocity / miss distance. No values were imputed."})
            row = {
                "relative_velocity": float(velocity_kmh),  # source CSV / model convention: km/h
                "miss_distance": float(miss_km),           # source CSV / model convention: km
                "eccentricity": float(orbital["eccentricity"]),
                "inclination": float(orbital["inclination"]),
                "semi_major_axis": float(orbital["semi_major_axis"]),
                "perihelion_distance": float(orbital["perihelion_distance"]),
                "orbital_period": float(orbital["orbital_period"]),
                "velocity_distance": float(velocity_kmh) / float(miss_km),
            }
            rows.append(row)
        frame = pd.DataFrame(rows)
        absent = [c for c in FEATURES if c not in frame.columns]
        if absent:
            raise HTTPException(status_code=500, detail={"status": "schema_error", "missing_features": absent})
        matrix = frame.loc[:, FEATURES]
        if not np.isfinite(matrix.to_numpy(dtype=float)).all():
            raise HTTPException(status_code=422, detail={"status": "missing_features", "message": "Feature matrix contains non-finite values; no imputation was performed."})

        meta = {
            "asteroid_id": asteroid_id,
            "name": asteroid["asteroid_name"],
            "n_observations": len(records),
            "dataset_label": records[0].get("hazardous_label"),
            "orbit_epoch": orbital.get("orbit_epoch"),
            "orbit_source": orbital.get("source"),
            "orbit_retrieved_at": orbital.get("retrieved_at"),
        }
        return matrix, meta
    finally:
        conn.close()


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "ASTRION Research API",
        "model_id": SCHEMA.get("model_id", "E_no_diameter_xgb_bootstrap12"),
        "model_loaded": len(MODELS) == 12,
        "calibrator_loaded": CALIBRATOR is not None,
        "database_available": DB_PATH.exists(),
    }


@app.get("/api/v1/dataset/stats")
def dataset_stats() -> dict[str, Any]:
    conn = _connect()
    try:
        stats = {
            "n_observations": int(conn.execute("SELECT COUNT(*) FROM asteroid_records").fetchone()[0]),
            "n_asteroids": int(conn.execute("SELECT COUNT(*) FROM asteroids").fetchone()[0]),
            "n_hazardous_asteroids": int(conn.execute("SELECT COUNT(DISTINCT asteroid_id) FROM asteroid_records WHERE hazardous_label=1").fetchone()[0]),
            "n_orbital_records": int(conn.execute("SELECT COUNT(*) FROM orbital_parameters").fetchone()[0]),
            "n_close_approach_records": int(conn.execute("SELECT COUNT(*) FROM close_approach_records").fetchone()[0]),
        }
        return {"status": "ok", "stats": stats, "disclaimer": DISCLAIMER}
    finally:
        conn.close()


@app.get("/api/v1/asteroids/{asteroid_id}")
def asteroid_details(asteroid_id: PositiveInt) -> dict[str, Any]:
    conn = _connect()
    try:
        asteroid = conn.execute("SELECT asteroid_id, asteroid_name FROM asteroids WHERE asteroid_id=?", (int(asteroid_id),)).fetchone()
        if asteroid is None:
            raise HTTPException(status_code=404, detail={"status": "not_found", "message": f"Asteroid {asteroid_id} is not in the catalogue."})
        rows = conn.execute(
            "SELECT record_id, relative_velocity, miss_distance, hazardous_label FROM asteroid_records WHERE asteroid_id=? ORDER BY record_id",
            (int(asteroid_id),),
        ).fetchall()
        orbital = conn.execute(
            "SELECT moid, eccentricity, inclination, semi_major_axis, perihelion_distance, orbital_period, orbit_epoch, source, retrieved_at FROM orbital_parameters WHERE asteroid_id=?",
            (int(asteroid_id),),
        ).fetchone()
        return {"status": "ok", "asteroid_id": int(asteroid_id), "name": asteroid["asteroid_name"],
                "observations": [dict(r) for r in rows], "n_observations": len(rows),
                "orbital": dict(orbital) if orbital else None,
                "units": {"relative_velocity": "km/h", "miss_distance": "km", "semi_major_axis": "AU", "perihelion_distance": "AU", "orbital_period": "days"},
                "disclaimer": DISCLAIMER}
    finally:
        conn.close()


@app.get("/api/v1/asteroids/{asteroid_id}/orbit")
def asteroid_orbit(asteroid_id: PositiveInt) -> dict[str, Any]:
    conn = _connect()
    try:
        row = conn.execute(
            """SELECT moid, eccentricity, inclination, semi_major_axis, perihelion_distance,
                      orbital_period, orbit_epoch, source, retrieved_at
               FROM orbital_parameters WHERE asteroid_id=?""",
            (int(asteroid_id),),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail={"status": "not_available", "message": "No verified orbital record is stored for this asteroid."})
        return {"status": "ok", "asteroid_id": int(asteroid_id), "orbital": dict(row),
                "units": {"moid": "AU", "semi_major_axis": "AU", "perihelion_distance": "AU", "orbital_period": "days", "inclination": "degrees"},
                "disclaimer": DISCLAIMER}
    finally:
        conn.close()


@app.post("/api/v1/classifications")
def classify(request: ClassificationRequest) -> dict[str, Any]:
    if request.model_id != "E_no_diameter_xgb_bootstrap12":
        raise HTTPException(status_code=422, detail={"status": "unsupported_model", "supported_model_id": "E_no_diameter_xgb_bootstrap12"})
    start = time.perf_counter()
    matrix, meta = _asteroid_features(int(request.asteroid_id))
    member_observation_scores = np.vstack([model.predict_proba(matrix)[:, 1] for model in MODELS])
    # The model contract is observation-level inference followed by mean aggregation per asteroid.
    member_asteroid_scores = member_observation_scores.mean(axis=1)
    raw_mean_score = float(member_asteroid_scores.mean())
    ensemble_std = float(member_asteroid_scores.std(ddof=1))
    eps = 1e-6
    clipped = float(np.clip(raw_mean_score, eps, 1-eps))
    logit = math.log(clipped / (1-clipped))
    calibrated = float(CALIBRATOR.predict_proba(np.array([[logit]]))[0, 1])
    entropy = _entropy(calibrated)
    threshold = 0.5
    predicted_class = int(calibrated >= threshold)
    return {
        "status": "ok",
        **meta,
        "predicted_class": "Hazardous" if predicted_class else "Non-Hazardous",
        "model_name": "XGBoost bootstrap ensemble",
        "model_version": "12-member group-bootstrap v1",
        "model_id": "E_no_diameter_xgb_bootstrap12",
        "feature_configuration": "E_no_diameter",
        "target_definition": "Original CSV hazardous label; not observed impact risk",
        "raw_score": raw_mean_score,
        "calibrated_probability": calibrated,
        "classification_threshold": threshold,
        "threshold_policy": "Predefined 0.5 on Platt-calibrated dataset-label probability; not optimized for a specific operational cost",
        "predictive_entropy_nats": entropy,
        "ensemble_disagreement_std": ensemble_std,
        "ensemble_members": len(MODELS),
        "feature_names": FEATURES,
        "velocity_unit_expected_by_model": "km/h",
        "computation_ms": round((time.perf_counter()-start)*1000, 2),
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/v1/models/active")
def active_model() -> dict[str, Any]:
    metrics_path = ROOT / "results" / "reports" / "calibration_protocol_seed42.json"
    metrics = json.loads(metrics_path.read_text()) if metrics_path.exists() else {}
    return {
        "status": "ok",
        "model_id": "E_no_diameter_xgb_bootstrap12",
        "model_name": "XGBoost asteroid-cluster bootstrap ensemble",
        "model_version": "12-member group-bootstrap v1",
        "feature_configuration": "E_no_diameter",
        "features": FEATURES,
        "ensemble_members": len(MODELS),
        "calibration": "Platt scaling; calibrator fitted on asteroid-group holdout partition",
        "test_evaluation": metrics.get("test_results", []),
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/v1/asteroids/{asteroid_id}/observations/{source_row_index}/shap")
def local_shap(asteroid_id: PositiveInt, source_row_index: PositiveInt) -> dict[str, Any]:
    try:
        import shap
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="SHAP is not installed on this API runtime.") from exc
    matrix, meta = _asteroid_features(int(asteroid_id))
    conn = _connect()
    try:
        row_ids = [int(r[0]) for r in conn.execute(
            "SELECT record_id FROM asteroid_records WHERE asteroid_id=? ORDER BY record_id", (int(asteroid_id),)
        ).fetchall()]
        if int(source_row_index) not in row_ids:
            raise HTTPException(status_code=404, detail={"status": "not_found", "message": "The requested 1-based source CSV row is not associated with this asteroid."})
        pos = row_ids.index(int(source_row_index))
        row = matrix.iloc[[pos]]
        explainer = shap.TreeExplainer(SHAP_MODEL)
        explanation = explainer(row)
        vals = np.asarray(explanation.values).reshape(-1)
        base = float(np.asarray(explanation.base_values).reshape(-1)[0])
        margin = float(SHAP_MODEL.predict(row, output_margin=True)[0])
        contributions = []
        for feature, value, shap_value in zip(row.columns, row.iloc[0].to_numpy(), vals):
            contributions.append({"feature": feature, "feature_value": float(value), "shap_value": float(shap_value),
                                  "direction": "increases" if shap_value >= 0 else "decreases"})
        contributions.sort(key=lambda x: abs(x["shap_value"]), reverse=True)
        return {"status": "ok", **meta, "model_id": "E_no_diameter_xgb_bootstrap12:member_00",
                "feature_configuration": "E_no_diameter", "explainer_method": "TreeSHAP",
                "output_scale": "raw margin / log-odds for ensemble member 00; not the calibrated ensemble probability",
                "base_value": base, "final_output_raw_margin": margin,
                "shap_additivity_abs_error": abs(base + float(vals.sum()) - margin),
                "contributions": contributions,
                "interpretation_caution": "This explanation describes one bootstrap ensemble member, not the calibrated ensemble probability or physical causality."}
    finally:
        conn.close()
