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
from app.models.learning import ExecutionLog
from app.models.student import Student
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt import PyJWK
from sqlalchemy import delete


def _generate_rsa_jwk_pair(kid: str = "test-kid-1") -> tuple[Any, dict[str, Any]]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = kid
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "RS256"
    return private_key, public_jwk


def _make_rs256_token(
    private_key: Any,
    *,
    kid: str = "test-kid-1",
    sub: str = "google-oauth2|112233445566",
    aud: str = "https://api.structurax.app",
    iss: str = "https://dev-mu18igk8altqzh5d.us.auth0.com/",
    exp_delta_seconds: int = 3600,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    now = datetime.datetime.now(datetime.UTC)
    payload: dict[str, Any] = {
        "sub": sub,
        "aud": aud,
        "iss": iss,
        "iat": int(now.timestamp()),
        "exp": int((now + datetime.timedelta(seconds=exp_delta_seconds)).timestamp()),
        "scope": "openid profile email",
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, private_key, algorithm="RS256", headers={"kid": kid})


@pytest.fixture
def auth_test_env() -> Generator[tuple[TestClient, Any, dict[str, Any], str], None, None]:
    private_key, public_jwk = _generate_rsa_jwk_pair()
    signing_key = PyJWK.from_dict(public_jwk)
    verifier = Auth0JWTVerifier(
        domain="dev-mu18igk8altqzh5d.us.auth0.com",
        audience="https://api.structurax.app",
    )
    run_id = uuid.uuid4().hex[:10]
    created_subs = [
        f"google-oauth2|student-a-{run_id}",
        f"google-oauth2|student-b-{run_id}",
    ]

    with (
        patch("app.api.deps.jwt_verifier", verifier),
        patch.object(verifier, "_get_jwks_client") as mock_jwks_client,
    ):
        mock_jwks_client.return_value.get_signing_key_from_jwt.return_value = signing_key
        with TestClient(app) as client:
            yield client, private_key, public_jwk, run_id

    with SessionFactory() as session:
        session.execute(
            delete(ExecutionLog).where(
                ExecutionLog.student_id.in_(
                    session.query(Student.id).filter(Student.auth0_sub.in_(created_subs))
                )
            )
        )
        session.execute(delete(Student).where(Student.auth0_sub.in_(created_subs)))
        session.commit()


def test_protected_endpoints_reject_missing_or_malformed_tokens(auth_test_env) -> None:
    client, _, _, _ = auth_test_env

    for method, path in (
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/progress"),
        ("GET", "/api/v1/progress/executions"),
    ):
        resp_missing = client.request(method, path)
        assert resp_missing.status_code == 401

        resp_basic = client.request(method, path, headers={"Authorization": "Basic abc123"})
        assert resp_basic.status_code == 401

        resp_empty_bearer = client.request(method, path, headers={"Authorization": "Bearer   "})
        assert resp_empty_bearer.status_code == 401


def test_jwt_verifier_rejects_invalid_claims_and_algorithms(auth_test_env) -> None:
    client, private_key, _, run_id = auth_test_env
    other_private_key, _ = _generate_rsa_jwk_pair(kid="other-kid")
    sub = f"google-oauth2|student-a-{run_id}"

    # Wrong signing key (tampered / unverified signature)
    wrong_sig = _make_rs256_token(other_private_key, sub=sub)
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {wrong_sig}"}).status_code
        == 401
    )

    # Wrong audience
    wrong_aud = _make_rs256_token(private_key, sub=sub, aud="https://wrong.example.com")
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {wrong_aud}"}).status_code
        == 401
    )

    # Wrong issuer
    wrong_iss = _make_rs256_token(private_key, sub=sub, iss="https://evil.auth0.com/")
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {wrong_iss}"}).status_code
        == 401
    )

    # Expired token (beyond 10s leeway)
    expired = _make_rs256_token(private_key, sub=sub, exp_delta_seconds=-120)
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code
        == 401
    )

    # Symmetric HS256 token downgrade attempt
    hs256_token = jwt.encode(
        {
            "sub": sub,
            "aud": "https://api.structurax.app",
            "iss": "https://dev-mu18igk8altqzh5d.us.auth0.com/",
            "exp": 9999999999,
        },
        "fake-secret-attempt-at-least-32-bytes-long",
        algorithm="HS256",
    )
    assert (
        client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {hs256_token}"}
        ).status_code
        == 401
    )

    # Empty sub claim
    empty_sub = _make_rs256_token(private_key, sub="   ")
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {empty_sub}"}).status_code
        == 401
    )

    # Optional-auth endpoint still fails closed if malformed Authorization header is provided
    bad_optional = client.post(
        "/api/v1/execution/run",
        headers={"Authorization": f"Bearer {wrong_aud}"},
        json={
            "topic": "singly_linked_list",
            "operation": 1,
            "current_list": [10, 20],
            "value": 5,
            "position": 0,
        },
    )
    assert bad_optional.status_code == 401


def test_student_upsert_idempotency_profile_sync_and_ownership_isolation(auth_test_env) -> None:
    client, private_key, _, run_id = auth_test_env
    sub_a = f"google-oauth2|student-a-{run_id}"
    sub_b = f"google-oauth2|student-b-{run_id}"

    token_a = _make_rs256_token(
        private_key,
        sub=sub_a,
        extra_claims={
            "email": f"alice-{run_id}@gmail.com",
            "email_verified": True,
            "name": "Alice Student",
        },
    )
    token_b = _make_rs256_token(
        private_key,
        sub=sub_b,
        extra_claims={
            "email": f"bob-{run_id}@gmail.com",
            "email_verified": True,
            "name": "Bob Student",
        },
    )
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # First login creates student row; second login returns same DB student id
    me_a1 = client.get("/api/v1/auth/me", headers=headers_a)
    assert me_a1.status_code == 200
    profile_a1 = me_a1.json()
    assert profile_a1["auth0_sub"] == sub_a
    assert profile_a1["email"] == f"alice-{run_id}@gmail.com"
    assert profile_a1["name"] == "Alice Student"
    assert profile_a1["role"] == "student"
    assert profile_a1["account_status"] == "active"
    assert profile_a1["student_uuid"]

    me_a2 = client.get("/api/v1/auth/me", headers=headers_a)
    assert me_a2.status_code == 200
    assert me_a2.json()["id"] == profile_a1["id"]

    # Spoofing sub via PUT /auth/me payload is rejected by extra="forbid"
    spoof_resp = client.put(
        "/api/v1/auth/me",
        headers=headers_a,
        json={"auth0_sub": sub_b, "name": "Attacker"},
    )
    assert spoof_resp.status_code == 422

    # Display profile update applies only to authenticated student
    sync_resp = client.put(
        "/api/v1/auth/me",
        headers=headers_a,
        json={"name": "Alice Updated", "picture": "https://lh3.googleusercontent.com/a/example"},
    )
    assert sync_resp.status_code == 200
    assert sync_resp.json()["auth0_sub"] == sub_a
    assert sync_resp.json()["name"] == "Alice Updated"

    # Student A writes topic progress, state, and execution run
    put_topic_a = client.put(
        "/api/v1/progress/topics/trees",
        headers=headers_a,
        json={
            "completed_stages": ["concept", "watch"],
            "topic_details": {
                "stagesVisited": ["concept", "watch"],
                "conceptsStudied": ["bst"],
                "animationsWatched": ["insert"],
                "tryItOperations": [],
                "predictionsSolved": [],
                "debuggingSolved": [],
                "quizScore": 4,
                "quizTotal": 5,
                "tutorQuestionsAsked": [],
            },
        },
    )
    assert put_topic_a.status_code == 200
    assert put_topic_a.json()["quiz_score"] == 4

    put_state_a = client.put(
        "/api/v1/progress/state",
        headers=headers_a,
        json={
            "last_visited_topic": {"id": "trees", "title": "Trees", "path": "/learn/trees"},
            "saved_topics": ["trees"],
            "recent_activity": [],
        },
    )
    assert put_state_a.status_code == 200
    assert put_state_a.json()["saved_topics"] == []

    bookmark_a = client.put(
        "/api/v1/progress/bookmarks/trees",
        headers=headers_a,
    )
    assert bookmark_a.status_code == 200
    assert bookmark_a.json()["topic_id"] == "trees"

    activity_a = client.post(
        "/api/v1/progress/activities",
        headers=headers_a,
        json={
            "activity_type": "stage_completed",
            "topic_id": "trees",
            "description": "Completed 01 Learn Concept",
            "stage_or_operation": "01 Learn Concept",
        },
    )
    assert activity_a.status_code == 201

    exec_a = client.post(
        "/api/v1/execution/run",
        headers=headers_a,
        json={
            "topic": "singly_linked_list",
            "operation": 1,
            "current_list": [10, 20],
            "value": 5,
            "position": 0,
        },
    )
    assert exec_a.status_code == 200

    # Student B logs in and must see strictly isolated empty progress & zero executions of Student A
    progress_b = client.get("/api/v1/progress", headers=headers_b)
    assert progress_b.status_code == 200
    data_b = progress_b.json()
    assert data_b["student_id"] != profile_a1["id"]
    assert data_b["topics"] == {}
    assert data_b["saved_topics"] == []
    assert data_b["last_visited_topic"] is None
    assert data_b["recent_activity"] == []

    bookmarks_b = client.get("/api/v1/progress/bookmarks", headers=headers_b)
    assert bookmarks_b.status_code == 200
    assert bookmarks_b.json() == []

    activities_b = client.get("/api/v1/progress/activities", headers=headers_b)
    assert activities_b.status_code == 200
    assert activities_b.json() == []

    logs_b = client.get("/api/v1/progress/executions", headers=headers_b)
    assert logs_b.status_code == 200
    assert logs_b.json() == []

    logs_a = client.get("/api/v1/progress/executions", headers=headers_a)
    assert logs_a.status_code == 200
    assert len(logs_a.json()) == 1
    assert logs_a.json()[0]["topic_id"] == "singly_linked_list"

    progress_a_again = client.get("/api/v1/progress", headers=headers_a)
    assert progress_a_again.status_code == 200
    assert progress_a_again.json()["saved_topics"] == ["trees"]
    assert len(progress_a_again.json()["recent_activity"]) >= 1
