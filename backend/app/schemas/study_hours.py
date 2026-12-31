from __future__ import annotations

import datetime
import uuid
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.trace import ExecutionTrace


class StudyHourUpsertRequest(BaseModel):
    study_date: datetime.date
    hours: int | None = Field(default=None, ge=0, le=24)
    minutes: int | None = Field(default=None, ge=0, le=59)
    duration_minutes: int | None = Field(default=None, ge=0, le=1440)

    @model_validator(mode="after")
    def validate_duration(self) -> StudyHourUpsertRequest:
        if self.duration_minutes is None and self.hours is None and self.minutes is None:
            raise ValueError("Provide either duration_minutes or hours/minutes")
        if self.duration_minutes is None:
            total = (self.hours or 0) * 60 + (self.minutes or 0)
            if total > 1440:
                raise ValueError("Daily study duration cannot exceed 24 hours (1440 minutes)")
            self.duration_minutes = total
        return self

    @property
    def resolved_minutes(self) -> int:
        assert self.duration_minutes is not None
        return self.duration_minutes


class StudyHourUpdateRequest(BaseModel):
    study_date: datetime.date | None = None
    hours: int | None = Field(default=None, ge=0, le=24)
    minutes: int | None = Field(default=None, ge=0, le=59)
    duration_minutes: int | None = Field(default=None, ge=0, le=1440)

    @model_validator(mode="after")
    def validate_payload(self) -> StudyHourUpdateRequest:
        if (
            self.study_date is None
            and self.duration_minutes is None
            and self.hours is None
            and self.minutes is None
        ):
            raise ValueError("Provide study_date or duration fields to update")
        if self.duration_minutes is None and (self.hours is not None or self.minutes is not None):
            total = (self.hours or 0) * 60 + (self.minutes or 0)
            if total > 1440:
                raise ValueError("Daily study duration cannot exceed 24 hours (1440 minutes)")
            self.duration_minutes = total
        return self


class StudyHourRecordOut(BaseModel):
    id: int
    study_date: datetime.date
    duration_minutes: int
    automatic_minutes: int = 0
    manual_minutes: int = 0
    source: Literal["automatic", "manual", "mixed"] = "manual"
    hours_decimal: float
    updated_at: datetime.datetime


class TodayStudySummaryOut(BaseModel):
    study_date: datetime.date
    automatic_minutes: int
    manual_minutes: int
    combined_minutes: int


class StudySessionOut(BaseModel):
    id: uuid.UUID
    topic_id: str | None
    topic_title: str | None
    status: Literal["studying", "paused", "idle", "ended"]
    started_at: datetime.datetime
    last_activity_at: datetime.datetime
    ended_at: datetime.datetime | None
    accumulated_seconds: int
    duration_minutes: int
    study_date: datetime.date
    source: Literal["automatic"] = "automatic"


class MostProductiveDayOut(BaseModel):
    study_date: datetime.date
    duration_minutes: int
    hours_decimal: float


class StudyChartPointOut(BaseModel):
    study_date: datetime.date
    label: str
    duration_minutes: int
    hours_decimal: float


class StudyHoursSummaryOut(BaseModel):
    period: Literal["week", "month"]
    total_minutes: int
    total_hours: float
    daily_average_minutes: float
    daily_average_hours: float
    recorded_days: int
    most_productive_day: MostProductiveDayOut | None
    study_streak_days: int
    all_time_minutes: int
    segment_tree_array_size: int


class StudyHoursDashboardResponse(BaseModel):
    records: list[StudyHourRecordOut]
    chart_series: list[StudyChartPointOut]
    summary: StudyHoursSummaryOut
    today_summary: TodayStudySummaryOut
    session_history: list[StudySessionOut]


class StudySessionStartRequest(BaseModel):
    topic_id: str | None = Field(default=None, max_length=64)
    topic_title: str | None = Field(default=None, max_length=120)


class StudySessionHeartbeatRequest(BaseModel):
    topic_id: str | None = Field(default=None, max_length=64)
    topic_title: str | None = Field(default=None, max_length=120)
    idempotency_key: str | None = Field(default=None, max_length=100)


class StudySessionPauseRequest(BaseModel):
    reason: Literal["paused", "idle"] = "paused"
    idempotency_key: str | None = Field(default=None, max_length=100)


class StudySessionResumeRequest(BaseModel):
    topic_id: str | None = Field(default=None, max_length=64)
    topic_title: str | None = Field(default=None, max_length=120)
    idempotency_key: str | None = Field(default=None, max_length=100)


class StudySessionEndRequest(BaseModel):
    idempotency_key: str | None = Field(default=None, max_length=100)


class StudySessionRecoverRequest(BaseModel):
    finalize: bool = False
    client_last_activity_at: datetime.datetime | None = None
    topic_id: str | None = Field(default=None, max_length=64)
    topic_title: str | None = Field(default=None, max_length=120)


class StudySessionActionResponse(BaseModel):
    session: StudySessionOut | None
    today: TodayStudySummaryOut
    already_ended: bool = False


class StudyRangeQueryRequest(BaseModel):
    start_date: datetime.date
    end_date: datetime.date

    @model_validator(mode="after")
    def validate_range(self) -> StudyRangeQueryRequest:
        if self.start_date > self.end_date:
            raise ValueError("start_date must be on or before end_date")
        span_days = (self.end_date - self.start_date).days + 1
        if span_days > 3660:
            raise ValueError("Date range cannot exceed 10 years")
        return self


class StudyRangeQueryResponse(BaseModel):
    start_date: datetime.date
    end_date: datetime.date
    total_minutes: int
    total_hours: float
    days_in_range: int
    recorded_days_in_range: int
    daily_minutes: list[int]
    tree_array: list[int]
    ops_count: int
    c_engine_trace: ExecutionTrace


class ComplexityComparisonRow(BaseModel):
    operation: str
    segment_tree: str
    brute_force: str


class BenchmarkMeasurementOut(BaseModel):
    size: int
    seg_build_time_us: float
    seg_build_ops: int
    seg_query_time_us: float
    seg_query_ops: int
    brute_query_time_us: float
    brute_query_ops: int
    seg_update_time_us: float
    seg_update_ops: int
    brute_update_time_us: float
    brute_update_ops: int
    checksum_match: bool


class StudyBenchmarkResponse(BaseModel):
    schema_version: str
    queries_per_size: int
    theoretical_complexities: list[ComplexityComparisonRow]
    measurements: list[BenchmarkMeasurementOut]
