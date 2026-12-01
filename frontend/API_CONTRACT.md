# ASTRION integrated backend API contract

The implementation in `backend/astrion_api/main.py` is the contract source of truth. Development base URL: `http://127.0.0.1:8001` (override using `VITE_ASTRION_API_BASE`). The frontend centralizes requests and runtime response validation in `src/services/backendApi.ts`.

Local API startup requires Python 3.12.x (verified with 3.12.10), `backend/requirements-integration.txt`, the twelve-member serving artifact directory, and a separately supplied `backend/database/astrion.db`. The database is excluded from Git; no public download URL or complete generation workflow is currently provided.

## Routes

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Reports service, fixed model ID, model/calibrator load status, and database availability. The UI reports connected only when the database, model and calibrator are all available. |
| `GET /api/v1/dataset/stats` | SQLite counts: observations, asteroids, hazardous-labelled asteroids, orbital records and close-approach records. These counts are not merged with local CSV counts. |
| `GET /api/v1/models/active` | Active serving model metadata, features, ensemble size, calibration method, optional `test_evaluation` entries, and disclaimer. `test_evaluation` may be empty. |
| `GET /api/v1/asteroids/{asteroid_id}` | Catalogue asteroid, SQLite observation records, units, nullable orbital record, and disclaimer. |
| `GET /api/v1/asteroids/{asteroid_id}/orbit` | Stored orbital parameter record or a not-available error. It does not provide trajectory propagation. |
| `POST /api/v1/classifications` | Request body contains positive `asteroid_id` and the supported `model_id`. The frontend sends only these fields. |
| `GET /api/v1/asteroids/{asteroid_id}/observations/{source_row_index}/shap` | Computes a local explanation using a backend observation identifier. See the identifier note below. |

## Serving model and classification meaning

The sole supported live model ID is `E_no_diameter_xgb_bootstrap12`; its feature configuration is `E_no_diameter` and it contains 12 bootstrap members with Platt calibration. Other historical A–E research configurations are not selectable for live inference.

Classification response fields keep `predicted_class`, `dataset_label`, `raw_score`, `calibrated_probability`, `classification_threshold`, entropy, ensemble disagreement and metadata separate. The calibrated probability estimates the dataset-defined hazardous/PHA label. It is not actual impact or collision probability. An empty active-model `test_evaluation` list means the endpoint supplied no evaluation metrics; historical metrics must not be copied into the live model section.

## Identifier and data units

- Local CSV `sourceRowIndex` is the 1-based source data row index.
- Backend observation `record_id` is a SQLite primary key.
- They are different identifiers and must never be substituted for one another.
- The SHAP route currently names its final path parameter `source_row_index`, but its implementation checks that number against SQLite observation `record_id` values. The client passes the actual `recordId` from asteroid details.
- Stored dataset relative velocity is km/h; miss distance is km. Orbital units include AU, degrees and days as provided by the route schema.
- NASA/JPL CAD velocity values in km/s require conversion to km/h during backend ingestion. The frontend preserves stored dataset values and performs no ×3,600 conversion.

## SHAP and orbital limitations

The SHAP endpoint describes bootstrap ensemble member 00 on the raw margin/log-odds scale. It does not describe the calibrated 12-member ensemble probability and is not evidence of physical causality.

Orbital responses contain stored parameters, source and epoch metadata where available. The API does not provide the complete elements, ephemeris and verified reference frame needed for propagation. The frontend therefore renders parameter summaries, not asteroid/Earth trajectories or future encounter paths. A stored `source` value such as NASA/JPL SBDB is record provenance, not evidence that a live NASA/JPL API call occurred.

## Errors and development CORS

FastAPI errors use JSON `detail` values (string, object or validation array). The client preserves HTTP status/code/message, handles invalid JSON, network failures and timeouts, and validates successful response shapes. For local development, the API allows `http://localhost:5173` and `http://127.0.0.1:5173`; keep Uvicorn bound to `127.0.0.1`.
