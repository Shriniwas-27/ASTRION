
"""database.py - SQLite database layer for ASTRION.

Design:
- Asteroid IDs are unique in the parent asteroids table.
- Observation records support multiple observations per asteroid.
- Duplicate observations are ignored.
- All SQL queries use parameterised statements.
- Missing orbital values remain NULL.
- API logs support resumable SBDB/CAD retrieval.
- Prediction inputs are validated before database insertion.
"""

import sqlite3
import datetime as dt
import math
import numbers

import pandas as pd

ORBITAL_COLS = [
    "moid",
    "eccentricity",
    "inclination",
    "semi_major_axis",
    "perihelion_distance",
    "orbital_period",
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS asteroids (
    asteroid_id INTEGER PRIMARY KEY,
    asteroid_name TEXT
);

CREATE TABLE IF NOT EXISTS asteroid_records (
    record_id INTEGER PRIMARY KEY AUTOINCREMENT,
    asteroid_id INTEGER NOT NULL REFERENCES asteroids(asteroid_id),
    diameter_min REAL,
    diameter_max REAL,
    relative_velocity REAL,
    miss_distance REAL,
    absolute_magnitude REAL,
    hazardous_label INTEGER,
    UNIQUE(asteroid_id, relative_velocity, miss_distance)
);

CREATE INDEX IF NOT EXISTS idx_rec_ast
ON asteroid_records(asteroid_id);

CREATE TABLE IF NOT EXISTS orbital_parameters (
    asteroid_id INTEGER PRIMARY KEY REFERENCES asteroids(asteroid_id),
    moid REAL,
    eccentricity REAL,
    inclination REAL,
    semi_major_axis REAL,
    perihelion_distance REAL,
    orbital_period REAL,
    orbit_epoch TEXT,
    source TEXT,
    retrieved_at TEXT
);

CREATE TABLE IF NOT EXISTS close_approach_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asteroid_id INTEGER NOT NULL REFERENCES asteroids(asteroid_id),
    approach_date TEXT,
    miss_distance REAL,
    relative_velocity REAL,
    reference_body TEXT,
    source TEXT,
    UNIQUE(asteroid_id, approach_date)
);

CREATE TABLE IF NOT EXISTS model_metadata (
    model_id TEXT PRIMARY KEY,
    model_name TEXT,
    model_version TEXT,
    feature_configuration TEXT,
    training_date TEXT,
    artifact_path TEXT,
    evaluation_method TEXT
);

CREATE TABLE IF NOT EXISTS prediction_records (
    prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    asteroid_id INTEGER,
    model_id TEXT REFERENCES model_metadata(model_id),
    predicted_class INTEGER,
    predicted_probability REAL,
    prediction_timestamp TEXT
);

CREATE TABLE IF NOT EXISTS api_log (
    api TEXT,
    asteroid_id INTEGER,
    status TEXT,
    retrieved_at TEXT,
    PRIMARY KEY (api, asteroid_id)
);
"""

# ---------------------------------------------------------------------------
# GENERAL HELPERS
# ---------------------------------------------------------------------------

def utc_now():
    """Return the current UTC timestamp."""
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")

def get_connection(path):
    """Create a SQLite connection with foreign-key enforcement enabled."""
    conn = sqlite3.connect(path, timeout=30)
    conn.execute("PRAGMA foreign_keys=ON")
    conn.row_factory = sqlite3.Row
    return conn

def read_df(path, query, params=()):
    """Read SQL query results into a pandas DataFrame."""
    conn = sqlite3.connect(path)

    try:
        return pd.read_sql_query(query, conn, params=params)
    finally:
        conn.close()

def create_tables(conn):
    """Create database tables and indexes."""
    conn.executescript(SCHEMA)
    conn.commit()

# ---------------------------------------------------------------------------
# VALIDATION HELPERS
# ---------------------------------------------------------------------------

def validate_asteroid_id(x):
    """Validate and return a positive integer asteroid ID."""

    if isinstance(x, bool):
        raise ValueError(f"Invalid asteroid id: {x!r}")

    if isinstance(x, numbers.Integral):
        value = int(x)

    elif isinstance(x, numbers.Real):
        if not math.isfinite(float(x)) or not float(x).is_integer():
            raise ValueError(f"Invalid asteroid id: {x!r}")

        value = int(x)

    else:
        text = str(x).strip()

        if not text or not text.isdecimal():
            raise ValueError(f"Invalid asteroid id: {x!r}")

        value = int(text)

    if value <= 0:
        raise ValueError(f"Invalid asteroid id: {x!r}")

    return value

def _validate_numeric(value, field_name, allow_none=False):
    """Validate a numeric value and reject NaN or infinity."""

    if value is None:
        if allow_none:
            return None

        raise ValueError(f"{field_name} cannot be None")

    try:
        result = float(value)
    except (TypeError, ValueError, OverflowError):
        raise ValueError(f"Invalid numeric value for {field_name}: {value!r}")

    if not math.isfinite(result):
        raise ValueError(f"{field_name} must be finite")

    return result

def _validate_prediction_class(predicted_class):
    """Validate binary classification output."""

    if isinstance(predicted_class, bool):
        return int(predicted_class)

    try:
        value = float(predicted_class)
    except (TypeError, ValueError, OverflowError):
        raise ValueError("Predicted class must be 0 or 1")

    if not math.isfinite(value) or value not in (0.0, 1.0):
        raise ValueError("Predicted class must be 0 or 1")

    return int(value)

def _validate_probability(probability):
    """Validate prediction probability within the inclusive [0, 1] range."""

    value = _validate_numeric(probability, "probability")

    if not 0.0 <= value <= 1.0:
        raise ValueError("Probability must be between 0 and 1")

    return value

def _validate_limit(limit):
    """Validate search result limit."""

    if isinstance(limit, bool):
        raise ValueError("Limit must be an integer between 1 and 100")

    try:
        value = int(limit)
    except (TypeError, ValueError, OverflowError):
        raise ValueError("Limit must be an integer between 1 and 100")

    if str(limit).strip() != str(value) and not (
        isinstance(limit, numbers.Integral)
    ):
        raise ValueError("Limit must be an integer between 1 and 100")

    if not 1 <= value <= 100:
        raise ValueError("Limit must be between 1 and 100")

    return value

# ---------------------------------------------------------------------------
# DATASET INSERTION
# ---------------------------------------------------------------------------

def load_observations_to_db(conn, df):
    """Insert asteroid metadata and observation records without duplicates."""

    required = [
        "id",
        "name",
        "est_diameter_min",
        "est_diameter_max",
        "relative_velocity",
        "miss_distance",
        "absolute_magnitude",
        "hazardous",
    ]

    missing = [col for col in required if col not in df.columns]

    if missing:
        raise ValueError(f"Missing required columns: {missing}")

    asteroids = [
        (validate_asteroid_id(i), str(name))
        for i, name in df[["id", "name"]]
        .drop_duplicates("id")
        .itertuples(index=False)
    ]

    conn.executemany(
        """
        INSERT OR IGNORE INTO asteroids
        (asteroid_id, asteroid_name)
        VALUES (?, ?)
        """,
        asteroids,
    )

    rows = []

    for record in df[required].itertuples(index=False, name=None):
        asteroid_id = validate_asteroid_id(record[0])

        diameter_min = _validate_numeric(record[2], "diameter_min")
        diameter_max = _validate_numeric(record[3], "diameter_max")
        velocity = _validate_numeric(record[4], "relative_velocity")
        distance = _validate_numeric(record[5], "miss_distance")
        magnitude = _validate_numeric(record[6], "absolute_magnitude")

        hazardous = _validate_prediction_class(record[7])

        rows.append((
            asteroid_id,
            diameter_min,
            diameter_max,
            velocity,
            distance,
            magnitude,
            hazardous,
        ))

    conn.executemany(
        """
        INSERT OR IGNORE INTO asteroid_records
        (
            asteroid_id,
            diameter_min,
            diameter_max,
            relative_velocity,
            miss_distance,
            absolute_magnitude,
            hazardous_label
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        rows,
    )

    conn.commit()

    return conn.execute(
        "SELECT COUNT(*) FROM asteroid_records"
    ).fetchone()[0]

# ---------------------------------------------------------------------------
# ORBITAL DATA
# ---------------------------------------------------------------------------

def insert_orbital(conn, asteroid_id, params, source):
    """Insert or update orbital parameters without replacing the row."""

    asteroid_id = validate_asteroid_id(asteroid_id)

    if not isinstance(params, dict):
        raise ValueError("Orbital parameters must be a dictionary")

    values = [
        _validate_numeric(
            params.get(column),
            column,
            allow_none=True,
        )
        for column in ORBITAL_COLS
    ]

    conn.execute(
        """
        INSERT INTO orbital_parameters (
            asteroid_id,
            moid,
            eccentricity,
            inclination,
            semi_major_axis,
            perihelion_distance,
            orbital_period,
            orbit_epoch,
            source,
            retrieved_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

        ON CONFLICT(asteroid_id)
        DO UPDATE SET
            moid = excluded.moid,
            eccentricity = excluded.eccentricity,
            inclination = excluded.inclination,
            semi_major_axis = excluded.semi_major_axis,
            perihelion_distance = excluded.perihelion_distance,
            orbital_period = excluded.orbital_period,
            orbit_epoch = excluded.orbit_epoch,
            source = excluded.source,
            retrieved_at = excluded.retrieved_at
        """,
        (
            asteroid_id,
            *values,
            params.get("orbit_epoch"),
            source,
            utc_now(),
        ),
    )

# ---------------------------------------------------------------------------
# CLOSE APPROACH RECORDS
# ---------------------------------------------------------------------------

def insert_close_approaches(conn, asteroid_id, records, source):
    """Insert validated close-approach records without duplicates."""

    asteroid_id = validate_asteroid_id(asteroid_id)

    if not isinstance(records, (list, tuple)):
        raise ValueError("Close approach records must be a list or tuple")

    rows = []

    for record in records:
        if not isinstance(record, dict):
            raise ValueError("Each close approach record must be a dictionary")

        approach_date = record.get("approach_date")

        if not isinstance(approach_date, str) or not approach_date.strip():
            raise ValueError("Invalid close approach date")

        miss_distance = _validate_numeric(
            record.get("miss_distance"),
            "miss_distance",
        )

        relative_velocity = _validate_numeric(
            record.get("relative_velocity"),
            "relative_velocity",
        )

        if miss_distance < 0 or relative_velocity < 0:
            raise ValueError("Distance and velocity cannot be negative")

        rows.append((
            asteroid_id,
            approach_date,
            miss_distance,
            relative_velocity,
            record.get("reference_body", "Earth"),
            source,
        ))

    conn.executemany(
        """
        INSERT OR IGNORE INTO close_approach_records (
            asteroid_id,
            approach_date,
            miss_distance,
            relative_velocity,
            reference_body,
            source
        )
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        rows,
    )

# ---------------------------------------------------------------------------
# API LOGGING AND RESUMABLE RETRIEVAL
# ---------------------------------------------------------------------------

def log_api(conn, api, asteroid_id, status):
    """Record the latest API retrieval status for an asteroid."""

    asteroid_id = validate_asteroid_id(asteroid_id)

    conn.execute(
        """
        INSERT OR REPLACE INTO api_log
        (api, asteroid_id, status, retrieved_at)
        VALUES (?, ?, ?, ?)
        """,
        (api, asteroid_id, status, utc_now()),
    )

def get_logged_ids(conn, api):
    """Return all IDs logged for the requested API.

    Terminal outcomes are logged by api_integration.py.
    Blocked and transient failures remain unlogged and retryable.
    """

    return {
        row[0]
        for row in conn.execute(
            "SELECT asteroid_id FROM api_log WHERE api = ?",
            (api,),
        )
    }

# ---------------------------------------------------------------------------
# ASTEROID SEARCH AND RETRIEVAL
# ---------------------------------------------------------------------------

def search_asteroid_by_id(conn, asteroid_id):
    asteroid_id = validate_asteroid_id(asteroid_id)

    row = conn.execute(
        """
        SELECT asteroid_id, asteroid_name
        FROM asteroids
        WHERE asteroid_id = ?
        """,
        (asteroid_id,),
    ).fetchone()

    return dict(row) if row else None

def search_asteroid_by_name(conn, text, limit=20):
    limit = _validate_limit(limit)

    if text is None:
        raise ValueError("Search text cannot be None")

    rows = conn.execute(
        """
        SELECT asteroid_id, asteroid_name
        FROM asteroids
        WHERE asteroid_name LIKE ?
        LIMIT ?
        """,
        (f"%{str(text)}%", limit),
    ).fetchall()

    return [dict(row) for row in rows]

def get_asteroid_records(conn, asteroid_id):
    asteroid_id = validate_asteroid_id(asteroid_id)

    rows = conn.execute(
        """
        SELECT *
        FROM asteroid_records
        WHERE asteroid_id = ?
        ORDER BY record_id
        """,
        (asteroid_id,),
    ).fetchall()

    return [dict(row) for row in rows]

def get_orbital(conn, asteroid_id):
    asteroid_id = validate_asteroid_id(asteroid_id)

    row = conn.execute(
        """
        SELECT *
        FROM orbital_parameters
        WHERE asteroid_id = ?
        """,
        (asteroid_id,),
    ).fetchone()

    return dict(row) if row else None

def get_close_approaches_db(conn, asteroid_id):
    asteroid_id = validate_asteroid_id(asteroid_id)

    rows = conn.execute(
        """
        SELECT *
        FROM close_approach_records
        WHERE asteroid_id = ?
        ORDER BY approach_date
        """,
        (asteroid_id,),
    ).fetchall()

    return [dict(row) for row in rows]

# ---------------------------------------------------------------------------
# MODEL METADATA
# ---------------------------------------------------------------------------

def insert_model_metadata(conn, meta):
    """Register model metadata."""

    required = [
        "model_id",
        "model_name",
        "model_version",
        "feature_configuration",
        "trained_at",
        "artifact_path",
        "evaluation_method",
    ]

    missing = [key for key in required if key not in meta]

    if missing:
        raise ValueError(f"Missing model metadata fields: {missing}")

    conn.execute(
        """
        INSERT OR REPLACE INTO model_metadata
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            meta["model_id"],
            meta["model_name"],
            meta["model_version"],
            meta["feature_configuration"],
            meta["trained_at"],
            meta["artifact_path"],
            meta["evaluation_method"],
        ),
    )

    conn.commit()

# ---------------------------------------------------------------------------
# PREDICTION HISTORY
# ---------------------------------------------------------------------------

def insert_prediction(
    conn,
    asteroid_id,
    model_id,
    predicted_class,
    probability,
):
    """Validate and store a prediction record."""

    # Validate every prediction input before executing SQL.
    asteroid_id = validate_asteroid_id(asteroid_id)

    predicted_class = _validate_prediction_class(predicted_class)

    probability = _validate_probability(probability)

    if not isinstance(model_id, str) or not model_id.strip():
        raise ValueError("Invalid model ID")

    conn.execute(
        """
        INSERT INTO prediction_records (
            asteroid_id,
            model_id,
            predicted_class,
            predicted_probability,
            prediction_timestamp
        )
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            asteroid_id,
            model_id,
            predicted_class,
            probability,
            utc_now(),
        ),
    )

    conn.commit()

# ---------------------------------------------------------------------------
# DATASET STATISTICS
# ---------------------------------------------------------------------------

def dataset_stats(conn):
    """Return database statistics."""

    query = lambda sql: conn.execute(sql).fetchone()[0]

    return {
        "n_observations": query(
            "SELECT COUNT(*) FROM asteroid_records"
        ),

        "n_asteroids": query(
            "SELECT COUNT(*) FROM asteroids"
        ),

        "n_hazardous_asteroids": query(
            """
            SELECT COUNT(DISTINCT asteroid_id)
            FROM asteroid_records
            WHERE hazardous_label = 1
            """
        ),

        "n_with_orbital_data": query(
            "SELECT COUNT(*) FROM orbital_parameters"
        ),

        "n_close_approach_records": query(
            "SELECT COUNT(*) FROM close_approach_records"
        ),
    }