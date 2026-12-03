"""Add Auth0 students table and scope learning progress to students

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-03

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "students",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("auth0_sub", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=True),
        sa.Column(
            "email_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
        sa.Column("name", sa.String(length=255), nullable=True),
        sa.Column("picture", sa.String(length=2048), nullable=True),
        sa.Column(
            "last_login_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_students"),
    )
    op.create_index("ix_students_auth0_sub", "students", ["auth0_sub"], unique=True)
    op.create_index("ix_students_email", "students", ["email"], unique=False)

    op.create_table(
        "student_learning_states",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column(
            "last_visited_topic",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=True,
        ),
        sa.Column(
            "recent_activity",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column(
            "saved_topics",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            name="fk_student_learning_states_student_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_student_learning_states"),
    )
    op.create_index(
        "ix_student_learning_states_student_id",
        "student_learning_states",
        ["student_id"],
        unique=True,
    )

    op.drop_index("ix_topic_progress_topic_id", table_name="topic_progress")
    op.add_column("topic_progress", sa.Column("student_id", sa.Integer(), nullable=True))
    op.add_column(
        "topic_progress",
        sa.Column(
            "completed_stages",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )
    op.add_column(
        "topic_progress",
        sa.Column(
            "topic_details",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    op.create_index("ix_topic_progress_student_id", "topic_progress", ["student_id"], unique=False)
    op.create_index("ix_topic_progress_topic_id", "topic_progress", ["topic_id"], unique=False)
    op.create_foreign_key(
        "fk_topic_progress_student_id",
        "topic_progress",
        "students",
        ["student_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint(
        "uq_topic_progress_student_topic",
        "topic_progress",
        ["student_id", "topic_id"],
    )

    op.add_column("execution_logs", sa.Column("student_id", sa.Integer(), nullable=True))
    op.create_index("ix_execution_logs_student_id", "execution_logs", ["student_id"], unique=False)
    op.create_foreign_key(
        "fk_execution_logs_student_id",
        "execution_logs",
        "students",
        ["student_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_execution_logs_student_id", "execution_logs", type_="foreignkey")
    op.drop_index("ix_execution_logs_student_id", table_name="execution_logs")
    op.drop_column("execution_logs", "student_id")

    op.drop_constraint("uq_topic_progress_student_topic", "topic_progress", type_="unique")
    op.drop_constraint("fk_topic_progress_student_id", "topic_progress", type_="foreignkey")
    op.drop_index("ix_topic_progress_topic_id", table_name="topic_progress")
    op.drop_index("ix_topic_progress_student_id", table_name="topic_progress")
    op.drop_column("topic_progress", "topic_details")
    op.drop_column("topic_progress", "completed_stages")
    op.drop_column("topic_progress", "student_id")
    op.create_index("ix_topic_progress_topic_id", "topic_progress", ["topic_id"], unique=True)

    op.drop_index("ix_student_learning_states_student_id", table_name="student_learning_states")
    op.drop_table("student_learning_states")
    op.drop_index("ix_students_email", table_name="students")
    op.drop_index("ix_students_auth0_sub", table_name="students")
    op.drop_table("students")
