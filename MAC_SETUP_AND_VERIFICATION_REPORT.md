# StructuraX — Mac Setup and Verification Report

**Date:** 2026-11-29  
**Platform:** macOS, Apple Silicon (ARM64)  
**Scope:** Complete repository inspection, PostgreSQL setup, Alembic migrations, static type/lint fixes, Vite bundle splitting, and full-stack verification.

---

## 1. Initial Issues Discovered

1. **PostgreSQL role and database missing (`health` endpoint returned `degraded`):**
   - `GET /api/v1/health` returned `"status": "degraded"` with `"database": {"status": "degraded", "detail": "database check failed: OperationalError", "version": null}`.
   - `tests/test_health.py::test_health_reports_real_component_statuses` failed (`assert 'degraded' == 'healthy'`).
   - PostgreSQL 16.15 only contained roles `chavanshailesh` and `safe_miles`, and databases `postgres` and `safe_miles_db`. Neither the `structurax` role nor `structurax_dev` database existed, and Alembic migrations had not been applied.
2. **MyPy type errors in backend database configuration (`2 errors in 2 files`):**
   - Running `.venv/bin/mypy app tests migrations` failed on:
     - `app/core/database.py:8`: `Argument 1 to "create_engine" has incompatible type "str | None"; expected "str | URL"`
     - `migrations/env.py:13`: `Argument 2 to "set_main_option" of "Config" has incompatible type "str | None"; expected "str"`
3. **Vite production build > 500 kB chunk warning:**
   - `npm run build` produced `dist/assets/index-afpoyhQU.js` at `544.59 kB` (`gzip: 178.08 kB`), triggering Rolldown/Vite's chunk size advisory warning (`> 500 kB`).
4. **Root `.env.example` port mismatch:**
   - Root `.env.example` listed `BACKEND_PORT=8000`, `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`, and `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`, whereas the project's active Vite config (`frontend/vite.config.ts`), Playwright config (`frontend/playwright.config.ts`), `frontend/.env.example`, and local `.env` all use backend port `8011` and frontend port `5174` (ports `8000` and `5173` are occupied on this machine by another service).
5. **Minor environment/repository observations (non-blocking):**
   - `psql`, `cmake`, `node`, `npm`, and `brew` live under `/opt/homebrew/bin` / `/opt/homebrew/opt/postgresql@16/bin`, which must be on `PATH` when invoking CLI tools directly.
   - Leftover CMake build folders from an earlier machine (`dsa-engine/build-fresh` and `dsa-engine/build-cmake-verify`) still exist alongside the active `dsa-engine/build` directory; the backend CFFI loader resolves `dsa-engine/build/libstructurax_engine.dylib`.
   - `frontend/package-lock.json` has pre-existing unstaged platform-specific optional dependency diff lines (`git status` shows `M frontend/package-lock.json`).

---

## 2. Root Cause of Each Issue

1. **PostgreSQL `OperationalError`:**
   - `backend/app/core/config.py` loads `(_ROOT / ".env", _BACKEND / ".env")` via `pydantic-settings` and constructs `postgresql+psycopg://{postgres_user}:{postgres_password}@{postgres_host}:{postgres_port}/{postgres_db}` when `DATABASE_URL` is not explicitly set. Because the repository was freshly cloned onto a new MacBook, the `structurax` role and `structurax_dev` database had not yet been provisioned in the local PostgreSQL 16 cluster.
2. **MyPy `str | None` error:**
   - `Settings.database_url` in `backend/app/core/config.py` was typed as `str | None = None`. Although the `@model_validator(mode="after")` (`resolve_secrets_and_database_url`) always populates `self.database_url` at runtime, static type checking still inferred `settings.database_url` as `str | None` in `app/core/database.py` and `migrations/env.py`.
3. **Vite > 500 kB JS bundle:**
   - `frontend/src/routes/index.tsx` already lazy-loads route pages, but `frontend/vite.config.ts` had no `build.rolldownOptions.output.codeSplitting` rules, causing all shared vendor packages (`react`, `react-dom`, `react-router-dom`, `framer-motion`, `@tanstack/react-query`, `axios`, `lucide-react`, `zustand`) to bundle into a single `index-*.js` entry chunk (`544.59 kB`).
4. **`.env.example` port mismatch:**
   - Previous port collision resolution moved StructuraX to `8011`/`5174` across `frontend/vite.config.ts`, `frontend/playwright.config.ts`, `frontend/.env.example`, `frontend/src/lib/api.ts`, and local `.env`, but root `.env.example` had not been updated to match.

---

## 3. Files Changed

| File | Change |
|---|---|
| `backend/app/core/config.py` | Changed `database_url: str | None = None` to `database_url: str = ""` and updated the validator check to `if not self.database_url:` so `settings.database_url` is strictly typed as `str` (and empty `DATABASE_URL=` safely falls back to `POSTGRES_*`). |
| `frontend/vite.config.ts` | Added `build.rolldownOptions.output.codeSplitting.groups` (`react-vendor`, `motion-vendor`, `ui-vendor`) to split vendor chunks below the 500 kB threshold without changing app architecture. |
| `.env.example` | Updated `BACKEND_PORT` to `8011`, `CORS_ORIGINS` to include `5174`, and `VITE_API_BASE_URL` to `http://127.0.0.1:8011/api/v1`. |
| `MAC_SETUP_AND_VERIFICATION_REPORT.md` | Added this setup and verification report. |

---

## 4. Database Configuration and Migration Results

- **Service:** PostgreSQL 16.15 (Homebrew, Apple Clang 21.0.0, `aarch64-apple-darwin25.6.0`), listening on `127.0.0.1:5432`.
- **URL Resolution Verified:** `backend/app/core/config.py` loads root `.env` (`POSTGRES_USER=structurax`, `POSTGRES_DB=structurax_dev`, `POSTGRES_HOST=127.0.0.1`, `POSTGRES_PORT=5432`; `DATABASE_URL` unset) and constructs the `postgresql+psycopg://` SQLAlchemy URL.
- **Role & Database Provisioned (without modifying `safe_miles` or `safe_miles_db`):**
  - Created login role `structurax` with password matching local `.env`.
  - Created database `structurax_dev` owned by `structurax` (`UTF8`, `en_US.UTF-8`).
- **Alembic Migrations Executed (`cd backend && .venv/bin/alembic upgrade head`):**
  - Applied `0001` (`Create the initial schema metadata table with JSONB support`)
  - Applied `0002` (`Add topic_progress and execution_logs tables`)
  - `.venv/bin/alembic current` reports: `0002 (head)`
- **Tables Verified in `structurax_dev`:**
  - `alembic_version` (`0002`)
  - `execution_logs`
  - `system_metadata`
  - `topic_progress`
- **Connectivity Verified:** SQLAlchemy `engine.connect()` `SELECT 1` returned `1`.

---

## 5. Dependencies Installed or Verified

No dependencies were unnecessarily reinstalled or upgraded:

- **Backend (`backend/.venv`):** Python `3.12.16` virtual environment already synced with FastAPI, Uvicorn, Pydantic, Pydantic Settings, SQLAlchemy, Alembic, `psycopg[binary]`, CFFI, `httpx`, Pytest `8.4.2`, Ruff, and MyPy.
- **Frontend (`frontend/node_modules`):** Node.js (`v26.12.1` / npm `10.9.9` available in `/opt/homebrew/bin`; React `19.3.1`, TypeScript `7.0.2`, Vite `8.3.8`, Vitest `5.1.1`, Playwright `1.65.1`).
- **Native Toolchain:** CMake `4.5.1`, CTest, Apple Clang, PostgreSQL `16.15` (`/opt/homebrew/opt/postgresql@16/bin/psql`).

---

## 6. Backend Test Results

All checks executed from `backend/` after the final edit:

- **Pytest (`.venv/bin/pytest -v`):** **14 passed, 0 failed** (0.06s)
  - `tests/test_engine_bridge.py`: 2/2 passed
  - `tests/test_execution.py`: 8/8 passed (SLL, DLL, CLL, Polynomial, Predict, Debug checks)
  - `tests/test_health.py::test_health_reports_real_component_statuses`: **PASSED**
  - `tests/test_trace_parser.py`: 3/3 passed
- **Ruff (`.venv/bin/ruff check app tests migrations`):** **All checks passed** (0 errors)
- **MyPy (`.venv/bin/mypy app tests migrations`):** **Success: no issues found in 41 source files**
- **Live HTTP API Verification (`http://127.0.0.1:8011`):**
  - `GET /api/v1/health` -> HTTP `200`:
    - `status`: `"healthy"`
    - `api`: `"healthy"`
    - `database`: `{"status": "healthy", "detail": "postgresql connection established", "version": null}`
    - `engine`: `{"status": "healthy", "detail": "C engine loaded from libstructurax_engine.dylib", "version": "0.1.0"}`
  - `POST /api/v1/execution/run` (SLL `INSERT_FRONT` `7` on `[14, 29, 42]`) -> HTTP `200`, `operation: "INSERT_FRONT"`, `final_state.nodes: [7, 14, 29, 42]`, `validation.valid: true`.

---

## 7. C Engine Build and Test Results

- **CMake Configure (`cmake -S dsa-engine -B dsa-engine/build`):** Passed (`0.1s`)
- **CMake Build (`cmake --build dsa-engine/build --parallel`):** Built all 6 targets (`structurax_engine`, `engine_tests`, `sll_tests`, `dll_tests`, `cll_tests`, `poly_tests`)
- **Shared Library:** `dsa-engine/build/libstructurax_engine.dylib` (`66K`)
- **CTest (`ctest --test-dir dsa-engine/build --output-on-failure -V`):** **5/5 passed (100% tests passed, 0.01s)**
  1. `engine_unit_tests`: Passed
  2. `sll_unit_tests`: Passed
  3. `dll_unit_tests`: Passed
  4. `cll_unit_tests`: Passed
  5. `poly_unit_tests`: Passed
- **Backend CFFI Discovery:** `resolve_library_path()` and `load_engine()` resolved `/Users/chavanshailesh/Documents/StructuraX/dsa-engine/build/libstructurax_engine.dylib`, version `0.1.0`, `structurax_engine_is_initialized() == 1`.

---

## 8. Frontend Test Results

Executed from `frontend/` after the final edit:

- **TypeScript (`npm run typecheck`):** Passed (`tsc -b --pretty false`, 0 errors)
- **Vitest (`npm test`):** **3 test files passed, 9 tests passed** (`1.50s`)
  - `src/test/studio.test.tsx`: 3/3 passed
  - `src/test/theme.test.tsx`: 3/3 passed
  - `src/App.test.tsx`: 3/3 passed

---

## 9. Production Build Results

Executed `cd frontend && npm run build` (`tsc -b && vite build`) after adding `codeSplitting` in `frontend/vite.config.ts`:

- **Status:** Passed in `250ms` with **0 warnings** (the `> 500 kB` chunk warning is resolved).
- **Generated Assets (`frontend/dist/`):**
  - `dist/index.html`: `1.96 kB` (`gzip: 0.79 kB`)
  - `dist/assets/index-DOu2jy5_.css`: `44.00 kB` (`gzip: 7.95 kB`)
  - `dist/assets/react-vendor-YGPUAIbL.js`: `256.83 kB` (`gzip: 81.49 kB`)
  - `dist/assets/motion-vendor-D-Aa2AVZ.js`: `142.72 kB` (`gzip: 48.15 kB`)
  - `dist/assets/ui-vendor-BcOBJMOC.js`: `130.46 kB` (`gzip: 44.64 kB`)
  - `dist/assets/StudioTopicPage-BUC03HUO.js`: `34.26 kB` (`gzip: 8.38 kB`)
  - `dist/assets/HomePage-BFa7PyM6.js`: `20.59 kB` (`gzip: 5.69 kB`)
  - `dist/assets/index-uMASyblm.js`: `19.74 kB` (`gzip: 6.11 kB`)
  - `dist/assets/DashboardPage-BWmgaUwe.js`: `9.37 kB` (`gzip: 2.67 kB`)
  - `dist/assets/CurriculumPage-B46Pa2qx.js`: `6.33 kB` (`gzip: 2.14 kB`)
  - Additional small chunks (`button`, `card`, `NotFoundPage`, `progress-store`, `rolldown-runtime`): `< 2 kB` each

---

## 10. Playwright Results

- **Playwright E2E Suite (`cd frontend && npm run test:e2e`):** **6 passed (12.5s)** against live FastAPI (`127.0.0.1:8011`) and Vite (`127.0.0.1:5174`):
  1. `1. Home page visual storytelling, interactive demo & drag-drop` — Passed (`1.6s`)
  2. `2. Student Dashboard authentic progress & continue learning` — Passed (`1.0s`)
  3. `3. Curriculum topic discovery without college unit numbering` — Passed (`1.1s`)
  4. `4. Reusable 8-stage Topic Workspace with central canvas & zero C-code pane` — Passed (`2.3s`)
  5. `5. Light, Dark, and System theme switching with persistence` — Passed (`1.7s`)
  6. `6. Responsive mobile layout and drawer interaction without horizontal overflow` — Passed (`2.3s`)
- **Live Full-Stack Route & Network Verification (Headless Chromium against running dev servers):**
  - `/` (Home): Rendered, header reported `Native C DSA Engine: Online`, `/api/v1/health` returned `200`
  - `/dashboard` (Dashboard): Rendered, `Native C DSA Engine: Online`, `/api/v1/health` returned `200`
  - `/curriculum` (Curriculum): Rendered, `Native C DSA Engine: Online`, `/api/v1/health` returned `200`
  - `/learn/singly-linked-list` (Topic Workspace): Rendered, `Native C DSA Engine: Online`, `/api/v1/health` returned `200`
  - Console errors: `0` | Page errors: `0` | Failed API requests: `0`

---

## 11. Application Startup Instructions

Ensure PostgreSQL 16 is running and `/opt/homebrew/bin` is on your `PATH`.

1. **Build the C DSA Engine (if needed after C source changes):**
   ```zsh
   cmake -S dsa-engine -B dsa-engine/build
   cmake --build dsa-engine/build --parallel
   ctest --test-dir dsa-engine/build --output-on-failure
   ```

2. **Start the FastAPI Backend (`127.0.0.1:8011`):**
   ```zsh
   cd backend
   .venv/bin/alembic upgrade head
   .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8011 --reload
   ```
   Health check URL: `http://127.0.0.1:8011/api/v1/health`

3. **Start the React + Vite Frontend (`127.0.0.1:5174`):**
   ```zsh
   cd frontend
   npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
   ```
   App URL: `http://127.0.0.1:5174/`

---

## 12. Remaining Warnings or Unresolved Issues

- **Pytest Starlette deprecation warning (upstream library warning):**  
  `backend/.venv` emits `StarletteDeprecationWarning: Using httpx with starlette.testclient is deprecated; install httpx2 instead.` during Pytest runs. This comes from the locked `fastapi`/`starlette` + `httpx` combination in `backend/uv.lock` and does not affect test execution or runtime behavior.
- **Desktop Chrome DevTools MCP attach unavailable:**  
  Headless Playwright Chromium works cleanly (`6/6` E2E tests and live route checks pass). However, attaching to a desktop Google Chrome instance via Chrome DevTools MCP failed because Chrome remote debugging (`DevToolsActivePort`) is not enabled on the host browser.
- **Pre-existing `frontend/package-lock.json` diff & stale CMake verification folders:**  
  `frontend/package-lock.json` had an unstaged 42-line deletion prior to this inspection, and `dsa-engine/build-fresh` / `dsa-engine/build-cmake-verify` contain cached paths from the previous machine; both were left untouched as they do not affect `dsa-engine/build` or application execution.
