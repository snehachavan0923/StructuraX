from __future__ import annotations

import datetime
import json
import uuid
from collections.abc import Generator
from typing import Any
from unittest.mock import patch

import jwt
import pytest
from app.core.database import SessionFactory
from app.core.security import Auth0JWTVerifier
from app.main import app
from app.models.student import Student
from app.models.study_hours import StudyHourRecord, StudySession
from app.repositories.study_hours_repository import (
    end_study_session,
    heartbeat_study_session,
    pause_study_session,
    recover_study_session,
    resume_study_session,
    split_seconds_by_local_date,
    start_study_session,
)
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt import PyJWK
from sqlalchemy import delete, select


def _generate_rsa_jwk_pair(kid: str = "sess-test-kid") -> tuple[Any, dict[str, Any]]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = kid
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "RS256"
    return private_key, public_jwk


def _make_rs256_token(private_key: Any, *, sub: str, kid: str = "sess-test-kid") -> str:
    now = datetime.datetime.now(datetime.UTC)
    payload = {
        "sub": sub,
        "aud": "https://api.structurax.app",
        "iss": "https://dev-mu18igk8altqzh5d.us.auth0.com/",
        "iat": int(now.timestamp()),
        "exp": int((now + datetime.timedelta(hours=1)).timestamp()),
        "scope": "openid profile email",
        "name": sub,
    }
    return jwt.encode(payload, private_key, algorithm="RS256", headers={"kid": kid})


@pytest.fixture
def session_auth_env() -> Generator[tuple[TestClient, Any, str, str], None, None]:
    private_key, public_jwk = _generate_rsa_jwk_pair()
    signing_key = PyJWK.from_dict(public_jwk)
    verifier = Auth0JWTVerifier(
        domain="dev-mu18igk8altqzh5d.us.auth0.com",
        audience="https://api.structurax.app",
    )
    run_id = uuid.uuid4().hex[:10]
    sub_a = f"google-oauth2|sess-a-{run_id}"
    sub_b = f"google-oauth2|sess-b-{run_id}"

    with (
        patch("app.api.deps.jwt_verifier", verifier),
        patch.object(verifier, "_get_jwks_client") as mock_jwks_client,
    ):
        mock_jwks_client.return_value.get_signing_key_from_jwt.return_value = signing_key
        with TestClient(app) as client:
            yield client, private_key, sub_a, sub_b

    with SessionFactory() as db:
        student_ids = db.query(Student.id).filter(Student.auth0_sub.in_([sub_a, sub_b]))
        db.execute(delete(StudySession).where(StudySession.student_id.in_(student_ids)))
        db.execute(delete(StudyHourRecord).where(StudyHourRecord.student_id.in_(student_ids)))
        db.execute(delete(Student).where(Student.auth0_sub.in_([sub_a, sub_b])))
        db.commit()


def test_study_sessions_require_auth(session_auth_env) -> None:
    client, _, _, _ = session_auth_env
    assert client.get("/api/v1/study-sessions/current").status_code == 401
    assert (
        client.post(
            "/api/v1/study-sessions/start",
            json={"topic_id": "heaps", "topic_title": "Heaps"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/study-sessions/recover",
            json={"finalize": False},
        ).status_code
        == 401
    )


def test_study_session_lifecycle_idempotency_and_user_isolation(session_auth_env) -> None:
    client, private_key, sub_a, sub_b = session_auth_env
    headers_a = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_a)}"}
    headers_b = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_b)}"}

    # 1. Start session
    start1 = client.post(
        "/api/v1/study-sessions/start",
        headers=headers_a,
        json={"topic_id": "singly-linked-list", "topic_title": "Singly Linked List"},
    )
    assert start1.status_code == 200
    sess_id = start1.json()["session"]["id"]
    assert start1.json()["session"]["status"] == "studying"

    # 2. Calling start again (e.g. second tab / topic switch) reuses ONE active session
    start2 = client.post(
        "/api/v1/study-sessions/start",
        headers=headers_a,
        json={"topic_id": "heaps", "topic_title": "Binary & Priority Heaps"},
    )
    assert start2.status_code == 200
    assert start2.json()["session"]["id"] == sess_id
    assert start2.json()["session"]["topic_id"] == "heaps"

    # 3. Student B cannot inspect, heartbeat, pause, resume, or end Student A's session
    cur_b = client.get("/api/v1/study-sessions/current", headers=headers_b)
    assert cur_b.status_code == 200
    assert cur_b.json()["session"] is None

    assert (
        client.post(
            f"/api/v1/study-sessions/{sess_id}/heartbeat",
            headers=headers_b,
            json={"topic_id": "heaps"},
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/v1/study-sessions/{sess_id}/end",
            headers=headers_b,
            json={},
        ).status_code
        == 404
    )

    # 4. Pause -> heartbeat rejected (409) -> Resume -> End -> Duplicate End idempotent
    paused = client.post(
        f"/api/v1/study-sessions/{sess_id}/pause",
        headers=headers_a,
        json={"reason": "idle", "idempotency_key": "p1"},
    )
    assert paused.status_code == 200
    assert paused.json()["session"]["status"] == "idle"

    hb_while_paused = client.post(
        f"/api/v1/study-sessions/{sess_id}/heartbeat",
        headers=headers_a,
        json={"topic_id": "heaps"},
    )
    assert hb_while_paused.status_code == 409

    resumed = client.post(
        f"/api/v1/study-sessions/{sess_id}/resume",
        headers=headers_a,
        json={"topic_id": "graphs", "topic_title": "Graphs", "idempotency_key": "r1"},
    )
    assert resumed.status_code == 200
    assert resumed.json()["session"]["status"] == "studying"

    end1 = client.post(
        f"/api/v1/study-sessions/{sess_id}/end",
        headers=headers_a,
        json={"idempotency_key": "e1"},
    )
    assert end1.status_code == 200
    assert end1.json()["session"]["status"] == "ended"
    assert end1.json()["already_ended"] is False

    end2 = client.post(
        f"/api/v1/study-sessions/{sess_id}/end",
        headers=headers_a,
        json={"idempotency_key": "e1"},
    )
    assert end2.status_code == 200
    assert end2.json()["already_ended"] is True


def test_automatic_manual_merge_midnight_boundary_and_recovery(session_auth_env) -> None:
    client, private_key, sub_a, _ = session_auth_env
    headers_a = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_a)}"}

    # Ensure Student A exists and record 90 manual minutes for today
    today = datetime.date.today()
    put_res = client.put(
        "/api/v1/study-hours",
        headers=headers_a,
        json={"study_date": today.isoformat(), "hours": 1, "minutes": 30},
    )
    assert put_res.status_code == 200
    manual_rec_id = put_res.json()["id"]
    assert put_res.json()["manual_minutes"] == 90
    assert put_res.json()["automatic_minutes"] == 0

    with SessionFactory() as db:
        student = db.execute(select(Student).where(Student.auth0_sub == sub_a)).scalar_one()

        # Verify server-side midnight boundary split helper
        tz = datetime.UTC
        split_res = split_seconds_by_local_date(
            datetime.datetime(2026, 12, 30, 23, 59, 0, tzinfo=tz),
            120,
            tz=tz,
        )
        assert split_res == {"2026-12-30": 60, "2026-12-31": 60}

        # Drive deterministic timestamps (30s + 60s + 30s = 120s = 2 automatic minutes)
        # while a 10-minute paused gap adds ZERO seconds
        t0 = datetime.datetime.now(datetime.UTC) - datetime.timedelta(minutes=15)
        sess: StudySession | None = start_study_session(
            db, student.id, topic_id="heaps", topic_title="Heaps", now=t0
        )
        assert sess is not None
        sess = heartbeat_study_session(
            db, student.id, sess.id, topic_id="heaps", now=t0 + datetime.timedelta(seconds=60)
        )
        assert sess is not None and sess.accumulated_seconds == 60

        sess = pause_study_session(
            db, student.id, sess.id, reason="paused", now=t0 + datetime.timedelta(seconds=90)
        )
        assert sess is not None and sess.accumulated_seconds == 90

        # 10-minute pause must not accumulate anything
        sess = resume_study_session(
            db,
            student.id,
            sess.id,
            topic_id="trees",
            now=t0 + datetime.timedelta(minutes=11, seconds=30),
        )
        assert sess is not None and sess.accumulated_seconds == 90

        # Finalize after 30 more seconds -> 120s total (2m), merged with 90m manual = 92m
        sess, already = end_study_session(
            db, student.id, sess.id, now=t0 + datetime.timedelta(minutes=12)
        )
        assert not already
        assert sess is not None and sess.accumulated_seconds == 120

        # Interrupted session recovery: bounds uncheckpointed tail to MAX_ACTIVE_STEP_SECONDS (150s)
        t_rec = datetime.datetime.now(datetime.UTC) - datetime.timedelta(minutes=20)
        sess2 = start_study_session(
            db,
            student.id,
            topic_id="graphs",
            topic_title="Graphs",
            now=t_rec,
        )
        rec_row = recover_study_session(
            db,
            student.id,
            finalize=True,
            now=t_rec + datetime.timedelta(minutes=20),
        )
        assert rec_row is not None
        assert rec_row.status == "ended"
        # Anti-spoofing / crash cap prevents counting 20 idle/hidden minutes
        assert rec_row.accumulated_seconds == 150  # 2 minutes
        assert sess2.id == rec_row.id

    # Verify merged totals (90 manual + 4 automatic = 94 combined) and Segment Tree range query
    dash = client.get("/api/v1/study-hours", headers=headers_a).json()
    assert dash["today_summary"]["manual_minutes"] == 90
    assert dash["today_summary"]["automatic_minutes"] == 4
    assert dash["today_summary"]["combined_minutes"] == 94
    assert len(dash["session_history"]) == 2

    rq = client.post(
        "/api/v1/study-hours/range-query",
        headers=headers_a,
        json={"start_date": today.isoformat(), "end_date": today.isoformat()},
    )
    assert rq.status_code == 200
    assert rq.json()["total_minutes"] == 94

    # Updating manual minutes preserves automatic_minutes == 4
    patched = client.patch(
        f"/api/v1/study-hours/{manual_rec_id}",
        headers=headers_a,
        json={"hours": 1, "minutes": 0},
    )
    assert patched.status_code == 200
    assert patched.json()["manual_minutes"] == 60
    assert patched.json()["automatic_minutes"] == 4
    assert patched.json()["duration_minutes"] == 64
    assert patched.json()["source"] == "mixed"

    # Deleting manual study entry clears manual_minutes while preserving automatic_minutes == 4
    del_manual = client.delete(f"/api/v1/study-hours/{manual_rec_id}", headers=headers_a)
    assert del_manual.status_code == 204
    after_del = client.get("/api/v1/study-hours", headers=headers_a).json()
    assert after_del["today_summary"]["manual_minutes"] == 0
    assert after_del["today_summary"]["automatic_minutes"] == 4
    assert after_del["today_summary"]["combined_minutes"] == 4


def test_same_day_repeated_visits_multi_topic_and_repeated_logout(session_auth_env) -> None:
    client, private_key, sub_a, _ = session_auth_env
    headers_a = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_a)}"}

    # Bootstrap student row via current endpoint
    assert client.get("/api/v1/study-sessions/current", headers=headers_a).status_code == 200

    local_tz = datetime.datetime.now().astimezone().tzinfo or datetime.UTC
    today = datetime.datetime.now(local_tz).date()
    with SessionFactory() as db:
        student = db.execute(select(Student).where(Student.auth0_sub == sub_a)).scalar_one()

        # First visit on today's local date: Linked Lists -> Stacks -> Trees = 30m continuous
        t_v1 = datetime.datetime.combine(today, datetime.time(0, 1), tzinfo=local_tz).astimezone(
            datetime.UTC
        )
        s1: StudySession | None = start_study_session(
            db,
            student.id,
            topic_id="singly-linked-list",
            topic_title="Singly Linked List",
            now=t_v1,
        )
        assert s1 is not None
        # 10 min Linked Lists + 10 min Stacks + 10 min Trees = 30 min continuous session
        cursor = t_v1
        for idx in range(15):
            cursor += datetime.timedelta(seconds=120)
            topic = (
                "singly-linked-list"
                if idx < 5
                else ("stack-operations" if idx < 10 else "binary-search-tree")
            )
            s1 = heartbeat_study_session(db, student.id, s1.id, topic_id=topic, now=cursor)
            assert s1 is not None

        # End / logout Visit 1 cleanly; repeated end calls do not double-count
        s1_end, already1 = end_study_session(db, student.id, s1.id, now=cursor)
        s1_dup, already2 = end_study_session(db, student.id, s1.id, now=cursor)
        assert not already1
        assert already2
        assert s1_end is not None and s1_dup is not None
        assert s1_end.accumulated_seconds == 1800  # 30m

    dash_after_v1 = client.get("/api/v1/study-hours", headers=headers_a).json()
    assert len(dash_after_v1["records"]) == 1
    assert dash_after_v1["today_summary"]["automatic_minutes"] == 30
    assert dash_after_v1["today_summary"]["combined_minutes"] == 30

    with SessionFactory() as db:
        student = db.execute(select(Student).where(Student.auth0_sub == sub_a)).scalar_one()

        # Second visit later the same day: 45 active minutes
        t_v2 = datetime.datetime.combine(today, datetime.time(0, 40), tzinfo=local_tz).astimezone(
            datetime.UTC
        )
        s2: StudySession | None = start_study_session(
            db, student.id, topic_id="heaps", topic_title="Heaps", now=t_v2
        )
        assert s2 is not None
        cursor2 = t_v2
        for _ in range(22):
            cursor2 += datetime.timedelta(seconds=120)
            s2 = heartbeat_study_session(db, student.id, s2.id, topic_id="graphs", now=cursor2)
            assert s2 is not None
        s2, already_v2 = end_study_session(
            db, student.id, s2.id, now=cursor2 + datetime.timedelta(seconds=60)
        )
        assert not already_v2
        assert s2 is not None and s2.accumulated_seconds == 2700  # 45m

    # Combined daily automatic total must be 30 + 45 = 75 min (1h 15m) in ONE daily record
    dash_after_v2 = client.get("/api/v1/study-hours", headers=headers_a).json()
    assert len(dash_after_v2["records"]) == 1
    assert dash_after_v2["records"][0]["study_date"] == today.isoformat()
    assert dash_after_v2["records"][0]["automatic_minutes"] == 75
    assert dash_after_v2["records"][0]["duration_minutes"] == 75
    assert dash_after_v2["today_summary"]["combined_minutes"] == 75

    # Segment Tree date-range query returns 75 minutes
    rq = client.post(
        "/api/v1/study-hours/range-query",
        headers=headers_a,
        json={"start_date": today.isoformat(), "end_date": today.isoformat()},
    )
    assert rq.status_code == 200
    assert rq.json()["total_minutes"] == 75
