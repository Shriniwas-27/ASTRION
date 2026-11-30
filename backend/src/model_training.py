
"""model_training.py - splits, 4 models, tuning, threshold, evaluation, saving."""

import os
import json
import time
import glob
import hashlib

import numpy as np
import pandas as pd
import joblib

from sklearn.base import clone
from sklearn.model_selection import (
    StratifiedGroupKFold,
    RandomizedSearchCV,
    cross_val_predict,
    train_test_split,
)
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    precision_recall_curve,
)

from imblearn.pipeline import Pipeline
from imblearn.over_sampling import SMOTE

from xgboost import XGBClassifier
from lightgbm import LGBMClassifier

import config
import database
import feature_engineering as fe


FOLDERS = {
    "logreg": "logistic_regression",
    "rf": "random_forest",
    "xgb": "xgboost",
    "lgbm": "lightgbm",
}

PARAM_GRIDS = {
    "logreg": {
        "clf__C": [0.01, 0.1, 1, 10],
    },
    "rf": {
        "clf__n_estimators": [150, 250],
        "clf__max_depth": [10, 16, None],
        "clf__min_samples_leaf": [1, 3, 5],
    },
    "xgb": {
        "clf__learning_rate": [0.03, 0.05, 0.1],
        "clf__max_depth": [3, 5, 7],
        "clf__n_estimators": [200, 400],
    },
    "lgbm": {
        "clf__num_leaves": [15, 31, 63],
        "clf__learning_rate": [0.03, 0.05, 0.1],
        "clf__reg_lambda": [0, 1, 5],
        "clf__n_estimators": [200, 400],
    },
}

_json_default = lambda o: o.item() if hasattr(o, "item") else str(o)


def _cv(n=3):
    return StratifiedGroupKFold(
        n_splits=n,
        shuffle=True,
        random_state=config.SEED,
    )


def make_splits(y, groups, seed=config.SEED, test_size=0.2):
    sg = StratifiedGroupKFold(
        n_splits=int(round(1 / test_size)),
        shuffle=True,
        random_state=seed,
    )

    g_tr, g_te = next(
        sg.split(np.zeros(len(y)), y, groups)
    )

    assert set(groups.iloc[g_tr]).isdisjoint(
        set(groups.iloc[g_te])
    ), "asteroid overlap between train and test!"

    r_tr, r_te = train_test_split(
        np.arange(len(y)),
        test_size=test_size,
        stratify=y,
        random_state=seed,
    )

    return {
        "group": (g_tr, g_te),
        "random": (r_tr, r_te),
    }


def save_split_ids(cfg, groups, tr, te):
    path = (
        f"{config.REPORTS_DIR}/"
        f"split_{cfg}_group_seed{config.SEED}.json"
    )

    os.makedirs(config.REPORTS_DIR, exist_ok=True)

    with open(path, "w") as f:
        json.dump(
            {
                "seed": config.SEED,
                "n_train_asteroids": int(
                    groups.iloc[tr].nunique()
                ),
                "n_test_asteroids": int(
                    groups.iloc[te].nunique()
                ),
                "test_asteroid_ids": sorted(
                    int(i) for i in groups.iloc[te].unique()
                ),
            },
            f,
        )


def build_model(name, y_train, imbalance="class_weight"):
    cw = imbalance == "class_weight"

    pos = int(np.sum(y_train))
    neg = len(y_train) - pos

    pre = []

    if name == "logreg":
        clf = LogisticRegression(
            max_iter=3000,
            class_weight="balanced" if cw else None,
            random_state=config.SEED,
        )
        pre = [("scaler", StandardScaler())]

    elif name == "rf":
        clf = RandomForestClassifier(
            n_estimators=200,
            class_weight="balanced_subsample" if cw else None,
            n_jobs=-1,
            random_state=config.SEED,
        )

    elif name == "xgb":
        clf = XGBClassifier(
            n_estimators=300,
            learning_rate=0.1,
            max_depth=5,
            eval_metric="aucpr",
            tree_method="hist",
            scale_pos_weight=(neg / pos if cw else 1.0),
            n_jobs=-1,
            random_state=config.SEED,
        )

    elif name == "lgbm":
        clf = LGBMClassifier(
            n_estimators=300,
            class_weight="balanced" if cw else None,
            n_jobs=-1,
            random_state=config.SEED,
            verbose=-1,
        )

    else:
        raise ValueError(f"Unknown model {name!r}")

    steps = list(pre)

    if imbalance == "smote":
        steps.append(
            ("smote", SMOTE(random_state=config.SEED))
        )

    steps.append(("clf", clf))

    return Pipeline(steps)


def best_threshold(y_true, proba):
    p, r, t = precision_recall_curve(y_true, proba)

    f1 = (
        2 * p[:-1] * r[:-1]
        / (p[:-1] + r[:-1] + 1e-12)
    )

    return float(t[int(np.argmax(f1))])


def evaluate(model, X, y, thr):
    proba = model.predict_proba(X)[:, 1]
    pred = (proba >= thr).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y,
        pred,
        labels=[0, 1],
    ).ravel()

    return {
        "accuracy": float(accuracy_score(y, pred)),
        "precision": float(
            precision_score(y, pred, zero_division=0)
        ),
        "recall": float(
            recall_score(y, pred, zero_division=0)
        ),
        "f1": float(
            f1_score(y, pred, zero_division=0)
        ),
        "roc_auc": float(roc_auc_score(y, proba)),
        "pr_auc": float(average_precision_score(y, proba)),
        "true_negatives": int(tn),
        "false_positives": int(fp),
        "false_negatives": int(fn),
        "true_positives": int(tp),
    }


def sha256_file(path):
    h = hashlib.sha256()

    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)

    return h.hexdigest()


def save_model_artifact(
    pipe,
    name,
    version,
    cfg,
    features,
    params,
    metrics,
    threshold,
    split_type,
    imbalance,
    cv_score,
    data_path,
    conn=None,
):
    import sklearn
    import xgboost
    import lightgbm

    folder = (
        f"{config.MODELS_DIR}/{FOLDERS[name]}"
    )

    os.makedirs(folder, exist_ok=True)

    model_id = f"{name}_{cfg}_{version}"
    art = f"{folder}/{model_id}.joblib"

    meta = {
        "model_id": model_id,
        "model_name": name,
        "model_version": version,
        "feature_configuration": cfg,
        "feature_names": list(features),
        "training_data_path": data_path,
        "training_data_sha256": sha256_file(data_path),
        "parameters": params,
        "random_seed": config.SEED,
        "trained_at": database.utc_now(),
        "evaluation_method": (
            f"{split_type} split; "
            f"tuning with group-aware 3-fold CV; "
            f"imbalance={imbalance}"
        ),
        "imbalance_method": imbalance,
        "threshold": float(threshold),
        "cv_pr_auc": float(cv_score),
        "test_metrics": metrics,
        "artifact_path": art,
        "library_versions": {
            "sklearn": sklearn.__version__,
            "xgboost": xgboost.__version__,
            "lightgbm": lightgbm.__version__,
        },
    }

    joblib.dump(pipe, art)

    with open(f"{folder}/{model_id}.json", "w") as f:
        json.dump(
            meta,
            f,
            indent=2,
            default=_json_default,
        )

    try:
        own = conn is None
        conn = conn or database.get_connection(
            config.DB_PATH
        )

        database.create_tables(conn)
        database.insert_model_metadata(conn, meta)

        if own:
            conn.close()

    except Exception as e:
        print(
            "DB registration skipped "
            "(run register_saved_models() later):",
            e,
        )

    return meta


def register_saved_models():
    conn = database.get_connection(config.DB_PATH)
    database.create_tables(conn)

    n = 0

    for p in glob.glob(
        f"{config.MODELS_DIR}/*/*.json"
    ):
        with open(p) as f:
            database.insert_model_metadata(
                conn,
                json.load(f),
            )
            n += 1

    conn.close()

    return n


def load_model_artifact(name, cfg, version="v1"):
    model_id = f"{name}_{cfg}_{version}"
    folder = (
        f"{config.MODELS_DIR}/{FOLDERS[name]}"
    )

    pipe = joblib.load(
        f"{folder}/{model_id}.joblib"
    )

    with open(
        f"{folder}/{model_id}.json"
    ) as f:
        meta = json.load(f)

    return pipe, meta


def check_schema(columns, meta):
    if list(columns) != list(meta["feature_names"]):
        raise ValueError(
            f"Feature schema mismatch. "
            f"Expected {meta['feature_names']}, "
            f"got {list(columns)}"
        )


def log_experiment(row):
    os.makedirs(
        os.path.dirname(config.EXPERIMENTS_CSV),
        exist_ok=True,
    )

    pd.DataFrame([row]).to_csv(
        config.EXPERIMENTS_CSV,
        mode="a",
        index=False,
        header=not os.path.exists(config.EXPERIMENTS_CSV),
    )


def load_experiments():
    if not os.path.exists(config.EXPERIMENTS_CSV):
        return None

    ex = pd.read_csv(config.EXPERIMENTS_CSV)

    return ex.drop_duplicates(
        subset=[
            "config",
            "split_type",
            "model",
            "imbalance_method",
        ],
        keep="last",
    ).reset_index(drop=True)


def is_done(cfg, split, model, imb):
    ex = load_experiments()

    return (
        ex is not None
        and not ex[
            (ex.config == cfg)
            & (ex.split_type == split)
            & (ex.model == model)
            & (ex.imbalance_method == imb)
        ].empty
    )


def select_best_model(cfg):
    """
    Select the highest-CV-PR-AUC model whose actual v1
    joblib and JSON artifacts both exist.
    """

    ex = load_experiments()

    if ex is None or ex.empty:
        return None

    ex = ex[
        (ex.config == cfg)
        & (ex.split_type == "group")
        & (ex.imbalance_method == "class_weight")
        & (
            ex.artifact_saved.astype(str)
            .str.lower()
            .isin(["true", "1"])
        )
    ]

    if ex.empty:
        return None

    ex = ex.sort_values(
        "cv_pr_auc",
        ascending=False,
    )

    for name in ex["model"]:
        folder_key = FOLDERS.get(name)

        if not folder_key:
            continue

        folder = os.path.join(
            config.MODELS_DIR,
            folder_key,
        )

        model_id = f"{name}_{cfg}_v1"

        joblib_path = os.path.join(
            folder,
            f"{model_id}.joblib",
        )

        metadata_path = os.path.join(
            folder,
            f"{model_id}.json",
        )

        if (
            os.path.isfile(joblib_path)
            and os.path.isfile(metadata_path)
        ):
            return name

    return None


def run_experiment(
    df,
    cfg,
    split_type,
    name,
    imbalance="class_weight",
    n_iter=6,
    save_version=None,
    data_path=config.MODEL_CSV,
):
    t0 = time.time()

    X, y, g, info = fe.get_feature_matrix(
        df,
        cfg,
    )

    tr, te = make_splits(y, g)[split_type]

    if split_type == "group":
        save_split_ids(cfg, g, tr, te)

    X_tr = X.iloc[tr]
    X_te = X.iloc[te]
    y_tr = y.iloc[tr]
    y_te = y.iloc[te]
    g_tr = g.iloc[tr]

    grid = PARAM_GRIDS[name]

    size = int(
        np.prod([len(v) for v in grid.values()])
    )

    search = RandomizedSearchCV(
        build_model(name, y_tr, imbalance),
        grid,
        n_iter=min(n_iter, size),
        scoring="average_precision",
        cv=_cv(),
        random_state=config.SEED,
        n_jobs=1,
        refit=True,
        error_score="raise",
    )

    search.fit(
        X_tr,
        y_tr,
        groups=g_tr,
    )

    best = search.best_estimator_

    oof = cross_val_predict(
        clone(best),
        X_tr,
        y_tr,
        groups=g_tr,
        cv=_cv(),
        method="predict_proba",
    )[:, 1]

    thr = best_threshold(
        y_tr.values,
        oof,
    )

    metrics = evaluate(
        best,
        X_te,
        y_te,
        thr,
    )

    row = {
        "timestamp": database.utc_now(),
        "config": cfg,
        "split_type": split_type,
        "model": name,
        "imbalance_method": imbalance,
        "n_features": len(info["features"]),
        "n_train": int(len(tr)),
        "n_test": int(len(te)),
        "test_positives": int(y_te.sum()),
        "cv_pr_auc": round(
            float(search.best_score_),
            4,
        ),
        "threshold": round(thr, 4),
        "best_params": json.dumps(
            search.best_params_,
            default=_json_default,
        ),
        "seconds": round(
            time.time() - t0,
            1,
        ),
        "artifact_saved": False,
        **metrics,
    }

    if save_version:
        save_model_artifact(
            best,
            name,
            save_version,
            cfg,
            info["features"],
            search.best_params_,
            metrics,
            thr,
            split_type,
            imbalance,
            search.best_score_,
            data_path,
        )

        row["artifact_saved"] = True

    log_experiment(row)

    return row, best
