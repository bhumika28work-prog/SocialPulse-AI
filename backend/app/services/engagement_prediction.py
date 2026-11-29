from typing import Any

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

MIN_TRAINING_RECORDS = 20
NUMERIC_FEATURES = ("reach", "impressions")
CATEGORICAL_FEATURES = ("platform", "post_type")
TARGET_COLUMNS = ("likes", "comments", "shares")
LIMITATION_NOTICE = (
    "Experimental prototype trained on a small dataset. Evaluation is exploratory; "
    "predictions may be unreliable, especially when training data is synthetic, and are not guarantees."
)

_model: Pipeline | None = None
_model_status: dict[str, Any] = {
    "status": "not_ready",
    "message": "Upload a dataset with engagement outcomes to train a prediction model.",
    "model_name": None,
    "training_records": 0,
    "test_records": 0,
    "excluded_records": 0,
    "feature_columns": list(CATEGORICAL_FEATURES + NUMERIC_FEATURES),
    "evaluation": None,
    "candidate_results": {},
    "available_options": {"platforms": [], "post_types": []},
    "limitation_notice": LIMITATION_NOTICE,
}


def _text_options(dataset: pd.DataFrame, column: str) -> list[str]:
    if column not in dataset.columns:
        return []
    values = dataset[column].dropna().map(str).str.strip()
    return sorted({value for value in values if value}, key=str.casefold)


def invalidate_engagement_model() -> None:
    global _model, _model_status
    _model = None
    _model_status = {
        "status": "not_ready",
        "message": "The uploaded dataset changed. The prediction model must be trained again.",
        "model_name": None,
        "training_records": 0,
        "test_records": 0,
        "excluded_records": 0,
        "feature_columns": list(CATEGORICAL_FEATURES + NUMERIC_FEATURES),
        "evaluation": None,
        "candidate_results": {},
        "available_options": {"platforms": [], "post_types": []},
        "limitation_notice": LIMITATION_NOTICE,
    }


def _make_pipeline(estimator: Any) -> Pipeline:
    numeric_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
    ])
    categorical_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="constant", fill_value="Unknown")),
        ("encoder", OneHotEncoder(handle_unknown="ignore")),
    ])
    preprocessing = ColumnTransformer([
        ("numeric", numeric_pipeline, list(NUMERIC_FEATURES)),
        ("categorical", categorical_pipeline, list(CATEGORICAL_FEATURES)),
    ])
    return Pipeline([
        ("preprocessing", preprocessing),
        ("regressor", estimator),
    ])


def _evaluate_predictions(actual: np.ndarray, predicted: np.ndarray) -> dict[str, float | None]:
    r2 = None
    if len(actual) >= 2 and np.unique(actual).size > 1:
        r2 = round(float(r2_score(actual, predicted)), 4)
    return {
        "mae": round(float(mean_absolute_error(actual, predicted)), 3),
        "rmse": round(float(np.sqrt(mean_squared_error(actual, predicted))), 3),
        "r2": r2,
    }


def get_engagement_model_status() -> dict[str, Any]:
    return _model_status.copy()


def train_engagement_model(dataset: pd.DataFrame) -> dict[str, Any]:
    global _model, _model_status
    invalidate_engagement_model()

    options = {
        "platforms": _text_options(dataset, "platform") or ["Unknown"],
        "post_types": _text_options(dataset, "post_type") or ["Unknown"],
    }

    missing_columns = [
        column
        for column in (*TARGET_COLUMNS, *NUMERIC_FEATURES)
        if column not in dataset.columns
    ]
    if missing_columns:
        _model_status = {
            **_model_status,
            "status": "unavailable",
            "message": "Training requires these columns: " + ", ".join(missing_columns) + ".",
            "available_options": options,
        }
        return get_engagement_model_status()

    try:
        numeric_inputs = dataset[list(NUMERIC_FEATURES)].apply(pd.to_numeric, errors="coerce")
        numeric_inputs = numeric_inputs.replace([np.inf, -np.inf], np.nan)
        valid_inputs = numeric_inputs.notna().all(axis=1) & (numeric_inputs > 0).all(axis=1)

        target_parts = dataset[list(TARGET_COLUMNS)].apply(pd.to_numeric, errors="coerce")
        target_parts = target_parts.replace([np.inf, -np.inf], np.nan)
        valid_target = np.isfinite(target_parts.to_numpy(dtype=float)).all(axis=1)
        valid_rows = valid_inputs.to_numpy() & valid_target

        features = pd.DataFrame(index=dataset.index)
        for column in NUMERIC_FEATURES:
            features[column] = numeric_inputs[column]
        for column in CATEGORICAL_FEATURES:
            if column in dataset.columns:
                features[column] = dataset[column].map(
                    lambda value: str(value).strip() if pd.notna(value) and str(value).strip() else "Unknown"
                )
            else:
                features[column] = "Unknown"

        targets = target_parts.fillna(0).sum(axis=1)
        features = features.loc[valid_rows].reset_index(drop=True)
        targets = targets.loc[valid_rows].reset_index(drop=True).to_numpy(dtype=float)
        training_records = len(features.index)
        excluded_records = len(dataset.index) - training_records

        if training_records < MIN_TRAINING_RECORDS:
            _model_status = {
                **_model_status,
                "status": "unavailable",
                "message": (
                    f"At least {MIN_TRAINING_RECORDS} usable records are required for an "
                    f"experimental train/test evaluation; found {training_records}. "
                    "Add more posts with positive reach and impressions plus likes, comments, and shares."
                ),
                "training_records": training_records,
                "excluded_records": excluded_records,
                "available_options": options,
            }
            return get_engagement_model_status()

        x_train, x_test, y_train, y_test = train_test_split(
            features,
            targets,
            test_size=0.25,
            random_state=42,
        )
        candidates = {
            "Mean baseline": _make_pipeline(DummyRegressor(strategy="mean")),
            "RandomForestRegressor": _make_pipeline(
                RandomForestRegressor(
                    n_estimators=200,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                )
            ),
        }
        candidate_results: dict[str, dict[str, float | None]] = {}

        for name, candidate in candidates.items():
            candidate.fit(x_train, y_train)
            predicted = candidate.predict(x_test)
            candidate_results[name] = _evaluate_predictions(y_test, predicted)

        selected_name = min(
            candidate_results,
            key=lambda name: (
                candidate_results[name]["mae"],
                candidate_results[name]["rmse"],
            ),
        )
        selected_model = candidates[selected_name]
        selected_model.fit(features, targets)

        _model = selected_model
        _model_status = {
            "status": "ready",
            "message": "The experimental engagement model is ready.",
            "model_name": selected_name,
            "training_records": training_records,
            "test_records": len(y_test),
            "excluded_records": excluded_records,
            "evaluation": candidate_results[selected_name],
            "candidate_results": candidate_results,
            "available_options": options,
            "feature_columns": list(CATEGORICAL_FEATURES + NUMERIC_FEATURES),
            "limitation_notice": LIMITATION_NOTICE,
        }
    except (ValueError, TypeError, FloatingPointError) as error:
        _model = None
        _model_status = {
            **_model_status,
            "status": "error",
            "message": f"Model training failed: {error}",
            "available_options": options,
            "feature_columns": list(CATEGORICAL_FEATURES + NUMERIC_FEATURES),
        }

    return get_engagement_model_status()


def predict_engagement(
    platform: str,
    post_type: str,
    reach: int,
    impressions: int,
) -> dict[str, Any]:
    if _model is None or _model_status["status"] != "ready":
        raise RuntimeError(_model_status.get("message", "The prediction model is not ready."))
    if not platform.strip() or not post_type.strip():
        raise ValueError("Platform and post type are required.")
    if reach <= 0 or impressions <= 0:
        raise ValueError("Expected reach and impressions must be positive values.")

    prediction_features = pd.DataFrame([{
        "platform": platform.strip(),
        "post_type": post_type.strip(),
        "reach": reach,
        "impressions": impressions,
    }])
    raw_prediction = float(_model.predict(prediction_features)[0])
    predicted_engagement = max(0, int(round(raw_prediction)))
    return {
        "predicted_engagement": predicted_engagement,
        "estimated_engagement_rate": round(predicted_engagement / reach * 100, 2),
        "model": get_engagement_model_status(),
        "is_estimate": True,
    }
