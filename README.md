# ASTRION
### Physics-Informed, Leakage-Aware and Explainable Machine Learning for Generalizable Near-Earth Object Hazard Classification

> A research prototype investigating machine-learning approaches for Near-Earth Object (NEO) hazard-label classification, with an emphasis on reliable data, asteroid-level validation, feature leakage, and explainability.

---

## Overview

ASTRION aims to build a research framework that combines an original NEO dataset with available physical and orbital information, evaluates machine-learning classifiers, and presents research outputs through a Streamlit interface.

The project focuses not only on model performance, but also on whether that performance generalizes to previously unseen asteroids. Repeated observations of the same asteroid and features associated with the hazard-label definition can otherwise lead to misleading results.

## What Has Been Achieved

The current repository and its included reports show the following completed work:

- **Dataset profiling:** The original dataset was profiled, including class distribution, missing values, duplicate checks and repeated asteroid-ID analysis.
- **Data preparation:** Backend modules for loading, validating and preprocessing the dataset have been implemented.
- **Database foundation:** A SQLite schema and database operations for asteroid records, observations, orbital and close-approach information, model metadata, predictions and API logs are present.
- **NASA/JPL integration code:** SBDB and Close-Approach Data (CAD) client code has been developed, including parsing, validation and error handling. Successful, complete live data retrieval is not yet established.
- **Feature engineering:** Five feature configurations (A–E) and derived-feature logic have been defined in code.
- **Machine learning:** Logistic Regression, Random Forest, XGBoost and LightGBM training implementations are present.
- **Leakage-aware evaluation:** Asteroid-level group splitting and grouped cross-validation are implemented. Baseline experiments and a random-versus-group comparison are recorded.
- **Prediction backend:** Functions for dataset statistics, asteroid search, asteroid details, orbital data, classification and model metrics are implemented.
- **Testing and documentation:** Backend tests and technical documentation are included. The recorded test log reports 19 passed and 1 skipped; this is historical test evidence, not a fresh run of the current environment.

### Dataset Snapshot

The profiling reports describe:

| Measure | Reported value |
|---|---:|
| Observations | 90,836 |
| Unique asteroid IDs | 27,423 |
| Hazardous-labelled observations | 8,840 |
| Non-hazardous-labelled observations | 81,996 |
| Asteroid IDs with repeated observations | 15,902 |
| Rows belonging to repeated IDs | 79,315 |
| Missing cells | 0 |
| Exact duplicate rows | 0 |

### Baseline Model Results

The included experiment records report the following test PR-AUC values for feature configuration A using asteroid-level group splitting and class weighting:

| Model | Test PR-AUC |
|---|---:|
| Logistic Regression | 0.2496 |
| Random Forest | 0.4697 |
| XGBoost | 0.4794 |
| LightGBM | 0.4831 |

These are baseline experimental results for configuration A only. They should not be presented as final project-wide performance.

---

## System Architecture

```mermaid
flowchart TD
    A["Original NEO Dataset"] --> B["Loading and Validation"]
    B --> C[("Database / SQLite")]
    D["NASA/JPL SBDB"] --> E["External Data Integration"]
    F["NASA/JPL CAD"] --> E
    C --> E
    E --> G["Preprocessing"]
    G --> H["Feature Engineering"]
    H --> I["Feature Configurations A–E"]
    I --> J["Leakage-aware Model Training"]
    J --> K["Model Evaluation"]
    K --> L["Saved Models and Metadata"]
    L --> M["Prediction Backend"]
    M --> N["Streamlit Research Interface"]
    K --> O["Explainability, Calibration and Uncertainty"]
    O --> N
```

The intended system has three layers:

1. **Data layer:** Original NEO dataset, database records and external astronomical sources.
2. **Application layer:** Data acquisition, validation, preprocessing, feature engineering, model training, evaluation, calibration and explainability.
3. **Presentation layer:** Streamlit dashboard for asteroid search, object information, classification and research outputs.

The diagram describes the intended end-to-end system. Not every component is currently packaged or fully operational.

## Remaining Work

The following items represent the remaining project-wide work identified in the project requirements and repository audit.

### 1. Data Integration and Validation

- Complete and verify NASA/JPL SBDB orbital-data retrieval.
- Complete and verify NASA/JPL CAD close-approach retrieval.
- Validate asteroid matching, units, missing values and source metadata.
- Investigate compatible ESA NEOCC data for external evaluation.
- Preserve unavailable measurements as missing; do not fabricate orbital values.

### 2. Feature Engineering and Leakage Control

- Validate and finalize feature configurations A–E.
- Resolve documented differences between the implemented derived-feature formulas and the assignment specifications.
- Investigate possible target-definition leakage involving absolute magnitude (H), MOID and derived diameter features.
- Verify that asteroid identifiers are used for grouping and lookup, never as predictive features.
- Ensure train/test groups remain disjoint in group-aware evaluation.

### 3. Model Development and Evaluation

- Complete experiments for configurations B–E where sufficient validated data are available.
- Compare all four candidate models using consistent feature sets and validation procedures.
- Complete model comparison, threshold selection and false-positive/false-negative analysis.
- Evaluate probability calibration and uncertainty rather than assuming predicted scores are reliable.
- Save reproducible model artifacts with preprocessing pipelines, feature schemas and metadata.

### 4. Explainability and Research Validation

- Generate SHAP global and individual prediction explanations.
- Complete calibration analysis, including reliability plots and suitable scores.
- Investigate and document uncertainty estimation.
- Perform external evaluation only where object matching, labels and features are compatible.
- Conduct temporal or successive-observation analysis if suitable data are available.
- Document findings, limitations and interpretation of the experiments.

### 5. Backend and Frontend Integration

- Restore/package the raw dataset, processed datasets, SQLite database and trained model artifacts, or provide reproducible generation steps.
- Verify backend functions in a clean environment without relying on a developer-specific Google Drive path.
- Complete the Streamlit application and connect it to actual backend outputs.
- Implement the dashboard, asteroid search, object information, prediction and model-performance views.
- Add explainability and uncertainty views when those methods are implemented.
- Display data-source information and the research disclaimer.
- Complete end-to-end integration and application testing.

### 6. Finalization

- Prepare reproducible setup and execution instructions.
- Run the complete test suite and retain current test evidence.
- Finalize the technical report, methodology, results and limitations.
- Prepare the final working demonstration.

---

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
```

**Packaging note:** The audited ZIP did not include the raw dataset, processed datasets, populated SQLite database, saved model files, Colab notebooks or Streamlit frontend source. These may exist elsewhere, but they were not present in the supplied ZIP.

## Setup

The backend requires the dependencies listed in `backend/requirements.txt` and access to the original dataset and runtime assets.

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Configure `ASTRION_HOME` to point to the project data directory. Place the original dataset at:

```text
$ASTRION_HOME/data/raw/neo.csv
```

Run tests after configuring the project paths and Python import path:

```bash
python -m pytest -q
```

A successful prediction additionally requires a populated database and a compatible saved model artifact.

## Team

| Member | Area |
|---|---|
| Nirjala Sharma | Backend, database, data processing, external-data integration and machine learning |
| Sejal Jadhav | Streamlit frontend and presentation layer |
| Shriniwas Ramesh Natekar | Research validation, leakage-aware evaluation, model analysis and interpretation |

**Project guide:** Mr. Sameer P. Jadhav  
**Department:** Computer Science and Engineering (Artificial Intelligence & Machine Learning)  
**Academic year:** 2026–2027

---

## Scientific Disclaimer

ASTRION is an academic research prototype. It is not an official NASA or ESA assessment system and must not be used as an operational asteroid-impact prediction tool.

A hazardous/PHA label does not mean an asteroid is expected to collide with Earth. Model outputs are experimental classifications and model scores; they are not confirmed impact probabilities. All reported performance must be interpreted in the context of the dataset, feature configuration, validation method and experiment used.

---

<p align="center"><strong>ASTRION — Reliable evaluation matters as much as model performance.</strong></p>
