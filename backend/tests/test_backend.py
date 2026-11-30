
import os
import sys
from pathlib import Path
from unittest.mock import patch, MagicMock

import numpy as np
import pandas as pd
import pytest
import requests


# ---------------------------------------------------------------------------
# PORTABLE PATH FIX
# ---------------------------------------------------------------------------

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
_SRC = _BACKEND_ROOT / "src"

os.environ.setdefault("ASTRION_HOME", str(_BACKEND_ROOT))

if str(_SRC) not in sys.path:
    sys.path.insert(0, str(_SRC))


# ---------------------------------------------------------------------------
# BACKEND IMPORTS
# ---------------------------------------------------------------------------

import config
import database as db
import data_loader as dl
import feature_engineering as fe
import model_training as mt
import api_integration as api
import prediction as pr


# ---------------------------------------------------------------------------
# ARTIFACT AVAILABILITY HELPERS
# ---------------------------------------------------------------------------

def _has_db() -> bool:
    """Return True only when the production database exists and is non-empty."""
    try:
        db_path = Path(config.DB_PATH)
        return db_path.is_file() and db_path.stat().st_size > 0
    except (OSError, AttributeError, TypeError):
        return False


def _has_model(cfg: str) -> bool:
    """
    Return True only when the required model artifact and production
    database are available.
    """
    try:
        if not _has_db():
            return False

        experiments_path = Path(config.EXPERIMENTS_CSV)

        if not experiments_path.is_file():
            return False

        best_name = mt.select_best_model(cfg)

        if not best_name:
            return False

        folder_key = mt.FOLDERS.get(best_name)

        if not folder_key:
            return False

        artifact_path = (
            Path(config.MODELS_DIR)
            / folder_key
            / f"{best_name}_{cfg}_v1.joblib"
        )

        return artifact_path.is_file() and artifact_path.stat().st_size > 0

    except (OSError, AttributeError, KeyError, TypeError, ValueError):
        return False
    except Exception:
        return False


# ---------------------------------------------------------------------------
# ENVIRONMENT AVAILABILITY
# ---------------------------------------------------------------------------

HAVE_RAW = Path(config.RAW_CSV).is_file()
HAVE_MODELDATA = Path(config.MODEL_CSV).is_file()

HAVE_DB = _has_db()
HAVE_A = _has_model("A")
HAVE_D = _has_model("D")


# ---------------------------------------------------------------------------
# SHARED HELPERS
# ---------------------------------------------------------------------------

def tiny_df():
    return pd.DataFrame({
        "id": [1, 1, 2, 2, 3, 4],
        "name": list("aabbcd"),
        "est_diameter_min": [.1, .1, .2, .2, .3, .4],
        "est_diameter_max": [.22, .22, .45, .45, .67, .9],
        "relative_velocity": [1e4, 2e4, 3e4, 1.5e4, 2.5e4, 3.5e4],
        "miss_distance": [1e6, 2e6, 3e6, 4e6, 5e6, 6e6],
        "absolute_magnitude": [20, 20, 22, 22, 24, 25],
        "hazardous": [1, 1, 0, 0, 0, 0],
    })


def _resp(code, js=None):
    m = MagicMock()
    m.status_code = code
    m.json.return_value = js or {}
    return m


def _any_id():
    """Return an asteroid_id from the production DB."""
    if not HAVE_DB:
        pytest.skip("Production database is unavailable")

    conn = db.get_connection(config.DB_PATH)

    try:
        row = conn.execute(
            "SELECT asteroid_id FROM asteroids LIMIT 1"
        ).fetchone()

        if row is None:
            pytest.skip("Production database contains no asteroid records")

        return row[0]
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# SBDB MOCK RESPONSE
# ---------------------------------------------------------------------------

SBDB_OK = {
    "object": {
        "spkid": "2000433",
        "fullname": "433 Eros",
    },
    "orbit": {
        "moid": "0.149",
        "epoch": "2461000.5",
        "elements": [
            {"name": "e", "value": "0.22"},
            {"name": "a", "value": "1.458"},
            {"name": "i", "value": "10.8"},
            {"name": "q", "value": "1.13"},
            {"name": "per", "value": "643"},
        ],
    },
}


# ---------------------------------------------------------------------------
# DATASET AND DATABASE TESTS
# ---------------------------------------------------------------------------

@pytest.mark.skipif(not HAVE_RAW, reason="neo.csv missing")
def test_dataset_loading():
    df = dl.load_raw_data(config.RAW_CSV)

    assert len(df) == 90836
    assert df["id"].nunique() == 27423


def test_db_insert_retrieve_no_duplicates(tmp_path):
    conn = db.get_connection(str(tmp_path / "t.db"))

    try:
        db.create_tables(conn)

        n1 = db.load_observations_to_db(conn, tiny_df())
        n2 = db.load_observations_to_db(conn, tiny_df())

        assert n1 == n2 == 6
        assert db.search_asteroid_by_id(conn, 1)["asteroid_name"] == "a"
        assert len(db.get_asteroid_records(conn, 1)) == 2

    finally:
        conn.close()


def test_invalid_id_rejected():
    with pytest.raises(ValueError):
        db.validate_asteroid_id("abc")


def test_validate_asteroid_id_rejects_invalid_values():
    invalid_values = [
        "12.5",
        "abc",
        "",
        None,
        0,
        -1,
    ]

    for value in invalid_values:
        with pytest.raises(ValueError):
            db.validate_asteroid_id(value)


def test_prediction_rejects_invalid_values(tmp_path):
    conn = db.get_connection(str(tmp_path / "prediction.db"))

    try:
        db.create_tables(conn)

        # Invalid predicted class
        with pytest.raises(ValueError):
            db.insert_prediction(conn, 1, "missing", 2, 0.5)

        # Probability greater than 1
        with pytest.raises(ValueError):
            db.insert_prediction(conn, 1, "missing", 1, 1.5)

        # Negative probability
        with pytest.raises(ValueError):
            db.insert_prediction(conn, 1, "missing", 0, -0.1)

    finally:
        conn.close()


# ---------------------------------------------------------------------------
# API INTEGRATION TESTS
# ---------------------------------------------------------------------------

@patch("api_integration.time.sleep")
@patch("api_integration.requests.get")
def test_api_success(get, _s):
    get.return_value = _resp(200, SBDB_OK)

    r = api.fetch_sbdb(2000433)

    assert r["status"] == "ok"
    assert abs(r["params"]["eccentricity"] - 0.22) < 1e-9


@patch("api_integration.time.sleep")
@patch("api_integration.requests.get")
def test_api_failures_handled(get, _s):
    get.return_value = _resp(500)

    assert api.fetch_sbdb(1)["status"] == "error"

    get.side_effect = requests.Timeout("timeout")

    assert api.fetch_sbdb(1)["status"] == "error"

    get.side_effect = None
    get.return_value = _resp(404)

    assert api.fetch_sbdb(1)["status"] == "not_found"


@patch("api_integration.time.sleep")
@patch("api_integration.requests.get")
def test_api_blocked_not_retried(get, _s):
    get.return_value = _resp(403)

    r = api.fetch_sbdb(1)

    assert r["status"] == "blocked"
    assert get.call_count == 1


@patch("api_integration.time.sleep")
@patch("api_integration.requests.get")
def test_object_mismatch_rejected(get, _s):
    get.return_value = _resp(200, SBDB_OK)

    assert api.fetch_sbdb(999)["status"] == "mismatch"


def test_spkid_normalization():
    assert api._normalize_spkid("20000433") == "2000433"
    assert api._normalize_spkid("2000433") == "2000433"
    assert api._normalize_spkid("50596053") == "50596053"


def test_name_matching():
    assert api._names_match(
        "(2012 BV13)",
        {"fullname": "(2012 BV13)", "des": "2012 BV13"},
    )

    assert not api._names_match(
        "162635 (2000 SS164)",
        {"fullname": "433 Eros", "des": "433"},
    )


# ---------------------------------------------------------------------------
# FEATURE ENGINEERING TESTS
# ---------------------------------------------------------------------------

def test_feature_engineering_valid_and_no_id():
    d = fe.add_derived_features(tiny_df())

    for c in fe.DERIVED:
        assert np.isfinite(d[c]).all()

    X, y, g, info = fe.get_feature_matrix(
        pd.concat([tiny_df()] * 30, ignore_index=True),
        "A",
        min_rows=10,
        min_pos=1,
    )

    assert "id" not in X.columns
    assert "name" not in X.columns


def test_constant_ratio_dropped_in_config_E():
    rng = np.random.RandomState(0)
    n = 3000

    d = pd.DataFrame({
        "id": np.arange(n),
        "est_diameter_min": rng.rand(n) + 0.1,
        "relative_velocity": rng.rand(n) * 1e4 + 1e3,
        "miss_distance": rng.rand(n) * 1e7 + 1e5,
        "hazardous": (rng.rand(n) < 0.1).astype(int),
    })

    d["est_diameter_max"] = d["est_diameter_min"] * np.sqrt(5)

    for c in fe.ORBITAL:
        d[c] = rng.rand(n)

    X, y, g, info = fe.get_feature_matrix(
        d,
        "E",
        min_rows=100,
        min_pos=10,
    )

    assert "diameter_ratio" in info["dropped_constant"]


# ---------------------------------------------------------------------------
# MODEL TRAINING TESTS
# ---------------------------------------------------------------------------

def test_group_split_no_overlap():
    rng = np.random.RandomState(0)

    g = pd.Series(np.repeat(np.arange(200), 3))
    y = pd.Series(np.repeat((rng.rand(200) < 0.2).astype(int), 3))

    tr, te = mt.make_splits(y, g)["group"]

    assert set(g.iloc[tr]).isdisjoint(set(g.iloc[te]))


@pytest.mark.skipif(not HAVE_MODELDATA, reason="model_dataset.csv missing")
@pytest.mark.parametrize("name", ["logreg", "rf", "xgb", "lgbm"])
def test_models_train(name):
    df = pd.read_csv(config.MODEL_CSV).sample(
        3000,
        random_state=0,
    )

    X, y, g, _ = fe.get_feature_matrix(df, "A")

    pipe = mt.build_model(name, y).fit(X, y)

    assert pipe.predict_proba(X).shape == (len(X), 2)


def test_artifact_roundtrip_and_schema(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "MODELS_DIR", str(tmp_path))
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))

    rng = np.random.RandomState(1)

    X = pd.DataFrame(
        rng.rand(500, 4),
        columns=fe.BASE,
    )

    y = pd.Series((X.iloc[:, 0] > 0.8).astype(int))

    pipe = mt.build_model("logreg", y).fit(X, y)

    csv = tmp_path / "d.csv"
    X.to_csv(csv, index=False)

    mt.save_model_artifact(
        pipe,
        "logreg",
        "v1",
        "A",
        list(X.columns),
        {},
        {"pr_auc": .5},
        .5,
        "group",
        "class_weight",
        .5,
        str(csv),
    )

    p2, meta = mt.load_model_artifact("logreg", "A", "v1")

    assert np.allclose(
        pipe.predict_proba(X),
        p2.predict_proba(X),
    )

    mt.check_schema(X.columns, meta)

    with pytest.raises(ValueError):
        mt.check_schema(list(reversed(list(X.columns))), meta)


# ---------------------------------------------------------------------------
# PREDICTION TESTS
# ---------------------------------------------------------------------------

@pytest.mark.skipif(
    not HAVE_A or not HAVE_DB,
    reason="Config A model artifact or production DB unavailable",
)
def test_classify_structure_and_errors():
    r = pr.classify_asteroid(_any_id(), "A")

    assert (
        r["status"] == "ok"
        and 0 <= r["predicted_probability"] <= 1
        and "disclaimer" in r
    )

    assert pr.classify_asteroid(99)["status"] == "not_found"
    assert pr.classify_asteroid("abc")["status"] == "invalid_id"


@pytest.mark.skipif(
    not HAVE_A or not HAVE_DB or HAVE_D,
    reason="Requires Config A model, production DB, and no Config D model",
)
def test_fallback_flagged_when_D_missing():
    r = pr.classify_asteroid(_any_id(), "D")

    assert r["status"] == "ok"
    assert r["fallback_used"] is True
    assert r["feature_configuration"] == "A"

    assert (
        pr.classify_asteroid(
            _any_id(),
            "D",
            allow_baseline_fallback=False,
        )["status"] == "error"
    )


@pytest.mark.skipif(
    not HAVE_D or not HAVE_DB,
    reason="Config D model artifact or production DB unavailable",
)
def test_missing_orbital_not_fabricated():
    conn = db.get_connection(config.DB_PATH)

    try:
        row = conn.execute(
            """
            SELECT a.asteroid_id
            FROM asteroids a
            LEFT JOIN orbital_parameters o
                ON a.asteroid_id = o.asteroid_id
            WHERE o.asteroid_id IS NULL
            LIMIT 1
            """
        ).fetchone()

    finally:
        conn.close()

    if row is None:
        pytest.skip("Every asteroid has orbital data")

    result = pr.classify_asteroid(
        row[0],
        "D",
        allow_baseline_fallback=False,
    )

    assert result["status"] == "missing_features"
