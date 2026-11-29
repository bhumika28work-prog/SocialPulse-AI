
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app import models

from app.api.routes.analytics import router as analytics_router
from app.api.routes.content_studio import router as content_studio_router
from app.api.routes.dataset_history import router as dataset_history_router
from app.api.routes.health import router as health_router
from app.api.routes.prediction import router as prediction_router
from app.api.routes.upload import router as upload_router
from app.api.routes.ai_test import router as ai_test_router

app = FastAPI(title="SocialPulse AI API")


@app.on_event("startup")
def create_database_tables():
    Base.metadata.create_all(bind=engine)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173","http://127.0.0.1:5173","https://social-pulse-ai-teal.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "SocialPulse AI API"}


@app.get("/health")
def legacy_health_check() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(health_router, prefix="/api")
app.include_router(upload_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(prediction_router, prefix="/api")
app.include_router(content_studio_router, prefix="/api")
app.include_router(ai_test_router, prefix="/api")
app.include_router(dataset_history_router, prefix="/api")


