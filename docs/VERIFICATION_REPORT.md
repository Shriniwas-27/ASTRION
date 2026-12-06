# ASTRION README — Verification Report

Prepared 6 Dec 2026 from repository `main` at commit `0835541` (merge of PR #6), the supplied `neo.csv`, the Project Review Dossier, and the four supplied architecture diagrams. Where code and documents disagreed, the code and checked-in artifacts were treated as authoritative.

## 1. What was verified directly

| Claim | Verified against |
|---|---|
| 90,836 rows, 27,423 IDs, 8,840 hazardous rows, 0 missing, 0 duplicates, 15,902 repeated IDs | Supplied `neo.csv` (recomputed with pandas) and `dataset_profile.json` |
| 8 live features, no identifier, threshold 0.5, Platt on mean ensemble logit | `feature_schema.json`, `astrion_api/main.py` |
| 12 ensemble members + calibrator exist | `git ls-files` (members 00–11, `platt_calibrator.joblib`); API refuses to start unless exactly 12 are found |
| 8 API routes, request/response fields, error codes | `astrion_api/main.py` read in full |
| 7 database tables, columns, constraints | `CREATE TABLE` statements in `backend/src/database.py` |
| 10-seed leakage gaps (+0.0142 ROC-AUC, +0.0533 PR-AUC, 10/10 seeds) | Recomputed from `leakage_10_seeds.csv` |
| Calibration table (raw / Platt / isotonic / baseline) | `calibration_test_metrics_asteroid.csv`, `calibration_protocol_seed42.json` |
| 12 standard + 8 ablation matched-cohort metrics | `dashboard_data.json` |
| Config A and B–E experiment metrics, feature counts | `backend/results/metrics/experiments.csv` |
| Serving package versions; frontend dependency versions | `requirements-integration.txt`, `frontend/package.json` |
| Nine frontend pages | `Sidebar.tsx`, `frontend/ARCHITECTURE.md` |
| Team names and roles | `frontend/src/data/researchMetadata.ts` |

## 2. Information that could not be verified

1. **Dataset origin, version and licence.** Described as the "NASA Near-Earth Objects dataset" but no upstream URL, download date or licence is recorded.
2. **Training script for the 12-member bootstrap ensemble.** Only the resulting `.joblib` files, `feature_schema.json` and manifests are present; no code or notebook shows how members were bootstrapped (group-bootstrap is stated in API metadata and the dossier). Hyper-parameters of the live members are not recorded in the repo.
3. **Performance of the exact 12-member serving model.** No held-out evaluation of that artifact exists. Calibration metrics come from a single-XGBoost experiment.
4. **Full train/test asteroid disjointness** for the matched cohort is not reconstructible: split manifests list test IDs only. (The calibration protocol file records zero group overlap.)
5. **`astrion.db` contents.** The runtime database is not in Git, so orbital coverage and table row counts of the delivered DB could not be inspected. Only the research-time figure (5,521 asteroids with orbital data) is documented.
6. **Frontend and backend test results.** The "65 frontend tests passed" and "build passed" statements come from the dossier; they were not re-run here. The latest backend suite (29 test functions across three files) was not run; the only saved log is the older `test_log.txt` (19 passed, 1 skipped).
7. **macOS/Linux commands** in the README are adaptations of the PowerShell-verified commands.
8. **Whether the dashboard renders as documented** (screenshots absent; app not launched here because the database is unavailable).
9. **Official expansion of "ASTRION".** None supplied.
10. **Team roles.** See discrepancy D9.

## 3. Discrepancies found

| # | Where | Discrepancy | Handling in README |
|---|---|---|---|
| D1 | `GET /api/v1/models/active` | Reads `results/reports/calibration_protocol_seed42.json`, but the file is at `results/evaluation/matched_cohort/`. `test_evaluation` is therefore always `[]`. | Documented; listed as pending fix |
| D2 | SHAP route | Path segment named `source_row_index` is matched to SQLite `record_id`; the 404 message still says "1-based source CSV row". | Documented prominently |
| D3 | Root `README.md` (old) | It was the *backend* README, linked to a non-existent `backend/README.md`, still said "Streamlit", used `requirements.txt` rather than `requirements-integration.txt`, and quoted older Config A numbers (e.g. XGBoost 0.4798, LogReg 0.2796) that differ from `experiments.csv` (0.4794, 0.2496). | Old text preserved as `backend/README.md`; new root README uses `experiments.csv` values |
| D4 | `backend/requirements.txt` | Legacy stack: different pins (xgboost 3.4.1, scikit-learn 1.6.1, numpy 2.4.6) and it still lists `streamlit`; serving file pins xgboost 3.1.3, scikit-learn 1.8.0. | README says to use `requirements-integration.txt` |
| D5 | `frontend/.env.example` | Comment says "No backend is currently included", which is stale. | Not changed in repo; flagged |
| D6 | `backend/docs/backend.md` | Architecture line still ends in "Streamlit app"; the doc itself carries a banner saying legacy sections are not the serving contract. Also states "5 tables" assignment vs 7 implemented. | Noted; README states 7 tables |
| D7 | Architecture poster vs layered diagram | Poster lists model comparison as LR, RF, XGBoost (12-member ensemble) and omits LightGBM; layered diagram lists LightGBM. Poster's user flow step 5 reads "Check Risk Insights", which can be read as an impact-risk claim. | README follows code (four models) and states the scope disclaimer; consider rewording the poster |
| D8 | `results/graphs/leakage_analysis.png` | Bars A and B coloured red, C and D green, E grey, with a "Realistic Performance (Config D)" line — the colour logic contradicts the text (B and C are the leaky ones). | **Not embedded**; regenerate the plot |
| D9 | Team roles | Old README: external API integration = Shriniwas, frontend = Sejal (Streamlit), backend = Nirjala. In-app metadata: NASA/JPL integration = Nirjala; Shriniwas = research/validation. | README uses in-app metadata and asks for confirmation |
| D10 | Frontend `DESIGN.md` | Amber/gold accent palette, while the requested README theme is silver/cool-blue. | README theme is independent of the app theme |
| D11 | `legacy tests` | Old README quotes "21 passed, 1 skipped"; saved log shows "19 passed, 1 skipped". | README cites the saved log only |
| D12 | `/health` | `model_id` falls back to a default if absent from the schema JSON; the schema file contains no `model_id` field, so the value is always the fallback. | Minor; noted here |
| D13 | `backend/src/api_integration.py` | A personal e-mail address is embedded in the HTTP `User-Agent` string of a public repository. | Not copied into README; consider moving to an environment variable |
| D14 | `backend/src/config.py` | Default `ASTRION_HOME` is a Google Colab path (`/content/drive/MyDrive/ASTRION`), though the old README says Colab paths were removed. The API uses its own root resolution, so it is unaffected. | Noted |
| D15 | Dashboard JSON size | Dossier says ~6.3 MB; file on `main` is ~10 MB. | README gives both |

## 4. Suggested `docs/` layout (optional)

```text
docs/
├── images/                          # diagrams (included) + screenshots (to add)
├── VERIFICATION_REPORT.md           # this file
├── ARCHITECTURE.md                  # (suggested) expanded layer-by-layer text
├── DATASET.md                       # (suggested) data dictionary, provenance, licence
├── METHODOLOGY.md                   # (suggested) splits, leakage, calibration, formulas
└── API.md                           # (suggested) generated from /docs OpenAPI
```

Only `images/` and this report are provided; the rest are suggestions, not created.

## 5. Screenshots and diagrams still needed

Included: `astrion-system-architecture.png`, `astrion-layered-architecture.jpg`, `astrion-offline-training-pipeline.jpg`, `astrion-live-classification-workflow.jpg`.

Needed (capture with the live local app and a **populated database**, using an asteroid with stored orbital data):

1. Overview page (with "connected" status)
2. Asteroid Search with a selection
3. Asteroid Information showing observations
4. Hazard Classification result (class, calibrated score, threshold, disclaimer)
5. Explainable AI page showing live API TreeSHAP bars
6. Model Performance (A/D/E selector, ROC/PR curves, confusion matrix, provenance)
7. Uncertainty Analysis with live entropy and spread
8. Orbital Parameters
9. Swagger UI at `/docs`
10. Regenerated leakage-by-configuration plot (see D8)
11. Optional: a database ER diagram (the relationships are listed in the README as text)

## 6. Recommended repository clean-up before publishing

- Put the new `README.md` and `docs/` at the repo root; move the old root README to `backend/README.md` (done in this pack).
- Fix D1 and D2 in code or keep the documented caveats.
- Add a `LICENSE` (none found) and state the dataset licence.
- Provide a documented way to obtain or rebuild `astrion.db`, and add the ensemble training script.
- Remove the e-mail address from the `User-Agent` header (D13).
