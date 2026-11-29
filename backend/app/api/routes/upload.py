
import json

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.services.analytics_store import (
    save_latest_analytics,
    save_latest_dataset,
)
from app.services.data_processing import calculate_analytics, load_dataset
from app.services.engagement_prediction import train_engagement_model


router = APIRouter(tags=["uploads"])


def optional_text(value):
    if value is None or pd.isna(value):
        return None

    text = str(value).strip()
    return text or None


@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> dict[str, object]:

    try:
        contents = await file.read()
        dataset = load_dataset(file.filename or "", contents)

        analytics = calculate_analytics(dataset)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    try:
        # Save uploaded dataset information.
        db_dataset = models.Dataset(
            filename=file.filename or "unknown",
            total_rows=len(dataset.index),
        )

        db.add(db_dataset)
        db.flush()

        # Save individual social media posts.
        for _, row in dataset.iterrows():

            posting_date = None

            if "posting_date" in dataset.columns:
                parsed_date = pd.to_datetime(
                    row.get("posting_date"),
                    errors="coerce",
                    utc=True,
                )

                if pd.notna(parsed_date):
                    posting_date = parsed_date.to_pydatetime().replace(
                        tzinfo=None
                    )

            # Support both comment column names.
            audience_comments = optional_text(
                row.get("audience_comments", row.get("comment_text"))
            )

            post = models.Post(
                dataset_id=db_dataset.id,
                post_id=optional_text(row.get("post_id")),
                platform=optional_text(row.get("platform")),
                caption=optional_text(row.get("caption")),
                post_type=optional_text(row.get("post_type")),
                hashtags=optional_text(row.get("hashtags")),
                likes=int(row["likes"]),
                comments=int(row["comments"]),
                shares=int(row["shares"]),
                reach=int(row["reach"]),
                impressions=int(row["impressions"]),
                audience_comments=audience_comments,
                posting_date=posting_date,
            )

            db.add(post)

        # Save calculated analytics.
        analytics_record = models.AnalyticsRecord(
            dataset_id=db_dataset.id,
            total_posts=analytics["total_posts"],
            total_engagement=analytics["total_engagement"],
            average_engagement_rate=analytics[
                "average_engagement_rate"
            ],
            analytics_json=json.dumps(analytics, default=str),
        )

        db.add(analytics_record)

        # Commit all database records together.
        db.commit()

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not save the uploaded dataset to the database.",
        ) from error

    # Preserve existing in-memory functionality.
    save_latest_analytics(analytics)
    save_latest_dataset(dataset)

    # Preserve existing engagement prediction training.
    train_engagement_model(dataset)

    return {
        "filename": file.filename,
        "analytics": analytics,
        "dataset_id": db_dataset.id,
        "message": "Dataset successfully uploaded and saved to PostgreSQL.",
    }


