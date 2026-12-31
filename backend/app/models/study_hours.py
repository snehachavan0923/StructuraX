import datetime
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    Date,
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


class StudyHourRecord(Base):
    """Daily persisted study duration (stored in integer minutes) scoped to one student."""

    __tablename__ = "study_hour_records"
    __table_args__ = (
        UniqueConstraint("student_id", "study_date", name="uq_study_hour_records_student_date"),
        CheckConstraint(
            "duration_minutes >= 0 AND duration_minutes <= 1440",
            name="ck_study_hour_records_duration_range",
        ),
        CheckConstraint(
            "automatic_minutes >= 0 AND automatic_minutes <= 1440",
            name="ck_study_hour_records_auto_range",
        ),
        CheckConstraint(
            "manual_minutes >= 0 AND manual_minutes <= 1440",
            name="ck_study_hour_records_manual_range",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    study_date: Mapped[datetime.date] = mapped_column(Date, index=True, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    automatic_minutes: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    manual_minutes: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    student: Mapped["Student"] = relationship()


class StudySession(Base):
    """Authenticated automatic study session lifecycle tracked across learning studios."""

    __tablename__ = "study_sessions"
    __table_args__ = (
        CheckConstraint(
            "status IN ('studying', 'paused', 'idle', 'ended')",
            name="ck_study_sessions_status",
        ),
        CheckConstraint(
            "accumulated_seconds >= 0",
            name="ck_study_sessions_accumulated_non_negative",
        ),
        CheckConstraint(
            "persisted_seconds >= 0",
            name="ck_study_sessions_persisted_non_negative",
        ),
        Index(
            "uq_study_sessions_one_active_per_student",
            "student_id",
            unique=True,
            postgresql_where=text("status IN ('studying', 'paused', 'idle')"),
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
    topic_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    topic_title: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="studying")
    started_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    last_activity_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    last_heartbeat_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    ended_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    accumulated_seconds: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    persisted_seconds: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    daily_seconds: Mapped[dict[str, int]] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False
    )
    persisted_daily_minutes: Mapped[dict[str, int]] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False
    )
    last_idempotency_key: Mapped[str | None] = mapped_column(String(100), nullable=True)
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    student: Mapped["Student"] = relationship()
