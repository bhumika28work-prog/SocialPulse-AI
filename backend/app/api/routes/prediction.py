from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.engagement_prediction import (
    get_engagement_model_status,
    predict_engagement,
)

router = APIRouter(tags=["engagement prediction"])


class EngagementPredictionRequest(BaseModel):
    platform: str = Field(min_length=1, max_length=100)
    post_type: str = Field(min_length=1, max_length=100)
    reach: int = Field(gt=0)
    impressions: int = Field(gt=0)


@router.get("/prediction/model-status")
def read_model_status() -> dict[str, Any]:
    return get_engagement_model_status()


@router.post("/prediction")
def create_engagement_prediction(request: EngagementPredictionRequest) -> dict[str, Any]:
    try:
        return predict_engagement(
            platform=request.platform,
            post_type=request.post_type,
            reach=request.reach,
            impressions=request.impressions,
        )
    except RuntimeError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
