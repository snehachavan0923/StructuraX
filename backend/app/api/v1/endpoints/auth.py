from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_session
from app.models.student import Student
from app.repositories.student_repository import update_student_display_profile
from app.schemas.auth import StudentProfileResponse, StudentProfileSyncRequest

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/me", response_model=StudentProfileResponse)
def read_current_student_profile(
    current_student: Annotated[Student, Depends(get_current_student)],
) -> Student:
    return current_student


@router.put("/me", response_model=StudentProfileResponse)
def sync_current_student_profile(
    payload: StudentProfileSyncRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> Student:
    return update_student_display_profile(
        session,
        current_student,
        email=payload.email,
        email_verified=payload.email_verified,
        name=payload.name,
        picture=payload.picture,
    )
