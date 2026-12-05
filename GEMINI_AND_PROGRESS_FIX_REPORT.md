# Gemini API and Student Activity Fix Report

## Root causes

### Gemini API 429

`GEMINI_MODEL` was set to `gemini-4-neon`. Google currently lists `gemini-3.8-flash` as a stable Gemini API model, and the project's Rate Limits dashboard identifies it as available. The observed 429 is a quota/rate-limit response on the Free Tier, not proof that `gemini-4-neon` is unsupported. Model validity and project quota are separate concerns.

The backend previously treated most provider errors as generic failures and used the SDK's default retry policy, which could retry independently of application policy. It logged only an exception type, losing actionable quota and retry diagnostics.

### Duplicate student activity rows

`record_student_activity()` first queried for the tuple `(student_id, activity_type, topic_id, stage_or_operation)` and then inserted if absent. This intended idempotency rule was not enforced by the database. Concurrent requests could both pass the query and insert matching rows, causing later `.scalar_one_or_none()` lookups to raise `MultipleResultsFound`. PostgreSQL's ordinary multi-column unique constraint also treats NULL values as distinct, so a single conventional constraint would not enforce this rule for optional topic/stage fields.

## Files changed

- `backend/app/core/config.py` — set the default model to `gemini-3.8-flash`.
- `backend/.env.example` — use the same model default.
- `backend/.env` — updated only `GEMINI_MODEL`; the API key was not read into output, changed, or exposed.
- `backend/app/services/ai_tutor_service.py` — structured safe diagnostics, explicit fallback reasons, and bounded retries.
- `backend/app/models/learning.py` — declared the four NULL-aware partial unique indexes for student activity keys.
- `backend/app/repositories/student_repository.py` — use PostgreSQL `INSERT ... ON CONFLICT DO NOTHING` to make activity recording atomic and idempotent.
- `backend/migrations/versions/0005_dedupe_student_activities.py` — merge and remove existing duplicate logical activities, then create the indexes.
- `backend/tests/test_ai_tutor.py` — provider retry, fallback, diagnostics, model, and authentication tests.
- `backend/tests/test_student_activity.py` — PostgreSQL-backed idempotency, duplicate cleanup, concurrent creation, and progress retrieval tests.
- `GEMINI_AI_TUTOR_IMPLEMENTATION_REPORT.md` — corrected the documented model and fallback/logging behavior.
- `GEMINI_AND_PROGRESS_FIX_REPORT.md` — this report.

## Database cleanup and concurrency

Migration `0005` follows `0004`. Before migration, the configured database contained 120 activity rows, including 20 duplicate logical keys (20 excess rows); those duplicates had no conflicting descriptions. The migration keeps one row per key, retains the latest timestamp, and merges any distinct descriptions (up to the existing 500-character column limit). It does not modify topic progress or other activity keys.

The migration was applied to the configured database. Immediately afterward, verification showed:

- Alembic revision: `0005`
- Activity rows: 100
- Duplicate logical activity keys: 0
- Topic progress rows: 24 (unchanged)

The model and migration use four partial unique indexes to cover all nullable combinations of `topic_id` and `stage_or_operation`. The repository now inserts atomically and returns the winning row when a concurrent or repeated insert conflicts. The migration downgrade drops these indexes; it does not recreate duplicate rows removed during upgrade.

The final verification after backend tests showed 101 activity rows, still with zero duplicate logical keys, and 24 topic progress rows. The migration check itself observed 100 rows immediately after removing 20 excess duplicate rows.

## Gemini model, retry, and fallback behavior

- Default configured model: `gemini-3.8-flash`.
- API key handling remains backend-only through `GEMINI_API_KEY`; no key was added to source code or logs.
- Each SDK request is configured for one attempt, avoiding hidden SDK retries in addition to the service retry policy.
- HTTP 429 and 503 responses receive at most two retries (three attempts total), using exponential backoff with jitter.
- `RetryInfo.retryDelay` and `Retry-After` are honored when present. A requested delay above 30 seconds stops further attempts rather than retrying earlier than requested.
- Other statuses are not retried. Fallback reasons distinguish rate limiting, invalid model configuration, authentication/permission errors, provider request errors, timeouts, missing credentials, and provider outages.
- Provider logs include HTTP/provider status, a sanitized error message, quota metric/limit details, retry delay, and allowlisted request identifiers where available. API keys and supplied question/history/context content are excluded or redacted.
- The Curated Offline Guide remains the fallback for provider failures.

Google's current [Gemini models catalog](https://ai.google.dev/gemini-api/docs/models) lists `gemini-3.8-flash` as stable. The project's dashboard evidence shows that model in its Rate Limits view. This verifies the model ID and reported project availability, but not a successful live response.

## Tests and checks

- `cd backend && uv run pytest -q` — **37 passed**, one existing Starlette/httpx deprecation warning.
- `cd backend && uv run ruff check .` — **passed**.
- `cd backend && uv run mypy app tests migrations` — **passed**.

Tests use mocked Gemini responses and an isolated PostgreSQL schema. No live Gemini API request was made, so a successful provider response has not been verified and is not claimed.

## Remaining external configuration

- Keep a valid `GEMINI_API_KEY` in the backend deployment environment only.
- Confirm quota and access in the Gemini Developer API project; a Free Tier limit can still produce 429 even when the model is listed. Google AI Pro is not Developer API quota, and this fix does not enable billing or trigger charges.
- Deployments that override `GEMINI_MODEL` should set it to `gemini-3.8-flash` if that model is enabled for their project.
