"""Add study_sessions table and automatic/manual source columns on study_hour_records.

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-31
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "study_hour_records",
        sa.Column(
            "automatic_minutes",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
    )
    op.add_column(
        "study_hour_records",
        sa.Column(
            "manual_minutes",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
    )
    # Backfill pre-existing manually entered rows without overwriting durations
    op.execute(sa.text("UPDATE study_hour_records SET manual_minutes = duration_minutes"))
    op.create_check_constraint(
        "ck_study_hour_records_auto_range",
        "study_hour_records",
        "automatic_minutes >= 0 AND automatic_minutes <= 1440",
    )
    op.create_check_constraint(
        "ck_study_hour_records_manual_range",
        "study_hour_records",
        "manual_minutes >= 0 AND manual_minutes <= 1440",
    )

    op.create_table(
        "study_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("topic_id", sa.String(length=64), nullable=True),
        sa.Column("topic_title", sa.String(length=120), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "last_activity_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "last_heartbeat_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("accumulated_seconds", sa.Integer(), server_default="0", nullable=False),
        sa.Column("persisted_seconds", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "daily_seconds",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "persisted_daily_minutes",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column("last_idempotency_key", sa.String(length=100), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "status IN ('studying', 'paused', 'idle', 'ended')",
            name="ck_study_sessions_status",
        ),
        sa.CheckConstraint(
            "accumulated_seconds >= 0",
            name="ck_study_sessions_accumulated_non_negative",
        ),
        sa.CheckConstraint(
            "persisted_seconds >= 0",
            name="ck_study_sessions_persisted_non_negative",
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            name="fk_study_sessions_student_id_students",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_study_sessions"),
    )
    op.create_index("ix_study_sessions_student_id", "study_sessions", ["student_id"])
    op.create_index(
        "uq_study_sessions_one_active_per_student",
        "study_sessions",
        ["student_id"],
        unique=True,
        postgresql_where=sa.text("status IN ('studying', 'paused', 'idle')"),
    )


def downgrade() -> None:
    op.drop_index("uq_study_sessions_one_active_per_student", table_name="study_sessions")
    op.drop_index("ix_study_sessions_student_id", table_name="study_sessions")
    op.drop_table("study_sessions")
    op.drop_constraint("ck_study_hour_records_manual_range", "study_hour_records", type_="check")
    op.drop_constraint("ck_study_hour_records_auto_range", "study_hour_records", type_="check")
    op.drop_column("study_hour_records", "manual_minutes")
    op.drop_column("study_hour_records", "automatic_minutes")
