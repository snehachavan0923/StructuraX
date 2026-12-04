import datetime
import uuid
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class LastVisitedTopicPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=200)
    path: str = Field(min_length=1, max_length=200)


class ActivityEventPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1, max_length=120)
    topicId: str = Field(min_length=1, max_length=80)
    topicTitle: str = Field(min_length=1, max_length=200)
    stageTitle: str = Field(min_length=1, max_length=200)
    timestamp: str = Field(min_length=1, max_length=64)


class TopicDetailsPayload(BaseModel):
    model_config = ConfigDict(extra="allow")

    stagesVisited: list[str] = Field(default_factory=list)
    conceptsStudied: list[str] = Field(default_factory=list)
    animationsWatched: list[str] = Field(default_factory=list)
    tryItOperations: list[str] = Field(default_factory=list)
    predictionsSolved: list[str] = Field(default_factory=list)
    debuggingSolved: list[str] = Field(default_factory=list)
    quizScore: int | None = None
    quizTotal: int = 0
    tutorQuestionsAsked: list[str] = Field(default_factory=list)


class TopicProgressUpsertRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    completed_stages: list[str] = Field(default_factory=list, max_length=32)
    topic_details: TopicDetailsPayload = Field(default_factory=TopicDetailsPayload)


class LearningStateUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    last_visited_topic: LastVisitedTopicPayload | None = None
    recent_activity: list[ActivityEventPayload] = Field(default_factory=list, max_length=25)
    saved_topics: list[str] = Field(default_factory=list, max_length=64)


class TopicProgressItem(BaseModel):
    topic_id: str
    completed_stages: list[str]
    topic_details: dict[str, Any]
    concepts_viewed: bool
    operations_explored: list[str]
    interactive_attempts: int
    predictions_answered: int
    debugging_completed: int
    quiz_score: int
    quiz_total: int
    updated_at: datetime.datetime


class ProgressSnapshotResponse(BaseModel):
    student_id: int
    last_visited_topic: dict[str, Any] | None = None
    recent_activity: list[dict[str, Any]] = Field(default_factory=list)
    saved_topics: list[str] = Field(default_factory=list)
    topics: dict[str, TopicProgressItem] = Field(default_factory=dict)


class ExecutionLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    topic_id: str
    operation: str
    input_state: dict[str, Any]
    output_state: dict[str, Any]
    event_count: int
    is_valid: bool
    created_at: datetime.datetime


class BookmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    topic_id: str
    created_at: datetime.datetime


class ActivityCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    activity_type: str = Field(min_length=1, max_length=50)
    topic_id: str | None = Field(default=None, max_length=50)
    description: str = Field(min_length=1, max_length=500)
    stage_or_operation: str | None = Field(default=None, max_length=200)


class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    activity_type: str
    topic_id: str | None
    description: str
    stage_or_operation: str | None
    timestamp: datetime.datetime
