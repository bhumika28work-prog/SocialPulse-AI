
from datetime import date

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.services.data_processing import calculate_analytics, filter_dataset

router = APIRouter(tags=["analytics"])


def posts_to_dataframe(posts):
    return pd.DataFrame([
        {
            "post_id": post.post_id,
            "platform": post.platform,
            "caption": post.caption,
            "post_type": post.post_type,
            "hashtags": post.hashtags,
            "likes": post.likes,
            "comments": post.comments,
            "shares": post.shares,
            "reach": post.reach,
            "impressions": post.impressions,
            "posting_date": post.posting_date,
            "audience_comments": post.audience_comments,
        }
        for post in posts
    ])


@router.get("/analytics")
def read_latest_analytics(
    platform: str | None = None,
    post_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    dataset_id: int | None = None,
    db: Session = Depends(get_db),
) -> dict:

    if start_date is not None and end_date is not None and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="start_date must be on or before end_date.",
        )

    # Retrieve a selected dataset or the latest dataset.
    dataset_query = db.query(models.Dataset)

    if dataset_id is not None:
        selected_dataset = dataset_query.filter(
            models.Dataset.id == dataset_id
        ).first()

        if selected_dataset is None:
            raise HTTPException(
                status_code=404,
                detail=f"Dataset with ID {dataset_id} was not found.",
            )
    else:
        selected_dataset = (
            dataset_query
            .order_by(
                models.Dataset.uploaded_at.desc(),
                models.Dataset.id.desc(),
            )
            .first()
        )

    if selected_dataset is None:
        raise HTTPException(
            status_code=404,
            detail="No dataset has been uploaded yet.",
        )

    # Retrieve posts belonging to the selected dataset.
    posts = (
        db.query(models.Post)
        .filter(models.Post.dataset_id == selected_dataset.id)
        .all()
    )

    if not posts:
        raise HTTPException(
            status_code=404,
            detail="No posts found in the selected dataset.",
        )

    full_dataset = posts_to_dataframe(posts)
    dataset = full_dataset.copy()

    selected_filters = (platform, post_type, start_date, end_date)

    if any(value is not None for value in selected_filters):
        try:
            dataset = filter_dataset(
                dataset,
                platform=platform,
                post_type=post_type,
                start_date=start_date,
                end_date=end_date,
            )
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error),
            ) from error

    try:
        analytics = calculate_analytics(dataset)

        if any(value is not None for value in selected_filters):
            full_analytics = calculate_analytics(full_dataset)
            analytics["filter_options"] = full_analytics.get(
                "filter_options", {}
            )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    return analytics


