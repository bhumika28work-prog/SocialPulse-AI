
from datetime import datetime

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship, Mapped, mapped_column

from app.database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False)

    posts = relationship(
        "Post",
        back_populates="dataset",
        cascade="all, delete-orphan",
    )
    analytics = relationship(
        "AnalyticsRecord",
        back_populates="dataset",
        cascade="all, delete-orphan",
    )


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[int] = mapped_column(
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    post_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    platform: Mapped[str | None] = mapped_column(String(100), nullable=True)
    caption: Mapped[str | None] = mapped_column(Text, nullable=True)
    post_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    hashtags: Mapped[str | None] = mapped_column(Text, nullable=True)

    likes: Mapped[int] = mapped_column(Integer, default=0)
    comments: Mapped[int] = mapped_column(Integer, default=0)
    shares: Mapped[int] = mapped_column(Integer, default=0)
    reach: Mapped[int] = mapped_column(Integer, default=0)
    impressions: Mapped[int] = mapped_column(Integer, default=0)

    audience_comments: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    posting_date: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    dataset = relationship("Dataset", back_populates="posts")


class AnalyticsRecord(Base):
    __tablename__ = "analytics_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[int] = mapped_column(
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    total_posts: Mapped[int] = mapped_column(Integer, nullable=False)
    total_engagement: Mapped[int] = mapped_column(Integer, nullable=False)
    average_engagement_rate: Mapped[float] = mapped_column(Float, nullable=False)

    analytics_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    dataset = relationship("Dataset", back_populates="analytics")

