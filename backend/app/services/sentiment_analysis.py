
from functools import lru_cache
from pathlib import Path
import sys
from typing import Any

import pandas as pd

SENTIMENT_THRESHOLDS = {"positive": 0.05, "negative": -0.05}


def _empty_result(status: str, message: str | None = None) -> dict[str, Any]:
    result: dict[str, Any] = {
        "status": status,
        "total_analyzed_comments": 0,
        "positive_count": 0,
        "positive_percentage": 0.0,
        "negative_count": 0,
        "negative_percentage": 0.0,
        "neutral_count": 0,
        "neutral_percentage": 0.0,
        "empty_comments_skipped": 0,
        "invalid_comments_skipped": 0,
        "comments": [],
    }

    if message:
        result["message"] = message

    return result


@lru_cache(maxsize=1)
def _get_vader_analyzer() -> Any:
    try:
        import nltk
        from nltk.sentiment.vader import SentimentIntensityAnalyzer
    except ImportError as error:
        raise RuntimeError(
            "NLTK is not installed. Install backend requirements with "
            "'python -m pip install -r requirements.txt'."
        ) from error

    # Check both the backend nltk_data directory and
    # the virtual environment nltk_data directory.
    backend_data = Path(__file__).resolve().parents[2] / "nltk_data"
    environment_data = Path(sys.prefix) / "nltk_data"

    for data_directory in (backend_data, environment_data):
        data_directory_path = str(data_directory)

        if (
            data_directory.exists()
            and data_directory_path not in nltk.data.path
        ):
            nltk.data.path.insert(0, data_directory_path)

    try:
        return SentimentIntensityAnalyzer()

    except LookupError as error:
        raise RuntimeError(
            "The NLTK VADER lexicon is missing. The application checked "
            "the backend nltk_data and virtual environment nltk_data folders. "
            "Make sure vader_lexicon is downloaded during deployment."
        ) from error


def analyze_audience_comments(dataset: pd.DataFrame) -> dict[str, Any]:

    # Support both existing and testing dataset column names.
    if "audience_comments" in dataset.columns:
        comments_column = "audience_comments"

    elif "comment_text" in dataset.columns:
        comments_column = "comment_text"

    else:
        return _empty_result(
            "unavailable",
            "This dataset does not contain an audience_comments or comment_text column.",
        )

    records: list[tuple[int, str]] = []

    empty_comments_skipped = 0
    invalid_comments_skipped = 0

    # Extract and validate comments.
    for row_number, value in enumerate(
        dataset[comments_column].tolist(), start=1
    ):

        if not pd.api.types.is_scalar(value):
            invalid_comments_skipped += 1
            continue

        if value is None or pd.isna(value):
            empty_comments_skipped += 1
            continue

        if not isinstance(value, str):
            invalid_comments_skipped += 1
            continue

        comment = value.strip()

        if not comment:
            empty_comments_skipped += 1
            continue

        records.append((row_number, comment))

    # Handle datasets without usable comments.
    if not records:

        result = _empty_result(
            "available",
            "No non-empty audience comments were found.",
        )

        result["empty_comments_skipped"] = empty_comments_skipped
        result["invalid_comments_skipped"] = invalid_comments_skipped

        return result

    # Load VADER sentiment analyzer.
    try:
        analyzer = _get_vader_analyzer()

    except RuntimeError as error:

        result = _empty_result("error", str(error))

        result["empty_comments_skipped"] = empty_comments_skipped
        result["invalid_comments_skipped"] = invalid_comments_skipped

        return result

    counts = {
        "Positive": 0,
        "Negative": 0,
        "Neutral": 0,
    }

    comments: list[dict[str, Any]] = []

    # Perform sentiment analysis.
    for row_number, comment in records:

        compound_score = float(
            analyzer.polarity_scores(comment)["compound"]
        )

        if compound_score >= SENTIMENT_THRESHOLDS["positive"]:
            sentiment = "Positive"

        elif compound_score <= SENTIMENT_THRESHOLDS["negative"]:
            sentiment = "Negative"

        else:
            sentiment = "Neutral"

        counts[sentiment] += 1

        comments.append(
            {
                "row_number": row_number,
                "comment": comment,
                "sentiment": sentiment,
                "compound_score": round(compound_score, 4),
            }
        )

    total = len(comments)

    # Return final sentiment analysis results.
    return {
        "status": "available",

        "total_analyzed_comments": total,

        "positive_count": counts["Positive"],
        "positive_percentage": round(
            counts["Positive"] / total * 100, 2
        ),

        "negative_count": counts["Negative"],
        "negative_percentage": round(
            counts["Negative"] / total * 100, 2
        ),

        "neutral_count": counts["Neutral"],
        "neutral_percentage": round(
            counts["Neutral"] / total * 100, 2
        ),

        "empty_comments_skipped": empty_comments_skipped,
        "invalid_comments_skipped": invalid_comments_skipped,

        "comments": comments,
    }


