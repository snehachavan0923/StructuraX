import datetime
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.student import Student


class TopicProgress(Base):
    __tablename__ = "topic_progress"
    __table_args__ = (
        UniqueConstraint("student_id", "topic_id", name="uq_topic_progress_student_topic"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    topic_id: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    completed_stages: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    topic_details: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    concepts_viewed: Mapped[bool] = mapped_column(Boolean, default=False)
    operations_explored: Mapped[list[str]] = mapped_column(JSONB, default=list)
    interactive_attempts: Mapped[int] = mapped_column(Integer, default=0)
    predictions_answered: Mapped[int] = mapped_column(Integer, default=0)
    debugging_completed: Mapped[int] = mapped_column(Integer, default=0)
    quiz_score: Mapped[int] = mapped_column(Integer, default=0)
    quiz_total: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    student: Mapped["Student | None"] = relationship(back_populates="topic_progress")


class ExecutionLog(Base):
    __tablename__ = "execution_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    topic_id: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    operation: Mapped[str] = mapped_column(String(50), nullable=False)
    input_state: Mapped[dict] = mapped_column(JSONB, default=dict)
    output_state: Mapped[dict] = mapped_column(JSONB, default=dict)
    event_count: Mapped[int] = mapped_column(Integer, default=0)
    is_valid: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class StudentBookmark(Base):
    __tablename__ = "student_bookmarks"
    __table_args__ = (
        UniqueConstraint("student_id", "topic_id", name="uq_student_bookmark_student_topic"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    student_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    topic_id: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    student: Mapped["Student"] = relationship()


class StudentActivity(Base):
    __tablename__ = "student_activities"
    __table_args__ = (
        Index(
            "uq_student_activities_student_type_topic_stage",
            "student_id",
            "activity_type",
            "topic_id",
            "stage_or_operation",
            unique=True,
            postgresql_where=text("topic_id IS NOT NULL AND stage_or_operation IS NOT NULL"),
        ),
        Index(
            "uq_student_activities_student_type_topic_null_stage",
            "student_id",
            "activity_type",
            "topic_id",
            unique=True,
            postgresql_where=text("topic_id IS NOT NULL AND stage_or_operation IS NULL"),
        ),
        Index(
            "uq_student_activities_student_type_null_topic_stage",
            "student_id",
            "activity_type",
            "stage_or_operation",
            unique=True,
            postgresql_where=text("topic_id IS NULL AND stage_or_operation IS NOT NULL"),
        ),
        Index(
            "uq_student_activities_student_type_null_topic_null_stage",
            "student_id",
            "activity_type",
            unique=True,
            postgresql_where=text("topic_id IS NULL AND stage_or_operation IS NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    student_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    activity_type: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    topic_id: Mapped[str | None] = mapped_column(String(50), index=True, nullable=True)
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    stage_or_operation: Mapped[str | None] = mapped_column(String(200), nullable=True)
    timestamp: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    student: Mapped["Student"] = relationship()
