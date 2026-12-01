# ASTRION Backend: Technical Documentation

> **Integrated serving note:** Sections below preserve the legacy training/research record and may describe older Config A behavior. They are not the current API serving contract. The verified API entry point is `astrion_api.main:app`; live inference supports only `E_no_diameter_xgb_bootstrap12`, requires all model features, never silently imputes missing features, and does not fall back to Config A or D. Use `requirements-integration.txt` with Python 3.12.x (tested with 3.12.10). The API binds locally at `127.0.0.1:8001` and is not a hardened public service. See the root and frontend READMEs for setup and database provisioning.
Author: Nirjala Sharma (backend, database, ML)

## 1. Purpose
Backend for ASTRION, an academic prototype that classifies Near-Earth Objects as hazardous or non-hazardous.
Predictions are experimental outputs and are not official NASA or ESA hazard assessments or impact probabilities.

## 2. Architecture
neo.csv -> SQLite database -> (NASA SBDB/CAD APIs: implemented, live retrieval blocked) -> preprocessing -> features
-> 4 models (Logistic Regression, Random Forest, XGBoost, LightGBM) -> joblib artifacts + JSON metadata -> prediction.py -> Streamlit app

## 3. Database
Tables: asteroids, asteroid_records, orbital_parameters, close_approach_records, model_metadata, prediction_records, api_log.
Design notes: asteroid_id repeats in the data (several close approaches per asteroid) and a SQLite foreign key needs a unique parent,
so a small parent table `asteroids` was added (the assignment lists 5 tables; `api_log` makes API batches resumable).
UNIQUE(asteroid_id, relative_velocity, miss_distance) with INSERT OR IGNORE prevents duplicates (loading twice keeps 90,836 rows).
All queries are parameterised. Missing orbital values stay NULL and are never imputed.

## 4. Dataset findings
90,836 rows; 27,423 unique asteroids; 2,173 hazardous asteroids (7.92%); hazardous rows 8,840 (9.73%); 0 missing values; 0 exact duplicates.
Hazard label, diameter and absolute magnitude are constant per asteroid; velocity and miss distance vary per observation.
est_diameter_max / est_diameter_min is constant (about 2.236), so diameter_ratio carries no information and is removed automatically.
Constant columns orbiting_body and sentry_object were dropped.

## 5. NASA/JPL API integration (status)
- SBDB and CAD clients are implemented with timeouts, retries with backoff, HTTP status checks, missing-record handling, caching (api_log),
  source and timestamp storage, and unit conversion for CAD (au -> km, km/s -> km/h).
- Identity validation: SBDB returns 8-digit SPK-IDs for numbered asteroids (e.g. 20000433) while the CSV has 7-digit ids (2000433);
  _normalize_spkid maps both forms, and _names_match validates unnumbered asteroids by designation.
- Rate limiting: a burst of parallel requests triggered an AWS WAF block (HTTP 403). The client now uses one request at a time with a delay,
  never retries a 403, and stops after 3 consecutive 403s.
- Status: an earlier run retrieved orbital data for 331 asteroids before the block, but the delivered database was rebuilt and contains no orbital rows.
  CAD data was not retrieved. The API code is covered by unit tests with mocked responses only; live behaviour has not been re-verified.

## 6. Features and configurations
A = est_diameter_min, est_diameter_max, relative_velocity, miss_distance.
B = A + eccentricity, inclination, semi_major_axis, perihelion_distance, orbital_period, moid.
C = B + absolute_magnitude. D = A + the five orbital features (no H, no MOID). E = D + derived features.
The hazard label is defined from H and MOID, so H and MOID are leakage-prone; configuration D controls for this.
Only configuration A is trained; B-E are implemented but PLANNED until orbital data is available (the code refuses to train on too few rows).
Note: est_diameter is computed from H, so even configuration A carries H indirectly.

## 7. Training protocol
Seed 42. 80/20 split with StratifiedGroupKFold grouped by asteroid id (no asteroid appears in both train and test).
Hyper-parameters tuned with RandomizedSearchCV on training data only (group-aware 3-fold CV, scoring = PR-AUC).
Decision threshold = F1-optimal threshold on out-of-fold training predictions. The test set is used once.
Best model per configuration is chosen by cross-validation PR-AUC, not by test score (selected for A: xgb).
Imbalance (class weights, SMOTE inside CV folds, none) was compared for logreg, xgb and lgbm.

## 8. Results (configuration A, group split, class weights; test = 17,773 rows)
| Model | CV PR-AUC | PR-AUC | ROC-AUC | Precision | Recall | F1 | Missed hazardous rows | False alarms |
|---|---|---|---|---|---|---|---|---|
| Logistic Regression | 0.277 | 0.250 | 0.848 | 0.254 | 0.787 | 0.384 | 333 | 3623 |
| Random Forest | 0.488 | 0.470 | 0.908 | 0.293 | 0.959 | 0.448 | 65 | 3630 |
| XGBoost | 0.502 | 0.479 | 0.910 | 0.295 | 0.925 | 0.447 | 118 | 3464 |
| LightGBM | 0.498 | 0.483 | 0.911 | 0.293 | 0.966 | 0.450 | 54 | 3648 |
The three tree models are close; differences between them are within noise. The linear model is clearly weaker.
Precision is low (about 29%): many non-hazardous rows are flagged. Accuracy is not used as the main metric because
always predicting "non-hazardous" already gives about 90%.

## 9. Leakage check (random vs group split)
Random splitting scored higher than group splitting for all four models in the single seed-42 split. Over 10 seeds with LightGBM
(without tuning), the mean gap was +0.014 ROC-AUC (sd 0.004) and +0.053 PR-AUC (sd 0.019), positive in 10 of 10 seeds.
The effect is small but reproducible, which is why group splitting is used. (Seeds share one dataset, so this is not a formal significance test.)

## 10. Imbalance finding
For XGBoost and LightGBM, none / class weights / SMOTE gave nearly the same PR-AUC (about 0.48); for Logistic Regression class weights or SMOTE helped
(0.21 -> 0.25). Recall differences between methods mostly reflect the chosen threshold.

## 11. Prediction API
Functions: get_dataset_stats, search_asteroid, get_asteroid_details, get_orbital_data, classify_asteroid, get_model_metrics.
Each returns a dict with status (ok, not_found, invalid_id, missing_features, not_available, error), message and disclaimer.
classify_asteroid averages the score over an asteroid's observations, applies the saved threshold, checks the saved feature schema,
never imputes missing features, and falls back to configuration A (flagged with fallback_used) when orbital features are unavailable.
The returned probability is a model score for the dataset label, not an impact probability.

## 12. Testing
tests/test_backend.py (pytest): 19 passed, 1 skipped (configuration D test, skipped until D models exist). API tests use mocked responses.
Log: results/reports/test_log.txt.

## 13. Limitations and planned work
- Only configuration A is trained; B-E, orbital features and CAD data are planned (blocked by the API 403).
- Low precision: configuration A cannot see the orbit, so large objects with harmless orbits can be flagged (hypothesis, to be tested with B-E).
- Labels follow a definition (H and MOID), not observed impacts.
- Results come from one train/test split; only the leakage check was repeated over seeds.
- SHAP, calibration, uncertainty and ESA validation are handled separately and not part of this backend.

## 14. How to run
Set ASTRION_HOME to the project folder, install requirements.txt, then import prediction from src/.
The raw file must be data/raw/neo.csv.


## 15. Clean Environment Verification (29 Nov 2026)
- Successfully tested the `ASTRION_handoff.zip` on a fresh Colab environment without mounting Google Drive.
- Prediction test on Asteroid 2138175 returned `status: ok`, `model: xgb`, `probability: 0.7759`.
- Test suite is portable (uses `ASTRION_HOME`) and passes with 19 passed, 1 skipped.
