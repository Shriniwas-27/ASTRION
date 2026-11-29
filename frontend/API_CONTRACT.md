# ASTRION backend integration contract (pending)

No backend source, running API, trained model, API key, or database configuration is included in this project. The browser app therefore does not make prediction, SHAP, or orbital-catalog requests. `src/services/backendApi.ts` returns explicit unavailable results.

Set `VITE_ASTRION_API_BASE` in a local `.env` file only after the backend owner provides a reachable API. `.env.example` contains no credentials.

## Proposed API surface for the backend owner

These are frontend integration expectations, not existing endpoints. Confirm the contract with the backend implementation before connecting it.

- `POST /api/v1/classifications`: accepts the `ClassificationPayload` shape from `src/types/astrion.ts`; response must include a predicted class, model name and version, feature configuration, computation timestamp, raw score, calibrated probability when available, and uncertainty summary. A response must identify the dataset-defined hazardous class and must not describe it as impact probability.
- `GET /api/v1/asteroids/{asteroidId}/observations/{sourceRowIndex}/shap`: returns a computed `ShapExplanationResult` with model/configuration/split metadata and local contributions. The row and asteroid IDs must resolve to the selected source observation.
- `GET /api/v1/asteroids/{asteroidId}/orbit`: returns verified orbital elements with provider, source record, retrieval time, orbital epoch and reference frame. Missing data returns `404` or an explicit unavailable response.
- Evaluation and calibration screens require experiment-result endpoints or versioned artifacts that include cohort/split, dataset hash, metrics, curves and model metadata. Until those exist, values and charts remain unavailable.

All endpoints should return structured JSON errors, support CORS for the configured frontend origin, and avoid embedding secrets in browser code. Add request timeout, response-schema validation, and user-visible errors when implementing the actual connector.
