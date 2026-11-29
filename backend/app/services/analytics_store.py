from typing import Any, TypeAlias

import pandas as pd

Analytics: TypeAlias = dict[str, Any]

_latest_analytics: Analytics | None = None
_latest_dataset: pd.DataFrame | None = None


def save_latest_analytics(analytics: Analytics) -> None:
    global _latest_analytics
    _latest_analytics = analytics.copy()


def get_latest_analytics() -> Analytics | None:
    return _latest_analytics.copy() if _latest_analytics is not None else None


def save_latest_dataset(dataset: pd.DataFrame) -> None:
    global _latest_dataset
    _latest_dataset = dataset.copy()


def get_latest_dataset() -> pd.DataFrame | None:
    return _latest_dataset.copy() if _latest_dataset is not None else None
