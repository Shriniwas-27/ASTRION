
"""preprocessing.py - validate, clean, merge orbital data, save.
RULE: nothing is imputed.
"""
from pathlib import Path

import numpy as np
import pandas as pd

from database import ORBITAL_COLS

NUM = [
    "est_diameter_min",
    "est_diameter_max",
    "relative_velocity",
    "miss_distance",
    "absolute_magnitude",
]


def validate_dataframe(df):
    return {
        "dtypes": {c: str(t) for c, t in df.dtypes.items()},
        "missing": {c: int(v) for c, v in df.isna().sum().items()},
        "non_numeric": [
            c for c in NUM
            if c in df.columns
            and not pd.api.types.is_numeric_dtype(df[c])
        ],
        "nonpositive": {
            c: int((df[c] <= 0).sum())
            for c in NUM
            if c in df.columns and c != "absolute_magnitude"
        },
        "diameter_min_gt_max": (
            int((df.est_diameter_min > df.est_diameter_max).sum())
            if {"est_diameter_min", "est_diameter_max"}.issubset(df.columns)
            else None
        ),
        "target_values": (
            sorted(df["hazardous"].astype(str).unique().tolist())
            if "hazardous" in df.columns
            else []
        ),
    }


def find_constant_columns(df):
    return [
        c for c in df.columns
        if df[c].nunique(dropna=False) <= 1
    ]


def clean_dataset(df):
    out = df.copy()

    if "hazardous" not in out.columns:
        raise ValueError("Missing required target column 'hazardous'")

    target = out["hazardous"]

    # Normalize Boolean and string representations.
    if (
        pd.api.types.is_bool_dtype(target)
        or pd.api.types.is_object_dtype(target)
        or pd.api.types.is_string_dtype(target)
    ):
        normalized = target.astype("string").str.strip().str.lower()
        normalized = normalized.replace({
            "true": "1",
            "false": "0",
        })
        target = pd.to_numeric(normalized, errors="coerce")
    else:
        target = pd.to_numeric(target, errors="coerce")

    # Reject missing, non-finite, fractional, and unexpected labels.
    if target.isna().any() or not np.isfinite(target).all():
        raise ValueError(
            "Invalid values in target column 'hazardous'. "
            "Expected only 0/1 or True/False."
        )

    if not target.isin([0, 1]).all():
        raise ValueError(
            "Invalid target labels in 'hazardous'. "
            "Expected only integer values 0 or 1; fractional "
            "and other values are not allowed."
        )

    out["hazardous"] = target.astype("int64")

    drop = [
        c for c in find_constant_columns(out)
        if c not in ("id", "name", "hazardous")
    ]

    out = out.drop(columns=drop)

    n_dup = int(out.duplicated().sum())
    out = out.drop_duplicates()

    return out, {
        "dropped_constant_columns": drop,
        "exact_duplicates_removed": n_dup,
        "rows_before": int(len(df)),
        "rows_after": int(len(out)),
    }


def merge_orbital(df, orbital_df=None):
    out = df.copy()

    if orbital_df is None or len(orbital_df) == 0:
        for c in ORBITAL_COLS:
            out[c] = np.nan
        out["has_orbital"] = False
        return out

    o = (
        orbital_df[["asteroid_id"] + ORBITAL_COLS]
        .drop_duplicates("asteroid_id")
        .rename(columns={"asteroid_id": "id"})
    )

    m = out.merge(o, on="id", how="left")

    assert len(m) == len(out), "merge changed the number of rows!"

    m["has_orbital"] = m[ORBITAL_COLS].notna().all(axis=1)

    return m


def save_processed(df, path):
    output_path = Path(path)

    if "raw" in output_path.parts:
        raise ValueError("Refusing to write into the raw data folder")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)
