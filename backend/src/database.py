"""database.py - SQLite layer.
VIVA design notes:
 * asteroid_id repeats (several close approaches per asteroid), FK needs UNIQUE parent -> `asteroids` table.
 * UNIQUE(asteroid_id, relative_velocity, miss_distance) + INSERT OR IGNORE => reloading never duplicates.
 * Every query is parameterised (?) => no SQL injection.
 * Missing orbital values stay NULL. Never filled.
 * api_log remembers which ids were already requested, so API batches are resumable."""
import sqlite3
import datetime as dt
import pandas as pd

ORBITAL_COLS = ["moid", "eccentricity", "inclination", "semi_major_axis", "perihelion_distance", "orbital_period"]

SCHEMA = """
CREATE TABLE IF NOT EXISTS asteroids (
  asteroid_id INTEGER PRIMARY KEY, asteroid_name TEXT);
CREATE TABLE IF NOT EXISTS asteroid_records (
  record_id INTEGER PRIMARY KEY AUTOINCREMENT,
  asteroid_id INTEGER NOT NULL REFERENCES asteroids(asteroid_id),
  diameter_min REAL, diameter_max REAL, relative_velocity REAL, miss_distance REAL,
  absolute_magnitude REAL, hazardous_label INTEGER,
  UNIQUE(asteroid_id, relative_velocity, miss_distance));
CREATE INDEX IF NOT EXISTS idx_rec_ast ON asteroid_records(asteroid_id);
CREATE TABLE IF NOT EXISTS orbital_parameters (
  asteroid_id INTEGER PRIMARY KEY REFERENCES asteroids(asteroid_id),
  moid REAL, eccentricity REAL, inclination REAL, semi_major_axis REAL,
  perihelion_distance REAL, orbital_period REAL, orbit_epoch TEXT,
  source TEXT, retrieved_at TEXT);
CREATE TABLE IF NOT EXISTS close_approach_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asteroid_id INTEGER NOT NULL REFERENCES asteroids(asteroid_id),
  approach_date TEXT, miss_distance REAL, relative_velocity REAL,
  reference_body TEXT, source TEXT, UNIQUE(asteroid_id, approach_date));
CREATE TABLE IF NOT EXISTS model_metadata (
  model_id TEXT PRIMARY KEY, model_name TEXT, model_version TEXT,
  feature_configuration TEXT, training_date TEXT, artifact_path TEXT, evaluation_method TEXT);
CREATE TABLE IF NOT EXISTS prediction_records (
  prediction_id INTEGER PRIMARY KEY AUTOINCREMENT, asteroid_id INTEGER,
  model_id TEXT REFERENCES model_metadata(model_id), predicted_class INTEGER,
  predicted_probability REAL, prediction_timestamp TEXT);
CREATE TABLE IF NOT EXISTS api_log (
  api TEXT, asteroid_id INTEGER, status TEXT, retrieved_at TEXT, PRIMARY KEY (api, asteroid_id));
"""

def utc_now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")

def get_connection(path):
    conn = sqlite3.connect(path, timeout=30)
    conn.execute("PRAGMA foreign_keys=ON")
    conn.row_factory = sqlite3.Row
    return conn

def read_df(path, query, params=()):
    c = sqlite3.connect(path)
    try:
        return pd.read_sql_query(query, c, params=params)
    finally:
        c.close()

def create_tables(conn):
    conn.executescript(SCHEMA); conn.commit()

def validate_asteroid_id(x):
    try:
        v = int(str(x).strip())
    except (ValueError, TypeError):
        raise ValueError(f"Invalid asteroid id: {x!r}")
    if v <= 0:
        raise ValueError(f"Invalid asteroid id: {x!r}")
    return v

def load_observations_to_db(conn, df):
    asts = [(int(i), str(n)) for i, n in df[["id", "name"]].drop_duplicates("id").itertuples(index=False)]
    conn.executemany("INSERT OR IGNORE INTO asteroids VALUES (?,?)", asts)
    cols = ["id", "est_diameter_min", "est_diameter_max", "relative_velocity",
            "miss_distance", "absolute_magnitude", "hazardous"]
    rows = [(int(r[0]), float(r[1]), float(r[2]), float(r[3]), float(r[4]), float(r[5]), int(r[6]))
            for r in df[cols].itertuples(index=False)]
    conn.executemany("""INSERT OR IGNORE INTO asteroid_records
        (asteroid_id, diameter_min, diameter_max, relative_velocity, miss_distance, absolute_magnitude, hazardous_label)
        VALUES (?,?,?,?,?,?,?)""", rows)
    conn.commit()
    return conn.execute("SELECT COUNT(*) FROM asteroid_records").fetchone()[0]

def insert_orbital(conn, asteroid_id, params, source):
    vals = [params.get(c) for c in ORBITAL_COLS]
    conn.execute("""INSERT OR REPLACE INTO orbital_parameters
        (asteroid_id, moid, eccentricity, inclination, semi_major_axis, perihelion_distance,
         orbital_period, orbit_epoch, source, retrieved_at) VALUES (?,?,?,?,?,?,?,?,?,?)""",
        (int(asteroid_id), *vals, params.get("orbit_epoch"), source, utc_now()))

def insert_close_approaches(conn, asteroid_id, records, source):
    conn.executemany("""INSERT OR IGNORE INTO close_approach_records
        (asteroid_id, approach_date, miss_distance, relative_velocity, reference_body, source)
        VALUES (?,?,?,?,?,?)""",
        [(int(asteroid_id), r["approach_date"], r["miss_distance"], r["relative_velocity"],
          r.get("reference_body", "Earth"), source) for r in records])

def log_api(conn, api, asteroid_id, status):
    conn.execute("INSERT OR REPLACE INTO api_log VALUES (?,?,?,?)", (api, int(asteroid_id), status, utc_now()))

def get_logged_ids(conn, api):
    return {r[0] for r in conn.execute("SELECT asteroid_id FROM api_log WHERE api=?", (api,))}

def search_asteroid_by_id(conn, asteroid_id):
    r = conn.execute("SELECT asteroid_id, asteroid_name FROM asteroids WHERE asteroid_id=?",
                     (validate_asteroid_id(asteroid_id),)).fetchone()
    return dict(r) if r else None

def search_asteroid_by_name(conn, text, limit=20):
    rows = conn.execute("SELECT asteroid_id, asteroid_name FROM asteroids WHERE asteroid_name LIKE ? LIMIT ?",
                        (f"%{text}%", limit)).fetchall()
    return [dict(r) for r in rows]

def get_asteroid_records(conn, asteroid_id):
    rows = conn.execute("SELECT * FROM asteroid_records WHERE asteroid_id=? ORDER BY record_id",
                        (validate_asteroid_id(asteroid_id),)).fetchall()
    return [dict(r) for r in rows]

def get_orbital(conn, asteroid_id):
    r = conn.execute("SELECT * FROM orbital_parameters WHERE asteroid_id=?",
                     (validate_asteroid_id(asteroid_id),)).fetchone()
    return dict(r) if r else None

def get_close_approaches_db(conn, asteroid_id):
    rows = conn.execute("SELECT * FROM close_approach_records WHERE asteroid_id=? ORDER BY approach_date",
                        (validate_asteroid_id(asteroid_id),)).fetchall()
    return [dict(r) for r in rows]

def insert_model_metadata(conn, meta):
    conn.execute("INSERT OR REPLACE INTO model_metadata VALUES (?,?,?,?,?,?,?)",
        (meta["model_id"], meta["model_name"], meta["model_version"], meta["feature_configuration"],
         meta["trained_at"], meta["artifact_path"], meta["evaluation_method"]))
    conn.commit()

def insert_prediction(conn, asteroid_id, model_id, predicted_class, probability):
    conn.execute("""INSERT INTO prediction_records (asteroid_id, model_id, predicted_class,
        predicted_probability, prediction_timestamp) VALUES (?,?,?,?,?)""",
        (int(asteroid_id), model_id, int(predicted_class), float(probability), utc_now()))
    conn.commit()

def dataset_stats(conn):
    q = lambda s: conn.execute(s).fetchone()[0]
    return {"n_observations": q("SELECT COUNT(*) FROM asteroid_records"),
            "n_asteroids": q("SELECT COUNT(*) FROM asteroids"),
            "n_hazardous_asteroids": q("SELECT COUNT(DISTINCT asteroid_id) FROM asteroid_records WHERE hazardous_label=1"),
            "n_with_orbital_data": q("SELECT COUNT(*) FROM orbital_parameters"),
            "n_close_approach_records": q("SELECT COUNT(*) FROM close_approach_records")}
