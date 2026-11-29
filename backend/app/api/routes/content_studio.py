from typing import Annotated, Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, StringConstraints

from app.services.content_studio import (
    ContentStudioError,
    generate_captions,
    generate_content_ideas,
    generate_hashtags,
    get_content_studio_status,
    improve_caption,
)

router = APIRouter(prefix="/content-studio", tags=["AI Content Studio"])
RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class CaptionRequest(BaseModel):
    topic: RequiredText
    platform: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    post_type: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    tone: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class HashtagRequest(BaseModel):
    topic: RequiredText
    platform: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    caption: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=2000)] = None


class ContentIdeasRequest(BaseModel):
    topic: RequiredText
    platform: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    target_audience: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]


class ImproveCaptionRequest(BaseModel):
    caption: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    platform: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    tone: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


def _run_generation(generator: Any, **values: Any) -> dict[str, Any]:
    try:
        return generator(**values)
    except ContentStudioError as error:
        raise HTTPException(status_code=error.status_code, detail=error.message) from error


@router.get("/status")
def content_studio_status() -> dict[str, Any]:
    return get_content_studio_status()


@router.post("/captions")
def create_captions(request: CaptionRequest) -> dict[str, Any]:
    return _run_generation(
        generate_captions,
        topic=request.topic,
        platform=request.platform,
        post_type=request.post_type,
        tone=request.tone,
    )


@router.post("/hashtags")
def create_hashtags(request: HashtagRequest) -> dict[str, Any]:
    return _run_generation(
        generate_hashtags,
        topic=request.topic,
        platform=request.platform,
        caption=request.caption,
    )


@router.post("/ideas")
def create_content_ideas(request: ContentIdeasRequest) -> dict[str, Any]:
    return _run_generation(
        generate_content_ideas,
        topic=request.topic,
        platform=request.platform,
        target_audience=request.target_audience,
    )


@router.post("/improve-caption")
def create_improved_caption(request: ImproveCaptionRequest) -> dict[str, Any]:
    return _run_generation(
        improve_caption,
        caption=request.caption,
        platform=request.platform,
        tone=request.tone,
    )
