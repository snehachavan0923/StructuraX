"""Deduplicate logical student activities and enforce idempotency.

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-05
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_ACTIVITY_KEYS = ("student_id", "activity_type", "topic_id", "stage_or_operation")


def upgrade() -> None:
    key_partition = ", ".join(_ACTIVITY_KEYS)
    null_safe_match = " AND ".join(
        f"activity.{column} IS NOT DISTINCT FROM duplicate_groups.{column}"
        for column in _ACTIVITY_KEYS
    )

    op.execute(
        sa.text(
            f"""
            WITH duplicate_groups AS (
                SELECT
                    {key_partition},
                    left(string_agg(DISTINCT description, ' | ' ORDER BY description), 500)
                        AS merged_description,
                    max(timestamp) AS latest_timestamp
                FROM student_activities
                GROUP BY {key_partition}
                HAVING count(*) > 1
            ),
            ranked AS (
                SELECT
                    id,
                    {key_partition},
                    row_number() OVER (
                        PARTITION BY {key_partition}
                        ORDER BY timestamp DESC, id
                    ) AS duplicate_number
                FROM student_activities
            )
            UPDATE student_activities AS activity
            SET
                description = duplicate_groups.merged_description,
                timestamp = duplicate_groups.latest_timestamp
            FROM duplicate_groups, ranked
            WHERE ranked.duplicate_number = 1
              AND activity.id = ranked.id
              AND {null_safe_match}
            """
        )
    )
    op.execute(
        sa.text(
            f"""
            WITH ranked AS (
                SELECT
                    id,
                    row_number() OVER (
                        PARTITION BY {key_partition}
                        ORDER BY timestamp DESC, id
                    ) AS duplicate_number
                FROM student_activities
            )
            DELETE FROM student_activities
            WHERE id IN (
                SELECT id FROM ranked WHERE duplicate_number > 1
            )
            """
        )
    )

    indexes = (
        (
            "uq_student_activities_student_type_topic_stage",
            ("student_id", "activity_type", "topic_id", "stage_or_operation"),
            "topic_id IS NOT NULL AND stage_or_operation IS NOT NULL",
        ),
        (
            "uq_student_activities_student_type_topic_null_stage",
            ("student_id", "activity_type", "topic_id"),
            "topic_id IS NOT NULL AND stage_or_operation IS NULL",
        ),
        (
            "uq_student_activities_student_type_null_topic_stage",
            ("student_id", "activity_type", "stage_or_operation"),
            "topic_id IS NULL AND stage_or_operation IS NOT NULL",
        ),
        (
            "uq_student_activities_student_type_null_topic_null_stage",
            ("student_id", "activity_type"),
            "topic_id IS NULL AND stage_or_operation IS NULL",
        ),
    )
    for name, columns, predicate in indexes:
        op.create_index(
            name,
            "student_activities",
            list(columns),
            unique=True,
            postgresql_where=sa.text(predicate),
        )


def downgrade() -> None:
    for name in (
        "uq_student_activities_student_type_null_topic_null_stage",
        "uq_student_activities_student_type_null_topic_stage",
        "uq_student_activities_student_type_topic_null_stage",
        "uq_student_activities_student_type_topic_stage",
    ):
        op.drop_index(name, table_name="student_activities")
