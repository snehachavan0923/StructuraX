from __future__ import annotations

import datetime
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.api.v1.endpoints.study_hours import build_today_summary, session_to_out
from app.core.database import get_session
from app.models.student import Student
from app.repositories.study_hours_repository import (
    end_study_session,
    get_active_study_session,
    get_study_record_by_date,
    heartbeat_study_session,
    pause_study_session,
    recover_study_session,
    resume_study_session,
    start_study_session,
)
from app.schemas.study_hours import (
    StudySessionActionResponse,
    StudySessionEndRequest,
    StudySessionHeartbeatRequest,
    StudySessionPauseRequest,
    StudySessionRecoverRequest,
    StudySessionResumeRequest,
    StudySessionStartRequest,
)

router = APIRouter(prefix="/study-sessions", tags=["study-sessions"])


def _today_payload(session: Session, student_id: int) -> tuple[datetime.date, object]:
    today = datetime.date.today()
    rec = get_study_record_by_date(session, student_id, today)
    return today, rec


@router.get("/current", response_model=StudySessionActionResponse)
def get_current_study_session(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> StudySessionActionResponse:
    active = get_active_study_session(session, current_student.id)
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(active) if active is not None else None,
        today=build_today_summary(today_rec, today),
    )


@router.post("/start", response_model=StudySessionActionResponse)
def start_my_study_session(
    payload: StudySessionStartRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> StudySessionActionResponse:
    row = start_study_session(
        session,
        current_student.id,
        topic_id=payload.topic_id,
        topic_title=payload.topic_title,
    )
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row),
        today=build_today_summary(today_rec, today),
    )


@router.post("/{session_id}/heartbeat", response_model=StudySessionActionResponse)
def heartbeat_my_study_session(
    payload: StudySessionHeartbeatRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    session_id: Annotated[uuid.UUID, Path()],
) -> StudySessionActionResponse:
    try:
        row = heartbeat_study_session(
            session,
            current_student.id,
            session_id,
            topic_id=payload.topic_id,
            topic_title=payload.topic_title,
            idempotency_key=payload.idempotency_key,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found")
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row),
        today=build_today_summary(today_rec, today),
    )


@router.post("/{session_id}/pause", response_model=StudySessionActionResponse)
def pause_my_study_session(
    payload: StudySessionPauseRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    session_id: Annotated[uuid.UUID, Path()],
) -> StudySessionActionResponse:
    try:
        row = pause_study_session(
            session,
            current_student.id,
            session_id,
            reason=payload.reason,
            idempotency_key=payload.idempotency_key,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found")
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row),
        today=build_today_summary(today_rec, today),
    )


@router.post("/{session_id}/resume", response_model=StudySessionActionResponse)
def resume_my_study_session(
    payload: StudySessionResumeRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    session_id: Annotated[uuid.UUID, Path()],
) -> StudySessionActionResponse:
    try:
        row = resume_study_session(
            session,
            current_student.id,
            session_id,
            topic_id=payload.topic_id,
            topic_title=payload.topic_title,
            idempotency_key=payload.idempotency_key,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found")
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row),
        today=build_today_summary(today_rec, today),
    )


@router.post("/{session_id}/end", response_model=StudySessionActionResponse)
def end_my_study_session(
    payload: StudySessionEndRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    session_id: Annotated[uuid.UUID, Path()],
) -> StudySessionActionResponse:
    row, already_ended = end_study_session(
        session,
        current_student.id,
        session_id,
        idempotency_key=payload.idempotency_key,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found")
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row),
        today=build_today_summary(today_rec, today),
        already_ended=already_ended,
    )


@router.post("/recover", response_model=StudySessionActionResponse)
def recover_my_study_session(
    payload: StudySessionRecoverRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> StudySessionActionResponse:
    row = recover_study_session(
        session,
        current_student.id,
        finalize=payload.finalize,
        client_last_activity_at=payload.client_last_activity_at,
        topic_id=payload.topic_id,
        topic_title=payload.topic_title,
    )
    today = datetime.date.today()
    today_rec = get_study_record_by_date(session, current_student.id, today)
    return StudySessionActionResponse(
        session=session_to_out(row) if row is not None else None,
        today=build_today_summary(today_rec, today),
    )
