import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

import httpx
import pytest
from app.schemas.ai_tutor import TutorChatRequest
from app.services.ai_tutor_service import GeminiTutorService
from google.genai import errors, types


def _payload(question: str = "What is a stack?") -> TutorChatRequest:
    return TutorChatRequest(
        question=question,
        topic_id="stack-operations",
        learning_stage="tutor",
    )


def _provider_error(
    status_code: int,
    body: dict,
    headers: dict[str, str] | None = None,
) -> errors.APIError:
    response = SimpleNamespace(headers=headers or {})
    error_type = errors.ServerError if status_code >= 500 else errors.ClientError
    return error_type(status_code, {"error": body}, response)


def test_missing_api_key_returns_explicit_offline_fallback() -> None:
    service = GeminiTutorService(api_key="", model="test-model")
    result = asyncio.run(service.chat(_payload()))
    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "missing_api_key"
    assert "Curated Offline Guide" in result["answer"]


def test_successful_response_marks_live_gemini() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    response = Mock(text="A stack follows LIFO.")
    client = Mock()
    client.models.generate_content.return_value = response
    service._client = client

    result = asyncio.run(service.chat(_payload()))
    assert result["provider"] == "live_gemini"
    assert result["answer"] == "A stack follows LIFO."
    client.models.generate_content.assert_called_once()
    request_config = client.models.generate_content.call_args.kwargs["config"]
    assert request_config.http_options.retry_options.attempts == 1
    assert client.models.generate_content.call_args.kwargs["model"] == "test-model"


@pytest.mark.parametrize(
    "question",
    [
        "hii",
        "hello",
        "explain insertion at the beginning of a singly linked list",
        "explain why the new node must point to the old head first",
        "explain the time complexity of searching a linked list",
    ],
)
def test_short_and_topic_questions_use_the_same_success_path(question: str) -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.return_value = Mock(text="Here is the explanation.")
    service._client = client

    result = asyncio.run(service.chat(_payload(question)))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "Here is the explanation."
    client.models.generate_content.assert_called_once()
    assert client.models.generate_content.call_args.kwargs["contents"][-1].parts[0].text == question


def test_gemini_429_respects_retry_delay_and_logs_safe_quota_details(caplog) -> None:
    question = "What is a stack?"
    api_key = "AIzaThisMustNeverAppearInLogs1234567890"
    service = GeminiTutorService(api_key=api_key, model="test-model")
    response = Mock(text="A stack follows LIFO.")
    client = Mock()
    client.models.generate_content.side_effect = [
        _provider_error(
            429,
            {
                "code": 429,
                "status": "RESOURCE_EXHAUSTED",
                "message": f"Quota exceeded for {question}; key={api_key}",
                "details": [
                    {
                        "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                        "violations": [
                            {
                                "quotaMetric": "generate_content_requests",
                                "quotaValue": "10",
                                "quotaId": "free-tier-rpm",
                            }
                        ],
                    },
                    {
                        "@type": "type.googleapis.com/google.rpc.RetryInfo",
                        "retryDelay": "1.25s",
                    },
                ],
            },
            {"x-goog-request-id": "request-123"},
        ),
        response,
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload(question)))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "A stack follows LIFO."
    sleep.assert_awaited_once_with(1.25)
    assert client.models.generate_content.call_count == 2
    assert '"http_status": 429' in caplog.text
    assert '"metric": "generate_content_requests"' in caplog.text
    assert '"limit": "10"' in caplog.text
    assert '"retry_delay_seconds": 1.25' in caplog.text
    assert '"scheduled_retry_delay_seconds": 1.25' in caplog.text
    assert '"model_id": "test-model"' in caplog.text
    assert '"provider": "google_gemini"' in caplog.text
    assert '"error_category": "rate_limit"' in caplog.text
    assert '"retry_attempts_used": 0' in caplog.text
    assert '"attempt_number": 1' in caplog.text
    assert '"final_fallback_reason": null' in caplog.text
    assert "request-123" in caplog.text
    assert question not in caplog.text
    assert api_key not in caplog.text


def test_gemini_503_retries_and_can_succeed() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = [
        _provider_error(
            503,
            {"code": 503, "status": "UNAVAILABLE", "message": "Service unavailable"},
        ),
        Mock(text="Try again shortly."),
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "Try again shortly."
    sleep.assert_awaited_once_with(1.0)
    assert client.models.generate_content.call_count == 2


def test_gemini_502_retries_and_can_succeed() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = [
        _provider_error(
            502,
            {"code": 502, "status": "BAD_GATEWAY", "message": "Bad gateway"},
        ),
        Mock(text="The gateway recovered."),
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "The gateway recovered."
    sleep.assert_awaited_once_with(1.0)
    assert client.models.generate_content.call_count == 2


def test_gemini_500_retries_and_can_succeed() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = [
        _provider_error(
            500,
            {"code": 500, "status": "INTERNAL", "message": "Internal provider error"},
        ),
        Mock(text="The provider recovered."),
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "The provider recovered."
    sleep.assert_awaited_once_with(1.0)
    assert client.models.generate_content.call_count == 2


def test_gemini_504_retries_and_can_succeed() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = [
        _provider_error(
            504,
            {
                "code": 504,
                "status": "DEADLINE_EXCEEDED",
                "message": "Gateway timed out",
            },
            {"Retry-After": "2"},
        ),
        Mock(text="The provider recovered."),
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "The provider recovered."
    sleep.assert_awaited_once_with(2.0)
    assert client.models.generate_content.call_count == 2


def test_provider_retry_delay_above_configured_max_is_not_shortened() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = _provider_error(
        504,
        {
            "code": 504,
            "status": "DEADLINE_EXCEEDED",
            "message": "Gateway timed out",
            "details": [
                {
                    "@type": "type.googleapis.com/google.rpc.RetryInfo",
                    "retryDelay": "31s",
                }
            ],
        },
    )
    service._client = client

    with patch(
        "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
    ) as sleep:
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "provider_unavailable"
    assert client.models.generate_content.call_count == 1
    sleep.assert_not_awaited()


def test_configured_max_attempts_bounds_provider_calls(monkeypatch) -> None:
    monkeypatch.setattr("app.services.ai_tutor_service.settings.gemini_max_attempts", 2)
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = _provider_error(
        503,
        {"code": 503, "status": "UNAVAILABLE", "message": "Unavailable"},
    )
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ),
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert client.models.generate_content.call_count == 2


@pytest.mark.parametrize("status_code", [503, 504])
def test_repeated_upstream_failures_exhaust_bounded_retries(
    status_code: int,
) -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    provider_status = "UNAVAILABLE" if status_code == 503 else "DEADLINE_EXCEEDED"
    client.models.generate_content.side_effect = _provider_error(
        status_code,
        {
            "code": status_code,
            "status": provider_status,
            "message": "Temporary provider outage",
        },
    )
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "provider_unavailable"
    assert "Curated Offline Guide" in result["answer"]
    assert client.models.generate_content.call_count == 3
    assert sleep.await_count == 2


def test_invalid_api_key_does_not_retry() -> None:
    service = GeminiTutorService(api_key="invalid-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = _provider_error(
        400,
        {
            "code": 400,
            "status": "INVALID_ARGUMENT",
            "message": "API_KEY_INVALID",
        },
    )
    service._client = client

    result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "authentication_error"
    assert "Curated Offline Guide" in result["answer"]
    client.models.generate_content.assert_called_once()


def test_non_retryable_model_and_auth_errors_return_distinct_offline_reasons() -> None:
    service = GeminiTutorService(api_key="test-key", model="not-a-model")
    client = Mock()
    client.models.generate_content.side_effect = _provider_error(
        404,
        {
            "code": 404,
            "status": "NOT_FOUND",
            "message": "Model not found: not-a-model",
        },
    )
    service._client = client

    result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "invalid_model_configuration"
    assert "Curated Offline Guide" in result["answer"]
    client.models.generate_content.assert_called_once()

    client.models.generate_content.side_effect = _provider_error(
        403,
        {"code": 403, "status": "PERMISSION_DENIED", "message": "API key rejected"},
    )
    result = asyncio.run(service.chat(_payload()))
    assert result["fallback_reason"] == "authentication_error"
    assert client.models.generate_content.call_count == 2


def test_exhausted_rate_limit_returns_offline_fallback_without_unbounded_retries() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = _provider_error(
        429,
        {"code": 429, "status": "RESOURCE_EXHAUSTED", "message": "Quota exceeded"},
    )
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "rate_limit"
    assert "Curated Offline Guide" in result["answer"]
    assert client.models.generate_content.call_count == 3
    assert sleep.await_count == 2


def test_max_token_response_is_not_returned_as_a_complete_answer(caplog) -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.return_value = Mock(
        text="This partial answer must not be shown",
        candidates=[SimpleNamespace(finish_reason=types.FinishReason.MAX_TOKENS)],
    )
    service._client = client

    result = asyncio.run(service.chat(_payload()))

    assert result["provider"] == "curated_offline"
    assert result["fallback_reason"] == "incomplete_response"
    assert "incomplete" in result["answer"].lower()
    assert "This partial answer must not be shown" not in result["answer"]
    assert '"final_fallback_reason": "incomplete_response"' in caplog.text


def test_timeout_returns_offline_fallback() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = TimeoutError()
    service._client = client
    result = asyncio.run(service.chat(_payload("Explain Dijkstra")))
    assert result["fallback_reason"] == "timeout"
    client.models.generate_content.assert_called_once()

def test_network_failure_retries_then_succeeds() -> None:
    service = GeminiTutorService(api_key="test-key", model="test-model")
    client = Mock()
    client.models.generate_content.side_effect = [
        httpx.ConnectError("connection unavailable"),
        Mock(text="Network recovered."),
    ]
    service._client = client

    with (
        patch(
            "app.services.ai_tutor_service.asyncio.sleep", new_callable=AsyncMock
        ) as sleep,
        patch("app.services.ai_tutor_service.random.uniform", return_value=0.0),
    ):
        result = asyncio.run(service.chat(_payload("Explain a heap")))

    assert result["provider"] == "live_gemini"
    assert result["answer"] == "Network recovered."
    sleep.assert_awaited_once_with(1.0)
    assert client.models.generate_content.call_count == 2


def test_ai_tutor_endpoint_is_authentication_protected(client) -> None:
    response = client.post(
        "/api/v1/ai-tutor/chat",
        json={
            "question": "What is a stack?",
            "topic_id": "stack-operations",
            "learning_stage": "tutor",
            "history": [],
        },
    )
    assert response.status_code == 401


def test_invalid_request_validation(client) -> None:
    with patch("app.api.v1.endpoints.ai_tutor.gemini_tutor_service") as mock_service:
        mock_service.chat = Mock()
        response = client.post(
            "/api/v1/ai-tutor/chat",
            headers={"Authorization": "Bearer invalid"},
            json={"question": "", "topic_id": "unknown", "learning_stage": "tutor"},
        )
    assert response.status_code in (401, 422)
