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
from app.models.study_hours import StudyHourRecord
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt import PyJWK
from sqlalchemy import delete


def _generate_rsa_jwk_pair(kid: str = "study-test-kid") -> tuple[Any, dict[str, Any]]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = kid
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "RS256"
    return private_key, public_jwk


def _make_rs256_token(
    private_key: Any,
    *,
    sub: str,
    kid: str = "study-test-kid",
) -> str:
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
def study_auth_env() -> Generator[tuple[TestClient, Any, str, str], None, None]:
    private_key, public_jwk = _generate_rsa_jwk_pair()
    signing_key = PyJWK.from_dict(public_jwk)
    verifier = Auth0JWTVerifier(
        domain="dev-mu18igk8altqzh5d.us.auth0.com",
        audience="https://api.structurax.app",
    )
    run_id = uuid.uuid4().hex[:10]
    sub_a = f"google-oauth2|study-a-{run_id}"
    sub_b = f"google-oauth2|study-b-{run_id}"

    with (
        patch("app.api.deps.jwt_verifier", verifier),
        patch.object(verifier, "_get_jwks_client") as mock_jwks_client,
    ):
        mock_jwks_client.return_value.get_signing_key_from_jwt.return_value = signing_key
        with TestClient(app) as client:
            yield client, private_key, sub_a, sub_b

    with SessionFactory() as session:
        student_ids = session.query(Student.id).filter(Student.auth0_sub.in_([sub_a, sub_b]))
        session.execute(
            delete(StudyHourRecord).where(StudyHourRecord.student_id.in_(student_ids))
        )
        session.execute(delete(Student).where(Student.auth0_sub.in_([sub_a, sub_b])))
        session.commit()


def test_study_hours_requires_authentication(study_auth_env) -> None:
    client, _, _, _ = study_auth_env
    assert client.get("/api/v1/study-hours").status_code == 401
    assert (
        client.put(
            "/api/v1/study-hours",
            json={"study_date": "2026-12-20", "hours": 1, "minutes": 30},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/study-hours/range-query",
            json={"start_date": "2026-12-14", "end_date": "2026-12-20"},
        ).status_code
        == 401
    )
    assert client.get("/api/v1/study-hours/benchmark").status_code == 401


def test_study_hours_crud_segment_tree_and_user_isolation(study_auth_env) -> None:
    client, private_key, sub_a, sub_b = study_auth_env
    headers_a = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_a)}"}
    headers_b = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_b)}"}

    # 1. Empty initial state
    empty_res = client.get("/api/v1/study-hours", params={"period": "week"}, headers=headers_a)
    assert empty_res.status_code == 200
    empty_data = empty_res.json()
    assert empty_data["records"] == []
    assert empty_data["summary"]["total_minutes"] == 0
    assert empty_data["summary"]["most_productive_day"] is None
    assert empty_data["summary"]["study_streak_days"] == 0
    assert len(empty_data["chart_series"]) == 7

    # 2. Insert 7-day sample sequence anchored to today so weekly chart & streak populate
    today = datetime.date.today()
    durations = [180, 300, 120, 480, 240, 360, 60]
    created_ids: list[int] = []
    dates: list[datetime.date] = []
    for idx, mins in enumerate(durations):
        d = today - datetime.timedelta(days=6 - idx)
        dates.append(d)
        r = client.put(
            "/api/v1/study-hours",
            headers=headers_a,
            json={"study_date": d.isoformat(), "hours": mins // 60, "minutes": mins % 60},
        )
        assert r.status_code == 200
        assert r.json()["duration_minutes"] == mins
        created_ids.append(r.json()["id"])

    # Upsert on existing date does not duplicate rows
    dup_upsert = client.put(
        "/api/v1/study-hours",
        headers=headers_a,
        json={"study_date": dates[0].isoformat(), "duration_minutes": 180},
    )
    assert dup_upsert.status_code == 200
    assert dup_upsert.json()["id"] == created_ids[0]

    # 3. Verify summary + Segment Tree total & streak
    dash_res = client.get("/api/v1/study-hours", params={"period": "week"}, headers=headers_a)
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert len(dash["records"]) == 7
    assert dash["summary"]["total_minutes"] == 1740
    assert dash["summary"]["total_hours"] == 29.0
    assert dash["summary"]["study_streak_days"] == 7
    assert dash["summary"]["most_productive_day"]["study_date"] == dates[3].isoformat()
    assert dash["summary"]["most_productive_day"]["duration_minutes"] == 480

    # 4. Segment Tree Range Query for first 5 days (Mon-Fri equivalent): 180+300+120+480+240 = 1320
    rq1 = client.post(
        "/api/v1/study-hours/range-query",
        headers=headers_a,
        json={"start_date": dates[0].isoformat(), "end_date": dates[4].isoformat()},
    )
    assert rq1.status_code == 200
    rq1_data = rq1.json()
    assert rq1_data["total_minutes"] == 1320
    assert rq1_data["total_hours"] == 22.0
    assert rq1_data["c_engine_trace"]["operation"] == "RANGE_SUM"
    assert rq1_data["c_engine_trace"]["validation"]["valid"] is True

    # 5. Point Update via PATCH: day 3 (480 -> 180 min) => 5-day range becomes 1020 min (17h)
    patch_res = client.patch(
        f"/api/v1/study-hours/{created_ids[3]}",
        headers=headers_a,
        json={"hours": 3, "minutes": 0},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["duration_minutes"] == 180

    rq2 = client.post(
        "/api/v1/study-hours/range-query",
        headers=headers_a,
        json={"start_date": dates[0].isoformat(), "end_date": dates[4].isoformat()},
    )
    assert rq2.status_code == 200
    assert rq2.json()["total_minutes"] == 1020
    assert rq2.json()["total_hours"] == 17.0

    # 6. Cross-user isolation: Student B cannot see, edit, or delete Student A's records
    dash_b = client.get("/api/v1/study-hours", headers=headers_b)
    assert dash_b.status_code == 200
    assert dash_b.json()["records"] == []
    assert dash_b.json()["summary"]["total_minutes"] == 0

    assert (
        client.patch(
            f"/api/v1/study-hours/{created_ids[0]}",
            headers=headers_b,
            json={"duration_minutes": 99},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/study-hours/{created_ids[0]}", headers=headers_b
        ).status_code
        == 404
    )

    # 7. Student A deletes day 0 record -> 5-day range decreases by 180 -> 840
    del_res = client.delete(f"/api/v1/study-hours/{created_ids[0]}", headers=headers_a)
    assert del_res.status_code == 204

    rq3 = client.post(
        "/api/v1/study-hours/range-query",
        headers=headers_a,
        json={"start_date": dates[0].isoformat(), "end_date": dates[4].isoformat()},
    )
    assert rq3.status_code == 200
    assert rq3.json()["total_minutes"] == 840

    # 8. Invalid inputs rejected
    assert (
        client.put(
            "/api/v1/study-hours",
            headers=headers_a,
            json={"study_date": today.isoformat(), "hours": 25, "minutes": 0},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/study-hours/range-query",
            headers=headers_a,
            json={"start_date": dates[4].isoformat(), "end_date": dates[0].isoformat()},
        ).status_code
        == 422
    )


def test_segment_tree_benchmark_and_execution_endpoint(study_auth_env) -> None:
    client, private_key, sub_a, _ = study_auth_env
    headers_a = {"Authorization": f"Bearer {_make_rs256_token(private_key, sub=sub_a)}"}

    bench = client.get("/api/v1/study-hours/benchmark", headers=headers_a)
    assert bench.status_code == 200
    bdata = bench.json()
    sizes = [row["size"] for row in bdata["measurements"]]
    assert sizes == [8, 64, 512, 4096]
    assert all(row["checksum_match"] is True for row in bdata["measurements"])
    assert len(bdata["theoretical_complexities"]) == 3

    # Also test C11 Segment Tree direct execution endpoint
    exec_res = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "segment_tree",
            "operation": 1,
            "current_list": [180, 300, 120, 480, 240, 360, 60],
            "source_vertex": 0,
            "target_vertex": 4,
        },
    )
    assert exec_res.status_code == 200
    trace = exec_res.json()
    assert trace["operation"] == "RANGE_SUM"
    assert trace["final_state"]["result_minutes"] == 1320
    assert trace["validation"]["valid"] is True
