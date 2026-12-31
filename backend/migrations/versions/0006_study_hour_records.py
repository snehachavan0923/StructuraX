"""Add persisted study_hour_records table for Segment Tree study analytics.

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "study_hour_records",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("study_date", sa.Date(), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "duration_minutes >= 0 AND duration_minutes <= 1440",
            name="ck_study_hour_records_duration_range",
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            name="fk_study_hour_records_student_id_students",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_study_hour_records"),
        sa.UniqueConstraint(
            "student_id",
            "study_date",
            name="uq_study_hour_records_student_date",
        ),
    )
    op.create_index(
        "ix_study_hour_records_student_id",
        "study_hour_records",
        ["student_id"],
        unique=False,
    )
    op.create_index(
        "ix_study_hour_records_study_date",
        "study_hour_records",
        ["study_date"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_study_hour_records_study_date", table_name="study_hour_records")
    op.drop_index("ix_study_hour_records_student_id", table_name="study_hour_records")
    op.drop_table("study_hour_records")
