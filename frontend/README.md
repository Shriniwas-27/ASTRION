# ASTRION — Near-Earth Object Research Dashboard

The frontend is a React 19, TypeScript and Vite dashboard for the ASTRION research project. It includes local CSV exploration, historical research views, and an integrated local FastAPI backend for catalogue lookup, the fixed live classifier, and model explanations.

For the verified backend runtime, use Python 3.12.x (tested with 3.12.10) and install `backend/requirements-integration.txt`; `backend/requirements.txt` is retained for the separate legacy research/training stack. The API requires `backend/database/astrion.db`, which is intentionally excluded from Git and must be supplied separately from the ASTRION research delivery bundle. There is no verified public download URL or complete repository database-generation workflow. The required calibrated artifacts are under `backend/models_calibrated/E_no_diameter/xgb_bootstrap_ensemble/`.

## Local development on Windows

Use two PowerShell terminals from the project root.

### Terminal 1 — Backend API

```powershell
Set-Location .\backend
$env:ASTRION_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
.\.venv\Scripts\python.exe -m uvicorn astrion_api.main:app --host 127.0.0.1 --port 8001
```

The API is bound to loopback only. Its database and serving artifacts are resolved relative to the backend directory by default; `ASTRION_HOME` is optional for this project layout.

### Terminal 2 — Frontend

```powershell
Set-Location .\frontend
npm ci
$env:VITE_ASTRION_API_BASE = "http://127.0.0.1:8001"
npm run dev
```

Open the local URL Vite prints, normally `http://localhost:5173/`. `VITE_ASTRION_API_BASE` can also be placed in an ignored local `.env.local`; do not commit machine-specific environment files. The frontend falls back to `http://127.0.0.1:8001` for development.

Run frontend checks from `frontend`:

```powershell
npm test
npm run build
```

## Integrated API surface

- `GET /health`
- `GET /api/v1/dataset/stats`
- `GET /api/v1/models/active`
- `GET /api/v1/asteroids/{asteroid_id}`
- `GET /api/v1/asteroids/{asteroid_id}/orbit`
- `POST /api/v1/classifications`
- `GET /api/v1/asteroids/{asteroid_id}/observations/{source_row_index}/shap`

The SHAP URL retains the backend segment name `source_row_index`, but the implemented lookup resolves that value against SQLite `record_id` values. The frontend passes a backend `recordId`; it never substitutes the local CSV `sourceRowIndex`.

## Serving and scientific scope

The only live model is `E_no_diameter_xgb_bootstrap12` (12-member XGBoost bootstrap ensemble, E_no_diameter feature configuration, Platt calibration). The API probability targets the dataset-defined hazardous/PHA label. It is not actual impact or collision probability. The active-model endpoint may provide no test-evaluation metrics; historical research evaluation remains separate.

Stored dataset relative velocity uses km/h. NASA/JPL CAD values supplied in km/s must be converted at backend ingestion, not reinterpreted in local CSV parsing. SHAP describes member 00 on the raw margin/log-odds scale; it does not explain the calibrated ensemble probability or establish causality. Orbital pages display stored parameters only; trajectory propagation is not implemented.
