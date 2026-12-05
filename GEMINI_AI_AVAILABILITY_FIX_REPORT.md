# Gemini API Availability and Retry Fix Report

## Root cause

The configured model remains `gemini-3.8-flash`. The latest supplied provider evidence shows upstream HTTP 503/504 responses, including `DEADLINE_EXCEEDED`. The existing service retried only 429 and 503, so HTTP 502/504 immediately fell back as `provider_unavailable`. The service also used a fixed attempt count and logged insufficient model/attempt/fallback context. No local application log files were present; implementation was based on the provided latest-run evidence.

## Implementation

- Added bounded retry handling for HTTP 429, 502, 503, 504 and `DEADLINE_EXCEEDED`, plus SDK transport timeouts/network errors.
- Permanent authentication, permission, invalid-key and invalid-model errors are not retried.
- Each SDK request allows one SDK-level attempt so application retries are the only retry layer.
- Retry configuration is environment-driven and validated:
  - `GEMINI_MAX_ATTEMPTS=3` total attempts (configurable from 1 to 5).
  - `GEMINI_RETRY_BASE_SECONDS=1`.
  - `GEMINI_RETRY_MAX_SECONDS=30`.
  - `GEMINI_TIMEOUT_SECONDS=30`, with a maximum configured value of 120 seconds.
- Without provider guidance, delays use exponential backoff with jitter. `Retry-After` and Gemini `RetryInfo.retryDelay` take precedence; jitter is added without shortening the requested wait. If the requested wait exceeds the configured maximum, the service falls back instead of retrying early.
- The SDK's per-request timeout remains 30 seconds by default, with a small outer guard. An outer guard timeout falls back without retrying because the underlying worker thread may still be running; SDK transport timeouts and network errors are retried within the configured attempt limit. Increasing a client timeout is not treated as a fix for upstream 504s.
- Structured provider error logs include model ID, HTTP/provider status, attempt number, provider and scheduled retry delays, request identifiers where available, and the final fallback reason. API keys and question/history/context content are excluded or redacted.
- Exhausted retries preserve the existing `curated_offline` response and return `provider_unavailable` or `rate_limit` as appropriate.
- The existing frontend already distinguishes “Live Gemini AI” from “Curated Offline Guide”; no frontend or response contract changes were needed.

## Regression protection

Expanded `backend/tests/test_ai_tutor.py` for first-attempt success, 429/503/502/504 recovery, exhausted 503/504 retries, retry-delay handling, configured attempt limits, invalid API key/model non-retries, timeout/network behavior, safe logs, and offline fallback.

The student activity implementation and Alembic migration `0005` were left intact. Post-test verification confirmed revision `0005`, zero duplicate activity keys, and 24 topic progress rows.

## Validation results

- `cd backend && uv run pytest -q` — **45 passed**, one existing Starlette/httpx deprecation warning.
- `cd backend && uv run ruff check .` — **passed**.
- `cd backend && uv run mypy app tests migrations` — **passed**.
- Frontend tests and TypeScript checks were not run because no frontend code or shared API contract changed.

## Live provider verification

No live Gemini API request was made. A successful provider response has **not** been verified and is not claimed. A real request still depends on the configured Developer API key, project permissions, and available quota. This change does not enable billing or incur charges automatically.
