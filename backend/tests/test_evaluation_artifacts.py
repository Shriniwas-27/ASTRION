import importlib.util
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "build_evaluation_dashboard.py"
spec = importlib.util.spec_from_file_location("evaluation_builder", SCRIPT)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def test_saved_source_loading_and_cohort_counts():
    rows = builder.load_csv("test_predictions_A_logreg_matched.csv")
    assert len(rows) == 7265
    assert len({r["asteroid_id"] for r in rows}) == 1103


def test_metrics_threshold_confusion_and_curves():
    payload = builder.build()
    row = next(r for r in payload["results"] if r["config"] == "A" and r["model"] == "logreg")
    assert row["thresholdSource"].endswith("threshold_from_training_oof")
    assert sum(row["confusion"].values()) == 7265
    assert row["falseNegativeCount"] == row["confusion"]["fn"]
    assert len(row["roc"]["fpr"]) == len(row["roc"]["tpr"])
    assert len(row["pr"]["precision"]) == len(row["pr"]["recall"])
    assert row["reportReconciliation"]["rocAucMatches"]
    assert row["reportReconciliation"]["averagePrecisionMatches"]


def test_missing_configuration_and_cohort_separation():
    payload = builder.build()
    assert payload["unavailable"]["B"]
    assert payload["unavailable"]["C"]
    assert {r["config"] for r in payload["results"]} == {"A", "D", "E"}
    assert all("threshold" not in r and "confusion" not in r for r in payload["ablations"])
    assert "independent reconstruction" in payload["disclosure"]


def test_invalid_score_rejected(tmp_path, monkeypatch):
    rows = builder.load_csv("test_predictions_A_logreg_matched.csv")
    assert len(rows) == 7265
    assert len({r["asteroid_id"] for r in rows}) == 1103
    rows[0]["predicted_score"] = "NaN"
    with pytest.raises(ValueError, match="Invalid probability score"):
        builder.metric_row(rows, "logreg", "A", 0.5, "invalid-score-fixture.csv")


def test_serving_model_is_not_a_research_result():
    payload = builder.build()
    research_models = {r["config"] + "_" + r["model"] for r in payload["results"]}
    assert "E_no_diameter_xgb_bootstrap12" not in research_models
