# StructureX — Complete Environment Audit & AI Tutor Live Verification

**Audit Date:** 2026-12-17  
**Scope:** Environment file discovery, Gemini API configuration & live test, AI Tutor endpoint & frontend integration, frontend/backend consistency, and DSA C11 engine status.  
**Security Rule Compliance:** No API keys, passwords, tokens, database credentials, or secrets are exposed anywhere in this report.

---

## Executive Summary

| Verification Gate | Status | Notes |
| --- | --- | --- |
| Configuration Detected | **PASSED (with fixes applied)** | Detected legacy empty `AI_PROVIDER_API_KEY` in root `.env`, failing `gemini-3.8-flash` model in `backend/.env` / `config.py`, and short `35000ms` Axios timeout in `frontend/src/lib/api.ts`. |
| Live Gemini API Test | **PASSED (after model fix)** | `gemini-3.8-flash` failed with HTTP `503 UNAVAILABLE` / `504 DEADLINE_EXCEEDED`; switching to `gemini-2.5-flash` succeeded in `4082.5ms` returning `'Gemini connection successful.'`. |
| Actual AI Tutor Endpoint (`/api/v1/ai-tutor/chat`) | **PASSED** | Rejected unauthenticated request (`401`); all 4 required prompts returned `HTTP 200` with `provider="live_gemini"`, `model="gemini-2.5-flash"`, `fallback_reason=null` (with real automatic retry verified on transient `503` responses). |
| Curated Offline Fallback | **PASSED** | Verified live before the model change (`provider="curated_offline"`, `fallback_reason="provider_unavailable"`) and in automated backend (`test_ai_tutor.py`) and frontend (`ai-tutor.test.tsx`) tests. |
| DSA Native C11 Engine | **HEALTHY** | Optional `DSA_ENGINE_LIBRARY_PATH` auto-resolves to `dsa-engine/build/libstructurax_engine.dylib`, loads via CFFI, and initializes (`version=0.1.0`). |

---

## 1. Discovered Environment Files & Variable Status

Search excluded `node_modules`, `.venv`, `venv`, `.git`, `build`, `dist`, and cache directories. All `.env` files (`.env`, `backend/.env`, `frontend/.env`) are confirmed gitignored by `.gitignore` (`git check-ignore -v`).

### 1.1 Root `.env` (loaded first by `backend/app/core/config.py`)

| Variable | Status | Notes |
| --- | --- | --- |
| `POSTGRES_USER` | `SET` | Used by backend SQLAlchemy URL builder |
| `POSTGRES_PASSWORD` | `SET` | Required non-empty by `Settings` validator |
| `POSTGRES_DB` | `SET` | Configured (`structurax_dev`) |
| `POSTGRES_HOST` | `SET` | Configured (`127.0.0.1`) |
| `POSTGRES_PORT` | `SET` | Configured (`5432`) |
| `ENVIRONMENT` | `SET` | `development` |
| `DEBUG` | `SET` | `true` |
| `BACKEND_HOST` | `SET` | `0.0.0.0` |
| `BACKEND_PORT` | `SET` | `8011` |
| `API_PREFIX` | `SET` | `/api/v1` |
| `CORS_ORIGINS` | `SET` | Includes `http://localhost:5174`, `http://127.0.0.1:5174`, `5173`, `5175`, `3000`, `4173` |
| `VITE_API_BASE_URL` | `SET` | `http://127.0.0.1:8011/api/v1` (also set identically in `frontend/.env`) |
| `JWT_SECRET` | `SET` | Required non-empty by `Settings` validator |
| `DSA_ENGINE_LIBRARY_PATH` | `EMPTY` | Optional; auto-detected in `dsa-engine/build/` |
| `AUTH0_DOMAIN` | `SET` | Matches `backend/.env` |
| `AUTH0_AUDIENCE` | `SET` | Matches `backend/.env` |
| `AI_PROVIDER_API_KEY` | **REMOVED (was `EMPTY`)** | Unused legacy variable never read by backend or frontend |

### 1.2 `backend/.env` (loaded second by `config.py`; overrides root `.env`)

| Variable | Status | Notes |
| --- | --- | --- |
| `AUTH0_DOMAIN` | `SET` | Duplicate of root `.env` (identical value) |
| `AUTH0_AUDIENCE` | `SET` | Duplicate of root `.env` (identical value) |
| `GEMINI_API_KEY` | `SET` | Exact backend-only credential read by `Settings.gemini_api_key` |
| `GEMINI_MODEL` | `SET` | Updated from `gemini-3.8-flash` to `gemini-2.5-flash` |
| `GEMINI_TIMEOUT_SECONDS` | `SET` | `30` |
| `GEMINI_MAX_ATTEMPTS` | `SET` | `3` |
| `GEMINI_RETRY_BASE_SECONDS` | `SET` | `1` |
| `GEMINI_RETRY_MAX_SECONDS` | `SET` | `30` |

### 1.3 `frontend/.env` (loaded directly by Vite from `frontend/`)

| Variable | Status | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `SET` | `http://127.0.0.1:8011/api/v1` |
| `VITE_AUTH0_DOMAIN` | `SET` | Auth0 SPA tenant domain |
| `VITE_AUTH0_CLIENT_ID` | `SET` | Auth0 SPA Client ID |
| `VITE_AUTH0_AUDIENCE` | `SET` | Auth0 API audience |
| `VITE_AUTH0_REDIRECT_URI` | `SET` | `http://localhost:5174` |

### 1.4 Template Alignment (`.env.example`, `backend/.env.example`, `frontend/.env.example`)
- **`.env.example`**: Updated to replace unused `AI_PROVIDER_API_KEY=` with documented `GEMINI_API_KEY=` and `GEMINI_MODEL=gemini-2.5-flash` placeholders. Note that root `.env.example` also documents `VITE_AUTH0_*`, while Vite actually loads those from `frontend/.env`.
- **`backend/.env.example`**: Updated to include `AUTH0_DOMAIN` and `AUTH0_AUDIENCE` placeholders alongside `GEMINI_*`, and updated `GEMINI_MODEL` to `gemini-2.5-flash`.
- **`frontend/.env.example`**: Matches all keys in `frontend/.env`.

---

## 2. Gemini Configuration Audit

- **Exact API Key Variable:** `GEMINI_API_KEY` (bound to `Settings.gemini_api_key` in `backend/app/core/config.py`).
- **`AI_PROVIDER_API_KEY`:** Not read anywhere in `backend/` or `frontend/`. It existed only as an empty legacy entry in root `.env` and `.env.example`.
- **Selected Provider:** Google Gemini (`google-genai` SDK `genai.Client(api_key=self.api_key)` in `backend/app/services/ai_tutor_service.py`).
- **Environment Loading Order:** `Settings` loads `(_ROOT / ".env", _BACKEND / ".env")`, so `backend/.env` takes precedence over root `.env`.
- **Timeout & Retry Settings:**
  - `gemini_timeout_seconds = 30.0` (SDK per-request HTTP timeout `30000ms` with `HttpRetryOptions(attempts=1)` to prevent stacked SDK retries, wrapped in `asyncio.wait_for(..., timeout=32.0)`).
  - `gemini_max_attempts = 3`, `gemini_retry_base_seconds = 1.0`, `gemini_retry_max_seconds = 30.0`. Retryable HTTP codes: `{429, 500, 502, 503, 504}` (plus `5xx` `DEADLINE_EXCEEDED`).
- **Configured Model Discovery:**
  - Both `gemini-3.8-flash` and `gemini-2.5-flash` are present in `client.models.list()` (40 `generateContent` Gemini models available for the key).
  - However, **`gemini-3.8-flash` consistently failed live requests** during verification (see Section 4), whereas **`gemini-2.5-flash` succeeded reliably**.

---

## 3. DSA Engine Configuration (`DSA_ENGINE_LIBRARY_PATH`)

- **Required?** No — optional override. `resolve_library_path()` in `backend/app/engine_bridge/engine_loader/loader.py` falls back to `dsa-engine/build/libstructurax_engine.dylib` on macOS when `DSA_ENGINE_LIBRARY_PATH` is empty.
- **Library Exists & Loads?** Yes. `dsa-engine/build/libstructurax_engine.dylib` exists and `load_engine()` initializes cleanly (`structurax_engine_is_initialized() == 1`, version `0.1.0` reported in `/api/v1/health`).
- **Scope / Isolation:** `DSA_ENGINE_LIBRARY_PATH` affects only C11 DSA execution (`/execution/*`) and `/health` reporting. It has zero dependency impact on `/api/v1/ai-tutor/chat`.

---

## 4. Actual Gemini API Verification

### 4.1 Before Fix (`GEMINI_MODEL=gemini-3.8-flash`)
- **Direct test (`attempts=1`, prompt `"Reply with exactly: Gemini connection successful."`):**
  - Result: **FAILED** — HTTP `503 UNAVAILABLE` (`6701.9ms`): `"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later."`
- **Through `/api/v1/ai-tutor/chat` (`3` attempts):**
  - Prompts `'hii'` and `'Hello'` hit `3` consecutive HTTP `504 Gateway Timeout` (`DEADLINE_EXCEEDED`, ~28s per attempt -> `88.7s` and `89.5s` total) and fell back to `provider="curated_offline"`, `fallback_reason="provider_unavailable"`.
- **Root Cause Category:** Upstream provider capacity/deadline failure on `gemini-3.8-flash` (authentication itself succeeded; neither `401/403` invalid key nor `429` quota exhaustion).

### 4.2 After Fix (`GEMINI_MODEL=gemini-2.5-flash`)
- **Direct test (`attempts=1`, prompt `"Reply with exactly: Gemini connection successful."`):**
  - Result: **PASSED** — HTTP `200 OK` in `4082.5ms`
  - Output text: `'Gemini connection successful.'`

---

## 5. Actual AI Tutor Endpoint (`/api/v1/ai-tutor/chat`) Verification

Tested against the FastAPI application (`TestClient(app)`) using real PostgreSQL student lookup, real Auth0 JWT dependency enforcement (`Auth0JWTVerifier` verified against an ephemeral RS256 JWK for the configured `AUTH0_DOMAIN` and `AUTH0_AUDIENCE` rather than a live user Auth0 browser session, with temporary student row cleanup afterward), and real `gemini_tutor_service`:

- **Health Check (`GET /api/v1/health`):** `HTTP 200`, `database.status = "healthy"`, `engine.status = "healthy"` (`libstructurax_engine.dylib`, `v0.1.0`).
- **Auth Enforcement (unauthenticated `POST /api/v1/ai-tutor/chat`):** `HTTP 401 Unauthorized` (`{"error": {"code": "http_error", "message": "Authentication required"}}`).
- **Topic & Execution Context Sent:** `topic_id="singly-linked-list"`, `learning_stage="tutor"`, `selected_operation="insert_front"`, `execution_context={"nodes": [10, 20], "head": "n0"}`, with rolling conversation `history`.

| # | Prompt | HTTP | Latency | Provider | Model | Retries Observed | Verified Context / Output |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `"hii"` | `200` | `18982.6ms` | `live_gemini` | `gemini-2.5-flash` | 2 retries on transient `503` (`1.46s`, `2.12s`) -> succeeded on attempt 3 | Greeted student and referenced **Singly Linked Lists** + **inserting a new node at the front** (`478` chars). |
| 2 | `"Hello"` | `200` | `2045.4ms` | `live_gemini` | `gemini-2.5-flash` | 0 retries | Explained Singly Linked List nodes & `next` pointers (`721` chars). |
| 3 | `"Explain insertion at the beginning of a singly linked list step by step."` | `200` | `10547.8ms` | `live_gemini` | `gemini-2.5-flash` | 1 retry on transient `503` (`1.29s`) -> succeeded on attempt 2 | Markdown formatting (`**5**`, `` `insert_front` ``, `` `head` ``), referenced current node `10` from `execution_context` (`980` chars). |
| 4 | `"Why must the new node point to the old head before updating head?"` | `200` | `6321.8ms` | `live_gemini` | `gemini-2.5-flash` | 0 retries | Explained pointer loss before reassigning `head`, referencing node `10` (`688` chars). |

### Frontend Behavior & Fallback Verification
Verified in `frontend/src/components/topics/AiTutorChat.tsx` and `frontend/src/test/ai-tutor.test.tsx`:
- **Markdown rendering:** Rendered via `react-markdown` with `remark-gfm`, `remark-breaks`, and `rehype-sanitize` (headings, bold, inline/fenced code, ordered/unordered lists, unsafe link/HTML sanitization verified in tests).
- **No error banner on success & no duplicate messages:** `setError(null)` clears prior errors on success and `requestInFlightRef` blocks concurrent duplicate sends; verified in `ai-tutor.test.tsx`.
- **Retry & Offline Fallback:** `Retry` replaces failed/incomplete responses without duplicating the student question; transient backend failures return `curated_offline` (verified both live prior to the model switch and across `test_ai_tutor.py` / `ai-tutor.test.tsx`).

---

## 6. Frontend & Backend Consistency Check

- **API Base URL & Port Alignment:**
  - `frontend/.env` `VITE_API_BASE_URL=http://127.0.0.1:8011/api/v1` matches root `.env` (`BACKEND_PORT=8011`, `API_PREFIX=/api/v1`) and `frontend/vite.config.ts` dev proxy (`/api` -> `http://127.0.0.1:8011`).
  - Note: `Settings.backend_port` defaults to `8000` if `.env` is absent, and Uvicorn CLI requires `--port 8011` when started directly (already configured in `playwright.config.ts`).
- **CORS:** Configured in `backend/app/main.py` using `settings.allowed_origins` (`localhost:5174`, `127.0.0.1:5174`, etc.) plus `allow_origin_regex` for localhost/127.0.0.1 ports.
- **Timeout Alignment Fix:** Global Axios `apiClient` timeout was `35000ms` (`frontend/src/lib/api.ts:38`), which would abort `/api/v1/ai-tutor/chat` prematurely when backend executes up to `3` attempts (`~30s` each + backoff). Overrode `chatWithTutor` request timeout to `100000ms` while keeping `35000ms` for standard endpoints.

---

## 7. Issues Discovered & Fixes Applied

### Issues Discovered
1. **`GEMINI_MODEL=gemini-3.8-flash` failed live requests** (`503 UNAVAILABLE` / 3× `504 DEADLINE_EXCEEDED`), forcing AI Tutor into `curated_offline` after ~89s.
2. **Axios timeout mismatch** (`35000ms` in `frontend/src/lib/api.ts` vs up to `~90s` backend retry window).
3. **Stale/incomplete env documentation & unused key**: root `.env` / `.env.example` contained unused empty `AI_PROVIDER_API_KEY=`, and `backend/.env.example` omitted `AUTH0_DOMAIN` and `AUTH0_AUDIENCE`.

### Fixes Applied
- `backend/.env`: Updated `GEMINI_MODEL` to `gemini-2.5-flash` (preserved `GEMINI_API_KEY`, `AUTH0_*`, and all other settings).
- `.env`: Removed unused empty `AI_PROVIDER_API_KEY=` line (preserved all other settings).
- `backend/app/core/config.py`: Updated default `gemini_model` from `"gemini-3.8-flash"` to `"gemini-2.5-flash"`.
- `backend/.env.example`: Updated `GEMINI_MODEL=gemini-2.5-flash` and added `AUTH0_DOMAIN` / `AUTH0_AUDIENCE` placeholders.
- `.env.example`: Replaced `AI_PROVIDER_API_KEY=` with `GEMINI_API_KEY=` and `GEMINI_MODEL=gemini-2.5-flash` placeholders.
- `frontend/src/lib/api.ts`: Set `timeout: 100000` specifically on `chatWithTutor` (`POST /ai-tutor/chat`).

---

## 8. Regression Verification After Final Fixes

| Check | Command | Result |
| --- | --- | --- |
| Backend Lint & Types | `cd backend && .venv/bin/ruff check app tests && .venv/bin/mypy app` | Passed (`44` source files clean) |
| Backend Tests | `cd backend && .venv/bin/pytest -v` | **52 passed** (1 existing Starlette/httpx deprecation warning) |
| Frontend Typecheck | `cd frontend && npx tsc --noEmit` | Passed |
| Frontend Unit Tests | `cd frontend && npm test -- --run` | **20 files, 86 tests passed** |
| Frontend Build | `cd frontend && npm run build` | Passed (`vite build` succeeded) |
| Playwright E2E | `cd frontend && HTTP_PROXY= HTTPS_PROXY= http_proxy= https_proxy= NO_PROXY=127.0.0.1,localhost npx playwright test --workers=2` | **41 passed** |

---

## 9. Remaining Manual Actions

1. **Start backend on port 8011 when developing locally:** Run Uvicorn with `--port 8011` (`backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8011`) so it matches `VITE_API_BASE_URL` and the Vite `/api` proxy.
2. **Optional browser spot-check with real Google login:** While API auth, endpoint behavior, retry, and UI rendering are all verified, signing in interactively in Chrome at `http://localhost:5174` lets you confirm a live Auth0 user session token end-to-end against `/learn/singly-linked-list` -> AI Tutor.
3. **Monitor Gemini transient 503 spikes:** Google's `gemini-2.5-flash` returned occasional single-attempt `503 UNAVAILABLE` responses during testing that recovered via automatic backend retries; keep monitoring Gemini API project quota/rate limits in Google AI Studio.
