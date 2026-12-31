from __future__ import annotations

import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_session
from app.models.student import Student
from app.models.study_hours import StudyHourRecord, StudySession
from app.repositories.study_hours_repository import (
    delete_study_record,
    get_study_record_by_date,
    list_recent_study_sessions,
    list_study_records,
    update_study_record,
    upsert_study_record,
)
from app.schemas.study_hours import (
    BenchmarkMeasurementOut,
    ComplexityComparisonRow,
    MostProductiveDayOut,
    StudyBenchmarkResponse,
    StudyChartPointOut,
    StudyHourRecordOut,
    StudyHoursDashboardResponse,
    StudyHoursSummaryOut,
    StudyHourUpdateRequest,
    StudyHourUpsertRequest,
    StudyRangeQueryRequest,
    StudyRangeQueryResponse,
    StudySessionOut,
    TodayStudySummaryOut,
)
from app.services.engine_service import EngineService

router = APIRouter(prefix="/study-hours", tags=["study-hours"])

SEG_TREE_OP_BUILD = 0
SEG_TREE_OP_RANGE_SUM = 1
SEG_TREE_OP_POINT_UPDATE = 2
SEG_TREE_OP_TOTAL_SUM = 3

engine_service = EngineService()


def get_engine_service() -> EngineService:
    return engine_service


def _to_hours_decimal(minutes: int) -> float:
    return round(minutes / 60.0, 2)


def _record_source(record: StudyHourRecord) -> Literal["automatic", "manual", "mixed"]:
    if record.automatic_minutes > 0 and record.manual_minutes > 0:
        return "mixed"
    if record.automatic_minutes > 0:
        return "automatic"
    return "manual"


def _record_to_out(record: StudyHourRecord) -> StudyHourRecordOut:
    return StudyHourRecordOut(
        id=record.id,
        study_date=record.study_date,
        duration_minutes=record.duration_minutes,
        automatic_minutes=record.automatic_minutes,
        manual_minutes=record.manual_minutes,
        source=_record_source(record),
        hours_decimal=_to_hours_decimal(record.duration_minutes),
        updated_at=record.updated_at,
    )


def session_to_out(sess: StudySession) -> StudySessionOut:
    local_started = sess.started_at.astimezone()
    return StudySessionOut(
        id=sess.id,
        topic_id=sess.topic_id,
        topic_title=sess.topic_title,
        status=sess.status,  # type: ignore[arg-type]
        started_at=sess.started_at,
        last_activity_at=sess.last_activity_at,
        ended_at=sess.ended_at,
        accumulated_seconds=sess.accumulated_seconds,
        duration_minutes=sess.accumulated_seconds // 60,
        study_date=local_started.date(),
        source="automatic",
    )


def build_today_summary(
    today_record: StudyHourRecord | None,
    today_date: datetime.date,
) -> TodayStudySummaryOut:
    if today_record is None:
        return TodayStudySummaryOut(
            study_date=today_date,
            automatic_minutes=0,
            manual_minutes=0,
            combined_minutes=0,
        )
    return TodayStudySummaryOut(
        study_date=today_date,
        automatic_minutes=today_record.automatic_minutes,
        manual_minutes=today_record.manual_minutes,
        combined_minutes=today_record.duration_minutes,
    )


def _compute_streak(minutes_by_date: dict[datetime.date, int], today: datetime.date) -> int:
    """Compute consecutive calendar days with >0 study minutes ending today or yesterday."""
    if minutes_by_date.get(today, 0) > 0:
        cursor = today
    elif minutes_by_date.get(today - datetime.timedelta(days=1), 0) > 0:
        cursor = today - datetime.timedelta(days=1)
    else:
        return 0

    streak = 0
    while minutes_by_date.get(cursor, 0) > 0:
        streak += 1
        cursor -= datetime.timedelta(days=1)
    return streak


def _build_dashboard_response(
    records: list[StudyHourRecord],
    recent_sessions: list[StudySession],
    today_record: StudyHourRecord | None,
    period: Literal["week", "month"],
    service: EngineService,
    today: datetime.date | None = None,
) -> StudyHoursDashboardResponse:
    ref_today = today or datetime.date.today()
    days_count = 7 if period == "week" else 30
    period_start = ref_today - datetime.timedelta(days=days_count - 1)

    minutes_by_date: dict[datetime.date, int] = {
        rec.study_date: rec.duration_minutes for rec in records
    }

    chart_series: list[StudyChartPointOut] = []
    period_minutes_array: list[int] = []
    for offset in range(days_count):
        day = period_start + datetime.timedelta(days=offset)
        mins = minutes_by_date.get(day, 0)
        period_minutes_array.append(mins)
        label = day.strftime("%a %d") if period == "week" else day.strftime("%b %d")
        chart_series.append(
            StudyChartPointOut(
                study_date=day,
                label=label,
                duration_minutes=mins,
                hours_decimal=_to_hours_decimal(mins),
            )
        )

    # Use native C11 Segment Tree for period total and full recorded timeline total
    period_trace = service.run_segment_tree_operation(
        daily_minutes=period_minutes_array,
        operation_type=SEG_TREE_OP_TOTAL_SUM,
    )
    period_total_minutes = int(period_trace.final_state.get("total_minutes", 0))

    all_minutes_array = [rec.duration_minutes for rec in records]
    all_trace = service.run_segment_tree_operation(
        daily_minutes=all_minutes_array,
        operation_type=SEG_TREE_OP_TOTAL_SUM,
    )
    all_time_minutes = int(all_trace.final_state.get("total_minutes", 0))

    period_positive = [
        (day, minutes_by_date[day])
        for day in (period_start + datetime.timedelta(days=i) for i in range(days_count))
        if minutes_by_date.get(day, 0) > 0
    ]
    most_productive: MostProductiveDayOut | None = None
    if period_positive:
        best_day, best_mins = max(period_positive, key=lambda item: (item[1], item[0]))
        most_productive = MostProductiveDayOut(
            study_date=best_day,
            duration_minutes=best_mins,
            hours_decimal=_to_hours_decimal(best_mins),
        )

    daily_avg_minutes = round(period_total_minutes / float(days_count), 2)
    summary = StudyHoursSummaryOut(
        period=period,
        total_minutes=period_total_minutes,
        total_hours=_to_hours_decimal(period_total_minutes),
        daily_average_minutes=daily_avg_minutes,
        daily_average_hours=round(daily_avg_minutes / 60.0, 2),
        recorded_days=len(period_positive),
        most_productive_day=most_productive,
        study_streak_days=_compute_streak(minutes_by_date, ref_today),
        all_time_minutes=all_time_minutes,
        segment_tree_array_size=len(period_minutes_array),
    )

    return StudyHoursDashboardResponse(
        records=[_record_to_out(rec) for rec in reversed(records)],
        chart_series=chart_series,
        summary=summary,
        today_summary=build_today_summary(today_record, ref_today),
        session_history=[session_to_out(sess) for sess in recent_sessions],
    )


@router.get("", response_model=StudyHoursDashboardResponse)
def get_study_hours_dashboard(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    service: Annotated[EngineService, Depends(get_engine_service)],
    period: Literal["week", "month"] = Query(default="week"),
) -> StudyHoursDashboardResponse:
    records = list_study_records(session, current_student.id)
    recent_sessions = list_recent_study_sessions(session, current_student.id, limit=12)
    today_rec = get_study_record_by_date(session, current_student.id, datetime.date.today())
    return _build_dashboard_response(
        records,
        recent_sessions=recent_sessions,
        today_record=today_rec,
        period=period,
        service=service,
    )


@router.put("", response_model=StudyHourRecordOut)
@router.post("", response_model=StudyHourRecordOut, status_code=status.HTTP_201_CREATED)
def upsert_my_study_record(
    payload: StudyHourUpsertRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
) -> StudyHourRecordOut:
    record = upsert_study_record(
        session,
        student_id=current_student.id,
        study_date=payload.study_date,
        duration_minutes=payload.resolved_minutes,
    )
    return _record_to_out(record)


@router.patch("/{record_id}", response_model=StudyHourRecordOut)
def patch_my_study_record(
    payload: StudyHourUpdateRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    record_id: int = Path(ge=1),
) -> StudyHourRecordOut:
    try:
        updated = update_study_record(
            session,
            student_id=current_student.id,
            record_id=record_id,
            duration_minutes=payload.duration_minutes,
            study_date=payload.study_date,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study record not found")
    return _record_to_out(updated)


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_study_record(
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    record_id: int = Path(ge=1),
) -> Response:
    deleted = delete_study_record(session, student_id=current_student.id, record_id=record_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study record not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/range-query", response_model=StudyRangeQueryResponse)
def query_study_hours_range(
    payload: StudyRangeQueryRequest,
    current_student: Annotated[Student, Depends(get_current_student)],
    session: Annotated[Session, Depends(get_session)],
    service: Annotated[EngineService, Depends(get_engine_service)],
) -> StudyRangeQueryResponse:
    records = list_study_records(session, current_student.id)
    minutes_by_date: dict[datetime.date, int] = {
        rec.study_date: rec.duration_minutes for rec in records
    }

    # Build a dense timeline covering both existing student records and the requested range
    # so the C11 Segment Tree executes genuine partial-range queries cleanly.
    if records:
        timeline_start = min(payload.start_date, records[0].study_date)
        timeline_end = max(payload.end_date, records[-1].study_date)
        if (timeline_end - timeline_start).days + 1 > 3660:
            timeline_start = payload.start_date
            timeline_end = payload.end_date
    else:
        timeline_start = payload.start_date
        timeline_end = payload.end_date

    total_timeline_days = (timeline_end - timeline_start).days + 1
    timeline_minutes = [
        minutes_by_date.get(timeline_start + datetime.timedelta(days=i), 0)
        for i in range(total_timeline_days)
    ]

    left_idx = (payload.start_date - timeline_start).days
    right_idx = (payload.end_date - timeline_start).days

    trace = service.run_segment_tree_operation(
        daily_minutes=timeline_minutes,
        operation_type=SEG_TREE_OP_RANGE_SUM,
        left_idx=left_idx,
        right_idx=right_idx,
    )
    if not trace.validation.valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=trace.validation.message,
        )

    range_days = (payload.end_date - payload.start_date).days + 1
    range_daily_minutes = timeline_minutes[left_idx : right_idx + 1]
    recorded_in_range = sum(1 for val in range_daily_minutes if val > 0)
    total_minutes = int(trace.final_state.get("result_minutes", 0))
    tree_array = [int(v) for v in trace.final_state.get("tree_array", [])]
    ops_count = int(trace.final_state.get("ops_count", 0))

    return StudyRangeQueryResponse(
        start_date=payload.start_date,
        end_date=payload.end_date,
        total_minutes=total_minutes,
        total_hours=_to_hours_decimal(total_minutes),
        days_in_range=range_days,
        recorded_days_in_range=recorded_in_range,
        daily_minutes=range_daily_minutes,
        tree_array=tree_array,
        ops_count=ops_count,
        c_engine_trace=trace,
    )


@router.get("/benchmark", response_model=StudyBenchmarkResponse)
def benchmark_segment_tree(
    current_student: Annotated[Student, Depends(get_current_student)],
    service: Annotated[EngineService, Depends(get_engine_service)],
    queries_per_size: int = Query(default=500, ge=10, le=5000),
) -> StudyBenchmarkResponse:
    _ = current_student
    raw = service.run_segment_tree_benchmark(
        sizes=[8, 64, 512, 4096],
        queries_per_size=queries_per_size,
    )
    return StudyBenchmarkResponse(
        schema_version=str(raw.get("schema_version", "1.0.0")),
        queries_per_size=int(raw.get("queries_per_size", queries_per_size)),
        theoretical_complexities=[
            ComplexityComparisonRow(
                operation="Build",
                segment_tree="O(n)",
                brute_force="Not applicable",
            ),
            ComplexityComparisonRow(
                operation="Range Sum Query",
                segment_tree="O(log n)",
                brute_force="O(n)",
            ),
            ComplexityComparisonRow(
                operation="Point Update",
                segment_tree="O(log n)",
                brute_force="O(1)",
            ),
        ],
        measurements=[
            BenchmarkMeasurementOut.model_validate(item) for item in raw["results"]
        ],
    )
