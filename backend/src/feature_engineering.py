"""feature_engineering.py - derived features + the five feature configurations."""
import json
import numpy as np
import pandas as pd

BASE = ["est_diameter_min", "est_diameter_max", "relative_velocity", "miss_distance"]
ORBITAL = ["eccentricity", "inclination", "semi_major_axis", "perihelion_distance", "orbital_period"]
DERIVED = ["mean_diameter", "diameter_range", "diameter_ratio", "size_velocity", "velocity_distance"]

FEATURE_CONFIGS = {
    "A": BASE,
    "B": BASE + ORBITAL + ["moid"],
    "C": BASE + ORBITAL + ["moid", "absolute_magnitude"],
    "D": BASE + ORBITAL,
    "E": BASE + ORBITAL + DERIVED,
}

def add_derived_features(df):
    d = df.copy()
    d["mean_diameter"] = (d["est_diameter_min"] + d["est_diameter_max"]) / 2
    d["diameter_range"] = d["est_diameter_max"] - d["est_diameter_min"]
    d["diameter_ratio"] = d["est_diameter_max"] / d["est_diameter_min"].replace(0, np.nan)
    
    # UPDATED FORMULAS (As per assignment)
    d["size_velocity"] = (d["mean_diameter"] ** 3) * (d["relative_velocity"] ** 2)
    d["velocity_distance"] = d["relative_velocity"] / d["miss_distance"].replace(0, np.nan)
    
    return d.replace([np.inf, -np.inf], np.nan)

def get_feature_matrix(df, cfg, min_rows=2000, min_pos=100):
    if cfg not in FEATURE_CONFIGS:
        raise ValueError(f"Unknown configuration {cfg!r}")
    d = add_derived_features(df)
    feats = list(FEATURE_CONFIGS[cfg])
    absent = [f for f in feats if f not in d.columns]
    if absent:
        raise ValueError(f"Columns missing for config {cfg}: {absent}")
    sub = d[feats + ["id", "hazardous"]].replace([np.inf, -np.inf], np.nan)
    n_before = len(sub)
    sub = sub.dropna().reset_index(drop=True)
    y = sub["hazardous"].astype(int)
    if len(sub) < min_rows or int(y.sum()) < min_pos:
        raise ValueError(f"Config {cfg}: only {len(sub)} usable rows / {int(y.sum())} positives")
    X = sub[feats]
    const = [c for c in feats if X[c].nunique() <= 1 or X[c].std() <= 1e-6 * max(abs(X[c].mean()), 1e-12)]
    X = X.drop(columns=const)
    info = {"config": cfg, "features": list(X.columns), "dropped_constant": const,
            "rows_before": int(n_before), "rows_used": int(len(sub))}
    return X, y, sub["id"], info
