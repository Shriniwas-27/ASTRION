"""Quick inference smoke test for ASTRION Config A model artifacts.

Run from the backend directory:
    python scripts/smoke_test_models.py

This checks that each saved model can be deserialized and can produce valid
binary-classification predictions from the processed Config A dataset.
It does not call or modify Shriniwas's SBDB/CAD integration.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parents[1]
SRC_DIR = BACKEND_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from feature_engineering import get_feature_matrix  # noqa: E402


ARTIFACTS = {
    "logreg": BACKEND_DIR / "models/logistic_regression/logreg_A_v1",
    "rf": BACKEND_DIR / "models/random_forest/rf_A_v1",
    "xgb": BACKEND_DIR / "models/xgboost/xgb_A_v1",
    "lgbm": BACKEND_DIR / "models/lightgbm/lgbm_A_v1",
}


def main() -> int:
    dataset_path = BACKEND_DIR / "data/processed/model_dataset.csv"
    if not dataset_path.is_file():
        print(f"FAIL: processed dataset not found: {dataset_path}")
        return 1

    df = pd.read_csv(dataset_path)
    X, y, groups, info = get_feature_matrix(df, "A")

    if X.empty:
        print("FAIL: Config A feature matrix is empty.")
        return 1

    sample_size = min(20, len(X))
    sample = X.iloc[:sample_size]
    print(f"Dataset: {len(df):,} rows | Config A usable: {len(X):,}")
    print(f"Smoke-test sample: {sample_size} rows | Features: {list(X.columns)}")
    print("-" * 72)

    failures = []
    for model_name, base_path in ARTIFACTS.items():
        artifact_path = base_path.with_suffix(".joblib")
        metadata_path = base_path.with_suffix(".json")

        try:
            if not artifact_path.is_file():
                raise FileNotFoundError(f"Missing artifact: {artifact_path}")
            if not metadata_path.is_file():
                raise FileNotFoundError(f"Missing metadata: {metadata_path}")

            metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
            model = joblib.load(artifact_path)

            saved_features = metadata.get("features")
            if saved_features and list(saved_features) != list(sample.columns):
                raise ValueError(
                    "Feature schema mismatch. "
                    f"Metadata={saved_features}; dataset={list(sample.columns)}"
                )

            if not hasattr(model, "predict_proba"):
                raise TypeError("Loaded model has no predict_proba method.")

            probabilities = np.asarray(model.predict_proba(sample))
            if probabilities.shape != (sample_size, 2):
                raise ValueError(
                    f"Unexpected predict_proba shape: {probabilities.shape}"
                )
            if not np.isfinite(probabilities).all():
                raise ValueError("Predictions contain NaN or infinity.")
            if ((probabilities < 0) | (probabilities > 1)).any():
                raise ValueError("Predicted probabilities are outside [0, 1].")

            predicted = np.asarray(model.predict(sample))
            if predicted.shape != (sample_size,):
                raise ValueError(f"Unexpected predict shape: {predicted.shape}")
            if not np.isin(predicted, [0, 1]).all():
                raise ValueError("Predicted classes are not binary (0/1).")

            print(
                f"PASS {model_name:6s} | loaded | "
                f"predict={predicted.shape} | "
                f"probability range={probabilities[:, 1].min():.4f}"
                f"–{probabilities[:, 1].max():.4f}"
            )
        except Exception as exc:
            failures.append((model_name, str(exc)))
            print(f"FAIL {model_name:6s} | {type(exc).__name__}: {exc}")

    print("-" * 72)
    if failures:
        print(f"RESULT: {len(failures)} model(s) failed out of {len(ARTIFACTS)}.")
        return 1

    print(f"RESULT: All {len(ARTIFACTS)} Config A model artifacts passed inference smoke tests.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())