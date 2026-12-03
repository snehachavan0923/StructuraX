from __future__ import annotations

from typing import Any

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.core.security import AuthenticatedPrincipal
from app.models.learning import ExecutionLog, TopicProgress
from app.models.student import Student, StudentLearningState


def upsert_student_from_principal(session: Session, principal: AuthenticatedPrincipal) -> Student:
    """Create or update the student record mapped to the verified Auth0 `sub` claim."""
    insert_values: dict[str, Any] = {
        "auth0_sub": principal.sub,
        "email": principal.email,
        "email_verified": principal.email_verified,
        "name": principal.name,
        "picture": principal.picture,
    }
    update_values: dict[str, Any] = {
        "last_login_at": func.now(),
        "updated_at": func.now(),
    }
    if principal.email is not None:
        update_values["email"] = principal.email
    if principal.email_verified:
        update_values["email_verified"] = True
    if principal.name is not None:
        update_values["name"] = principal.name
    if principal.picture is not None:
        update_values["picture"] = principal.picture

    stmt = (
        pg_insert(Student)
        .values(**insert_values)
        .on_conflict_do_update(
            index_elements=[Student.auth0_sub],
            set_=update_values,
        )
        .returning(Student.id)
    )
    student_id = session.execute(stmt).scalar_one()

    state_stmt = (
        pg_insert(StudentLearningState)
        .values(student_id=student_id, recent_activity=[], saved_topics=[])
        .on_conflict_do_nothing(index_elements=[StudentLearningState.student_id])
    )
    session.execute(state_stmt)
    session.commit()

    student = session.execute(select(Student).where(Student.id == student_id)).scalar_one()
    return student


def update_student_display_profile(
    session: Session,
    student: Student,
    *,
    email: str | None = None,
    email_verified: bool | None = None,
    name: str | None = None,
    picture: str | None = None,
) -> Student:
    if email is not None:
        student.email = email.strip() or None
    if email_verified is not None:
        student.email_verified = email_verified
    if name is not None:
        student.name = name.strip() or None
    if picture is not None:
        student.picture = picture.strip() or None
    session.add(student)
    session.commit()
    session.refresh(student)
    return student


def get_student_learning_state(session: Session, student_id: int) -> StudentLearningState:
    state = session.execute(
        select(StudentLearningState).where(StudentLearningState.student_id == student_id)
    ).scalar_one_or_none()
    if state is not None:
        return state

    stmt = (
        pg_insert(StudentLearningState)
        .values(student_id=student_id, recent_activity=[], saved_topics=[])
        .on_conflict_do_nothing(index_elements=[StudentLearningState.student_id])
    )
    session.execute(stmt)
    session.commit()
    return session.execute(
        select(StudentLearningState).where(StudentLearningState.student_id == student_id)
    ).scalar_one()


def upsert_student_learning_state(
    session: Session,
    student_id: int,
    *,
    last_visited_topic: dict[str, Any] | None,
    recent_activity: list[dict[str, Any]],
    saved_topics: list[str],
) -> StudentLearningState:
    stmt = (
        pg_insert(StudentLearningState)
        .values(
            student_id=student_id,
            last_visited_topic=last_visited_topic,
            recent_activity=recent_activity,
            saved_topics=saved_topics,
        )
        .on_conflict_do_update(
            index_elements=[StudentLearningState.student_id],
            set_={
                "last_visited_topic": last_visited_topic,
                "recent_activity": recent_activity,
                "saved_topics": saved_topics,
                "updated_at": func.now(),
            },
        )
    )
    session.execute(stmt)
    session.commit()
    return session.execute(
        select(StudentLearningState).where(StudentLearningState.student_id == student_id)
    ).scalar_one()


def list_student_topic_progress(session: Session, student_id: int) -> list[TopicProgress]:
    rows = session.execute(
        select(TopicProgress)
        .where(TopicProgress.student_id == student_id)
        .order_by(TopicProgress.topic_id.asc())
    ).scalars()
    return list(rows)


def upsert_student_topic_progress(
    session: Session,
    student_id: int,
    topic_id: str,
    *,
    completed_stages: list[str],
    topic_details: dict[str, Any],
) -> TopicProgress:
    concepts_viewed = len(topic_details.get("conceptsStudied", [])) > 0 or (
        "concept" in completed_stages
    )
    operations_explored = list(topic_details.get("tryItOperations", []))
    interactive_attempts = len(operations_explored)
    predictions_answered = len(topic_details.get("predictionsSolved", []))
    debugging_completed = len(topic_details.get("debuggingSolved", []))
    quiz_score = int(topic_details.get("quizScore") or 0)
    quiz_total = int(topic_details.get("quizTotal") or 0)

    stmt = (
        pg_insert(TopicProgress)
        .values(
            student_id=student_id,
            topic_id=topic_id,
            completed_stages=completed_stages,
            topic_details=topic_details,
            concepts_viewed=concepts_viewed,
            operations_explored=operations_explored,
            interactive_attempts=interactive_attempts,
            predictions_answered=predictions_answered,
            debugging_completed=debugging_completed,
            quiz_score=quiz_score,
            quiz_total=quiz_total,
        )
        .on_conflict_do_update(
            constraint="uq_topic_progress_student_topic",
            set_={
                "completed_stages": completed_stages,
                "topic_details": topic_details,
                "concepts_viewed": concepts_viewed,
                "operations_explored": operations_explored,
                "interactive_attempts": interactive_attempts,
                "predictions_answered": predictions_answered,
                "debugging_completed": debugging_completed,
                "quiz_score": quiz_score,
                "quiz_total": quiz_total,
                "updated_at": func.now(),
            },
        )
    )
    session.execute(stmt)
    session.commit()
    return session.execute(
        select(TopicProgress).where(
            TopicProgress.student_id == student_id,
            TopicProgress.topic_id == topic_id,
        )
    ).scalar_one()


def delete_student_topic_progress(session: Session, student_id: int, topic_id: str) -> None:
    session.execute(
        delete(TopicProgress).where(
            TopicProgress.student_id == student_id,
            TopicProgress.topic_id == topic_id,
        )
    )
    session.commit()


def record_execution_log(
    session: Session,
    *,
    student_id: int | None,
    topic_id: str,
    operation: str,
    input_state: dict[str, Any],
    output_state: dict[str, Any],
    event_count: int,
    is_valid: bool,
) -> ExecutionLog:
    entry = ExecutionLog(
        student_id=student_id,
        topic_id=topic_id,
        operation=operation,
        input_state=input_state,
        output_state=output_state,
        event_count=event_count,
        is_valid=is_valid,
    )
    session.add(entry)
    session.commit()
    session.refresh(entry)
    return entry


def list_student_execution_logs(
    session: Session,
    *,
    student_id: int,
    limit: int = 25,
) -> list[ExecutionLog]:
    rows = session.execute(
        select(ExecutionLog)
        .where(ExecutionLog.student_id == student_id)
        .order_by(ExecutionLog.created_at.desc(), ExecutionLog.id.desc())
        .limit(limit)
    ).scalars()
    return list(rows)
