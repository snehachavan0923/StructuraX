from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class TutorHistoryMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["student", "tutor"]
    content: str = Field(min_length=1, max_length=2000)


class TutorChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=1, max_length=2000)
    topic_id: str = Field(
        min_length=1,
        max_length=50,
        pattern=r"^[a-z0-9-]+$",
    )
    learning_stage: str = Field(min_length=1, max_length=50)
    selected_operation: str | None = Field(default=None, max_length=100)
    execution_context: dict[str, object] | None = None
    history: list[TutorHistoryMessage] = Field(default_factory=list, max_length=10)


class TutorChatResponse(BaseModel):
    answer: str
    provider: Literal["live_gemini", "curated_offline"]
    model: str | None = None
    fallback_reason: str | None = None
