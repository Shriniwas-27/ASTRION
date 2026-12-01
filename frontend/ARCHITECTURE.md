# ASTRION architecture

## Frontend

- `index.html` loads the React 19 + TypeScript application through `src/main.tsx`; Vite serves development and production builds.
- `src/App.tsx` owns hash-based navigation, independent local CSV and backend asteroid state, backend health/catalogue/model metadata, classification and SHAP results, and orbital request state.
- `src/components/` contains navigation, dataset loading, counters, status badges, research cards and shared notices.
- `src/pages/` contains Overview, Search, Asteroid Information, Hazard Classification, Explainable AI, Model Performance, Orbital Parameters, Uncertainty Analysis, and Sources/About.
- `src/services/backendApi.ts` is the single typed API client, with timeout, structured errors and response validation.
- `src/services/datasetService.ts` parses local CSV bytes while preserving raw values, row indices and provenance. Dataset relative velocity is km/h; the parser does not convert it.
- `src/types/astrion.ts` retains backend wire names and distinguishes SQLite `record_id` from CSV `sourceRowIndex`.
- `src/data/researchMetadata.ts` contains reference-audit values and explicitly illustrative historical material.

## Backend integration

Development API base is `http://127.0.0.1:8001`, configurable in Vite using `VITE_ASTRION_API_BASE`. The frontend calls health, catalogue statistics, active-model metadata, asteroid details/orbit, classification, and SHAP through the shared service. Health is considered connected only if the database, model and calibrator are available.

The verified backend runtime uses Python 3.12.x (tested with 3.12.10) and `backend/requirements-integration.txt`; `backend/requirements.txt` remains the legacy research/training dependency set. The API requires `backend/database/astrion.db`, which is intentionally not versioned and must be supplied separately from the research delivery bundle. The repository does not currently provide a complete reproducible database generation workflow or public download URL.

The only live inference model is `E_no_diameter_xgb_bootstrap12`, the 12-member E_no_diameter XGBoost bootstrap ensemble with Platt calibration. Local CSV/reference statistics, backend SQLite counts, historical evaluation comparisons and live per-asteroid predictions are shown as separate sources.

The API response's SHAP route segment is named `source_row_index`; its implementation resolves the value as SQLite `record_id`. The frontend uses the actual ID from backend observation details. It never maps a local CSV index into a backend ID.

## Scientific and data limits

- The calibrated score targets the dataset-defined hazardous/PHA label; it is not actual impact or collision probability.
- SHAP is for member 00 on the raw margin/log-odds scale, not calibrated ensemble SHAP or physical causality.
- Entropy describes uncertainty in the binary calibrated dataset-label distribution. Ensemble disagreement standard deviation is member-score spread/model-instability, not a confidence interval or complete uncertainty decomposition.
- Dataset velocity uses km/h. NASA/JPL CAD km/s conversion belongs to backend ingestion.
- Orbital pages show only stored parameters and returned provenance. Complete elements, ephemeris and reference frame for verified trajectory propagation are not supplied; no trajectory is calculated or drawn.
- Historical research metrics remain distinct from active serving-model metadata. The active-model endpoint may return an empty evaluation list, which means no live evaluation metrics are supplied.

## Windows development

Start the backend and frontend in separate PowerShell terminals using the commands in `README.md`. Uvicorn binds to loopback port 8001; Vite normally uses port 5173. No machine-specific paths or secrets are required by the frontend documentation.
