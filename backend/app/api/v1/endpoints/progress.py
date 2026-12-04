from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_session
from app.models.student import Student
from app.repositories.student_repository import (
    delete_student_bookmark,
    delete_student_topic_progress,
    get_student_learning_state,
    list_student_activities,
    list_student_bookmarks,
    list_student_execution_logs,
    list_student_topic_progress,
    record_student_activity,
    save_student_bookmark,
    upsert_student_learning_state,
    upsert_student_topic_progress,
)
from app.schemas.progress import (
    ActivityCreateRequest,
    ActivityResponse,
    BookmarkResponse,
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
    bookmarks = list_student_bookmarks(session, current_student.id)
    activities = list_student_activities(session, current_student.id)
    return ProgressSnapshotResponse(
        student_id=current_student.id,
        last_visited_topic=state.last_visited_topic,
        recent_activity=[
            {
                "id": str(activity.id),
                "topicId": activity.topic_id or "",
                "topicTitle": activity.topic_id or "Learning",
                "stageTitle": activity.stage_or_operation or activity.description,
                "timestamp": activity.timestamp.isoformat(),
            }
            for activity in activities
        ],
        saved_topics=[bookmark.topic_id for bookmark in bookmarks],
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


@router.get("/bookmarks", response_model=list[BookmarkResponse])
def list_my_bookmarks(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> list[BookmarkResponse]:
    return [
        BookmarkResponse.model_validate(row)
        for row in list_student_bookmarks(session, current_student.id)
    ]


@router.put("/bookmarks/{topic_id}", response_model=BookmarkResponse)
def save_my_bookmark(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    topic_id: str = Path(min_length=1, max_length=50, pattern=r"^[a-z0-9-]+$"),
) -> BookmarkResponse:
    row = save_student_bookmark(session, current_student.id, topic_id)
    return BookmarkResponse.model_validate(row)


@router.delete("/bookmarks/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_my_bookmark(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    topic_id: str = Path(min_length=1, max_length=50, pattern=r"^[a-z0-9-]+$"),
) -> Response:
    delete_student_bookmark(session, current_student.id, topic_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/activities", response_model=list[ActivityResponse])
def list_my_activities(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> list[ActivityResponse]:
    return [
        ActivityResponse.model_validate(row)
        for row in list_student_activities(session, current_student.id)
    ]


@router.post("/activities", response_model=ActivityResponse, status_code=status.HTTP_201_CREATED)
def create_my_activity(
    payload: ActivityCreateRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> ActivityResponse:
    row = record_student_activity(
        session,
        student_id=current_student.id,
        activity_type=payload.activity_type,
        topic_id=payload.topic_id,
        description=payload.description,
        stage_or_operation=payload.stage_or_operation,
    )
    return ActivityResponse.model_validate(row)
