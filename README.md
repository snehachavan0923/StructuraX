# StructuraX

StructuraX is a DSA learning application built with React and TypeScript, FastAPI, PostgreSQL, and a native C11 execution engine. The learning studios render deterministic execution traces and provide eight stages per topic.

## Repository map

- `frontend/` - React application, tests, and Playwright end-to-end coverage.
- `backend/` - FastAPI API, Auth0 JWT validation, PostgreSQL models and migrations, and the CFFI bridge.
- `dsa-engine/` - C11 data-structure implementations, CMake configuration, and native unit tests.
- `docs/` - API contract and execution trace specification.

See [docs/architecture.md](docs/architecture.md) for the application flow and major module boundaries.

## Local development

Prerequisites: Node.js/npm, Python 3.12 with `uv`, CMake 3.16 or newer, a C11 compiler, PostgreSQL, and an Auth0 SPA application configured for the API audience in the environment examples.

1. Copy `.env.example` to `.env` for backend/database configuration and `frontend/.env.example` to `frontend/.env` for the Vite app. Replace placeholders locally; never commit populated environment files. Configure the Auth0 callback, logout, and web origins for `http://localhost:5174`.
2. Build the native engine from the repository root:

   ```sh
   cmake -S dsa-engine -B dsa-engine/build
   cmake --build dsa-engine/build
   ctest --test-dir dsa-engine/build --output-on-failure
   ```

3. Install backend dependencies, apply migrations, and start the API:

   ```sh
   cd backend
   uv sync
   uv run alembic upgrade head
   uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8011
   ```

4. In another terminal, install frontend dependencies and start Vite:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

PostgreSQL must be running and match the connection settings in `.env` before applying migrations. The API listens on port `8011`; the frontend listens on port `5174`.

## Validation

```sh
cd frontend
npm run typecheck
npm test
npm run build
npm run test:e2e
```

```sh
cd backend
uv run pytest
uv run ruff check app tests migrations
uv run mypy app
uv run alembic check
```

Native tests run with `ctest --test-dir dsa-engine/build --output-on-failure` after configuring and building CMake as above. Database-dependent API and browser tests need their configured PostgreSQL/Auth0 test setup.
