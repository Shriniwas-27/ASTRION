# Runtime SQLite database

The FastAPI service requires `astrion.db` at this directory:

```text
backend/database/astrion.db
```

The database is intentionally excluded from Git. This repository does not contain a complete, verified database-generation workflow or a public download URL. Obtain the populated database separately from the ASTRION research delivery bundle; do not substitute an empty database.

The API expects the populated catalogue schema implemented by `backend/src/database.py`: `asteroids`, `asteroid_records`, `orbital_parameters`, `close_approach_records`, `model_metadata`, `prediction_records`, and `api_log`. It requires asteroid catalogue rows, observation feature/label rows, and any available orbital and close-approach records. Missing orbital values may remain NULL; the serving API does not silently impute missing model features.

The raw source dataset `backend/data/raw/neo.csv` is also intentionally excluded from Git and is not automatically ingested at API startup. The API does not create or populate this runtime database on startup. Relative velocity values stored under the dataset convention are km/h; NASA/JPL CAD values in km/s must be converted during ingestion.
