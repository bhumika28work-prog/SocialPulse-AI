from io import BytesIO
from datetime import date
from pathlib import Path
import re
import zipfile

import numpy as np
import pandas as pd

from app.services.analytics_store import Analytics
from app.services.sentiment_analysis import analyze_audience_comments
from app.services.trend_detection import analyze_trends

REQUIRED_COLUMNS = ("likes", "comments", "shares", "reach", "impressions")
SUPPORTED_EXTENSIONS = {".csv", ".xlsx", ".xls"}
COLUMN_ALIASES = {
    "likes": {"like", "like_count", "likes_count", "total_likes"},
    "comments": {"comment", "comment_count", "comments_count", "total_comments"},
    "shares": {"share", "share_count", "shares_count", "total_shares"},
    "reach": {"unique_reach", "accounts_reached", "total_reach"},
    "impressions": {"impression", "impression_count", "total_impressions"},
}
OPTIONAL_COLUMN_ALIASES = {
    "posting_date": {"date", "post_date", "created_at", "created_date", "published_at", "published_date", "timestamp"},
    "post_type": {"content_type", "media_type", "format", "post_format", "type"},
    "platform": {"network", "social_network", "channel"},
    "caption": {"text", "post_text", "content", "description"},
    "post_id": {"id", "media_id"},
    "hashtags": {"hash_tags", "tags", "post_hashtags"},
}
MAX_RETURNED_POSTS = 10


def _normalise_column_name(name: object) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(name).strip().lower()).strip("_")


def load_dataset(filename: str, contents: bytes) -> pd.DataFrame:
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError("Unsupported file format. Upload a .csv, .xlsx, or .xls file.")
    if not contents:
        raise ValueError("The uploaded file is empty.")

    try:
        if extension == ".csv":
            dataset = pd.read_csv(BytesIO(contents), encoding="utf-8-sig")
        else:
            dataset = pd.read_excel(BytesIO(contents))
    except (
        ImportError,
        OSError,
        UnicodeDecodeError,
        ValueError,
        zipfile.BadZipFile,
        pd.errors.EmptyDataError,
        pd.errors.ParserError,
    ) as error:
        raise ValueError(
            "Could not read the uploaded file. Check that it is a valid CSV or Excel file."
        ) from error

    if dataset.empty or dataset.dropna(how="all").empty:
        raise ValueError("The uploaded file contains no data rows.")

    dataset.columns = [_normalise_column_name(column) for column in dataset.columns]
    if dataset.columns.duplicated().any():
        raise ValueError("The file contains duplicate column names after normalisation.")

    rename_columns: dict[str, str] = {}
    supported_aliases = {**COLUMN_ALIASES, **OPTIONAL_COLUMN_ALIASES}
    for column_name, aliases in supported_aliases.items():
        if column_name in dataset.columns:
            continue
        alias = next((name for name in sorted(aliases) if name in dataset.columns), None)
        if alias is not None:
            rename_columns[alias] = column_name
    dataset = dataset.rename(columns=rename_columns)
    if dataset.columns.duplicated().any():
        raise ValueError("Multiple columns map to the same supported social media field.")

    missing_columns = [column for column in REQUIRED_COLUMNS if column not in dataset.columns]
    if missing_columns:
        missing = ", ".join(missing_columns)
        raise ValueError(f"Missing required social media columns: {missing}.")

    return dataset


def calculate_analytics(dataset: pd.DataFrame) -> Analytics:
    data = dataset.copy().reset_index(drop=True)
    metric_columns = ("likes", "comments", "shares", "reach", "impressions")

    for column in metric_columns:
        original_values = data[column]
        numeric_values = pd.to_numeric(original_values, errors="coerce")
        invalid_values = (
            numeric_values.isna()
            & original_values.notna()
            & original_values.astype(str).str.strip().ne("")
        )
        if invalid_values.any():
            raise ValueError(f"Column '{column}' must contain numeric values.")

        values = numeric_values.fillna(0).to_numpy(dtype=float)
        if not np.isfinite(values).all():
            raise ValueError(f"Column '{column}' contains a non-finite value.")
        if (values < 0).any():
            raise ValueError(f"Column '{column}' cannot contain negative values.")
        if not np.equal(values, np.floor(values)).all():
            raise ValueError(f"Column '{column}' must contain whole-number counts.")
        data[column] = values

    engagement = data[["likes", "comments", "shares"]].sum(axis=1).to_numpy(dtype=float)
    reach = data["reach"].to_numpy(dtype=float)
    posts_with_reach = reach > 0

    # Average per-post engagement rate, excluding posts with zero reach.
    rates = (engagement[posts_with_reach] / reach[posts_with_reach]) * 100
    average_rate = float(rates.mean()) if rates.size else 0.0
    data["_engagement"] = engagement
    data["_engagement_rate"] = np.divide(
        engagement * 100,
        reach,
        out=np.full(len(data.index), np.nan, dtype=float),
        where=posts_with_reach,
    )

    has_posting_date = "posting_date" in data.columns
    if has_posting_date:
        parsed_dates = pd.to_datetime(data["posting_date"], errors="coerce", utc=True)
        data["_parsed_date"] = parsed_dates
        data["_posting_date"] = parsed_dates.dt.strftime("%Y-%m-%d")
        trend_rows = data.loc[data["_parsed_date"].notna()]
        trend_groups = trend_rows.assign(
            _date=trend_rows["_parsed_date"].dt.strftime("%Y-%m-%d")
        ).groupby("_date", sort=True)
        engagement_trends = [
            {
                "date": date,
                "likes": int(group["likes"].sum()),
                "comments": int(group["comments"].sum()),
                "shares": int(group["shares"].sum()),
                "total_engagement": int(group["_engagement"].sum()),
            }
            for date, group in trend_groups
        ]
        recent_source = data.sort_values(
            "_parsed_date", ascending=False, na_position="last", kind="stable"
        )
    else:
        data["_posting_date"] = None
        engagement_trends = []
        recent_source = data

    has_post_type = "post_type" in data.columns
    if has_post_type and not data.empty:
        type_names = data["post_type"].map(_optional_text).fillna("Unknown")
        typed_data = data.assign(_type_name=type_names)
        type_groups = typed_data.groupby("_type_name", sort=True)
        content_performance = []
        post_type_distribution = []
        for post_type, group in type_groups:
            group_rates = group["_engagement_rate"].dropna()
            average_type_rate = float(group_rates.mean()) if not group_rates.empty else 0.0
            total_type_engagement = int(group["_engagement"].sum())
            post_count = int(len(group.index))
            content_performance.append(
                {
                    "post_type": post_type,
                    "post_count": post_count,
                    "total_engagement": total_type_engagement,
                    "average_engagement_rate": round(average_type_rate, 2),
                }
            )
            post_type_distribution.append(
                {
                    "post_type": post_type,
                    "post_count": post_count,
                    "percentage": round(post_count / len(data.index) * 100, 2),
                }
            )
        content_performance.sort(
            key=lambda row: (-row["total_engagement"], row["post_type"].casefold())
        )
        post_type_distribution.sort(
            key=lambda row: (-row["post_count"], row["post_type"].casefold())
        )
    else:
        content_performance = []
        post_type_distribution = []

    def make_post_record(row: pd.Series) -> dict[str, object]:
        return {
            "post_id": _optional_text(row.get("post_id")),
            "platform": _optional_text(row.get("platform")),
            "caption": _optional_text(row.get("caption")),
            "post_type": _optional_text(row.get("post_type")),
            "hashtags": _optional_text(row.get("hashtags")),
            "likes": int(row["likes"]),
            "comments": int(row["comments"]),
            "shares": int(row["shares"]),
            "reach": int(row["reach"]),
            "impressions": int(row["impressions"]),
            "total_engagement": int(row["_engagement"]),
            "engagement_rate": (
                round(float(row["_engagement_rate"]), 2)
                if pd.notna(row["_engagement_rate"])
                else 0.0
            ),
            "posting_date": row["_posting_date"],
        }

    recent_posts = [
        make_post_record(row)
        for _, row in recent_source.head(MAX_RETURNED_POSTS).iterrows()
    ]
    top_source = data.sort_values(
        ["_engagement"] + (["_parsed_date"] if has_posting_date else []),
        ascending=[False] + ([False] if has_posting_date else []),
        na_position="last",
        kind="stable",
    )
    top_posts = [make_post_record(row) for _, row in top_source.head(MAX_RETURNED_POSTS).iterrows()]
    all_posts = [make_post_record(row) for _, row in recent_source.iterrows()]

    has_platform = "platform" in data.columns
    if has_platform and not data.empty:
        platform_names = data["platform"].map(_optional_text).fillna("Unknown")
        platform_groups = data.assign(_platform_name=platform_names).groupby("_platform_name", sort=True)
        platform_performance = []
        for platform, group in platform_groups:
            group_rates = group["_engagement_rate"].dropna()
            average_platform_rate = float(group_rates.mean()) if not group_rates.empty else 0.0
            platform_performance.append({
                "platform": platform,
                "post_count": int(len(group.index)),
                "total_engagement": int(group["_engagement"].sum()),
                "average_engagement_rate": round(average_platform_rate, 2),
            })
        platform_performance.sort(
            key=lambda row: (-row["total_engagement"], row["platform"].casefold())
        )
    else:
        platform_performance = []

    filter_options = {
        "platforms": sorted({
            value for value in data.get("platform", pd.Series(dtype=object)).map(_optional_text).tolist()
            if value is not None
        }, key=str.casefold),
        "post_types": sorted({
            value for value in data.get("post_type", pd.Series(dtype=object)).map(_optional_text).tolist()
            if value is not None
        }, key=str.casefold),
    }
    trend_analysis = analyze_trends(data)

    return {
        "total_posts": int(len(data.index)),
        "total_likes": int(data["likes"].sum()),
        "total_comments": int(data["comments"].sum()),
        "total_shares": int(data["shares"].sum()),
        "total_engagement": int(engagement.sum()),
        "average_engagement_rate": round(average_rate, 2),
        "total_reach": int(data["reach"].sum()),
        "total_impressions": int(data["impressions"].sum()),
        "engagement_trends": engagement_trends,
        "content_performance": content_performance,
        "post_type_distribution": post_type_distribution,
        "recent_posts": recent_posts,
        "top_posts": top_posts,
        "posts": all_posts,
        "platform_performance": platform_performance,
        "filter_options": filter_options,
        "sentiment": analyze_audience_comments(data),
        "trend_analysis": trend_analysis,
        "available_fields": {
            "posting_date": has_posting_date,
            "post_type": has_post_type,
            "platform": has_platform,
            "caption": "caption" in data.columns,
            "hashtags": "hashtags" in data.columns,
        },
    }


def filter_dataset(
    dataset: pd.DataFrame,
    platform: str | None = None,
    post_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> pd.DataFrame:
    filtered = dataset.copy()

    for column, selected_value in (("platform", platform), ("post_type", post_type)):
        if selected_value is None:
            continue
        if column not in filtered.columns:
            raise ValueError(f"Cannot filter by {column.replace('_', ' ')}: this dataset has no {column} column.")
        normalized_values = filtered[column].map(_optional_text).fillna("Unknown").str.casefold()
        filtered = filtered.loc[normalized_values == selected_value.strip().casefold()]

    if start_date is not None or end_date is not None:
        if "posting_date" not in filtered.columns:
            raise ValueError("Cannot filter by date: this dataset has no posting_date column.")
        parsed_dates = pd.to_datetime(filtered["posting_date"], errors="coerce", utc=True)
        date_values = parsed_dates.dt.strftime("%Y-%m-%d")
        valid_dates = parsed_dates.notna()
        if start_date is not None:
            valid_dates &= date_values >= start_date.isoformat()
        if end_date is not None:
            valid_dates &= date_values <= end_date.isoformat()
        filtered = filtered.loc[valid_dates]

    return filtered.copy()


def _optional_text(value: object) -> str | None:
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    return text or None
