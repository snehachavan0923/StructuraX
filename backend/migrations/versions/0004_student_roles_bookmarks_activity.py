"""Add student roles, bookmarks, activities, and stable UUID identities.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-05
"""

import datetime
import uuid
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "students",
        sa.Column("student_uuid", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "students",
        sa.Column(
            "role",
            sa.String(length=32),
            server_default=sa.text("'student'"),
            nullable=False,
        ),
    )
    op.add_column(
        "students",
        sa.Column(
            "account_status",
            sa.String(length=32),
            server_default=sa.text("'active'"),
            nullable=False,
        ),
    )

    bind = op.get_bind()
    student_ids = bind.execute(sa.text("SELECT id FROM students")).scalars().all()
    for student_id in student_ids:
        bind.execute(
            sa.text("UPDATE students SET student_uuid = :student_uuid WHERE id = :student_id"),
            {"student_uuid": uuid.uuid4(), "student_id": student_id},
        )

    op.alter_column(
        "students",
        "student_uuid",
        existing_type=postgresql.UUID(as_uuid=True),
        nullable=False,
    )
    op.create_index("ix_students_student_uuid", "students", ["student_uuid"], unique=True)

    op.create_table(
        "student_bookmarks",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("topic_id", sa.String(length=50), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            name="fk_student_bookmarks_student_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_student_bookmarks"),
        sa.UniqueConstraint(
            "student_id",
            "topic_id",
            name="uq_student_bookmark_student_topic",
        ),
    )
    op.create_index(
        "ix_student_bookmarks_student_id",
        "student_bookmarks",
        ["student_id"],
        unique=False,
    )
    op.create_index(
        "ix_student_bookmarks_topic_id",
        "student_bookmarks",
        ["topic_id"],
        unique=False,
    )

    op.create_table(
        "student_activities",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("activity_type", sa.String(length=50), nullable=False),
        sa.Column("topic_id", sa.String(length=50), nullable=True),
        sa.Column("description", sa.String(length=500), nullable=False),
        sa.Column("stage_or_operation", sa.String(length=200), nullable=True),
        sa.Column(
            "timestamp",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            name="fk_student_activities_student_id",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_student_activities"),
    )
    op.create_index(
        "ix_student_activities_student_id",
        "student_activities",
        ["student_id"],
        unique=False,
    )
    op.create_index(
        "ix_student_activities_topic_id",
        "student_activities",
        ["topic_id"],
        unique=False,
    )
    op.create_index(
        "ix_student_activities_activity_type",
        "student_activities",
        ["activity_type"],
        unique=False,
    )

    # Preserve existing unambiguously student-owned JSON state in owned tables.
    states = bind.execute(
        sa.text(
            "SELECT student_id, saved_topics, recent_activity "
            "FROM student_learning_states"
        )
    ).mappings()
    now = datetime.datetime.now(datetime.UTC)
    for state in states:
        student_id = state["student_id"]
        for topic_id in state["saved_topics"] or []:
            if isinstance(topic_id, str):
                bind.execute(
                    sa.text(
                        "INSERT INTO student_bookmarks (id, student_id, topic_id, created_at) "
                        "VALUES (:id, :student_id, :topic_id, :created_at) "
                        "ON CONFLICT (student_id, topic_id) DO NOTHING"
                    ),
                    {
                        "id": uuid.uuid4(),
                        "student_id": student_id,
                        "topic_id": topic_id,
                        "created_at": now,
                    },
                )
        for item in state["recent_activity"] or []:
            if not isinstance(item, dict):
                continue
            topic_id = item.get("topicId")
            stage_title = item.get("stageTitle")
            description = stage_title or item.get("topicTitle") or "Learning activity"
            bind.execute(
                sa.text(
                    "INSERT INTO student_activities "
                    "(id, student_id, activity_type, topic_id, description, "
                    "stage_or_operation, timestamp) "
                    "VALUES (:id, :student_id, :activity_type, :topic_id, :description, "
                    ":stage_or_operation, :timestamp)"
                ),
                {
                    "id": uuid.uuid4(),
                    "student_id": student_id,
                    "activity_type": "stage_completed",
                    "topic_id": topic_id if isinstance(topic_id, str) else None,
                    "description": str(description),
                    "stage_or_operation": stage_title if isinstance(stage_title, str) else None,
                    "timestamp": now,
                },
            )


def downgrade() -> None:
    op.drop_index("ix_student_activities_activity_type", table_name="student_activities")
    op.drop_index("ix_student_activities_topic_id", table_name="student_activities")
    op.drop_index("ix_student_activities_student_id", table_name="student_activities")
    op.drop_table("student_activities")
    op.drop_index("ix_student_bookmarks_topic_id", table_name="student_bookmarks")
    op.drop_index("ix_student_bookmarks_student_id", table_name="student_bookmarks")
    op.drop_table("student_bookmarks")
    op.drop_index("ix_students_student_uuid", table_name="students")
    op.drop_column("students", "account_status")
    op.drop_column("students", "role")
    op.drop_column("students", "student_uuid")
