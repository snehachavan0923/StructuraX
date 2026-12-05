import datetime
import importlib.util
import threading
import uuid
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from app.core.config import settings
from app.models import Base, Student, StudentActivity, TopicProgress
from app.repositories.student_repository import (
    list_student_topic_progress,
    record_student_activity,
    upsert_student_topic_progress,
)
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

_ACTIVITY_INDEXES = (
    "uq_student_activities_student_type_topic_stage",
    "uq_student_activities_student_type_topic_null_stage",
    "uq_student_activities_student_type_null_topic_stage",
    "uq_student_activities_student_type_null_topic_null_stage",
)


@pytest.fixture
def isolated_postgres_engine() -> Iterator[Engine]:
    admin_engine = create_engine(settings.database_url)
    if admin_engine.dialect.name != "postgresql":
        admin_engine.dispose()
        pytest.skip("Student activity concurrency tests require PostgreSQL.")

    schema = f"test_activity_{uuid.uuid4().hex}"
    try:
        with admin_engine.begin() as connection:
            connection.execute(text(f'CREATE SCHEMA "{schema}"'))
    except SQLAlchemyError as exc:
        admin_engine.dispose()
        pytest.skip(f"Cannot create isolated PostgreSQL test schema ({type(exc).__name__}).")

    test_engine = create_engine(
        settings.database_url,
        connect_args={"options": f"-csearch_path={schema}"},
        pool_size=4,
    )
    try:
        Base.metadata.create_all(test_engine)
        yield test_engine
    finally:
        test_engine.dispose()
        with admin_engine.begin() as connection:
            connection.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        admin_engine.dispose()


def _create_student(session: Session) -> int:
    student = Student(auth0_sub=f"student-activity-test-{uuid.uuid4()}")
    session.add(student)
    session.commit()
    return student.id


def test_recording_same_activity_repeatedly_is_idempotent(
    isolated_postgres_engine: Engine,
) -> None:
    with Session(isolated_postgres_engine) as session:
        student_id = _create_student(session)
        first = record_student_activity(
            session,
            student_id=student_id,
            activity_type="operation_executed",
            topic_id="stacks",
            description="Executed push",
            stage_or_operation="push",
        )
        second = record_student_activity(
            session,
            student_id=student_id,
            activity_type="operation_executed",
            topic_id="stacks",
            description="Executed push",
            stage_or_operation="push",
        )
        count = session.scalar(
            select(func.count())
            .select_from(StudentActivity)
            .where(StudentActivity.student_id == student_id)
        )

    assert first.id == second.id
    assert count == 1


def test_concurrent_activity_creation_produces_one_logical_record(
    isolated_postgres_engine: Engine,
) -> None:
    with Session(isolated_postgres_engine) as session:
        student_id = _create_student(session)

    start = threading.Barrier(2)

    def create_activity() -> uuid.UUID:
        with Session(isolated_postgres_engine) as session:
            start.wait(timeout=5)
            activity = record_student_activity(
                session,
                student_id=student_id,
                activity_type="operation_executed",
                topic_id="queues",
                description="Executed enqueue",
                stage_or_operation="enqueue",
            )
            return activity.id

    from concurrent.futures import ThreadPoolExecutor

    with ThreadPoolExecutor(max_workers=2) as executor:
        first, second = [future.result(timeout=10) for future in (
            executor.submit(create_activity),
            executor.submit(create_activity),
        )]

    with Session(isolated_postgres_engine) as session:
        count = session.scalar(
            select(func.count())
            .select_from(StudentActivity)
            .where(StudentActivity.student_id == student_id)
        )

    assert first == second
    assert count == 1


def test_migration_merges_duplicate_activity_rows_and_preserves_information(
    isolated_postgres_engine: Engine,
) -> None:
    with isolated_postgres_engine.begin() as connection:
        for index_name in _ACTIVITY_INDEXES:
            connection.execute(text(f'DROP INDEX "{index_name}"'))

    first_time = datetime.datetime(2026, 12, 1, tzinfo=datetime.UTC)
    latest_time = datetime.datetime(2026, 12, 2, tzinfo=datetime.UTC)
    first_id = uuid.uuid4()
    second_id = uuid.uuid4()
    with Session(isolated_postgres_engine) as session:
        student_id = _create_student(session)
        session.add_all(
            [
                StudentActivity(
                    id=first_id,
                    student_id=student_id,
                    activity_type="stage_completed",
                    topic_id="trees",
                    description="Completed concept stage",
                    stage_or_operation="concept",
                    timestamp=first_time,
                ),
                StudentActivity(
                    id=second_id,
                    student_id=student_id,
                    activity_type="stage_completed",
                    topic_id="trees",
                    description="Reviewed concept stage",
                    stage_or_operation="concept",
                    timestamp=latest_time,
                ),
            ]
        )
        session.commit()

    migration_path = (
        Path(__file__).parents[1]
        / "migrations"
        / "versions"
        / "0005_dedupe_student_activities.py"
    )
    spec = importlib.util.spec_from_file_location("student_activity_migration", migration_path)
    assert spec is not None and spec.loader is not None
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)

    with isolated_postgres_engine.begin() as connection:
        with Operations.context(MigrationContext.configure(connection)):
            migration.upgrade()

    with Session(isolated_postgres_engine) as session:
        rows = list(
            session.scalars(
                select(StudentActivity).where(StudentActivity.student_id == student_id)
            )
        )
        remaining_count = len(rows)

    assert remaining_count == 1
    assert rows[0].description == "Completed concept stage | Reviewed concept stage"
    assert rows[0].timestamp == latest_time


def test_existing_student_progress_is_retrievable_after_activity_recording(
    isolated_postgres_engine: Engine,
) -> None:
    with Session(isolated_postgres_engine) as session:
        student_id = _create_student(session)
        upsert_student_topic_progress(
            session,
            student_id,
            "trees",
            completed_stages=["concept", "animation"],
            topic_details={
                "conceptsStudied": ["binary search tree"],
                "tryItOperations": ["insert"],
            },
        )
        record_student_activity(
            session,
            student_id=student_id,
            activity_type="stage_completed",
            topic_id="trees",
            description="Completed concept stage",
            stage_or_operation="concept",
        )
        progress = list_student_topic_progress(session, student_id)

    assert len(progress) == 1
    assert isinstance(progress[0], TopicProgress)
    assert progress[0].completed_stages == ["concept", "animation"]
    assert progress[0].topic_details["conceptsStudied"] == ["binary search tree"]
