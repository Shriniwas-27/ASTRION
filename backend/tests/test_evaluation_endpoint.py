import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from astrion_api import main


@pytest.fixture
def evaluation_root(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "ROOT", tmp_path)
    artifact = tmp_path / "results" / "evaluation" / "matched_cohort" / "dashboard_data.json"
    artifact.parent.mkdir(parents=True)
    return artifact


def valid_dashboard_payload():
    source = Path(main.__file__).resolve().parents[1] / "results" / "evaluation" / "matched_cohort" / "dashboard_data.json"
    return json.loads(source.read_text(encoding="utf-8-sig"))


client = TestClient(main.app)


def test_evaluation_endpoint_returns_valid_dashboard(evaluation_root):
    payload = valid_dashboard_payload()
    evaluation_root.write_text(json.dumps(payload), encoding="utf-8")
    response = client.get("/api/v1/evaluation/matched-cohort")
    assert response.status_code == 200
    assert response.json() == payload


def test_evaluation_endpoint_returns_503_for_missing_artifact(evaluation_root):
    response = client.get("/api/v1/evaluation/matched-cohort")
    assert response.status_code == 503
    assert response.json()["detail"] == "Matched-cohort evaluation artifacts are unavailable or invalid"


def test_evaluation_endpoint_returns_503_for_invalid_json(evaluation_root):
    evaluation_root.write_text("{not valid json", encoding="utf-8")
    response = client.get("/api/v1/evaluation/matched-cohort")
    assert response.status_code == 503


def test_evaluation_endpoint_returns_503_for_malformed_structure(evaluation_root):
    evaluation_root.write_text("[]", encoding="utf-8")
    response = client.get("/api/v1/evaluation/matched-cohort")
    assert response.status_code == 503


def test_evaluation_endpoint_returns_503_for_missing_nested_fields(evaluation_root):
    payload = valid_dashboard_payload()
    del payload["results"][0]["roc"]["fpr"]
    evaluation_root.write_text(json.dumps(payload), encoding="utf-8")
    response = client.get("/api/v1/evaluation/matched-cohort")
    assert response.status_code == 503
