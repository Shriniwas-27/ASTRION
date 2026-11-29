"""preprocessing.py - validate, clean, merge orbital data, save. RULE: nothing is imputed."""
import numpy as np
import pandas as pd
from database import ORBITAL_COLS

NUM = ["est_diameter_min", "est_diameter_max", "relative_velocity", "miss_distance", "absolute_magnitude"]

def validate_dataframe(df):
    return {
        "dtypes": {c: str(t) for c, t in df.dtypes.items()},
        "missing": {c: int(v) for c, v in df.isna().sum().items()},
        "non_numeric": [c for c in NUM if not pd.api.types.is_numeric_dtype(df[c])],
        "nonpositive": {c: int((df[c] <= 0).sum()) for c in NUM if c != "absolute_magnitude"},
        "diameter_min_gt_max": int((df.est_diameter_min > df.est_diameter_max).sum()),
        "target_values": sorted(df["hazardous"].astype(str).unique().tolist()),
    }

def find_constant_columns(df):
    return [c for c in df.columns if df[c].nunique(dropna=False) <= 1]

def clean_dataset(df):
    out = df.copy()
    
    # FIX: Robustly handle Boolean, String and Numeric target representations
    if out["hazardous"].dtype == object or out["hazardous"].dtype == bool:
        out["hazardous"] = out["hazardous"].astype(str).str.lower().map({'true': 1, 'false': 0, '1': 1, '0': 0})
    
    if out["hazardous"].isna().any():
        raise ValueError("Unexpected values in target column 'hazardous' (expected True/False/1/0)")
        
    out["hazardous"] = out["hazardous"].astype(int)
    
    drop = [c for c in find_constant_columns(out) if c not in ("id", "name", "hazardous")]
    out = out.drop(columns=drop)
    n_dup = int(out.duplicated().sum())
    out = out.drop_duplicates()
    return out, {"dropped_constant_columns": drop, "exact_duplicates_removed": n_dup,
                 "rows_before": int(len(df)), "rows_after": int(len(out))}

def merge_orbital(df, orbital_df=None):
    out = df.copy()
    if orbital_df is None or len(orbital_df) == 0:
        for c in ORBITAL_COLS:
            out[c] = np.nan
        out["has_orbital"] = False
        return out
    o = (orbital_df[["asteroid_id"] + ORBITAL_COLS].drop_duplicates("asteroid_id")
         .rename(columns={"asteroid_id": "id"}))
    m = out.merge(o, on="id", how="left")
    assert len(m) == len(out), "merge changed the number of rows!"
    m["has_orbital"] = m[ORBITAL_COLS].notna().all(axis=1)
    return m

def save_processed(df, path):
    if "/raw/" in path.replace("\\", "/"):
        raise ValueError("Refusing to write into the raw data folder")
    df.to_csv(path, index=False)
print("✅ preprocessing.py updated with robust boolean handling!")
