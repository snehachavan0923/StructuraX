# AI Tutor Reliability and Markdown Rendering Fix Report

## Root causes

- AI Tutor answers were inserted as plain text, so Markdown formatting was shown literally.
- The frontend treated API response types as compile-time-only and did not validate the payload at runtime. Retry handling could also append another student message instead of retrying the saved question.
- The backend uses non-streaming Gemini generation, but a response ending with `MAX_TOKENS` could still be accepted as a completed answer. Transient provider and transport failures need one bounded retry policy, and permanent configuration/authentication errors must fall back without retrying.

## Implementation

### Markdown and request lifecycle

- Added `react-markdown` with GFM, single-newline handling, and `rehype-sanitize`. Raw HTML is not enabled; formatted headings, paragraphs, lists, inline/fenced code, links, and line breaks render in the existing message panel.
- Added runtime validation for AI Tutor response payloads while retaining the existing response contract.
- Added a request-in-flight guard. Retry reuses the saved student question, replaces the previous assistant fallback/incomplete message, and prevents duplicate submissions.
- Incomplete or malformed responses do not display partial answer text. Transient curated fallbacks remain clearly labeled and offer retry; permanent failures preserve the question and show a retryable error.
- The shared `AiTutorChat` is used by topic tutors; the existing layout and visual design remain intact.

### Gemini handling

- The configured default remains `gemini-3.8-flash`, passed directly as the model ID used by `generate_content`. The API key remains backend-only in `GEMINI_API_KEY`.
- The service handles transient HTTP 429, 500, 502, 503, and 504 responses and retryable SDK transport/network errors with bounded exponential backoff and jitter. SDK-level retries are disabled so retries are not compounded.
- `Retry-After` and Gemini retry metadata are respected; the service never shortens a requested delay. If the requested wait exceeds the configured maximum, it falls back instead of retrying early.
- Retry limits and timeout are configurable (`GEMINI_MAX_ATTEMPTS`, `GEMINI_RETRY_BASE_SECONDS`, `GEMINI_RETRY_MAX_SECONDS`, `GEMINI_TIMEOUT_SECONDS`); defaults are 3 total attempts, 1 second base delay, 30 second maximum delay, and a 30 second SDK timeout. The outer timeout does not retry because the underlying worker may still be running.
- Authentication, invalid-key, invalid-model, and malformed-request errors are not retried. Fallback reasons distinguish rate limiting, authentication, invalid model configuration, timeout, incomplete response, and provider outage.
- Structured logs include provider, model ID, status/category, attempt and retry information, request metadata when available, and final fallback reason. API keys and supplied conversation content are not logged.
- `MAX_TOKENS` responses now become `curated_offline` incomplete-response fallbacks; partial provider output is discarded.

### Student activity integrity

No schema change was introduced for this reliability fix. Existing migration `0005` and the atomic activity insert remain intact. Verification reported Alembic revision `0005 (head)`, zero duplicate activity keys, and 24 student progress rows. The regression suite also covers repeated and concurrent activity recording, duplicate migration cleanup, and progress retrieval.

## Relevant files

- `backend/app/services/ai_tutor_service.py`
- `backend/app/core/config.py`
- `backend/app/api/v1/endpoints/ai_tutor.py`
- `backend/app/schemas/ai_tutor.py`
- `backend/tests/test_ai_tutor.py`
- `frontend/src/components/topics/AiTutorChat.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/test/ai-tutor.test.tsx`
- `frontend/package.json`
- `frontend/package-lock.json`
- Existing activity integrity files retained: `backend/app/repositories/student_repository.py`, `backend/app/models/learning.py`, `backend/migrations/versions/0005_dedupe_student_activities.py`, `backend/tests/test_student_activity.py`

## Tests and checks

- `cd backend && uv run pytest -q` — **52 passed**; one existing Starlette/httpx deprecation warning.
- `cd backend && uv run ruff check .` — **passed**.
- `cd backend && uv run mypy app tests migrations` — **passed**, 58 source files.
- `cd frontend && npm test` — **86 passed** across 20 test files.
- `cd frontend && npm run typecheck` — **passed**.
- `cd frontend && npm run build` — **passed**. Vite emitted a large-chunk advisory for the topic studio bundle.
- `cd frontend && npm run test:e2e -- e2e/singly-linked-list.spec.ts` — **2 passed**, including the topic tutor flow and mobile viewport.
- `cd backend && uv run alembic current` — **0005 (head)**.
- Read-only database verification — **0 duplicate activity keys; 24 progress rows**.

## Live provider verification and remaining requirements

No live Gemini API request was made. A successful provider response has **not** been verified and is not claimed. A real request still requires a valid Developer API key, model access, and available project quota. A configured key or Google AI Pro subscription does not guarantee Developer API quota. Billing is not enabled and no charges were incurred.
