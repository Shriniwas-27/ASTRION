
# ASTRION — Backend

**Physics-Informed, Leakage-Aware and Explainable Machine Learning for Generalizable Near-Earth Object Hazard Classification**

ASTRION is an academic research prototype investigating machine-learning approaches for Near-Earth Object (NEO) hazard-label classification. Its backend focuses on data validation, asteroid-level evaluation, feature engineering, model training, prediction and structured storage.

## 1. Overview

The backend processes the NASA Near-Earth Objects dataset and provides a foundation for evaluating machine-learning classifiers at the asteroid level.

An important research consideration is that multiple observations may belong to the same asteroid. Random row-level splitting can therefore cause data leakage between training and testing datasets.

ASTRION uses asteroid-level grouping to evaluate whether models generalize to previously unseen asteroids.

## 2. Implemented Backend Components

| Component | Implementation |
|---|---|
| Dataset processing | Loading, validation, cleaning and preprocessing |
| Database | SQLite with structured asteroid and observation tables |
| Feature engineering | Five feature configurations, A–E |
| Model training | Logistic Regression, Random Forest, XGBoost and LightGBM |
| Evaluation | Group-aware train/test splitting and cross-validation |
| Model artifacts | Serialized models and JSON metadata |
| Prediction API | Asteroid search, details, orbital data, classification and metrics |
| Prediction history | SQLite prediction records |
| Automated testing | Backend pytest suite |
| Inference validation | Four-model smoke-test script |
| API Integration | NASA/JPL SBDB live orbital data fetch |

## 3. Dataset Snapshot

The original `neo.csv` dataset contains:

| Measure | Value |
|---|---:|
| Total observations | 90,836 |
| Unique asteroid IDs | 27,423 |
| Hazardous-labelled observations | 8,840 |
| Non-hazardous observations | 81,996 |
| Asteroid IDs with repeated observations | 15,902 |
| Missing cells | 0 |
| Exact duplicate rows | 0 |

**Important data-handling decisions:**

- Asteroid IDs are used for grouping, not as model features.
- Repeated observations are preserved.
- Constant and duplicate columns are handled during preprocessing.
- Missing orbital information is not fabricated.
- Hazard labels are validated before training.

## 4. Database & Data Pipeline (Foundation)

### 4.1 Database

**File:** `backend/src/database.py`

- SQLite database with 7 tables (including parent `asteroids` table for foreign key integrity).
- Duplicate prevention using `INSERT OR IGNORE` constraints.
- Loading data twice keeps `n_observations` at **90,836**.
- Schema constraint: `unique(asteroid_id, relative_velocity, miss_distance)`

**Output:**

    DB Stats: {'n_observations': 90836, 'n_asteroids': 27423, 'n_hazardous_asteroids': 2173}

Implemented tables include:

- `asteroids`
- `asteroid_records`
- `orbital_parameters`
- `close_approach_records`
- `model_metadata`
- `prediction_records`
- `api_log`

Database operations support asteroid records, observations, orbital information, close approaches, model metadata and prediction history.

The local database currently has no populated orbital records in the clean checkout. Missing orbital information is explicitly reported as unavailable.

### 4.2 Preprocessing

**File:** `backend/src/preprocessing.py`

- Fixed boolean/string conversion bug.
- Added explicit rejection of fractional target values (e.g., 0.5).

**Proof:**

    out["hazardous"] = out["hazardous"].astype(str).str.lower().map({'true': 1, 'false': 0, '1': 1, '0': 0})
    # followed by .isin([0, 1, 0.0, 1.0]).all() validation

### 4.3 Config / Portability

**File:** `backend/src/config.py`

- Removed hardcoded Colab paths.
- Now uses `os.environ.get("ASTRION_HOME", os.path.expanduser("~/ASTRION"))` for full portability.

## 5. NASA / JPL API Integration (Live Data Fetch)

**File:** `backend/src/api_integration.py`

- Successfully fetched live SBDB orbital data for **5,521 asteroids** despite NASA's AWS WAF block (403 Forbidden).
- Key Logic: `polite_batch()` function with `delay=0.1` (10 req/sec) to avoid rate limits.
- Identity validation via `_normalize_spkid` and `_names_match`.

**Proof - Output from batch run:**

    Status counts: {'ok': 5521, 'mismatch': 11}
    Database Stats: {'n_with_orbital_data': 5521}

## 6. Feature Configurations

The backend defines five feature configurations:

| Configuration | Feature composition |
|---|---|
| A | Baseline physical features |
| B | Baseline + orbital features + MOID |
| C | Baseline + orbital features + MOID + absolute magnitude |
| D | Baseline + orbital features |
| E | Baseline + orbital features + derived physical features |

The baseline features include:

- Minimum estimated diameter
- Maximum estimated diameter
- Relative velocity
- Miss distance

**File:** `backend/src/feature_engineering.py`

Implemented 5 feature configurations (A-E) with correct derived-feature formulas:

    size_velocity = (mean_diameter ** 3) * (relative_velocity ** 2)
    velocity_distance = relative_velocity / miss_distance

Derived features include mean diameter, diameter range, diameter ratio, size-velocity interaction and velocity-distance interaction.

**Research consideration:** MOID and absolute magnitude require careful treatment because they are associated with the criteria used to define potentially hazardous asteroids. Their inclusion can introduce target leakage.

## 7. Machine Learning & Target Leakage Proof (Core Research)

**File:** `backend/src/model_training.py`

- Asteroid-level group splitting using `StratifiedGroupKFold`.
- 10-seed leakage experiment proving random split inflates scores.

**Proof - 10-seed verification output:**

    ROC-AUC gap: mean +0.0142, sd 0.0042, seeds with gap>0: 10/10
    PR-AUC gap: mean +0.0533, sd 0.0189, seeds with gap>0: 10/10

### 7.1 All Models x All Configs - Leakage Proof

Trained all 4 models (Logistic Regression, Random Forest, XGBoost, LightGBM) across Configs A-E.

Final results table showing target leakage:

| Config | Description | XGBoost Test PR-AUC | Interpretation |
|---|---|---:|---|
| A | Baseline | 0.479 | Realistic |
| B | Orbital + MOID | 0.997 | Leakage! |
| C | Orbital + MOID + H | 0.998 | Leakage! |
| D | Leakage-Controlled | 0.688 | Realistic |
| E | Physics-Informed | 0.682 | Realistic |

**Conclusion:** Config D is the only scientifically valid configuration for real-world generalization. Config B and C scores are inflated due to target leakage.

### 7.2 Model Training and Current Results (Config A)

Four classifiers have been trained and saved for Configuration A.

Evaluation uses asteroid-level group splitting.

| Model | Test PR-AUC | Test ROC-AUC |
|---|---:|---:|
| Logistic Regression | 0.2796 | 0.8429 |
| Random Forest | 0.4783 | 0.9099 |
| XGBoost | 0.4798 | 0.9092 |
| LightGBM | 0.4785 | 0.9084 |

**Current baseline model selection:** XGBoost, based on the highest recorded group cross-validation PR-AUC of approximately 0.5010.

These are experimental dataset-label classification results, not real-world asteroid impact probabilities.

Configurations B–E are defined in the feature-engineering implementation. Their availability for local inference depends on the required orbital data and corresponding trained model artifacts. They should not be described as currently deployed models.

## 8. Prediction API & Frontend Handoff

**File:** `backend/src/prediction.py`

6 production-ready functions:

| Function | Purpose |
|---|---|
| `get_dataset_stats()` | Returns dataset statistics |
| `search_asteroid()` | Searches by asteroid ID or name |
| `get_asteroid_details()` | Retrieves asteroid observations and details |
| `get_orbital_data()` | Retrieves available orbital information |
| `classify_asteroid()` | Runs model-based classification |
| `get_model_metrics()` | Returns recorded experiment results |

**Fallback Logic:** If Config D is requested but orbital data is missing, automatically falls back to Config A and flags `fallback_used: True`.

**Proof - Clean environment test output:**

    Testing prediction on a clean environment...
    Status: ok
    Model Used: xgb
    Predicted Class: 1
    Probability: 0.7759

### Prediction safeguards

- Invalid asteroid IDs are rejected.
- Unknown asteroid IDs return `not_found`.
- Missing features are not silently fabricated.
- Baseline fallback is explicitly reported.
- Model probability outputs and thresholds are validated.
- Prediction history is stored in SQLite when logging succeeds.
- The API returns a research disclaimer.

## 9. Validation and Testing

**File:** `backend/tests/test_backend.py`

- Portable test suite (no hardcoded Colab paths, uses `ASTRION_HOME`).
- Fresh test run after audit fixes.

**Proof - Pytest output:**

    19 passed, 1 skipped in 7.31s

- Handoff ZIP (`ASTRION_handoff_v2.zip`) verified on a fresh environment without Drive mount. Model loads and predicts successfully.

Latest local verification:

| Validation | Result |
|---|---|
| Backend automated tests | 21 passed, 1 skipped |
| Model inference smoke tests | 4/4 passed |
| Real asteroid classification | Passed |
| Prediction history persistence | Passed |
| Invalid asteroid ID handling | Passed |
| Unknown asteroid handling | Passed |
| Missing orbital data handling | Passed |
| Configuration D fallback behavior | Passed |

A real prediction was tested using asteroid ID `2000433` — 433 Eros.

The Config A XGBoost model returned:

- Model score: 0.1449
- Classification: Non-hazardous
- Observations used: 3
- Prediction history: Successfully saved

This score is a model output for the dataset's hazard label, NOT an impact probability.

## 10. Documentation

- **File:** `backend/docs/backend.md` — Updated with live SBDB data fetch (5,521 asteroids), Config B-E results, and target leakage proof.
- **File:** `backend/README.md` — Reconciles claims with actual repository artifacts. No unverified results are advertised.

## 11. Local Setup

The following instructions use Windows PowerShell.

### Clone the repository

    git clone https://github.com/Shriniwas-27/ASTRION.git
    cd ASTRION/backend

### Create and activate the virtual environment

    python -m venv .venv
    .\.venv\Scripts\Activate.ps1

### Install dependencies

    python -m pip install -r requirements.txt

### Configure local paths

    $env:ASTRION_HOME = $PWD.Path
    $env:PYTHONPATH = "$PWD\src"

### Run automated tests

    python -m pytest tests/test_backend.py -q

### Run model inference smoke tests

    python scripts/smoke_test_models.py

The local database and dataset must be available at the paths expected by the project configuration.

## 12. Repository Structure
## 13. Remaining Project Work

Project-wide work is divided by ownership:

- **Frontend — Sejal:** Streamlit integration and dashboard functionality.
- **External API integration and research verification — Shriniwas:** SBDB/CAD retrieval, related validation and research interpretation.
- **Backend — Nirjala:** Maintain the implemented data, database, model-training and prediction components and support final integration.

## 14. Limitations

ASTRION is an academic research prototype.

- Model outputs represent learned dataset-label classifications.
- They do not establish actual asteroid impact probabilities.
- Local orbital-data availability is incomplete.
- Model performance depends on dataset quality and feature availability.
- Further external validation is required before making scientific or operational claims.

---

ASTRION — A research prototype for responsible and leakage-aware NEO hazard classification.
# Verified integrated serving application

The integrated local research service consists of a FastAPI API and a React/Vite frontend. The live serving model is only `E_no_diameter_xgb_bootstrap12`. This is an academic research application, not a hardened public production service.

## Local startup (Windows PowerShell)

The backend environment must use Python 3.12.x; Python 3.12.10 was used for verification. From the repository root, start the API in one terminal:

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-integration.txt
$env:ASTRION_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
python -m uvicorn astrion_api.main:app --host 127.0.0.1 --port 8001
```

In a second terminal:

```powershell
Set-Location .\frontend
npm ci
$env:VITE_ASTRION_API_BASE = "http://127.0.0.1:8001"
npm run dev -- --host 127.0.0.1 --port 5173
```

The API binds to loopback and is for local research use. `ASTRION_HOME` is optional when using the repository layout; the API resolves its database and model paths relative to `backend`. Do not expose this service publicly without security and operational hardening.

## Runtime data and artifacts

The required database is `backend/database/astrion.db`. It is intentionally excluded from Git, as is the raw `backend/data/raw/neo.csv`. This repository does not provide a complete, reproducible database build workflow or a download URL. Obtain the database separately from the ASTRION research delivery bundle and place it at the expected path. See `backend/database/README.md` for expected contents. The API will not start without it.

The serving artifacts belong in `backend/models_calibrated/E_no_diameter/xgb_bootstrap_ensemble/`: twelve `ensemble_member_*.joblib` files, `feature_schema.json`, and `platt_calibrator.joblib`. They are the verified `E_no_diameter_xgb_bootstrap12` serving model; other historical A–E comparisons are not live inference choices.

Local CSV `sourceRowIndex` values are distinct from SQLite observation `record_id` values used by SHAP. Dataset relative velocity is km/h; NASA/JPL CAD km/s input must be converted during ingestion. Classification probability targets a dataset-defined hazardous/PHA label, not actual impact probability. SHAP explains member 00 on raw margin/log-odds, not the calibrated ensemble output or physical causality. No orbit propagation is implemented; historical research metrics remain separate from live model metadata.
