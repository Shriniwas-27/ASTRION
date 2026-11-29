
"""prediction.py - backend API for Sejal's Streamlit app.
CONTRACT: every function returns dict with 'status' + 'message' + 'disclaimer'. Never raises.
"""

import numpy as np
import pandas as pd

import config
import database
import feature_engineering as fe
import model_training as mt


def _conn():
    return database.get_connection(config.DB_PATH)


def _result(status, message="", **kw):
    d = {
        "status": status,
        "message": message,
        "disclaimer": config.DISCLAIMER,
    }
    d.update(kw)
    return d


def _default_config():
    """Use config D if a real D model artifact exists, else A."""
    return "D" if mt.select_best_model("D") is not None else "A"


def get_dataset_stats():
    conn = _conn()
    try:
        s = database.dataset_stats(conn)
        s["hazardous_asteroid_pct"] = round(
            100 * s["n_hazardous_asteroids"] / max(s["n_asteroids"], 1),
            2,
        )
        return _result("ok", stats=s)
    except Exception as e:
        return _result("error", str(e))
    finally:
        conn.close()


def search_asteroid(query, limit=20):
    conn = _conn()
    try:
        q = str(query).strip()

        if not q:
            return _result("error", "Empty search.", results=[])

        if not isinstance(limit, int) or isinstance(limit, bool) or not 1 <= limit <= 100:
            return _result(
                "error",
                "Search limit must be an integer between 1 and 100.",
                results=[],
            )

        results = []

        if q.isdigit():
            r = database.search_asteroid_by_id(conn, int(q))
            results = [r] if r else []

        if not results:
            results = database.search_asteroid_by_name(conn, q, limit)

        if not results:
            return _result(
                "not_found",
                f"No asteroid matches '{q}'.",
                results=[],
            )

        return _result("ok", results=results)

    except Exception as e:
        return _result("error", str(e), results=[])
    finally:
        conn.close()


def get_asteroid_details(asteroid_id):
    conn = _conn()
    try:
        aid = database.validate_asteroid_id(asteroid_id)

        a = database.search_asteroid_by_id(conn, aid)

        if not a:
            return _result(
                "not_found",
                f"Asteroid {aid} is not in the database.",
                asteroid_id=aid,
            )

        recs = database.get_asteroid_records(conn, aid)

        if not recs:
            return _result(
                "not_available",
                "No observation records are available for this asteroid.",
                asteroid_id=aid,
                name=a["asteroid_name"],
                observations=[],
                n_observations=0,
            )

        f = recs[0]

        return _result(
            "ok",
            asteroid_id=aid,
            name=a["asteroid_name"],
            n_observations=len(recs),
            diameter_min=f["diameter_min"],
            diameter_max=f["diameter_max"],
            absolute_magnitude=f["absolute_magnitude"],
            dataset_label=f["hazardous_label"],
            observations=[
                {
                    "relative_velocity": r["relative_velocity"],
                    "miss_distance": r["miss_distance"],
                }
                for r in recs
            ],
            units="velocity km/h, distance km (as in the original dataset)",
            source="Original NEO dataset (neo.csv)",
        )

    except ValueError as e:
        return _result("invalid_id", str(e))
    except Exception as e:
        return _result("error", str(e))
    finally:
        conn.close()


def get_orbital_data(asteroid_id):
    conn = _conn()
    try:
        aid = database.validate_asteroid_id(asteroid_id)

        orb = database.get_orbital(conn, aid)

        if not orb or all(
            orb.get(c) is None for c in database.ORBITAL_COLS
        ):
            return _result(
                "not_available",
                "No orbital data has been retrieved for this asteroid. Nothing was estimated.",
                asteroid_id=aid,
                orbital=None,
            )

        return _result(
            "ok",
            asteroid_id=aid,
            orbital={
                c: orb.get(c)
                for c in database.ORBITAL_COLS
            },
            orbit_epoch=orb.get("orbit_epoch"),
            source=orb.get("source"),
            retrieved_at=orb.get("retrieved_at"),
        )

    except ValueError as e:
        return _result("invalid_id", str(e))
    except Exception as e:
        return _result("error", str(e))
    finally:
        conn.close()


def classify_asteroid(
    asteroid_id,
    config_name=None,
    model_name=None,
    allow_baseline_fallback=True,
):
    # Validate separately so model/data ValueErrors are not mislabeled
    # as invalid asteroid IDs.
    try:
        aid = database.validate_asteroid_id(asteroid_id)
    except ValueError as e:
        return _result("invalid_id", str(e))

    conn = None

    try:
        conn = _conn()

        a = database.search_asteroid_by_id(conn, aid)

        if not a:
            return _result(
                "not_found",
                f"Asteroid {aid} is not in the database.",
                asteroid_id=aid,
            )

        config_name = config_name or _default_config()

        records = database.get_asteroid_records(conn, aid)

        if not records:
            return _result(
                "not_available",
                "No observation records are available for classification.",
                asteroid_id=aid,
            )

        rows = pd.DataFrame(records).rename(
            columns={
                "diameter_min": "est_diameter_min",
                "diameter_max": "est_diameter_max",
            }
        )

        orb = database.get_orbital(conn, aid) or {}

        for c in database.ORBITAL_COLS:
            rows[c] = np.nan if orb.get(c) is None else orb[c]

        rows = fe.add_derived_features(rows)

        name = model_name or mt.select_best_model(config_name)

        if name is None:
            if config_name != "A" and allow_baseline_fallback:
                res = classify_asteroid(
                    aid,
                    "A",
                    None,
                    False,
                )

                if res["status"] == "ok":
                    res["fallback_used"] = True
                    res["message"] = (
                        f"No model trained for configuration {config_name}; "
                        "baseline configuration A was used."
                    )

                return res

            return _result(
                "error",
                f"No saved model for configuration {config_name}.",
                asteroid_id=aid,
            )

        pipe, meta = mt.load_model_artifact(name, config_name)

        feats = meta["feature_names"]

        missing = [
            f for f in feats
            if f not in rows.columns or rows[f].isna().any()
        ]

        if missing:
            if config_name != "A" and allow_baseline_fallback:
                res = classify_asteroid(
                    aid,
                    "A",
                    None,
                    False,
                )

                if res["status"] == "ok":
                    res["fallback_used"] = True
                    res["message"] = (
                        f"Configuration {config_name} needs {missing}, "
                        "which are unavailable; baseline configuration A "
                        "(physical features only) was used instead."
                    )

                return res

            return _result(
                "missing_features",
                f"Required features unavailable: {missing}. No values were substituted.",
                asteroid_id=aid,
                missing_features=missing,
                feature_configuration=config_name,
            )

        X = rows[feats]

        mt.check_schema(X.columns, meta)

        # Each observation gets a model score; the final score is their mean.
        probabilities = pipe.predict_proba(X)[:, 1]
        p = float(np.mean(probabilities))

        cls = int(p >= meta["threshold"])

        try:
            database.insert_prediction(
                conn,
                aid,
                meta["model_id"],
                cls,
                p,
            )
        except Exception:
            # Prediction output should remain available even if logging fails.
            pass

        return _result(
            "ok",
            asteroid_id=aid,
            name=a["asteroid_name"],
            predicted_class=cls,
            label=(
                "Hazardous" if cls else "Non-hazardous"
            ) + " (experimental model output)",
            predicted_probability=round(p, 4),
            threshold=meta["threshold"],
            probability_note=(
                "Mean model score across available observations for the "
                "dataset's hazard label. NOT an impact probability."
            ),
            n_observations_used=int(len(rows)),
            model_name=name,
            model_version=meta["model_version"],
            model_id=meta["model_id"],
            feature_configuration=config_name,
            features_used={
                f: float(X[f].median())
                for f in feats
            },
            features_used_note="Median feature values across available observations.",
            fallback_used=False,
        )

    except Exception as e:
        return _result("error", str(e))

    finally:
        if conn is not None:
            conn.close()


def get_model_metrics(config_name=None):
    try:
        ex = mt.load_experiments()

        if ex is None or ex.empty:
            return _result(
                "not_available",
                "No experiments recorded yet.",
                experiments=[],
            )

        if config_name:
            ex = ex[ex.config == config_name]

        ex = ex.astype(object).where(pd.notnull(ex), None)

        return _result(
            "ok",
            experiments=ex.to_dict("records"),
        )

    except Exception as e:
        return _result("error", str(e), experiments=[])
