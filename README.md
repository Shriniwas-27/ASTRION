# ASTRION

Physics-Informed, Leakage-Aware and Explainable Machine Learning for Generalizable Near-Earth Object Hazard Classification

A research prototype investigating machine-learning approaches for Near-Earth Object (NEO) hazard-label classification, with an emphasis on reliable data, asteroid-level validation, feature leakage, and explainability.

## Overview
ASTRION aims to build a research framework that combines an original NEO dataset with available physical and orbital information, evaluates machine-learning classifiers, and presents research outputs through a Streamlit interface.

The project focuses not only on model performance, but also on whether that performance generalizes to previously unseen asteroids. Repeated observations of the same asteroid and features associated with the hazard-label definition can otherwise lead to misleading results.

## What Has Been Achieved
The current repository and its included reports show the following completed work:

- **Dataset profiling:** The original dataset was profiled, including class distribution, missing values, duplicate checks and repeated asteroid-ID analysis.
- **Data preparation:** Backend modules for loading, validating and preprocessing the dataset have been implemented (fixing boolean/string conversion bugs).
- **Database foundation:** A SQLite schema and database operations for asteroid records, observations, orbital and close-approach information, model metadata, predictions and API logs are present.
- **NASA/JPL integration:** SBDB client successfully fetched live orbital data for **5,521 asteroids** (controlled to avoid AWS WAF blocks). CAD code is implemented and ready.
- **Feature engineering:** Five feature configurations (A–E) and derived-feature logic have been defined in code.
- **Machine learning:** Logistic Regression, Random Forest, XGBoost and LightGBM trained across all configurations (A, B, C, D, E).
- **Leakage-aware evaluation:** Asteroid-level group splitting and grouped cross-validation are implemented. We successfully proved **target leakage** in configurations containing H and MOID.
- **Prediction backend:** Functions for dataset statistics, asteroid search, asteroid details, orbital data, classification and model metrics are implemented.
- **Testing and documentation:** Backend tests are portable (no hardcoded paths) and pass with 19 passed, 1 skipped. The handoff ZIP was verified on a clean environment. Technical documentation is included.

## Dataset Snapshot
The profiling reports describe:

| Measure | Reported value |
|---|---|
| Observations | 90,836 |
| Unique asteroid IDs | 27,423 |
| Hazardous-labelled observations | 8,840 |
| Non-hazardous-labelled observations | 81,996 |
| Asteroid IDs with repeated observations | 15,902 |
| Rows belonging to repeated IDs | 79,315 |
| Missing cells | 0 |
| Exact duplicate rows | 0 |
| Asteroids with fetched orbital data | 5,521 |

## Research Findings & Model Results
Using asteroid-level group splitting and class weighting, we evaluated 5 feature configurations. The results clearly demonstrate **Target Leakage**:

| Configuration | Description | Best Model (Test PR-AUC) | Insight |
|---|---|---|---|
| **A** | Baseline (Physical only) | 0.483 (LightGBM) | Struggles without orbital context |
| **B & C** | Includes MOID and/or H | **0.997 (XGBoost)** | **Target Leakage:** The model just memorizes the hazard definition. |
| **D** | **Leakage-Controlled** (No H, No MOID) | **0.688 (XGBoost)** | **Realistic Performance:** Model learns actual physics. |
| **E** | Physics-informed (Derived) | 0.682 (XGBoost) | Confirms stable performance with engineered features. |

*Note: Configuration D is the primary candidate for deployment as it represents genuine generalizable learning rather than definitional leakage.*

## System Architecture
The intended system has three layers:
1. **Data layer:** Original NEO dataset, database records and external astronomical sources.
2. **Application layer:** Data acquisition, validation, preprocessing, feature engineering, model training, evaluation, calibration and explainability.
3. **Presentation layer:** Streamlit dashboard for asteroid search, object information, classification and research outputs.

## Remaining Work (Project-Wide)
- **Frontend Integration:** Sejal to connect the Streamlit app to the prediction API and populate the dashboard.
- **Explainability (SHAP):** Shriniwas to generate SHAP global and individual prediction explanations.
- **Calibration & ESA Validation:** Shriniwas to complete calibration analysis and investigate ESA NEOCC data for external evaluation.
- **CAD Retrieval:** Fetch remaining close-approach data (block permitting).

## Repository Structure
```text
ASTRION/
├── README.md
└── backend/
    ├── docs/
    │   └── backend.md
    ├── requirements.txt
    ├── src/
    │   ├── config.py
    │   ├── data_loader.py
    │   ├── database.py
    │   ├── api_integration.py
    │   ├── preprocessing.py
    │   ├── feature_engineering.py
    │   ├── model_training.py
    │   └── prediction.py
    ├── tests/
    │   └── test_backend.py
    └── results/
        ├── graphs/
        ├── metrics/
        └── reports/
