from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_session
from app.models.student import Student
from app.repositories.student_repository import (
    delete_student_topic_progress,
    get_student_learning_state,
    list_student_execution_logs,
    list_student_topic_progress,
    upsert_student_learning_state,
    upsert_student_topic_progress,
)
from app.schemas.progress import (
    ExecutionLogResponse,
    LearningStateUpdateRequest,
    ProgressSnapshotResponse,
    TopicProgressItem,
    TopicProgressUpsertRequest,
)

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=ProgressSnapshotResponse)
def get_my_progress(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> ProgressSnapshotResponse:
    state = get_student_learning_state(session, current_student.id)
    topic_rows = list_student_topic_progress(session, current_student.id)
    topics = {
        row.topic_id: TopicProgressItem(
            topic_id=row.topic_id,
            completed_stages=list(row.completed_stages or []),
            topic_details=dict(row.topic_details or {}),
            concepts_viewed=row.concepts_viewed,
            operations_explored=list(row.operations_explored or []),
            interactive_attempts=row.interactive_attempts,
            predictions_answered=row.predictions_answered,
            debugging_completed=row.debugging_completed,
            quiz_score=row.quiz_score,
            quiz_total=row.quiz_total,
            updated_at=row.updated_at,
        )
        for row in topic_rows
    }
    return ProgressSnapshotResponse(
        student_id=current_student.id,
        last_visited_topic=state.last_visited_topic,
        recent_activity=list(state.recent_activity or []),
        saved_topics=list(state.saved_topics or []),
        topics=topics,
    )


@router.put("/state", response_model=ProgressSnapshotResponse)
def update_my_learning_state(
    payload: LearningStateUpdateRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> ProgressSnapshotResponse:
    upsert_student_learning_state(
        session,
        current_student.id,
        last_visited_topic=(
            payload.last_visited_topic.model_dump() if payload.last_visited_topic else None
        ),
        recent_activity=[item.model_dump() for item in payload.recent_activity],
        saved_topics=payload.saved_topics,
    )
    return get_my_progress(current_student=current_student, session=session)


@router.put("/topics/{topic_id}", response_model=TopicProgressItem)
def upsert_my_topic_progress(
    payload: TopicProgressUpsertRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    topic_id: str = Path(min_length=1, max_length=50, pattern=r"^[a-z0-9-]+$"),
) -> TopicProgressItem:
    row = upsert_student_topic_progress(
        session,
        current_student.id,
        topic_id,
        completed_stages=payload.completed_stages,
        topic_details=payload.topic_details.model_dump(),
    )
    return TopicProgressItem(
        topic_id=row.topic_id,
        completed_stages=list(row.completed_stages or []),
        topic_details=dict(row.topic_details or {}),
        concepts_viewed=row.concepts_viewed,
        operations_explored=list(row.operations_explored or []),
        interactive_attempts=row.interactive_attempts,
        predictions_answered=row.predictions_answered,
        debugging_completed=row.debugging_completed,
        quiz_score=row.quiz_score,
        quiz_total=row.quiz_total,
        updated_at=row.updated_at,
    )


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def reset_my_topic_progress(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    topic_id: str = Path(min_length=1, max_length=50, pattern=r"^[a-z0-9-]+$"),
) -> Response:
    delete_student_topic_progress(session, current_student.id, topic_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/executions", response_model=list[ExecutionLogResponse])
def list_my_executions(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> list[ExecutionLogResponse]:
    rows = list_student_execution_logs(session, student_id=current_student.id)
    return [ExecutionLogResponse.model_validate(row) for row in rows]
