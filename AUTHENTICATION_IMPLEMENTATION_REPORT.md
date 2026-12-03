# StructuraX — Auth0 Google Authentication Implementation Report

**Status:** Implemented and verified across backend, PostgreSQL/Alembic, frontend React SPA, and end-to-end tests.

---

## 1. Architecture Overview

StructuraX uses **Auth0 Universal Login with PKCE**, configured for **Google (`google-oauth2`)** as the sole interactive sign-in provider:

- **Frontend SPA (`frontend/`):** `@auth0/auth0-react` wrapped by `Auth0ProviderWithNavigate` (`cacheLocation="memory"`, `useRefreshTokens={true}`) inside React Router. No Client Secret exists anywhere in the frontend bundle or repository.
- **API Access Tokens:** Protected API requests attach an Auth0 **RS256 Access Token** via an Axios request interceptor calling `getAccessTokenSilently({ authorizationParams: { audience } })`. ID tokens are never sent as Bearer credentials.
- **Backend Verification (`backend/`):** FastAPI validates incoming Bearer tokens locally against the tenant JWKS endpoint (`PyJWT[crypto]` + `PyJWKClient` caching), failing closed on missing configuration, missing headers, unsupported algorithms (`alg != RS256`), invalid/expired signatures, or mismatched issuer/audience/subject claims.
- **PostgreSQL Identity & Progress Scoping:** Authenticated students are idempotently upserted into PostgreSQL (`students`) keyed strictly by the verified JWT `sub` claim (`auth0_sub`). Student-owned progress (`topic_progress`, `student_learning_states`, and authenticated `execution_logs`) is scoped by `student_id`.

---

## 2. Environment Configuration & Secret Safety

Environment values are stored exclusively in gitignored `.env` files and never committed or echoed in logs:

- **Frontend (`frontend/.env`, gitignored; template in `frontend/.env.example`):**
  - `VITE_API_BASE_URL`
  - `VITE_AUTH0_DOMAIN`
  - `VITE_AUTH0_CLIENT_ID`
  - `VITE_AUTH0_AUDIENCE`
  - `VITE_AUTH0_REDIRECT_URI`
- **Backend (`backend/.env` & root `.env`, gitignored; template in `.env.example`):**
  - `AUTH0_DOMAIN`
  - `AUTH0_AUDIENCE`
- **`.gitignore`:** Ignores `.env`, `*.env`, `backend/.env`, and `frontend/.env` (`!.env.example`).

---

## 3. Database Schema & Migrations

Alembic revision `0003` (`backend/migrations/versions/0003_auth0_students.py`, building on `0002`) adds and scopes persistence without removing existing tables:

- **`students`** (`backend/app/models/student.py`): `id`, unique indexed `auth0_sub`, `email`, `email_verified`, `name`, `picture`, `last_login_at`, `created_at`, `updated_at`. Stores no passwords or OAuth tokens.
- **`student_learning_states`** (`backend/app/models/student.py`): 1:1 with `students` (`ON DELETE CASCADE`), storing `last_visited_topic`, `recent_activity`, and `saved_topics`.
- **`topic_progress`** (`backend/app/models/learning.py`): Scoped by `student_id` (`ON DELETE CASCADE`) with composite unique constraint `uq_topic_progress_student_topic` (`student_id`, `topic_id`), storing `completed_stages` and `topic_details`.
- **`execution_logs`** (`backend/app/models/learning.py`): Adds nullable `student_id` (`ON DELETE SET NULL`) so authenticated DSA execution runs are linked to the student profile.

---

## 4. Backend Auth & Progress Endpoints

- `backend/app/core/security.py`: `Auth0JWTVerifier` enforcing `RS256`, `kid`, JWKS key lookup, `iss`, `aud`, `exp`, `nbf`, `iat`, and non-empty `sub`.
- `backend/app/api/deps.py`: `require_authenticated_principal`, `get_current_student` (idempotent PostgreSQL upsert on `auth0_sub`), `get_optional_principal`, and `get_optional_student` (fails closed with `401` whenever a malformed `Authorization` header is supplied).
- Protected Endpoints (`401 Unauthorized` without valid Auth0 `RS256` token):
  - `GET /api/v1/auth/me` — returns authenticated student profile.
  - `PUT /api/v1/auth/me` — updates allowed display fields (`name`, `picture`, `email`, `email_verified`) while rejecting any `auth0_sub` tampering (`extra="forbid"`).
  - `GET /api/v1/progress` — returns student-scoped progress snapshot.
  - `PUT /api/v1/progress/state` — updates student dashboard state & bookmarks.
  - `PUT /api/v1/progress/topics/{topic_id}` & `DELETE /api/v1/progress/topics/{topic_id}` — upserts/resets topic progress strictly for the caller's `student_id`.
  - `GET /api/v1/progress/executions` — lists execution logs owned by the caller.
- Public / Optional-Auth Execution Endpoints (`/api/v1/execution/*`):
  - Remain accessible for unauthenticated curriculum exploration across Topics 1–12 while rejecting invalid Bearer tokens (`401`) and persisting `ExecutionLog` entries when called by an authenticated student.

---

## 5. Frontend SPA Auth Flow & Isolation

- `frontend/src/auth/auth-config.ts`: Forces `connection: "google-oauth2"` and validates safe relative `returnTo` callback targets.
- `frontend/src/auth/Auth0ProviderWithNavigate.tsx`: Configures `@auth0/auth0-react` with memory token caching, callback `returnTo` restoration, Axios Bearer token registration, `401`/`403` session notice handling without redirect loops, and PostgreSQL student sync on sign-in.
- `frontend/src/auth/ProtectedRoute.tsx`: Guards student-specific routes (`/profile`), showing a Midnight Graphite verification spinner while loading and redirecting unauthenticated visitors to `/login` with preserved `returnTo`.
- `frontend/src/pages/LoginPage.tsx` & `frontend/src/pages/ProfilePage.tsx`: Google-only login view (`Continue with Google`, zero password forms) and authenticated student profile / synced execution history view.
- `frontend/src/components/layout/AppHeader.tsx`, `AppShell.tsx`, `DashboardPage.tsx`: Minimal theme-consistent header sign-in/account controls, non-blocking session alert banner, and sync status.
- `frontend/src/stores/progress-store.ts`: Separates anonymous guest progress (`guestSnapshot`) from authenticated student progress so logging into an account loads only that student's PostgreSQL records without attaching anonymous `localStorage` data.

---

## 6. Verification Summary

- **Native C11 Engine (`ctest --output-on-failure`):** `12/12` CTest suites passed.
- **Database (`alembic upgrade head`, `alembic current`, `alembic check`):** Applied through `0003 (head)` with zero pending schema drift.
- **Backend (`pytest -v`, `ruff check`, `mypy app`):** `24/24` tests passed (including RS256 JWKS verification, claim/algorithm rejection, idempotent student upsert, sub-spoof rejection, and multi-student ownership isolation), Ruff clean, MyPy clean across 41 source files.
- **Frontend (`npx tsc --noEmit`, `npm test -- --run`, `npm run build`):** Type-check clean, `67/67` Vitest tests across 17 files passed (including `auth.test.tsx`), Vite production build clean.
- **End-to-End (`npx playwright test --workers=2`):** `35/35` Playwright specs passed across Topics 1–12 and Auth0 `/profile` -> `/login` redirect, `google-oauth2` PKCE authorization request validation, and `401` API protection.
