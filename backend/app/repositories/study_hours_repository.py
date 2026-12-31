from __future__ import annotations

import datetime
import uuid

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.study_hours import StudyHourRecord, StudySession

# Bounded active delta per heartbeat/transition so idle/hidden gaps or spoofed timestamps
# can never inflate accumulated study time beyond 2-minute idle window + 30s grace.
MAX_ACTIVE_STEP_SECONDS = 150


def list_study_records(
    session: Session,
    student_id: int,
    *,
    start_date: datetime.date | None = None,
    end_date: datetime.date | None = None,
) -> list[StudyHourRecord]:
    stmt = select(StudyHourRecord).where(StudyHourRecord.student_id == student_id)
    if start_date is not None:
        stmt = stmt.where(StudyHourRecord.study_date >= start_date)
    if end_date is not None:
        stmt = stmt.where(StudyHourRecord.study_date <= end_date)
    stmt = stmt.order_by(StudyHourRecord.study_date.asc(), StudyHourRecord.id.asc())
    return list(session.execute(stmt).scalars().all())


def get_study_record_by_id(
    session: Session,
    student_id: int,
    record_id: int,
) -> StudyHourRecord | None:
    return session.execute(
        select(StudyHourRecord).where(
            StudyHourRecord.id == record_id,
            StudyHourRecord.student_id == student_id,
        )
    ).scalar_one_or_none()


def get_study_record_by_date(
    session: Session,
    student_id: int,
    study_date: datetime.date,
) -> StudyHourRecord | None:
    return session.execute(
        select(StudyHourRecord).where(
            StudyHourRecord.student_id == student_id,
            StudyHourRecord.study_date == study_date,
        )
    ).scalar_one_or_none()


def upsert_study_record(
    session: Session,
    student_id: int,
    study_date: datetime.date,
    duration_minutes: int,
) -> StudyHourRecord:
    """Create or update manual study time while preserving any automatic time for that date."""
    manual_mins = max(0, min(1440, duration_minutes))
    insert_stmt = pg_insert(StudyHourRecord).values(
        student_id=student_id,
        study_date=study_date,
        duration_minutes=manual_mins,
        automatic_minutes=0,
        manual_minutes=manual_mins,
    )
    stmt = insert_stmt.on_conflict_do_update(
        index_elements=[StudyHourRecord.student_id, StudyHourRecord.study_date],
        set_={
            "manual_minutes": manual_mins,
            "duration_minutes": (
                StudyHourRecord.automatic_minutes + manual_mins
            ),
        },
    ).returning(StudyHourRecord.id)

    record_id = session.execute(stmt).scalar_one()
    record = session.execute(
        select(StudyHourRecord).where(StudyHourRecord.id == record_id)
    ).scalar_one()
    if record.duration_minutes > 1440:
        record.duration_minutes = 1440
        record.manual_minutes = max(0, 1440 - record.automatic_minutes)
        session.add(record)
    session.commit()
    session.refresh(record)
    return record


def update_study_record(
    session: Session,
    student_id: int,
    record_id: int,
    *,
    duration_minutes: int | None = None,
    study_date: datetime.date | None = None,
) -> StudyHourRecord | None:
    record = get_study_record_by_id(session, student_id, record_id)
    if record is None:
        return None
    if study_date is not None and study_date != record.study_date:
        existing = get_study_record_by_date(session, student_id, study_date)
        if existing is not None and existing.id != record.id:
            raise ValueError(f"A study record already exists for {study_date.isoformat()}")
        record.study_date = study_date
    if duration_minutes is not None:
        manual_mins = max(0, min(1440 - record.automatic_minutes, duration_minutes))
        record.manual_minutes = manual_mins
        record.duration_minutes = min(1440, record.automatic_minutes + manual_mins)
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


def delete_study_record(
    session: Session,
    student_id: int,
    record_id: int,
) -> bool:
    """Delete manual study time without erasing automatically tracked minutes."""
    existing = get_study_record_by_id(session, student_id, record_id)
    if existing is None:
        return False
    if existing.automatic_minutes > 0:
        existing.manual_minutes = 0
        existing.duration_minutes = existing.automatic_minutes
        session.add(existing)
        session.commit()
        return True
    session.delete(existing)
    session.commit()
    return True


def add_automatic_study_minutes(
    session: Session,
    student_id: int,
    study_date: datetime.date,
    delta_minutes: int,
) -> None:
    """Atomically increment automatic_minutes on study_date without overwriting manual_minutes."""
    if delta_minutes <= 0:
        return

    existing = session.execute(
        select(StudyHourRecord)
        .where(
            StudyHourRecord.student_id == student_id,
            StudyHourRecord.study_date == study_date,
        )
        .with_for_update()
    ).scalar_one_or_none()

    if existing is None:
        capped = min(1440, delta_minutes)
        stmt = (
            pg_insert(StudyHourRecord)
            .values(
                student_id=student_id,
                study_date=study_date,
                duration_minutes=capped,
                automatic_minutes=capped,
                manual_minutes=0,
            )
            .on_conflict_do_nothing(
                index_elements=[StudyHourRecord.student_id, StudyHourRecord.study_date]
            )
        )
        session.execute(stmt)
        session.flush()
        existing = session.execute(
            select(StudyHourRecord)
            .where(
                StudyHourRecord.student_id == student_id,
                StudyHourRecord.study_date == study_date,
            )
            .with_for_update()
        ).scalar_one()
        if existing.automatic_minutes >= capped and existing.manual_minutes == 0:
            # Newly inserted row already holds `capped`
            return

    existing.automatic_minutes = min(1440, existing.automatic_minutes + delta_minutes)
    existing.duration_minutes = min(1440, existing.automatic_minutes + existing.manual_minutes)
    session.add(existing)
    session.flush()


def _local_tz(ref_dt: datetime.datetime) -> datetime.tzinfo:
    return ref_dt.astimezone().tzinfo or datetime.UTC


def split_seconds_by_local_date(
    interval_start: datetime.datetime,
    delta_seconds: int,
    tz: datetime.tzinfo | None = None,
) -> dict[str, int]:
    """Split an active second interval cleanly across local midnight boundaries."""
    if delta_seconds <= 0:
        return {}
    target_tz = tz or _local_tz(interval_start)
    cursor = interval_start.astimezone(target_tz)
    remaining = delta_seconds
    buckets: dict[str, int] = {}

    while remaining > 0:
        next_midnight = datetime.datetime.combine(
            cursor.date() + datetime.timedelta(days=1),
            datetime.time.min,
            tzinfo=target_tz,
        )
        secs_until_midnight = max(1, int((next_midnight - cursor).total_seconds()))
        chunk = min(remaining, secs_until_midnight)
        date_key = cursor.date().isoformat()
        buckets[date_key] = buckets.get(date_key, 0) + chunk
        remaining -= chunk
        cursor = cursor + datetime.timedelta(seconds=chunk)
    return buckets


def _apply_verified_active_delta(
    session: Session,
    row: StudySession,
    interval_start: datetime.datetime,
    verified_delta: int,
    tz: datetime.tzinfo | None = None,
) -> None:
    if verified_delta <= 0:
        return

    buckets = split_seconds_by_local_date(interval_start, verified_delta, tz=tz)
    updated_daily_secs = dict(row.daily_seconds or {})
    for date_key, secs in buckets.items():
        updated_daily_secs[date_key] = int(updated_daily_secs.get(date_key, 0)) + secs

    updated_persisted_mins = dict(row.persisted_daily_minutes or {})
    for date_key, total_secs in updated_daily_secs.items():
        target_mins = int(total_secs) // 60
        already_persisted = int(updated_persisted_mins.get(date_key, 0))
        delta_mins = target_mins - already_persisted
        if delta_mins > 0:
            add_automatic_study_minutes(
                session,
                row.student_id,
                datetime.date.fromisoformat(date_key),
                delta_mins,
            )
            updated_persisted_mins[date_key] = target_mins

    row.accumulated_seconds += verified_delta
    row.persisted_seconds = sum(updated_persisted_mins.values()) * 60
    row.daily_seconds = updated_daily_secs
    row.persisted_daily_minutes = updated_persisted_mins


def get_active_study_session(session: Session, student_id: int) -> StudySession | None:
    return session.execute(
        select(StudySession).where(
            StudySession.student_id == student_id,
            StudySession.status.in_(("studying", "paused", "idle")),
        )
    ).scalar_one_or_none()


def get_study_session_by_id(
    session: Session,
    student_id: int,
    session_id: uuid.UUID,
    *,
    for_update: bool = False,
) -> StudySession | None:
    stmt = select(StudySession).where(
        StudySession.id == session_id,
        StudySession.student_id == student_id,
    )
    if for_update:
        stmt = stmt.with_for_update()
    return session.execute(stmt).scalar_one_or_none()


def list_recent_study_sessions(
    session: Session,
    student_id: int,
    limit: int = 12,
) -> list[StudySession]:
    stmt = (
        select(StudySession)
        .where(StudySession.student_id == student_id)
        .order_by(StudySession.started_at.desc())
        .limit(limit)
    )
    return list(session.execute(stmt).scalars().all())


def start_study_session(
    session: Session,
    student_id: int,
    *,
    topic_id: str | None = None,
    topic_title: str | None = None,
    now: datetime.datetime | None = None,
) -> StudySession:
    ref_now = now or datetime.datetime.now(datetime.UTC)
    existing = session.execute(
        select(StudySession)
        .where(
            StudySession.student_id == student_id,
            StudySession.status.in_(("studying", "paused", "idle")),
        )
        .with_for_update()
    ).scalar_one_or_none()

    if existing is not None:
        if existing.status == "studying":
            raw_delta = max(0, int((ref_now - existing.last_heartbeat_at).total_seconds()))
            verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
            _apply_verified_active_delta(
                session, existing, existing.last_heartbeat_at, verified_delta
            )
        existing.status = "studying"
        if topic_id:
            existing.topic_id = topic_id
        if topic_title:
            existing.topic_title = topic_title
        existing.last_activity_at = ref_now
        existing.last_heartbeat_at = ref_now
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing

    created = StudySession(
        student_id=student_id,
        topic_id=topic_id,
        topic_title=topic_title,
        status="studying",
        started_at=ref_now,
        last_activity_at=ref_now,
        last_heartbeat_at=ref_now,
        accumulated_seconds=0,
        persisted_seconds=0,
        daily_seconds={},
        persisted_daily_minutes={},
    )
    try:
        session.add(created)
        session.commit()
        session.refresh(created)
        return created
    except IntegrityError:
        session.rollback()
        winner = get_active_study_session(session, student_id)
        if winner is None:
            raise
        return winner


def heartbeat_study_session(
    session: Session,
    student_id: int,
    session_id: uuid.UUID,
    *,
    topic_id: str | None = None,
    topic_title: str | None = None,
    idempotency_key: str | None = None,
    now: datetime.datetime | None = None,
) -> StudySession | None:
    ref_now = now or datetime.datetime.now(datetime.UTC)
    row = get_study_session_by_id(session, student_id, session_id, for_update=True)
    if row is None:
        return None
    if row.status == "ended":
        raise ValueError("Study session has already ended")
    if idempotency_key and row.last_idempotency_key == idempotency_key:
        return row
    if row.status != "studying":
        raise ValueError(f"Cannot record heartbeat while session status is '{row.status}'")

    raw_delta = max(0, int((ref_now - row.last_heartbeat_at).total_seconds()))
    verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
    _apply_verified_active_delta(session, row, row.last_heartbeat_at, verified_delta)

    if topic_id:
        row.topic_id = topic_id
    if topic_title:
        row.topic_title = topic_title
    row.last_activity_at = ref_now
    row.last_heartbeat_at = ref_now
    if idempotency_key:
        row.last_idempotency_key = idempotency_key
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


def pause_study_session(
    session: Session,
    student_id: int,
    session_id: uuid.UUID,
    *,
    reason: str = "paused",
    idempotency_key: str | None = None,
    now: datetime.datetime | None = None,
) -> StudySession | None:
    ref_now = now or datetime.datetime.now(datetime.UTC)
    row = get_study_session_by_id(session, student_id, session_id, for_update=True)
    if row is None:
        return None
    if row.status == "ended":
        raise ValueError("Study session has already ended")
    if idempotency_key and row.last_idempotency_key == idempotency_key:
        return row

    target_status = "idle" if reason == "idle" else "paused"
    if row.status == "studying":
        raw_delta = max(0, int((ref_now - row.last_heartbeat_at).total_seconds()))
        verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
        _apply_verified_active_delta(session, row, row.last_heartbeat_at, verified_delta)
        row.last_heartbeat_at = ref_now

    row.status = target_status
    if idempotency_key:
        row.last_idempotency_key = idempotency_key
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


def resume_study_session(
    session: Session,
    student_id: int,
    session_id: uuid.UUID,
    *,
    topic_id: str | None = None,
    topic_title: str | None = None,
    idempotency_key: str | None = None,
    now: datetime.datetime | None = None,
) -> StudySession | None:
    ref_now = now or datetime.datetime.now(datetime.UTC)
    row = get_study_session_by_id(session, student_id, session_id, for_update=True)
    if row is None:
        return None
    if row.status == "ended":
        raise ValueError("Study session has already ended")
    if idempotency_key and row.last_idempotency_key == idempotency_key:
        return row

    if row.status == "studying":
        raw_delta = max(0, int((ref_now - row.last_heartbeat_at).total_seconds()))
        verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
        _apply_verified_active_delta(session, row, row.last_heartbeat_at, verified_delta)

    row.status = "studying"
    if topic_id:
        row.topic_id = topic_id
    if topic_title:
        row.topic_title = topic_title
    row.last_activity_at = ref_now
    row.last_heartbeat_at = ref_now
    if idempotency_key:
        row.last_idempotency_key = idempotency_key
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


def end_study_session(
    session: Session,
    student_id: int,
    session_id: uuid.UUID,
    *,
    idempotency_key: str | None = None,
    now: datetime.datetime | None = None,
) -> tuple[StudySession | None, bool]:
    """Finalize session and merge integer minutes idempotently. Returns (row, already_ended)."""
    ref_now = now or datetime.datetime.now(datetime.UTC)
    row = get_study_session_by_id(session, student_id, session_id, for_update=True)
    if row is None:
        return None, False
    if row.status == "ended":
        return row, True
    if idempotency_key and row.last_idempotency_key == idempotency_key:
        return row, False

    if row.status == "studying":
        raw_delta = max(0, int((ref_now - row.last_heartbeat_at).total_seconds()))
        verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
        _apply_verified_active_delta(session, row, row.last_heartbeat_at, verified_delta)

    row.status = "ended"
    row.ended_at = ref_now
    row.last_heartbeat_at = ref_now
    if idempotency_key:
        row.last_idempotency_key = idempotency_key
    session.add(row)
    session.commit()
    session.refresh(row)
    return row, False


def recover_study_session(
    session: Session,
    student_id: int,
    *,
    finalize: bool = False,
    client_last_activity_at: datetime.datetime | None = None,
    topic_id: str | None = None,
    topic_title: str | None = None,
    now: datetime.datetime | None = None,
) -> StudySession | None:
    """Recover an unfinished session after refresh/crash, bounding uncheckpointed tail."""
    ref_now = now or datetime.datetime.now(datetime.UTC)
    row = session.execute(
        select(StudySession)
        .where(
            StudySession.student_id == student_id,
            StudySession.status.in_(("studying", "paused", "idle")),
        )
        .with_for_update()
    ).scalar_one_or_none()
    if row is None:
        return None

    if row.status == "studying":
        effective_end = ref_now
        if (
            client_last_activity_at is not None
            and client_last_activity_at >= row.last_heartbeat_at
            and client_last_activity_at <= ref_now
        ):
            effective_end = client_last_activity_at
        raw_delta = max(0, int((effective_end - row.last_heartbeat_at).total_seconds()))
        verified_delta = min(raw_delta, MAX_ACTIVE_STEP_SECONDS)
        _apply_verified_active_delta(session, row, row.last_heartbeat_at, verified_delta)

    if finalize:
        row.status = "ended"
        row.ended_at = ref_now
        row.last_heartbeat_at = ref_now
    else:
        stale_gap = (ref_now - row.last_heartbeat_at).total_seconds()
        if topic_id:
            row.topic_id = topic_id
        if topic_title:
            row.topic_title = topic_title
        if stale_gap > MAX_ACTIVE_STEP_SECONDS and row.status == "studying":
            row.status = "paused"
        row.last_heartbeat_at = ref_now
        row.last_activity_at = ref_now

    session.add(row)
    session.commit()
    session.refresh(row)
    return row
