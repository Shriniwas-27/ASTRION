"""data_loader.py - load and profile the original dataset. Never modifies the file."""
import os, json
import pandas as pd

EXPECTED = ["id", "name", "est_diameter_min", "est_diameter_max", "relative_velocity",
            "miss_distance", "orbiting_body", "sentry_object", "absolute_magnitude", "hazardous"]

def load_raw_data(path):
    if not os.path.exists(path):
        raise FileNotFoundError(f"File not found: {path}")
    if not path.lower().endswith(".csv"):
        raise ValueError("Expected a .csv file")
    df = pd.read_csv(path)
    missing = set(EXPECTED) - set(df.columns)
    if missing:
        raise ValueError(f"Missing expected columns: {sorted(missing)}")
    return df

def profile_dataset(df):
    vc = df["id"].value_counts()
    per_id = df.groupby("id")["hazardous"]
    return {
        "n_rows": int(len(df)),
        "n_unique_ids": int(df["id"].nunique()),
        "n_missing_cells": int(df.isna().sum().sum()),
        "n_exact_duplicates": int(df.duplicated().sum()),
        "hazardous_row_counts": {str(k): int(v) for k, v in df["hazardous"].value_counts().items()},
        "hazardous_row_pct": round(100 * float(df["hazardous"].mean()), 2),
        "ids_occurring_more_than_once": int((vc > 1).sum()),
        "rows_in_repeated_ids": int(vc[vc > 1].sum()),
        "unique_hazardous_asteroids": int(per_id.first().sum()),
        "labels_consistent_per_id": bool((per_id.nunique() == 1).all()),
        "constant_columns": [c for c in df.columns if df[c].nunique(dropna=False) == 1],
    }

def save_profile(profile, path):
    with open(path, "w") as f:
        json.dump(profile, f, indent=2)
