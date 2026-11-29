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

## 4. Feature Configurations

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

Derived features include mean diameter, diameter range, diameter ratio, size-velocity interaction and velocity-distance interaction.

**Research consideration:** MOID and absolute magnitude require careful treatment because they are associated with the criteria used to define potentially hazardous asteroids. Their inclusion can introduce target leakage.

## 5. Model Training and Current Results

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

## 6. SQLite Database

The backend database is `database/astrion.db`.

Implemented tables include:

- `asteroids`
- `asteroid_records`
- `orbital_parameters`
- `close_approach_records`
- `model_metadata`
- `prediction_records`
- `api_log`

Database operations support asteroid records, observations, orbital information, close approaches, model metadata and prediction history.

The local database currently has no populated orbital records. Missing orbital information is explicitly reported as unavailable.

## 7. Prediction Backend

The `prediction.py` module exposes the following functions:

| Function | Purpose |
|---|---|
| `get_dataset_stats()` | Returns dataset statistics |
| `search_asteroid()` | Searches by asteroid ID or name |
| `get_asteroid_details()` | Retrieves asteroid observations and details |
| `get_orbital_data()` | Retrieves available orbital information |
| `classify_asteroid()` | Runs model-based classification |
| `get_model_metrics()` | Returns recorded experiment results |

### Prediction safeguards

- Invalid asteroid IDs are rejected.
- Unknown asteroid IDs return `not_found`.
- Missing features are not silently fabricated.
- Baseline fallback is explicitly reported.
- Model probability outputs and thresholds are validated.
- Prediction history is stored in SQLite when logging succeeds.
- The API returns a research disclaimer.

## 8. Validation and Testing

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

## 9. Local Setup

The following instructions use Windows PowerShell.

### Clone the repository

```powershell
git clone https://github.com/Shriniwas-27/ASTRION.git
cd ASTRION/backend
