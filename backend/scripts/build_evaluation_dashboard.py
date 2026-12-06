"""Build dashboard JSON strictly from saved matched-cohort predictions."""
from __future__ import annotations

import csv
import hashlib
import json
import math
from pathlib import Path

from sklearn.metrics import (
    accuracy_score, average_precision_score, balanced_accuracy_score,
    confusion_matrix, f1_score, precision_recall_curve, precision_score,
    recall_score, roc_auc_score, roc_curve,
)

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "results" / "evaluation" / "matched_cohort"
OUT = ARTIFACTS / "dashboard_data.json"
COHORT_SHA = "52e96c4c7b880e9eeaab3fc08ca1e5af3fbbb6803f45b729578fdf0fe781725b"
MODELS = {"logreg": "Logistic Regression", "rf": "Random Forest", "xgb": "XGBoost", "lgbm": "LightGBM"}


def load_csv(name: str) -> list[dict[str, str]]:
    path = ARTIFACTS / name
    if not path.is_file():
        raise ValueError(f"Required evaluation artifact missing: {name}")
    with path.open(newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def metric_row(rows: list[dict[str, str]], model: str, config: str, threshold: float | None, source: str) -> dict:
    y = [int(r["y_true"] if "y_true" in r else r["y"]) for r in rows]
    scores = [float(r["predicted_score"] if "predicted_score" in r else r["score"]) for r in rows]
    ids = {r["asteroid_id"] for r in rows}
    if len(y) != 7265 or len(ids) != 1103 or set(y) != {0, 1}:
        raise ValueError(f"Unexpected cohort for {config}/{model}: {len(y)} rows, {len(ids)} IDs")
    if any(not math.isfinite(s) or s < 0 or s > 1 for s in scores):
        raise ValueError(f"Invalid probability score in {source}")
    fpr, tpr, roc_thresholds = roc_curve(y, scores)
    precision_curve, recall_curve, pr_thresholds = precision_recall_curve(y, scores)
    result = {
        "config": config, "model": model, "modelName": MODELS[model], "cohort": "Matched-cohort research prediction results",
        "observations": len(y), "asteroids": len(ids), "positiveObservations": sum(y),
        "rocAuc": float(roc_auc_score(y, scores)), "averagePrecision": float(average_precision_score(y, scores)),
        "roc": {"fpr": fpr.tolist(), "tpr": tpr.tolist(), "thresholds": [float(x) if math.isfinite(x) else None for x in roc_thresholds]},
        "pr": {"precision": precision_curve.tolist(), "recall": recall_curve.tolist(), "thresholds": [float(x) for x in pr_thresholds]},
        "sourceFile": source, "sourceSha256": hashlib.sha256((ARTIFACTS / source).read_bytes()).hexdigest(),
    }
    if threshold is not None:
        pred = [int(s >= threshold) for s in scores]
        tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel().tolist()
        result.update({"threshold": threshold, "thresholdSource": "matched_cohort_all_models_asteroid_metrics.csv: threshold_from_training_oof",
            "precision": float(precision_score(y, pred, zero_division=0)), "recall": float(recall_score(y, pred, zero_division=0)),
            "f1": float(f1_score(y, pred, zero_division=0)), "accuracy": float(accuracy_score(y, pred)),
            "balancedAccuracy": float(balanced_accuracy_score(y, pred)), "confusion": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
            "falseNegativeCount": fn, "falseNegativeRate": fn / (fn + tp) if fn + tp else 0.0,
            "averagePrecisionRecomputed": float(average_precision_score(y, scores))})
        # Record reconciliation against the saved report, while metrics shown above
        # are recomputed directly from the copied labels and scores.
        ref = next(r for r in load_csv("matched_cohort_all_models_asteroid_metrics.csv")
                   if r["config"] == config and r["model"] == model)
        result["reportReconciliation"] = {
            "rocAucMatches": abs(result["rocAuc"] - float(ref["row_roc_auc"])) < 1e-10,
            "averagePrecisionMatches": abs(result["averagePrecision"] - float(ref["row_pr_auc"])) < 1e-10,
            "threshold": float(ref["threshold_from_training_oof"]),
        }
    return result


def build() -> dict:
    summary = {r["config"] + ":" + r["model"]: r for r in load_csv("matched_cohort_all_models_asteroid_metrics.csv")}
    results = []
    for config in "ADE":
        for model in MODELS:
            source = f"test_predictions_{config}_{model}_matched.csv"
            entry = summary[f"{config}:{model}"]
            results.append(metric_row(load_csv(source), model, config, float(entry["threshold_from_training_oof"]), source))
    references = {(r["config"], r["model"]): r for r in load_csv("matched_cohort_all_models_asteroid_metrics.csv")}
    for item in results:
        ref = references[(item["config"], item["model"])]
        if abs(item["rocAuc"] - float(ref["row_roc_auc"])) > 1e-10 or abs(item["averagePrecision"] - float(ref["row_pr_auc"])) > 1e-10:
            raise ValueError(f"Saved prediction metrics do not reconcile for {item['config']}/{item['model']}")
    # Cross-check saved scores/labels against the independently supplied asteroid-level report.
    references = {(r["config"], r["model"]): r for r in load_csv("matched_cohort_all_models_asteroid_metrics.csv")}
    for r in results:
        ref = references[(r["config"], r["model"])]
        if abs(r["rocAuc"] - float(ref["row_roc_auc"])) > 1e-10 or abs(r["averagePrecision"] - float(ref["row_pr_auc"])) > 1e-10:
            raise ValueError(f"Saved prediction metrics do not reconcile for {r['config']}/{r['model']}")
        if r["threshold"] != float(ref["threshold_from_training_oof"]):
            raise ValueError(f"Threshold mismatch for {r['config']}/{r['model']}")
    ablation_metrics = load_csv("matched_diameter_ablation_all_models_metrics.csv")
    ablations = []
    for config in ("D_no_diameter", "E_no_diameter"):
        for model in MODELS:
            source = f"test_predictions_{config}_{model}_matched.csv"
            ablations.append(metric_row(load_csv(source), model, config, None, source))
    for item in ablations:
        ref = next(r for r in ablation_metrics if r["config"] == item["config"] and r["model"] == item["model"])
        if abs(item["rocAuc"] - float(ref["observation_roc_auc"])) > 1e-10 or abs(item["averagePrecision"] - float(ref["observation_pr_auc"])) > 1e-10:
            raise ValueError(f"Ablation prediction metrics do not reconcile for {item['config']}/{item['model']}")
    for r in ablations:
        ref = next(x for x in ablation_metrics if x["config"] == r["config"] and x["model"] == r["model"])
        if abs(r["rocAuc"] - float(ref["observation_roc_auc"])) > 1e-10 or abs(r["averagePrecision"] - float(ref["observation_pr_auc"])) > 1e-10:
            raise ValueError(f"Ablation prediction metrics do not reconcile for {r['config']}/{r['model']}")
    cal = load_csv("calibration_test_metrics_asteroid.csv")
    calpred = load_csv("calibration_test_asteroid_predictions.csv")
    variants = []
    for row in cal:
        variants.append({"variant": row["variant"], "asteroids": int(row["asteroid_n"]), "rocAuc": float(row["roc_auc"]),
            "averagePrecision": float(row["pr_auc"]), "brierScore": float(row["brier_score"]),
            "logLoss": float(row["log_loss"]), "ece": float(row["ece_10_quantile_bins"])})
    calibration = {"variants": variants, "cohortAsteroids": 1103, "method": "Platt logistic scaling on logit(mean asteroid score)",
        "limitations": "One fixed grouped partition; raw and calibrated scores are compared on the same held-out test set. This evaluates dataset-label calibration, not actual impact probability.",
        "sourceFile": "calibration_test_asteroid_predictions.csv", "sourceRows": len(calpred),
        "fitSourceFile": "calibration_fit_asteroid_predictions.csv",
        "predictionSha256": hashlib.sha256((ARTIFACTS / "calibration_test_asteroid_predictions.csv").read_bytes()).hexdigest(),
        "protocolSourceFile": "calibration_protocol_seed42.json"}
    source_hashes = json.loads((ARTIFACTS / "source_hashes.json").read_text(encoding="utf-8-sig"))
    # Refuse to derive dashboard data from artifacts that differ from the
    # source files recorded at copy time.
    for record in source_hashes:
        path = ARTIFACTS / record["file"]
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != record["sha256"]:
            raise ValueError(f"Copied source hash mismatch: {record['file']}")
    return {"source": "ASTRION research bundle / results/reports", "cohort": {"designation": "Matched orbital cohort", "observations": 7265,
        "asteroids": 1103, "trainingAsteroids": 4418, "processedSha256": COHORT_SHA},
        "disclosure": "The available split manifests identify the held-out test asteroid IDs and their counts, but do not contain complete training asteroid-ID lists. Test ID matching is verified; independent reconstruction of train/test disjointness from these manifests is not available.",
        "unavailable": {"B": "No verified matched-cohort prediction files supplied", "C": "No verified matched-cohort prediction files supplied"},
        "results": results, "ablations": ablations, "calibration": calibration, "sourceHashes": source_hashes}


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), indent=2, allow_nan=False), encoding="utf-8")
    print(f"Wrote {OUT}")
