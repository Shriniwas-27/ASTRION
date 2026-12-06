<div align="center">

<img src="docs/images/slides/00-cover.jpg" alt="ASTRION - physics-informed, leakage-aware and explainable machine learning for generalizable NEO hazard classification" width="100%">

<br>

![Status](https://img.shields.io/badge/STATUS-RESEARCH%20PROTOTYPE-5b8def?style=for-the-badge&labelColor=0b0f1a)
![Release](https://img.shields.io/badge/RELEASE-V1.1%20LOCAL-8ea9c8?style=for-the-badge&labelColor=0b0f1a)
![Deploy](https://img.shields.io/badge/DEPLOYMENT-LOCAL%20ONLY-3a4256?style=for-the-badge&labelColor=0b0f1a)

![Python](https://img.shields.io/badge/Python-3.12-0b0f1a?style=flat-square&logo=python&logoColor=white&labelColor=1c1f26&color=5b8def)
![FastAPI](https://img.shields.io/badge/FastAPI-0.128-0b0f1a?style=flat-square&logo=fastapi&logoColor=white&labelColor=1c1f26&color=5b8def)
![React](https://img.shields.io/badge/React-19-0b0f1a?style=flat-square&logo=react&logoColor=white&labelColor=1c1f26&color=5b8def)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0b0f1a?style=flat-square&logo=typescript&logoColor=white&labelColor=1c1f26&color=5b8def)
![Vite](https://img.shields.io/badge/Vite-6-0b0f1a?style=flat-square&logo=vite&logoColor=white&labelColor=1c1f26&color=5b8def)
![Tailwind](https://img.shields.io/badge/Tailwind-4-0b0f1a?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=1c1f26&color=5b8def)
![SQLite](https://img.shields.io/badge/SQLite-3-0b0f1a?style=flat-square&logo=sqlite&logoColor=white&labelColor=1c1f26&color=5b8def)
![XGBoost](https://img.shields.io/badge/XGBoost-3.1-0b0f1a?style=flat-square&labelColor=1c1f26&color=5b8def)
![SHAP](https://img.shields.io/badge/TreeSHAP-explainable-0b0f1a?style=flat-square&labelColor=1c1f26&color=5b8def)

<br>

<table>
<tr>
<td align="center"><a href="#s01"><b>01</b><br>Overview</a></td>
<td align="center"><a href="#s02"><b>02</b><br>Problem</a></td>
<td align="center"><a href="#s03"><b>03</b><br>Solution</a></td>
<td align="center"><a href="#s04"><b>04</b><br>Journey</a></td>
<td align="center"><a href="#s05"><b>05</b><br>Data</a></td>
<td align="center"><a href="#s06"><b>06</b><br>ML engine</a></td>
</tr>
<tr>
<td align="center"><a href="#s07"><b>07</b><br>Under the hood</a></td>
<td align="center"><a href="#s08"><b>08</b><br>Stack</a></td>
<td align="center"><a href="#s09"><b>09</b><br>Dashboard</a></td>
<td align="center"><a href="#s10"><b>10</b><br>API</a></td>
<td align="center"><a href="#s11"><b>11</b><br>Database</a></td>
<td align="center"><a href="#s12"><b>12</b><br>Results</a></td>
</tr>
<tr>
<td align="center"><a href="#s13"><b>13</b><br>Repo map</a></td>
<td align="center"><a href="#s14"><b>14</b><br>Run it</a></td>
<td align="center"><a href="#s15"><b>15</b><br>Roadmap</a></td>
<td align="center"><a href="#s16"><b>16</b><br>Why it matters</a></td>
<td align="center"><a href="#s17"><b>17</b><br>Team</a></td>
<td align="center"><a href="docs/VERIFICATION_REPORT.md"><b>&#10022;</b><br>Verification</a></td>
</tr>
</table>

</div>

<br>

> [!WARNING]
> **Scientific scope.** ASTRION predicts a **dataset-defined "hazardous" label**. The score is **not** an impact probability, collision probability, physical risk estimate, trajectory prediction, or an official NASA/ESA/CNEOS assessment. It is a research and decision-support prototype, not a planetary-defence system.

> [!NOTE]
> Each slide below has a **Details** drop-down with the full technical text, tables and code. The name ASTRION has no official expansion in the supplied materials, so none is claimed.

<a id="s01"></a><a id="1-overview"></a>

<div align="center">
<img src="docs/images/slides/01-overview.jpg" alt="Slide 01: Meet ASTRION" width="100%">
</div>

<details>
<summary><b>Full overview</b> &nbsp;&middot;&nbsp; <sub>Overview</sub></summary>

**ASTRION** is a leakage-aware, explainable machine-learning research system for classifying Near-Earth Object (NEO) catalogue records as *hazardous* or *non-hazardous* using physical and orbital attributes. It combines:

- an **offline research pipeline** that audits a NEO dataset, builds five feature configurations (A–E), compares four classifier families under asteroid-aware validation, and records leakage, ablation and calibration experiments;
- a **FastAPI + SQLite serving layer** that runs one fixed, calibrated model — a 12-member XGBoost bootstrap ensemble with Platt scaling — and returns the class, calibrated score, entropy, ensemble disagreement and a TreeSHAP explanation;
- a **React 19 + TypeScript dashboard** that exposes asteroid search, details, classification, explanations, uncertainty readouts, orbital parameters and a provenance-aware historical evaluation view.

> The name ASTRION has no official expansion in the supplied project materials, so none is claimed here.

**Who it is for.** Researchers, students, reviewers and developers who want to study how ML models behave on NEO hazard labelling — in particular how repeated observations, label-definition features and probability calibration affect reported performance.

**What makes it different from an asteroid-information website.** ASTRION's contribution is methodological, not catalogue display:

| Typical asteroid website | ASTRION |
|---|---|
| Shows catalogue values | Studies *how well a model can reproduce a hazard label* and *why reported scores can be misleading* |
| One number, no provenance | Calibrated score + entropy + 12-member disagreement + stated threshold |
| Random train/test splits (if any) | Asteroid-group splits, a 10-seed random-vs-group leakage experiment, H/MOID/diameter ablations |
| Opaque predictions | Per-observation TreeSHAP contributions (member 00, raw log-odds) |
| Silent defaults for missing data | Missing features are **rejected** (`missing_features`), never imputed |

**Project status.** V1 (integrated API + frontend) and V1.1 (historical evaluation dashboard) are merged on `main`. The application runs **locally only**; there is no public deployment. See [Limitations](#15-limitations-and-future-scope).

</details>

<br>

<a id="s02"></a><a id="2-problem-statement"></a>

<div align="center">
<img src="docs/images/slides/02-problem.jpg" alt="Slide 02: The Problem" width="100%">
</div>

<details>
<summary><b>Full problem statement</b> &nbsp;&middot;&nbsp; <sub>Problem statement</sub></summary>

Near-Earth Object catalogues contain many records, each with physical and orbital measurements. A model can be trained to reproduce a catalogue hazard label, but whether its metrics mean anything depends on several things that are easy to get wrong:

- **Repeated observations.** In the audited dataset, 90,836 rows describe only 27,423 distinct asteroids. If rows are split at random, the same asteroid can appear in both training and test data, and the model can exploit object-specific similarity. Reported performance then overstates how well it would generalise to unseen asteroids.
- **Label-definition leakage.** The standard PHA screening criterion combines an orbit-distance condition (MOID ≤ 0.05 AU) and an absolute-magnitude condition (H ≤ 22). Feeding MOID or H to a classifier lets it re-derive the rule rather than learn independent signal. Estimated diameters are derived from H, so they can carry H information indirectly.
- **Multi-parameter interpretation.** Velocity, miss distance and several orbital elements must be read together; a single number hides how they interact.
- **Class imbalance.** Only ~9.7% of rows (~7.9% of asteroids) are hazardous, so raw accuracy is a poor yardstick.
- **Trustworthiness of scores.** Raw model scores are not calibrated probabilities, and a single model gives no sense of instability.
- **Explainability and presentation.** Results are only useful if users can see which inputs drove a prediction and what the output does *not* mean.

**Core problem statement.**

> *How can a Near-Earth Object hazard label be classified from physical and orbital data in a way that is evaluated at the asteroid level, controls for label-definition leakage, produces calibrated and explainable scores, and is presented transparently — without being mistaken for an impact-risk estimate?*

ASTRION does not replace, and makes no claim to match, the work of official planetary-defence agencies.

</details>

<br>

<a id="s03"></a><a id="3-the-astrion-solution"></a>

<div align="center">
<img src="docs/images/slides/03-solution.jpg" alt="Slide 03: The Solution" width="100%">
</div>

<details>
<summary><b>Component-by-component table</b> &nbsp;&middot;&nbsp; <sub>The ASTRION solution</sub></summary>

| # | Component | What it does | Where it lives |
|---|---|---|---|
| 1 | **Data acquisition & storage** | Loads `neo.csv` into SQLite; optional NASA/JPL SBDB orbital retrieval with identity checks | `backend/src/data_loader.py`, `database.py`, `api_integration.py` |
| 2 | **Profiling** | Row/ID counts, missingness, duplicates, label consistency per ID, constant columns | `backend/results/reports/dataset_profile.json` |
| 3 | **Cleaning & preprocessing** | Validates the binary target, removes constant columns, left-joins orbital data without changing row count | `backend/src/preprocessing.py` |
| 4 | **Feature engineering** | Five configurations A–E plus derived features | `backend/src/feature_engineering.py` |
| 5 | **Group-aware splitting** | `StratifiedGroupKFold` on asteroid ID so no asteroid straddles train/test | `backend/src/model_training.py` |
| 6 | **Model development** | Logistic Regression, Random Forest, XGBoost, LightGBM with grouped CV, imbalance handling | `backend/src/model_training.py` |
| 7 | **Comparison & selection** | CV PR-AUC selects per-config models; matched-cohort A/D/E and diameter ablations | `backend/results/` |
| 8 | **Ensemble prediction** | 12 XGBoost group-bootstrap members, mean-aggregated per asteroid | `backend/models_calibrated/…` |
| 9 | **Calibration** | Platt scaling on the logit of the mean ensemble score | `platt_calibrator.joblib` |
| 10 | **Uncertainty** | Binary predictive entropy; 12-member standard deviation | `astrion_api/main.py` |
| 11 | **Explainability** | TreeSHAP for ensemble member 00 on one observation | `astrion_api/main.py` |
| 12 | **Backend API** | FastAPI, Pydantic validation, CORS, controlled errors | `backend/astrion_api/main.py` |
| 13 | **Frontend** | Nine-page React dashboard with typed, validated API client | `frontend/src/` |
| 14 | **Research reporting** | Provenance-hashed evaluation artifacts served via `/api/v1/evaluation/matched-cohort` | `backend/results/evaluation/matched_cohort/` |

Each stage hands a well-defined artifact to the next: CSV → SQLite rows → validated feature matrix → group-split train/test → trained models → saved predictions and metrics → selected serving artifacts → API responses → dashboard views.

</details>

<br>

<a id="s04"></a><a id="4-how-astrion-works-in-practice"></a>

<div align="center">
<img src="docs/images/slides/04-journey.jpg" alt="Slide 04: From Asteroid to Answer" width="100%">
</div>

<details>
<summary><b>The 13-step workflow in detail</b> &nbsp;&middot;&nbsp; <sub>How ASTRION works in practice</sub></summary>

<div align="center">
<img src="docs/images/astrion-live-classification-workflow.jpg" alt="Live classification workflow" width="360">
</div>

1. **Open the app.** The dashboard (`http://localhost:5173`) checks `/health`; it shows "connected" only when the database, the 12 models and the calibrator are all available.
2. **Search / select.** The user searches the backend catalogue (or a locally loaded CSV) and selects an asteroid.
3. **Retrieve.** The frontend fetches `GET /api/v1/asteroids/{id}` — the asteroid, all its stored observation rows and any stored orbital record.
4. **Validate.** `POST /api/v1/classifications` validates a positive integer ID and the supported `model_id`.
5. **Prepare features.** For every observation of that asteroid the API builds 8 features (velocity, miss distance, five orbital elements, `velocity_distance`). If the asteroid, any observation, or any orbital element is missing or non-finite, it returns **422 `missing_features`** — nothing is imputed.
6. **Run the ensemble.** Each of the 12 XGBoost members scores every observation.
7. **Aggregate.** Each member's observation scores are averaged to one asteroid score `q(m)`; the 12 member scores are averaged to a raw ensemble score `q̄`.
8. **Calibrate.** `q̄` is clipped to `[1e-6, 1−1e-6]`, converted to a logit, and passed through the saved Platt calibrator → `p_cal`.
9. **Uncertainty.** Binary entropy of `p_cal` (nats) and the sample standard deviation (ddof=1) of the 12 member scores are computed.
10. **Threshold.** `p_cal ≥ 0.5` → *Hazardous*, else *Non-Hazardous*. The 0.5 is a predefined constant, not tuned for any operational cost.
11. **Return.** The API responds with class, raw score, calibrated probability, threshold, entropy, ensemble disagreement, model metadata and a disclaimer.
12. **Display.** The Hazard Classification and Uncertainty pages render the result.
13. **Explore.** The user can request a TreeSHAP explanation for one stored observation, view stored orbital parameters, and open the historical research comparisons.

**What the output means.** A calibrated estimate of how likely the *dataset's hazardous label* is for this asteroid, given the 8 inputs, under the training distribution.

**What it does not mean.** It is not the probability that the asteroid will hit Earth; it does not use or forecast any trajectory; the entropy and spread values are not confidence intervals; and the SHAP values explain one ensemble member, not the calibrated ensemble.

</details>

<br>

<a id="s05"></a><a id="5-dataset-and-features"></a>

<div align="center">
<img src="docs/images/slides/05-data.jpg" alt="Slide 05: The Data" width="100%">
</div>

<details>
<summary><b>Dataset, field roles and feature configurations</b> &nbsp;&middot;&nbsp; <sub>Dataset and features</sub></summary>

### 5.1 Source dataset

Verified directly against the supplied `neo.csv` and the checked-in `dataset_profile.json`:

| Measure | Value |
|---|---:|
| Format | CSV, 10 columns |
| Observation rows | **90,836** |
| Unique asteroid IDs | **27,423** |
| IDs with more than one row | 15,902 (covering 79,315 rows) |
| Hazardous rows / non-hazardous rows | 8,840 (9.73%) / 81,996 (90.27%) |
| Unique hazardous asteroid IDs | 2,173 (7.92% of IDs) |
| Missing cells / exact duplicate rows | 0 / 0 |
| Label consistent within each asteroid ID | Yes |
| Constant columns (dropped) | `orbiting_body`, `sentry_object` |

> Row-level (9.73%) and asteroid-level (7.92%) prevalence use different denominators and are never mixed in the project's reporting.

**Original columns:** `id`, `name`, `est_diameter_min`, `est_diameter_max`, `relative_velocity` (km/h), `miss_distance` (km), `orbiting_body`, `sentry_object`, `absolute_magnitude` (H), `hazardous` (target).

*Dataset origin:* the project describes it as the NASA Near-Earth Objects dataset; the exact upstream source, version and licence are **not stated in the repository** (see [`docs/VERIFICATION_REPORT.md`](docs/VERIFICATION_REPORT.md)). The raw CSV is **not** committed to Git.

### 5.2 Orbital and close-approach data

Orbital elements are obtained from the NASA/JPL Small-Body Database (SBDB) by `backend/src/api_integration.py` and stored in `orbital_parameters`. The research run recorded orbital data for **5,521** asteroids (`status: ok` 5,521, `mismatch` 11); this subset forms the *matched orbital cohort* of 36,326 observations used for later experiments. Missing orbital values remain `NULL`. Live CAD (close-approach) and ESA retrieval code exists but **was not executed** in the delivered research runtime.

### 5.3 Field roles

| Group | Fields | Role |
|---|---|---|
| Identification / reference only | `id`, `name`, close-approach date, reference body | Grouping key, display and retrieval — **never model inputs** |
| Observation / physical | `relative_velocity`, `miss_distance`, `est_diameter_min/max` | Model inputs in configs A, D, E (diameter excluded in `*_no_diameter`) |
| Orbital | `eccentricity`, `inclination`, `semi_major_axis`, `perihelion_distance`, `orbital_period` | Model inputs in configs D, E |
| Orbital (leakage-prone) | `moid`, `absolute_magnitude` (H) | Used only in deliberately leakage-prone configs B/C; **not** used by the live model |
| Stored, not modelled | `orbit_epoch`, `source`, `retrieved_at` | Provenance |

**Identifier check.** `id` is used as the grouping key and database identity. The live feature schema (`feature_schema.json`) contains exactly eight fields and no identifier.

### 5.4 Feature configurations

| Config | Features (as implemented) | Count | Intent / caveat |
|---|---|---:|---|
| **A** | diameter min, diameter max, relative velocity, miss distance | 4 | Physical-only baseline; diameter is H-derived |
| **B** | A + 5 orbital elements + MOID | 10 | **Leakage-prone** (MOID is part of the PHA rule) |
| **C** | B + absolute magnitude H | 11 | **Leakage-prone** (MOID + H) |
| **D** | A + 5 orbital elements (no H, no MOID) | 9 | Removes direct leakage; keeps diameter |
| **E** | D + derived features | 13 | Adds `mean_diameter`, `diameter_range`, `size_velocity`, `velocity_distance`; `diameter_ratio` is constant in this data and removed automatically |
| **D/E_no_diameter** | D/E without diameter and diameter-derived columns | – | Conservative ablation against the H→diameter pathway |

Feature counts match `n_features` in `backend/results/metrics/experiments.csv`.

**Derived features** (`feature_engineering.py`):

```text
mean_diameter     = (D_min + D_max) / 2
diameter_range    = D_max − D_min
diameter_ratio    = D_max / D_min            (constant here → dropped)
size_velocity     = mean_diameter³ × relative_velocity²
velocity_distance = relative_velocity / miss_distance
```

`size_velocity` resembles part of a kinetic-energy scaling but omits density and ½; it is a constructed feature, **not** a kinetic-energy calculation.

### 5.5 Live serving features (8)

`relative_velocity` · `miss_distance` · `eccentricity` · `inclination` · `semi_major_axis` · `perihelion_distance` · `orbital_period` · `velocity_distance`

No diameter, H or MOID value is fed to the live model.

</details>

<br>

<a id="s06"></a><a id="6-machine-learning-pipeline"></a>

<div align="center">
<img src="docs/images/slides/06-ml-engine.jpg" alt="Slide 06: The ML Engine" width="100%">
</div>

<details>
<summary><b>Methodology, formulas and calibration table</b> &nbsp;&middot;&nbsp; <sub>Machine-learning pipeline</sub></summary>

<div align="center">
<img src="docs/images/astrion-offline-training-pipeline.jpg" alt="Offline research and training pipeline" width="460">
</div>

### 6.1 Preprocessing

1. Load the CSV, verify required columns and the `.csv` type.
2. Profile rows, IDs, missing cells, duplicates, label counts, repeated IDs, per-ID label consistency, constant columns.
3. Normalise Boolean/string targets (`True/False/1/0`) to integers; **reject** missing, non-finite, fractional or non-binary targets.
4. Drop constant columns (not identity/target fields); drop exact duplicates if present (none in this snapshot).
5. Left-join orbital data by asteroid ID and assert the join neither multiplies nor removes rows.
6. For a chosen configuration: reject absent columns, convert ±∞ to missing, drop incomplete rows, remove constant predictors.
7. Write outputs outside the raw-data folder (the code refuses to overwrite it).

### 6.2 Feature engineering

See [§5.4](#54-feature-configurations). The configurations are intentionally graded from "baseline" through "leakage-prone" to "leakage-controlled" so that the effect of each feature group is measurable.

### 6.3 Group-aware splitting

Multiple rows belong to one asteroid. If a random row split places some rows in training and others in testing, the model is partly tested on objects it has already seen. ASTRION therefore splits **by asteroid ID** using `StratifiedGroupKFold` (shuffled, seed 42) so each asteroid lies wholly on one side while class balance is approximately preserved; the code asserts that train and test ID sets do not overlap.

**Measured effect** (10 matched seeds, Config A, `backend/results/reports/leakage_10_seeds.csv`, recomputed from the file):

| Metric | Mean (group split) | Mean (random split) | Mean gap (random − group) |
|---|---:|---:|---:|
| ROC-AUC | 0.9087 | 0.9229 | +0.0142 (SD 0.0042) |
| PR-AUC | 0.4894 | 0.5426 | +0.0533 (SD 0.0189) |

The random split scored higher in 10 of 10 seeds. This shows a repeatable optimistic bias; it is **not** a formal significance test (seeds reuse one dataset).

<div align="center">
<img src="backend/results/graphs/random_vs_group.png" alt="PR-AUC random vs group split" width="480">
</div>

### 6.4 Models compared

| Model | Implementation | Searched hyper-parameters |
|---|---|---|
| Logistic Regression | `StandardScaler` + `LogisticRegression` (`max_iter=3000`) | `C ∈ {0.01, 0.1, 1, 10}` |
| Random Forest | `RandomForestClassifier` | `n_estimators ∈ {150, 250}`, `max_depth ∈ {10, 16, None}`, `min_samples_leaf ∈ {1, 3, 5}` |
| XGBoost | `XGBClassifier` (hist) | `learning_rate ∈ {0.03, 0.05, 0.1}`, `max_depth ∈ {3, 5, 7}`, `n_estimators ∈ {200, 400}` |
| LightGBM | `LGBMClassifier` | `num_leaves ∈ {15, 31, 63}`, `learning_rate`, `reg_lambda ∈ {0, 1, 5}`, `n_estimators` |

All four were trained and compared (see `backend/results/metrics/experiments.csv`). Protocol: 80/20 stratified group outer split → `RandomizedSearchCV` with group-aware 3-fold CV on training data only, PR-AUC scoring → imbalance handling compared (none / class weights / SMOTE inside an imbalanced-learn pipeline) → model chosen by **CV PR-AUC**, not test score → threshold taken from training out-of-fold predictions (F1-maximising) → test set evaluated once.

### 6.5 Selected serving model: 12-member XGBoost bootstrap ensemble

- **Why an ensemble.** A single model gives no signal about instability. Twelve members trained on different group-bootstrap samples give a mean score and a disagreement measure.
- **Members.** `ensemble_member_00 … 11.joblib`, each an XGBoost pipeline for the `E_no_diameter` feature set.
- **Aggregation.** Each member scores every observation of the asteroid; per member, scores are averaged to `q(m)`; the ensemble score is `q̄ = mean_m q(m)`.

```text
q(m) = (1/n) · Σ_i s(m, i)            # member m, observation i
q̄    = (1/12) · Σ_m q(m)              # raw ensemble score
spread = std_{ddof=1}( q(1) … q(12) )
```

> The *training script* for the 12-member ensemble is **not in this repository** — only the resulting artifacts, `feature_schema.json` and manifests are. See the verification report.

### 6.6 Probability calibration (Platt scaling)

Platt scaling fits a logistic sigmoid mapping from the model's score (as a logit) to a probability, so that scores align better with observed dataset-label frequencies. In serving, `q̄` is clipped to `[1e-6, 1−1e-6]`, converted to a logit, then passed to `platt_calibrator.joblib`.

The calibration experiment (`calibration_protocol_seed42.json`) used a nested, group-disjoint split (core-train 21,796 rows / 3,314 asteroids; calibration 7,265 / 1,104; test 7,265 / 1,103; zero asteroid overlap between partitions, as recorded in the protocol file), fitting calibrators on one mean score per asteroid.

| Variant (test, 1,103 asteroids) | PR-AUC | ROC-AUC | Brier ↓ | Log loss ↓ | ECE ↓ (10 quantile bins) |
|---|---:|---:|---:|---:|---:|
| Raw | 0.3890 | 0.7917 | 0.1668 | 0.4798 | 0.2067 |
| **Platt** | 0.3890 | 0.7917 | **0.0981** | **0.3199** | **0.0198** |
| Isotonic | 0.3234 | 0.7850 | 0.1006 | 0.3831 | 0.0301 |
| Prevalence-only baseline | 0.1315 | 0.5000 | 0.1142 | 0.3892 | 0.0001 |

Platt scaling is monotonic, so ranking metrics are unchanged while Brier, log loss and ECE improve. Caveats: this was evaluated on **a single fixed partition**, the **same test set** compared the calibrators, and the experiment used a **single XGBoost model**, not the 12-member serving ensemble.

### 6.7 Uncertainty analysis

- **Predictive entropy** `H(p) = −p ln p − (1−p) ln(1−p)` in nats on the calibrated probability. Maximum is ln 2 ≈ 0.693 at `p = 0.5`; it measures how ambiguous the binary output is.
- **Ensemble spread** — sample standard deviation across the 12 member scores; a proxy for model instability.

Neither is a confidence interval or a complete uncertainty decomposition. The Uncertainty page shows these live values for the latest classification; its historical reliability / Brier panels are intentionally empty (see [Limitations](#15-limitations-and-future-scope)).

### 6.8 Explainable AI — TreeSHAP

`GET …/shap` loads **ensemble member 00**, runs `shap.TreeExplainer` on the chosen observation and returns, per feature, its value, SHAP contribution and direction, plus the base value, final raw margin and an additivity check (`base + ΣSHAP ≈ raw margin`).

- Scale: **raw margin / log-odds of member 00**, not the calibrated ensemble probability.
- Positive SHAP raises the member's margin relative to the base value; negative lowers it.
- SHAP attributes model output to inputs; it does **not** establish physical causation.
- Some static SHAP charts in the frontend are labelled research illustrations, not live API output.

### 6.9 Decision threshold

`calibrated_probability ≥ 0.5 → "Hazardous"`, otherwise `"Non-Hazardous"`. Confirmed in `astrion_api/main.py` (`threshold = 0.5`) and `feature_schema.json`. It is a predefined constant; the false-negative / false-positive costs needed to justify an operational threshold have not been defined.

</details>

<br>

<a id="s07"></a><a id="7-astrion-system-architecture"></a>

<div align="center">
<img src="docs/images/slides/07-architecture.jpg" alt="Slide 07: Under the Hood" width="100%">
</div>

<div align="center">
<img src="docs/images/astrion-system-architecture.png" alt="ASTRION system architecture overview" width="100%">
</div>

<details>
<summary><b>Layer-by-layer architecture</b> &nbsp;&middot;&nbsp; <sub>ASTRION system architecture</sub></summary>

The detailed layered view:

<div align="center">
<img src="docs/images/astrion-layered-architecture.jpg" alt="ASTRION layered architecture" width="520">
</div>

### Layer 1 — Offline research & training pipeline

`neo.csv` → data loading & profiling → preprocessing, cleaning & validation → feature configurations A–E → asteroid group-based train/test splitting & grouped CV → training of Logistic Regression, Random Forest, XGBoost, LightGBM → model comparison → **leakage analysis & feature ablation**, **calibration experiments**, **SHAP** → evaluation and research artifacts (CSV/JSON, SHA-256 manifests) → the selected serving model (12 XGBoost members).
This layer runs offline (notebooks in `backend/notebooks/`, code in `backend/src/` and `backend/scripts/`). It produces artifacts; it is not called at request time.

### Layer 2 — Application / backend layer

| Component | Implementation (verified in code) |
|---|---|
| Frontend | React 19 + TypeScript, Vite 6, Tailwind CSS 4 (`frontend/`) |
| Frontend services | `src/services/backendApi.ts` (typed client, timeouts, response validation), `datasetService.ts` (local CSV parsing with provenance) |
| Server | Uvicorn serving `astrion_api.main:app` (FastAPI) |
| Validation | Pydantic (`PositiveInt`, request model), strict missing-feature handling |
| CORS & errors | `CORSMiddleware` (GET/POST, `Content-Type` only, no credentials); structured `HTTPException` details |
| Application logic | Asteroid retrieval, feature preparation, classification (`_asteroid_features`, `classify`) |
| Endpoints | health, dataset stats, active model, asteroid, orbit, classification, SHAP, **historical evaluation** |

### Layer 3 — Data & machine-learning layer

| Component | Detail |
|---|---|
| SQLite database | `backend/database/astrion.db` (7 tables; **not in Git**) |
| Ensemble | 12 XGBoost bootstrap members under `backend/models_calibrated/E_no_diameter/xgb_bootstrap_ensemble/` |
| Aggregation | Mean per asteroid across observations, then across members |
| Uncertainty | Entropy + ensemble standard deviation |
| Calibration | Platt scaling (`platt_calibrator.joblib`) |
| Threshold | Fixed 0.5 |
| Explainability | TreeSHAP on member 00 |
| Evaluation artifacts | `backend/results/evaluation/matched_cohort/*` (served by the evaluation endpoint) |

### Information flow

```text
Browser (React) ──HTTP/JSON──▶ Uvicorn + FastAPI ──SQL──▶ SQLite (observations, orbits)
                                      │
                                      ├──▶ 12 XGBoost members ─▶ mean ─▶ Platt ─▶ 0.5 threshold
                                      │            └──▶ entropy + member spread
                                      ├──▶ TreeSHAP (member 00)
                                      └──▶ validated dashboard_data.json (historical evaluation)

Offline pipeline ──(artifacts: joblib, JSON, CSV, SHA-256)──▶ serving layer
```

> **Reading the diagrams.** The offline pipeline diagram and the poster summarise model comparison slightly differently (the poster lists Logistic Regression, Random Forest and the XGBoost ensemble; the layered diagram also lists LightGBM, which *was* trained and compared). The code and results files are the authority. See the verification report.

</details>

<br>

<a id="s08"></a><a id="8-technology-stack"></a>

<div align="center">
<img src="docs/images/slides/08-stack.jpg" alt="Slide 08: Tech Stack" width="100%">
</div>

<details>
<summary><b>Full technology table</b> &nbsp;&middot;&nbsp; <sub>Technology stack</sub></summary>

Versions are taken from `backend/requirements-integration.txt` (serving runtime) and `frontend/package.json`.

| Area | Technology | Role in ASTRION |
|---|---|---|
| **Language** | Python 3.12.x (tested 3.12.10) | Pipeline, database layer, training, API, tests |
| | TypeScript 5.8 | Typed frontend and API contracts |
| **Frontend** | React 19 | UI components and state |
| | Vite 6 | Dev server and production build |
| | Tailwind CSS 4 (`@tailwindcss/vite`) | Styling |
| | lucide-react | Icons |
| | Vitest, Testing Library, jsdom | Frontend tests |
| **Backend / API** | FastAPI 0.128.2 | REST API |
| | Uvicorn 0.48.0 | ASGI server |
| | Pydantic 2.13.5 | Request validation |
| **Database** | SQLite (`sqlite3`) | Catalogue, observations, orbits, prediction history |
| **Machine learning** | XGBoost 3.1.3 | Live ensemble; also compared |
| | scikit-learn 1.8.0 | Models, metrics, group splits, Platt calibrator |
| | LightGBM, Random Forest, Logistic Regression | Compared during research (legacy `requirements.txt`) |
| | imbalanced-learn 0.14.1 | SMOTE / pipelines |
| **Data processing** | NumPy 2.3.5, pandas 2.2.3, joblib 1.5.3 | Arrays, tables, artifact loading |
| **Explainability** | SHAP 0.50.0 (TreeSHAP) | Local feature contributions |
| **External data** | `requests`; NASA/JPL SBDB and CAD endpoints | Orbital data retrieval (CAD not executed in delivered run) |
| **Research tooling** | Jupyter notebooks, pytest, matplotlib, seaborn | Experiments and tests (legacy `requirements.txt`) |
| **Interchange** | JSON, CSV | Artifacts, API payloads, saved predictions |

> `backend/requirements.txt` is the **legacy research/training** dependency set (different pins; it still lists `streamlit`). Use **`requirements-integration.txt`** to run the API.

</details>

<br>

<a id="s09"></a><a id="9-application-features"></a>

<div align="center">
<img src="docs/images/slides/09-dashboard.jpg" alt="Slide 09: The Dashboard" width="100%">
</div>

<details>
<summary><b>Page-by-page behaviour</b> &nbsp;&middot;&nbsp; <sub>Application features</sub></summary>

Nine pages in a hash-routed React app (`#overview`, `#search`, …):

| Page | What it does | Data source |
|---|---|---|
| 1. Overview | Research summary, dataset overview, backend connectivity | Backend + local metadata |
| 2. Asteroid Search | Search local CSV and/or backend catalogue; select an object | Local CSV / `GET /asteroids/{id}` |
| 3. Asteroid Information | Selected asteroid, its stored observations and orbital attributes | Backend |
| 4. Hazard Classification | Submit to the fixed live model; class, calibrated score, threshold, disclaimer | `POST /classifications` |
| 5. Explainable AI (SHAP) | TreeSHAP contributions for one observation (member 00); static illustrations are labelled | `GET …/shap` |
| 6. Model Performance | Historical matched-cohort comparison: A/D/E × 4 models, ROC/PR curves, confusion matrices, rank-only ablations, provenance hashes | `GET /evaluation/matched-cohort` |
| 7. Orbital Parameters | Stored orbital values and source metadata (**not** a trajectory simulator) | `GET …/orbit` |
| 8. Uncertainty Analysis | Live entropy, ensemble spread, threshold for the latest classification | Latest classification |
| 9. Sources & About | Provenance, scope, disclaimer, team | Local metadata |

Behaviour worth knowing:

- Local CSV `sourceRowIndex` (1-based CSV row) and backend `record_id` (SQLite key) are different identifiers and are never substituted for one another.
- Config B and C appear as *unavailable* in the performance view because no verified matched-cohort prediction files exist for them.
- The Uncertainty page's historical reliability / Brier panels contain **no** evaluation results yet.
- Pages are **not** all "live": historical results are saved research artifacts and are shown separately from live model metadata.

> **Screenshots.** None are bundled yet. See the list of required screenshots in [`docs/VERIFICATION_REPORT.md`](docs/VERIFICATION_REPORT.md#5-screenshots-and-diagrams-still-needed); drop them in `docs/images/` and reference them here.

</details>

<br>

<a id="s10"></a><a id="10-api-documentation"></a>

<div align="center">
<img src="docs/images/slides/10-api.jpg" alt="Slide 10: API Reference" width="100%">
</div>

<details>
<summary><b>Endpoint-by-endpoint reference</b> &nbsp;&middot;&nbsp; <sub>API documentation</sub></summary>

Source of truth: `backend/astrion_api/main.py` (FastAPI title *ASTRION Research API*, version `0.1.0`). Base URL (local): `http://127.0.0.1:8001`. Interactive docs: `/docs`. There is **no** `GET /` route (it returns 404 by design). All asteroid-level routes use `PositiveInt` IDs; invalid values yield FastAPI's 422 validation error.

> Example values below are **illustrative placeholders** showing the response *shape*; they are not recorded outputs.

### Summary

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Service, model, calibrator and DB status |
| GET | `/api/v1/dataset/stats` | SQLite counts |
| GET | `/api/v1/models/active` | Live model identity and features |
| GET | `/api/v1/asteroids/{asteroid_id}` | Asteroid, observations, nullable orbit |
| GET | `/api/v1/asteroids/{asteroid_id}/orbit` | Stored orbital parameters |
| POST | `/api/v1/classifications` | Run the calibrated ensemble |
| GET | `/api/v1/asteroids/{asteroid_id}/observations/{source_row_index}/shap` | TreeSHAP for member 00 |
| GET | `/api/v1/evaluation/matched-cohort` | Validated historical evaluation JSON |

<details>
<summary><b><code>GET /health</code></b></summary>

```json
{ "status": "ok", "service": "ASTRION Research API",
  "model_id": "E_no_diameter_xgb_bootstrap12",
  "model_loaded": true, "calibrator_loaded": true, "database_available": true }
```

</details>

<details>
<summary><b><code>GET /api/v1/dataset/stats</code></b></summary>

```json
{ "status": "ok",
  "stats": { "n_observations": 0, "n_asteroids": 0, "n_hazardous_asteroids": 0,
             "n_orbital_records": 0, "n_close_approach_records": 0 },
  "disclaimer": "…" }
```

</details>

<details>
<summary><b><code>GET /api/v1/models/active</code></b></summary>

Returns `model_id`, `model_name`, `model_version`, `feature_configuration`, `features` (8), `ensemble_members` (12), `calibration`, `test_evaluation`, `disclaimer`.
> `test_evaluation` currently returns `[]` because the route looks for `results/reports/calibration_protocol_seed42.json`, which lives under `results/evaluation/matched_cohort/` (see verification report).

</details>

<details>
<summary><b><code>GET /api/v1/asteroids/&#123;asteroid_id&#125;</code></b></summary>

```json
{ "status": "ok", "asteroid_id": 0, "name": "…",
  "observations": [ { "record_id": 0, "relative_velocity": 0.0, "miss_distance": 0.0, "hazardous_label": 0 } ],
  "n_observations": 1,
  "orbital": null,
  "units": { "relative_velocity": "km/h", "miss_distance": "km", "semi_major_axis": "AU",
             "perihelion_distance": "AU", "orbital_period": "days" },
  "disclaimer": "…" }
```
`orbital`, when present, has `moid, eccentricity, inclination, semi_major_axis, perihelion_distance, orbital_period, orbit_epoch, source, retrieved_at`.
**Errors:** `404 {status:"not_found"}`.

</details>

<details>
<summary><b><code>GET /api/v1/asteroids/&#123;asteroid_id&#125;/orbit</code></b></summary>

`{ "status":"ok", "asteroid_id":…, "orbital":{…}, "units":{moid, semi_major_axis, perihelion_distance: "AU"; orbital_period: "days"; inclination: "degrees"}, "disclaimer":"…" }`
**Errors:** `404 {status:"not_available"}`. No propagation is performed.

</details>

<details>
<summary><b><code>POST /api/v1/classifications</code></b></summary>

Request:

```json
{ "asteroid_id": 2000433, "model_id": "E_no_diameter_xgb_bootstrap12" }
```

`model_id` is optional (defaults to the value shown); any other value is rejected.

Response fields (shape):

```json
{ "status": "ok", "asteroid_id": 0, "name": "…", "n_observations": 0, "dataset_label": 0,
  "orbit_epoch": "…", "orbit_source": "…", "orbit_retrieved_at": "…",
  "predicted_class": "Hazardous | Non-Hazardous",
  "model_name": "XGBoost bootstrap ensemble", "model_version": "12-member group-bootstrap v1",
  "model_id": "E_no_diameter_xgb_bootstrap12", "feature_configuration": "E_no_diameter",
  "target_definition": "Original CSV hazardous label; not observed impact risk",
  "raw_score": 0.0, "calibrated_probability": 0.0,
  "classification_threshold": 0.5, "threshold_policy": "…",
  "predictive_entropy_nats": 0.0, "ensemble_disagreement_std": 0.0,
  "ensemble_members": 12, "feature_names": ["…8 names…"],
  "velocity_unit_expected_by_model": "km/h", "computation_ms": 0.0, "disclaimer": "…" }
```

**Errors**

| Status | `detail.status` | Cause |
|---|---|---|
| 404 | `not_found` / `not_available` | Unknown asteroid / no observations |
| 422 | `unsupported_model` | `model_id` ≠ `E_no_diameter_xgb_bootstrap12` (returns `supported_model_id`) |
| 422 | `missing_features` | No orbital record, a missing orbital element (lists `missing_features`), invalid velocity/miss distance (miss distance ≤ 0), or non-finite matrix. **No imputation.** |
| 422 | (FastAPI validation) | Non-positive or non-integer `asteroid_id` |
| 500 | `schema_error` | Feature schema mismatch |

</details>

<details>
<summary><b><code>GET /api/v1/asteroids/&#123;asteroid_id&#125;/observations/&#123;source_row_index&#125;/shap</code></b></summary>

> **Naming caveat:** the last path segment is called `source_row_index` but is matched against the SQLite **`record_id`** of one of that asteroid's observations (not the CSV row index). Use the `record_id` returned by the asteroid-details route.

Response (shape): the classification metadata fields plus
`model_id: "E_no_diameter_xgb_bootstrap12:member_00"`, `explainer_method: "TreeSHAP"`, `output_scale`, `base_value`, `final_output_raw_margin`, `shap_additivity_abs_error`, `contributions: [{feature, feature_value, shap_value, direction}]` (sorted by |SHAP|) and `interpretation_caution`.

**Errors:** `404 not_found` (the `record_id` is not one of the asteroid's records; the message wording still says "source CSV row"), `422 missing_features` (as above), `503` if `shap` is not installed.

</details>

<details>
<summary><b><code>GET /api/v1/evaluation/matched-cohort</code></b></summary>

Serves `backend/results/evaluation/matched_cohort/dashboard_data.json` (~10 MB on disk; the project dossier recorded ~6.3 MB for an earlier response) **after structural and provenance validation** (12 standard results, 8 rank-only ablations, calibration block, SHA-256 hashes, fixed cohort counts).
**Errors:** `503` — "Matched-cohort evaluation artifacts are unavailable or invalid" (file missing, bad JSON, or failed validation).

</details>

</details>

<br>

<a id="s11"></a><a id="11-database-design"></a>

<div align="center">
<img src="docs/images/slides/11-database.jpg" alt="Slide 11: Database" width="100%">
</div>

<details>
<summary><b>Table schemas and design notes</b> &nbsp;&middot;&nbsp; <sub>Database design</sub></summary>

SQLite file `backend/database/astrion.db`, created by `backend/src/database.py`. **It is excluded from Git** (see [§14](#14-installation-and-execution)). Seven tables:

| Table | Purpose | Key columns |
|---|---|---|
| `asteroids` | Parent table — one row per asteroid (needed because IDs repeat in the source rows) | `asteroid_id` (PK), `asteroid_name` |
| `asteroid_records` | One row per source observation | `record_id` (PK, autoincrement), `asteroid_id` (FK), `diameter_min/max`, `relative_velocity`, `miss_distance`, `absolute_magnitude`, `hazardous_label`; `UNIQUE(asteroid_id, relative_velocity, miss_distance)`; index `idx_rec_ast` |
| `orbital_parameters` | At most one orbit record per asteroid | `asteroid_id` (PK/FK), `moid`, `eccentricity`, `inclination`, `semi_major_axis`, `perihelion_distance`, `orbital_period`, `orbit_epoch`, `source`, `retrieved_at` |
| `close_approach_records` | Time-specific approaches | `id` (PK), `asteroid_id` (FK), `approach_date`, `miss_distance`, `relative_velocity`, `reference_body`, `source`; `UNIQUE(asteroid_id, approach_date)` |
| `model_metadata` | Registered model info | `model_id` (PK), `model_name`, `model_version`, `feature_configuration`, `training_date`, `artifact_path`, `evaluation_method` |
| `prediction_records` | Prediction history | `prediction_id` (PK), `asteroid_id`, `model_id` (FK), `predicted_class`, `predicted_probability`, `prediction_timestamp` |
| `api_log` | Latest retrieval status per API/asteroid (resumable batches) | `(api, asteroid_id)` PK, `status`, `retrieved_at` |

```text
asteroids 1 ──< asteroid_records
asteroids 1 ──  0..1 orbital_parameters
asteroids 1 ──< close_approach_records
model_metadata 1 ──< prediction_records
```

Integrity choices: `PRAGMA foreign_keys=ON`; parameterised SQL; `INSERT OR IGNORE` + unique constraints (loading twice leaves 90,836 observations); missing orbital values stay `NULL`.

**Retrieval.** The API opens a connection per request and reads observations by `asteroid_id` ordered by `record_id`, joined in code with the single orbital row. **Results storage.** `prediction_records` exists for history in the research code path (`prediction.py`); the FastAPI classification route in `main.py` does **not** write to it. Historical research metrics are stored as files under `backend/results/`, not in SQLite.

</details>

<br>

<a id="s12"></a><a id="12-model-evaluation-and-research-validation"></a>

<div align="center">
<img src="docs/images/slides/12-results.jpg" alt="Slide 12: Results and Validation" width="100%">
</div>

<details>
<summary><b>All result tables and caveats</b> &nbsp;&middot;&nbsp; <sub>Model evaluation and research validation</sub></summary>

Three result families exist; they use **different cohorts** and must not be mixed or presented as the live model's score.

### 12.1 Earlier full-dataset, Config A, group split

73,063 training / 17,773 test rows (1,567 positive). From `backend/results/metrics/experiments.csv` (class-weighted rows):

| Model | CV PR-AUC | Test PR-AUC | Test ROC-AUC | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 0.2771 | 0.2496 | 0.8477 | 0.2541 | 0.7875 | 0.3842 |
| Random Forest | 0.4883 | 0.4697 | 0.9080 | 0.2927 | 0.9585 | 0.4484 |
| XGBoost | 0.5017 | 0.4794 | 0.9097 | 0.2949 | 0.9247 | 0.4472 |
| LightGBM | 0.4975 | 0.4831 | 0.9105 | 0.2932 | 0.9655 | 0.4498 |

Precision of ~0.29 reflects a large false-alarm burden at the stored threshold.

### 12.2 Leakage across feature configurations (XGBoost, group split, 28,979 train / 7,347 test)

| Config | Test PR-AUC | Reading |
|---|---:|---|
| A (full data, see 12.1) | 0.479 | Baseline |
| **B** (orbital + MOID) | 0.998 | **Leakage — rule reproduced** |
| **C** (orbital + MOID + H) | 0.998 | **Leakage — rule reproduced** |
| D (orbital, no H/MOID) | 0.689 | Leakage-controlled |
| E (D + derived) | 0.682 | Leakage-controlled (still contains diameter) |

(B/C/D/E values from `experiments.csv`; they are not a separately reproduced run.) The checked-in `backend/results/graphs/leakage_analysis.png` is **not embedded** here because its colour coding contradicts this reading — see the verification report.

### 12.3 Matched orbital cohort (36,326 rows / 5,521 asteroids; test 7,265 rows / 1,103 asteroids)

Values from the checked-in `dashboard_data.json` (row-level metrics recomputed from saved predictions by the project):

| Config | Logistic Reg. (AP / AUC) | Random Forest | XGBoost | LightGBM |
|---|---|---|---|---|
| A | 0.2999 / 0.8346 | 0.4864 / 0.8859 | 0.4910 / 0.8901 | 0.4940 / 0.8894 |
| D | 0.3095 / 0.8228 | 0.6817 / 0.9332 | 0.6924 / 0.9298 | 0.7130 / 0.9377 |
| E | 0.3132 / 0.8272 | 0.6763 / 0.9316 | 0.6872 / 0.9301 | 0.7242 / 0.9405 |

*AP = average precision (PR-AUC).* The positive rate in this test set is 12.42% of rows (13.15% of asteroids).

**Diameter-excluded ablations (rank-only)**

| Ablation | Logistic Reg. (AP / AUC) | Random Forest | XGBoost | LightGBM |
|---|---|---|---|---|
| D_no_diameter | 0.2692 / 0.7224 | 0.3041 / 0.7635 | 0.2940 / 0.7521 | 0.3201 / 0.7641 |
| E_no_diameter | 0.2704 / 0.7268 | 0.3014 / 0.7698 | 0.2981 / 0.7508 | 0.3231 / 0.7715 |

Removing diameter drops ranking performance sharply (e.g. XGBoost D: AP 0.692 → 0.294), which indicates that much of the D/E signal flows through the H-derived diameter. These ablations are deliberately shown **without** thresholds or confusion matrices because no approved threshold evidence exists for them.

### 12.4 Metrics used

Accuracy, balanced accuracy, precision, recall, F1, ROC-AUC, PR-AUC / average precision, confusion-matrix counts, Brier score, log loss and ECE (10 quantile bins) are calculated in the checked-in artifacts. Thresholds for standard A/D/E results come from training out-of-fold predictions, not from the test set.

### 12.5 What has *not* been validated

- The **exact 12-member serving ensemble** has no held-out evaluation of its own; the historical tables above must not be quoted as its performance.
- No external or temporal validation against independent sources (CNEOS/ESA); CAD/ESA retrieval was not executed.
- Complete train-asteroid-ID manifests are not delivered, so full train/test disjointness cannot be independently reconstructed from the manifests (the protocol file does record zero overlap).
- Calibration was assessed on one fixed partition, with a single XGBoost model.

</details>

<br>

<a id="s13"></a><a id="13-repository-structure"></a>

<div align="center">
<img src="docs/images/slides/13-repo-map.jpg" alt="Slide 13: Repo Map" width="100%">
</div>

<details>
<summary><b>Directory tree</b> &nbsp;&middot;&nbsp; <sub>Repository structure</sub></summary>

```text
ASTRION/
├── README.md                          # this file
├── docs/
│   ├── images/                        # diagrams + slides/ (README slide images)
│   ├── slides/build_slides.py         # regenerates the slide images (Playwright)
│   └── VERIFICATION_REPORT.md         # unverified items, discrepancies, screenshots needed
├── backend/
│   ├── README.md                      # backend/research-stage notes
│   ├── astrion_api/main.py            # FastAPI application (serving contract)
│   ├── src/                           # config, data_loader, preprocessing, feature_engineering,
│   │                                  # database, model_training, prediction, api_integration
│   ├── scripts/                       # build_evaluation_dashboard.py, smoke_test_models.py
│   ├── notebooks/                     # ASTRION_00 … 07 research notebooks
│   ├── models/                        # legacy Config A models (joblib + JSON) for 4 algorithms
│   ├── models_calibrated/E_no_diameter/xgb_bootstrap_ensemble/
│   │                                  # 12 members, feature_schema.json, platt_calibrator.joblib
│   ├── results/
│   │   ├── metrics/experiments.csv    # all training experiments
│   │   ├── reports/                   # profile, cleaning, leakage (10 seeds), package versions, test log
│   │   ├── graphs/                    # leakage / random-vs-group plots
│   │   └── evaluation/matched_cohort/ # predictions, metrics, split manifests, hashes, dashboard_data.json
│   ├── tests/                         # test_backend, test_evaluation_artifacts, test_evaluation_endpoint
│   ├── database/README.md             # expected runtime DB (astrion.db itself is NOT in Git)
│   ├── docs/backend.md                # backend technical documentation
│   ├── requirements-integration.txt   # serving runtime (use this)
│   └── requirements.txt               # legacy research/training stack
└── frontend/
    ├── package.json, vite.config.ts, tsconfig.json
    ├── API_CONTRACT.md, ARCHITECTURE.md, DESIGN.md, README.md
    ├── src/
    │   ├── App.tsx, main.tsx
    │   ├── pages/                     # nine application pages
    │   ├── components/                # Sidebar, DatasetLoaderBanner, ResearchCard, …
    │   ├── services/                  # backendApi.ts, datasetService.ts (+ tests)
    │   ├── types/astrion.ts           # wire types (record_id vs sourceRowIndex)
    │   └── data/researchMetadata.ts   # reference values, team metadata
    ├── landing-sequence.html, public/ # animated landing page and frame assets
    └── index.html
```

Not in Git by design: `backend/database/astrion.db`, `backend/data/raw/neo.csv`.

</details>

<br>

<a id="s14"></a><a id="14-installation-and-execution"></a>

<div align="center">
<img src="docs/images/slides/14-run.jpg" alt="Slide 14: Run It Locally" width="100%">
</div>

<details open>
<summary><b>Step-by-step setup commands</b> &nbsp;&middot;&nbsp; <sub>Installation and execution</sub></summary>

### Prerequisites

- Python **3.12.x** (3.12.10 was used for verification), Node.js with npm, Git.
- A populated `backend/database/astrion.db` (see below) — **the API will not start without it.**

### 1. Clone

```bash
git clone https://github.com/Shriniwas-27/ASTRION.git
cd ASTRION
```

### 2. Provide the runtime database (required)

`astrion.db` and the raw `neo.csv` are intentionally excluded from Git, and the repository does **not** provide a download URL or a complete database-build workflow. Obtain the populated database from the ASTRION research delivery bundle and place it at:

```text
backend/database/astrion.db
```

Do not substitute an empty database. Verified serving artifacts are already in `backend/models_calibrated/E_no_diameter/xgb_bootstrap_ensemble/` (12 `ensemble_member_*.joblib`, `feature_schema.json`, `platt_calibrator.joblib`).

### 3. Backend (Windows PowerShell — the verified path)

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-integration.txt
$env:ASTRION_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
python -m uvicorn astrion_api.main:app --host 127.0.0.1 --port 8001
```

macOS/Linux equivalent *(same commands adapted; not recorded as tested in the project)*:

```bash
cd backend && python3.12 -m venv .venv && source .venv/bin/activate
python -m pip install -r requirements-integration.txt
export ASTRION_CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
python -m uvicorn astrion_api.main:app --host 127.0.0.1 --port 8001
```

`ASTRION_HOME` is optional; by default paths resolve relative to `backend/`. Check the API at `http://127.0.0.1:8001/health` (expect `status: ok`, `model_loaded: true`, `calibrator_loaded: true`, `database_available: true`) and `http://127.0.0.1:8001/docs`.

### 4. Frontend (second terminal)

```powershell
Set-Location .\frontend
npm ci
$env:VITE_ASTRION_API_BASE = "http://127.0.0.1:8001"
npm run dev -- --host 127.0.0.1 --port 5173
```

(bash: `export VITE_ASTRION_API_BASE=http://127.0.0.1:8001`.) Open **http://localhost:5173/**.

### 5. Tests and build

```powershell
# frontend
npm test
npm run build
# backend (pytest/httpx are NOT in requirements-integration.txt; install them first)
python -m pip install pytest httpx
python -m pytest tests -q
python scripts/smoke_test_models.py
```

> The project's recorded evidence: frontend 65 tests passed and a production build succeeded; a saved legacy backend run shows 19 passed, 1 skipped. The complete current backend suite has not been recorded as run. There is no CI workflow.

> **Security.** The API binds to loopback and has no authentication, rate limiting or monitoring. Do not expose it publicly without hardening. Never commit `.env.local`, databases or credentials.

> **Tip.** Pick an asteroid that has a stored orbital record; otherwise classification correctly returns `missing_features`.

</details>

<br>

<a id="s15"></a><a id="15-limitations-and-future-scope"></a>

<div align="center">
<img src="docs/images/slides/15-roadmap.jpg" alt="Slide 15: Limits and Roadmap" width="100%">
</div>

<details>
<summary><b>Full limitations table</b> &nbsp;&middot;&nbsp; <sub>Limitations and future scope</sub></summary>

| | |
|---|---|
| **Current capabilities** | Dataset audit; five feature configurations; four-model group-aware comparison; leakage/ablation/calibration experiments; local FastAPI + SQLite serving of a fixed calibrated 12-member ensemble; TreeSHAP for member 00; nine-page React dashboard; provenance-validated historical evaluation view |
| **Known limitations** | Dataset-label target, not physical risk · orbital coverage incomplete (matched cohort = 5,521 of 27,423 asteroids) · live model requires all 8 features or returns `missing_features` · no direct evaluation of the exact serving ensemble · calibration validated on one partition · SHAP covers member 00 only · single fixed 0.5 threshold · DB and raw CSV not in Git, no reproducible DB-build workflow · training script for the 12-member ensemble absent from the repo · no CI, local-only |
| **Not implemented** | Impact/collision probability · trajectory or orbit propagation · live CAD ingestion · ESA validation · live selection of A/B/C/D models · full-ensemble SHAP · public deployment, authentication |
| **Pending / in progress** | Populate Uncertainty page historical panels from calibration artifacts · rename SHAP route parameter to `record_id` · fix `/models/active` evaluation path · full backend CI |
| **Future research** | Multi-seed/multi-fold outer validation with confidence intervals · evaluate the exact 12-member artifact on an untouched cohort · repeated calibration across cohorts · external temporal validation with CNEOS/ESA data · cost-based threshold analysis · expanded datasets and data integration · ensemble-level explainability |

</details>

<br>

<a id="s16"></a><a id="16-research-significance-and-responsible-use"></a>

<div align="center">
<img src="docs/images/slides/16-why-it-matters.jpg" alt="Slide 16: Why It Matters" width="100%">
</div>

<details>
<summary><b>Research significance</b> &nbsp;&middot;&nbsp; <sub>Research significance and responsible use</sub></summary>

ASTRION's value is in **showing how to evaluate and present a hazard-label classifier honestly**: asteroid-level splits instead of row splits, explicit treatment of H/MOID/diameter leakage, calibration with reported before/after metrics, uncertainty readouts, and provenance-hashed result artifacts. It supports structured asteroid-data analysis, interpretable predictions and more transparent model evaluation, and makes asteroid information more approachable for students and researchers.

It is **not** a certified planetary-defence tool. A "potentially hazardous" flag is a screening class meaning an object merits monitoring; it is not a statement that an object will impact Earth. Use ASTRION for study and method development only.

</details>

<br>

<a id="s17"></a><a id="17-team-and-acknowledgements"></a>

<div align="center">
<img src="docs/images/slides/17-team.jpg" alt="Slide 17: Team" width="100%">
</div>

<details>
<summary><b>Team and acknowledgements</b> &nbsp;&middot;&nbsp; <sub>Team and acknowledgements</sub></summary>

Taken from the project's own metadata (`frontend/src/data/researchMetadata.ts`); please confirm before publication.

| Contributor | Responsibility (as recorded) |
|---|---|
| Nirjala Sharma | Backend, database, NASA/JPL data integration and core ML implementation |
| Sejal Jadhav | Frontend and UI development |
| Shriniwas Ramesh Natekar | Dataset audit, leakage-aware evaluation, validation, calibration, uncertainty and explainability research |

**Project guide:** Mr. Sameer P. Jadhav.

Data and services referenced: NASA/JPL Small-Body Database (SBDB) and Close-Approach Data (CAD) APIs; NASA/JPL CNEOS PHA definitions.

*ASTRION — a research prototype for responsible, leakage-aware NEO hazard-label classification.*

</details>

<br>

<div align="center"><sub>ASTRION &mdash; a research prototype for responsible, leakage-aware NEO hazard-label classification.</sub></div>
