"""prediction.py - backend API for Sejal's Streamlit app.

CONTRACT:
- Public functions return a dictionary containing status, message and disclaimer.
- Public functions do not intentionally propagate exceptions to the UI.
- Missing orbital/model features are never fabricated.
"""

import numpy as np
import pandas as pd

import config
import database
import feature_engineering as fe
import model_training as mt


def _conn():
    """Open the project's configured SQLite database."""
    return database.get_connection(config.DB_PATH)


def _result(status, message="", **kw):
    result = {
        "status": status,
        "message": message,
        "disclaimer": config.DISCLAIMER,
    }
    result.update(kw)
    return result


def _default_config():
    """Prefer D only when a trained D model is actually available."""
    return "D" if mt.select_best_model("D") is not None else "A"


def get_dataset_stats():
    conn = None
    try:
        conn = _conn()
        stats = database.dataset_stats(conn)
        n_asteroids = int(stats.get("n_asteroids") or 0)
        n_hazardous = int(stats.get("n_hazardous_asteroids") or 0)
        stats["hazardous_asteroid_pct"] = round(
            100 * n_hazardous / max(n_asteroids, 1), 2
        )
        return _result("ok", stats=stats)
    except Exception as exc:
        return _result("error", str(exc))
    finally:
        if conn is not None:
            conn.close()


def search_asteroid(query, limit=20):
    conn = None
    try:
        if query is None or not str(query).strip():
            return _result("error", "Empty search.", results=[])

        if (
            not isinstance(limit, int)
            or isinstance(limit, bool)
            or not 1 <= limit <= 100
        ):
            return _result(
                "error",
                "Search limit must be an integer between 1 and 100.",
                results=[],
            )

        conn = _conn()
        q = str(query).strip()
        results = []

        if q.isdigit():
            record = database.search_asteroid_by_id(conn, int(q))
            results = [record] if record else []

        if not results:
            results = database.search_asteroid_by_name(conn, q, limit)

        if not results:
            return _result(
                "not_found",
                f"No asteroid matches '{q}'.",
                results=[],
            )

        return _result("ok", results=results)
    except Exception as exc:
        return _result("error", str(exc), results=[])
    finally:
        if conn is not None:
            conn.close()


def get_asteroid_details(asteroid_id):
    conn = None
    try:
        aid = database.validate_asteroid_id(asteroid_id)
        conn = _conn()

        asteroid = database.search_asteroid_by_id(conn, aid)
        if not asteroid:
            return _result(
                "not_found",
                f"Asteroid {aid} is not in the database.",
                asteroid_id=aid,
            )

        records = database.get_asteroid_records(conn, aid)
        if not records:
            return _result(
                "not_available",
                "No observation records are available for this asteroid.",
                asteroid_id=aid,
                name=asteroid["asteroid_name"],
                observations=[],
                n_observations=0,
            )

        first = records[0]
        return _result(
            "ok",
            asteroid_id=aid,
            name=asteroid["asteroid_name"],
            n_observations=len(records),
            diameter_min=first["diameter_min"],
            diameter_max=first["diameter_max"],
            absolute_magnitude=first["absolute_magnitude"],
            dataset_label=first["hazardous_label"],
            observations=[
                {
                    "relative_velocity": row["relative_velocity"],
                    "miss_distance": row["miss_distance"],
                }
                for row in records
            ],
            units="velocity km/h, distance km (as in the original dataset)",
            source="Original NEO dataset (neo.csv)",
        )
    except ValueError as exc:
        return _result("invalid_id", str(exc))
    except Exception as exc:
        return _result("error", str(exc))
    finally:
        if conn is not None:
            conn.close()


def get_orbital_data(asteroid_id):
    conn = None
    try:
        aid = database.validate_asteroid_id(asteroid_id)
        conn = _conn()
        orbital = database.get_orbital(conn, aid)

        if not orbital or all(
            orbital.get(column) is None for column in database.ORBITAL_COLS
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
                column: orbital.get(column)
                for column in database.ORBITAL_COLS
            },
            orbit_epoch=orbital.get("orbit_epoch"),
            source=orbital.get("source"),
            retrieved_at=orbital.get("retrieved_at"),
        )
    except ValueError as exc:
        return _result("invalid_id", str(exc))
    except Exception as exc:
        return _result("error", str(exc))
    finally:
        if conn is not None:
            conn.close()


def _baseline_fallback(asteroid_id, requested_config, missing=None):
    """Run Config A only when the caller explicitly permits fallback."""
    result = classify_asteroid(
        asteroid_id,
        config_name="A",
        model_name=None,
        allow_baseline_fallback=False,
    )
    if result.get("status") == "ok":
        result["fallback_used"] = True
        if missing:
            result["message"] = (
                f"Configuration {requested_config} requires unavailable "
                f"features {missing}; baseline configuration A was used."
            )
        else:
            result["message"] = (
                f"No trained model was available for configuration "
                f"{requested_config}; baseline configuration A was used."
            )
        result["requested_configuration"] = requested_config
    return result


def classify_asteroid(
    asteroid_id,
    config_name=None,
    model_name=None,
    allow_baseline_fallback=True,
):
    # Keep ID validation separate so unrelated ValueErrors are not mislabeled.
    try:
        aid = database.validate_asteroid_id(asteroid_id)
    except ValueError as exc:
        return _result("invalid_id", str(exc))
    except Exception as exc:
        return _result("error", str(exc))

    conn = None
    try:
        conn = _conn()
        asteroid = database.search_asteroid_by_id(conn, aid)

        if not asteroid:
            return _result(
                "not_found",
                f"Asteroid {aid} is not in the database.",
                asteroid_id=aid,
            )

        selected_config = config_name or _default_config()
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

        orbital = database.get_orbital(conn, aid) or {}
        for column in database.ORBITAL_COLS:
            value = orbital.get(column)
            rows[column] = np.nan if value is None else value

        rows = fe.add_derived_features(rows)

        selected_model = model_name or mt.select_best_model(selected_config)
        if selected_model is None:
            if selected_config != "A" and allow_baseline_fallback:
                return _baseline_fallback(aid, selected_config)
            return _result(
                "error",
                f"No saved model for configuration {selected_config}.",
                asteroid_id=aid,
                feature_configuration=selected_config,
            )

        pipe, metadata = mt.load_model_artifact(
            selected_model, selected_config
        )

        feature_names = metadata.get("feature_names")
        if not isinstance(feature_names, (list, tuple)) or not feature_names:
            return _result(
                "error",
                "Model metadata does not contain a valid feature_names list.",
                asteroid_id=aid,
                model_name=selected_model,
            )

        missing = [
            feature
            for feature in feature_names
            if feature not in rows.columns or rows[feature].isna().any()
        ]

        if missing:
            if selected_config != "A" and allow_baseline_fallback:
                return _baseline_fallback(aid, selected_config, missing)
            return _result(
                "missing_features",
                f"Required features unavailable: {missing}. No values were substituted.",
                asteroid_id=aid,
                missing_features=missing,
                feature_configuration=selected_config,
            )

        X = rows.loc[:, list(feature_names)]
        mt.check_schema(X.columns, metadata)

        if not hasattr(pipe, "predict_proba"):
            return _result(
                "error",
                "The selected model does not support probability prediction.",
                asteroid_id=aid,
                model_name=selected_model,
            )

        probabilities = np.asarray(pipe.predict_proba(X))
        if (
            probabilities.ndim != 2
            or probabilities.shape[0] != len(X)
            or probabilities.shape[1] < 2
        ):
            return _result(
                "error",
                "The model returned an unexpected probability array shape.",
                asteroid_id=aid,
            )

        positive_probabilities = probabilities[:, 1]
        if (
            not np.isfinite(positive_probabilities).all()
            or (positive_probabilities < 0).any()
            or (positive_probabilities > 1).any()
        ):
            return _result(
                "error",
                "The model returned invalid probability values.",
                asteroid_id=aid,
            )

        mean_probability = float(np.mean(positive_probabilities))
        threshold = float(metadata["threshold"])
        if not np.isfinite(threshold) or not 0 <= threshold <= 1:
            return _result(
                "error",
                "The saved model threshold is invalid.",
                asteroid_id=aid,
            )

        predicted_class = int(mean_probability >= threshold)

        # A logging failure must not suppress an otherwise valid prediction.
        history_saved = True
        history_error = None
        try:
            database.insert_prediction(
                conn,
                aid,
                metadata["model_id"],
                predicted_class,
                mean_probability,
            )
        except Exception as exc:
            history_saved = False
            history_error = str(exc)

        return _result(
            "ok",
            asteroid_id=aid,
            name=asteroid["asteroid_name"],
            predicted_class=predicted_class,
            label=(
                "Hazardous" if predicted_class else "Non-hazardous"
            ) + " (experimental model output)",
            predicted_probability=round(mean_probability, 4),
            threshold=threshold,
            probability_note=(
                "Mean model score across available observations for the "
                "dataset's hazard label. NOT an impact probability."
            ),
            n_observations_used=int(len(rows)),
            model_name=selected_model,
            model_version=metadata.get("model_version"),
            model_id=metadata.get("model_id"),
            feature_configuration=selected_config,
            features_used={
                feature: float(X[feature].median())
                for feature in feature_names
            },
            features_used_note=(
                "Median feature values across available observations."
            ),
            fallback_used=False,
            prediction_history_saved=history_saved,
            prediction_history_error=history_error,
        )

    except Exception as exc:
        return _result("error", str(exc), asteroid_id=aid)
    finally:
        if conn is not None:
            conn.close()


def get_model_metrics(config_name=None):
    try:
        experiments = mt.load_experiments()
        if experiments is None or experiments.empty:
            return _result(
                "not_available",
                "No experiments recorded yet.",
                experiments=[],
            )

        if config_name:
            if "config" not in experiments.columns:
                return _result(
                    "error",
                    "Experiment results do not contain a config column.",
                    experiments=[],
                )
            experiments = experiments[experiments.config == config_name]

        experiments = experiments.astype(object).where(
            pd.notnull(experiments), None
        )
        return _result(
            "ok",
            experiments=experiments.to_dict("records"),
        )
    except Exception as exc:
        return _result("error", str(exc), experiments=[])
