
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import models
from app.database import get_db

router = APIRouter(tags=["dataset history"])


@router.get("/datasets/history")
def get_dataset_history(
    db: Session = Depends(get_db),
) -> dict:

    datasets = (
        db.query(models.Dataset)
        .order_by(
            models.Dataset.uploaded_at.desc(),
            models.Dataset.id.desc(),
        )
        .all()
    )

    history = []

    for dataset in datasets:
        history.append(
            {
                "dataset_id": dataset.id,
                "filename": dataset.filename,
                "uploaded_at": dataset.uploaded_at.isoformat(),
                "total_rows": dataset.total_rows,
            }
        )

    return {
        "total_datasets": len(history),
        "datasets": history,
    }
