# StructuraX Gemini AI Tutor Implementation Report

## 1. Architecture and integration overview

The integration adds an authenticated FastAPI chat endpoint backed by the official `google-genai` Python SDK. A shared React tutor panel provides live Gemini chat and curated topic fallback UI across all 12 topic workspaces.

## 2. Files created and modified

Created:
- `backend/app/api/v1/endpoints/ai_tutor.py`
- `backend/app/schemas/ai_tutor.py`
- `backend/app/services/ai_tutor_service.py`
- `backend/tests/test_ai_tutor.py`
- `backend/.env.example`
- `frontend/src/components/topics/AiTutorChat.tsx`
- `frontend/src/test/ai-tutor.test.tsx`
- `GEMINI_AI_TUTOR_IMPLEMENTATION_REPORT.md`

Modified:
- `backend/app/core/config.py`
- `backend/app/api/v1/router.py`
- `backend/pyproject.toml`
- `backend/uv.lock`
- `frontend/src/lib/api.ts`
- All 12 topic tutor-stage components
- Relevant existing Vitest and Playwright topic assertions

## 3. Backend endpoint

`POST /api/v1/ai-tutor/chat`

Requires Auth0 bearer authentication. The request accepts:
- `question`
- `topic_id`
- `learning_stage`
- `selected_operation`
- `execution_context`
- `history` (maximum 10 entries)

The response contains `answer`, `provider` (`live_gemini` or `curated_offline`), `model`, and `fallback_reason`.

## 4. Environment variables

- `GEMINI_API_KEY`: backend-only Gemini credential.
- `GEMINI_MODEL`: centralized model name; default `gemini-3.8-flash`.
- `GEMINI_TIMEOUT_SECONDS`: provider timeout; default `30`.

Backend setup:
1. Copy `backend/.env.example` to `backend/.env` if needed.
2. Set the real Gemini key only in `backend/.env`.
3. Restart the FastAPI backend.

The key is loaded exclusively by backend settings and is never sent to the frontend. Backend `.env` files remain ignored by Git.

## 5. Gemini model

The configured default is `gemini-3.8-flash`, listed as a stable Gemini API model in Google's current model catalog. Project-specific quota still depends on the Gemini Developer API project and tier; Google AI Pro does not itself increase Developer API quota.

## 6. Topic context

The backend maintains a centralized topic-syllabus map for all StructuraX workspaces. The endpoint adds the topic, learning stage, selected operation, and supplied execution context to a system prompt. Execution context is length-limited and the prompt explicitly forbids inventing trace steps or memory addresses.

## 7. Streaming

Streaming was not enabled. Existing chat architecture and test coverage use reliable request/response delivery. The UI has loading and error states instead of partial streaming responses.

## 8. Offline fallback

The existing curated prompt/adaptor content remains available in every topic workspace. Gemini failures return an explicit `curated_offline` response for missing credentials, timeout, rate limit/quota, invalid model configuration, authentication errors, provider request errors, and provider outages. Retryable 429/503 responses use bounded exponential backoff with jitter and honor a provider retry delay when supplied. Provider diagnostics are logged without API keys or prompt content. The UI separately labels Live Gemini AI and Curated Offline Guide and never presents fallback text as live Gemini output.

## 9. Security

- Authenticated principal dependency protects the endpoint.
- Student identity comes only from verified authentication; client identity is not accepted.
- Request schemas reject unknown fields and limit question/history/request sizes.
- The Gemini SDK and API key remain server-side.
- Provider status, sanitized message, quota details, retry delay, and safe request identifiers are logged without API keys or prompt content.
- Gemini output cannot mutate progress or database records.

## 10. Test results

- Backend Pytest: 29 passed.
- Backend Ruff: passed.
- Backend MyPy: passed.
- Frontend TypeScript: passed.
- Frontend Vitest: 75 passed.
- Frontend production build: passed.
- Playwright: full run passed 39 tests; the 2 remaining DLL/CLL assertions were rerun separately and passed (5 remaining topic/mobile tests in the targeted rerun passed).
- Final targeted DLL Playwright rerun: 2 passed.

## 11. Remaining limitations

- Responses are non-streaming.
- Real provider availability still depends on quota, network access, and model availability.
- A real authenticated Gemini smoke call was not made during automated tests to avoid consuming API credits.

## 12. Manual setup

The backend `.env` already contains a credential in the local workspace. No key needs to be added to the frontend or source code.

For another environment:
1. Set `GEMINI_API_KEY` in `backend/.env`.
2. Optionally set `GEMINI_MODEL`.
3. Restart the backend.
4. Sign in through the existing Auth0 flow.
5. Open any topic and use Stage 07 AI Tutor.
