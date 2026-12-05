from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import get_current_student
from app.models.student import Student
from app.schemas.ai_tutor import TutorChatRequest, TutorChatResponse
from app.services.ai_tutor_service import gemini_tutor_service

router = APIRouter(prefix="/ai-tutor", tags=["ai-tutor"])


@router.post("/chat", response_model=TutorChatResponse)
async def chat_with_tutor(
    payload: TutorChatRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
) -> TutorChatResponse:
    del current_student
    result = await gemini_tutor_service.chat(payload)
    return TutorChatResponse.model_validate(result)
