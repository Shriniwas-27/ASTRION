"""feature_engineering.py - derived features + the five feature configurations."""
import json
import numpy as np
import pandas as pd

BASE = ["est_diameter_min", "est_diameter_max", "relative_velocity", "miss_distance"]
ORBITAL = ["eccentricity", "inclination", "semi_major_axis", "perihelion_distance", "orbital_period"]
DERIVED = ["mean_diameter", "diameter_range", "diameter_ratio", "size_velocity", "velocity_distance"]

FEATURE_CONFIGS = {
    "A": BASE,                                                   # physical features only
    "B": BASE + ORBITAL + ["moid"],                              # + orbital + MOID
    "C": BASE + ORBITAL + ["moid", "absolute_magnitude"],        # B + H
    "D": BASE + ORBITAL,                                         # leakage-controlled
    "E": BASE + ORBITAL + DERIVED,                               # physics-informed
}

def add_derived_features(df):
    d = df.copy()
    d["mean_diameter"] = (d["est_diameter_min"] + d["est_diameter_max"]) / 2
    d["diameter_range"] = d["est_diameter_max"] - d["est_diameter_min"]
    d["diameter_ratio"] = d["est_diameter_max"] / d["est_diameter_min"].replace(0, np.nan)
    d["size_velocity"] = d["mean_diameter"] * d["relative_velocity"]
    d["velocity_distance"] = d["relative_velocity"] * d["miss_distance"]
    return d.replace([np.inf, -np.inf], np.nan)

def get_feature_matrix(df, cfg, min_rows=2000, min_pos=100):
    if cfg not in FEATURE_CONFIGS:
        raise ValueError(f"Unknown configuration {cfg!r}")
    d = add_derived_features(df)
    feats = list(FEATURE_CONFIGS[cfg])
    absent = [f for f in feats if f not in d.columns]
    if absent:
        raise ValueError(f"Columns missing for config {cfg}: {absent} (run merge_orbital first)")
    sub = d[feats + ["id", "hazardous"]].replace([np.inf, -np.inf], np.nan)
    n_before = len(sub)
    sub = sub.dropna().reset_index(drop=True)
    y = sub["hazardous"].astype(int)
    if len(sub) < min_rows or int(y.sum()) < min_pos:
        raise ValueError(f"Config {cfg}: only {len(sub)} usable rows / {int(y.sum())} positives "
                         f"(need >= {min_rows} / {min_pos}). Orbital data coverage is too low.")
    X = sub[feats]
    const = [c for c in feats
             if X[c].nunique() <= 1 or X[c].std() <= 1e-6 * max(abs(X[c].mean()), 1e-12)]
    X = X.drop(columns=const)
    assert "id" not in X.columns and "name" not in X.columns
    info = {"config": cfg, "features": list(X.columns), "dropped_constant": const,
            "rows_before": int(n_before), "rows_used": int(len(sub)),
            "n_asteroids": int(sub["id"].nunique()), "n_positive_rows": int(y.sum())}
    return X, y, sub["id"], info

def save_feature_schema(info, path):
    with open(path, "w") as f:
        json.dump(info, f, indent=2)
