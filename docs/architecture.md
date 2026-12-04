# Architecture

## Application layers

- **Frontend:** `frontend/src/routes/` defines lazy-loaded public and protected pages. Auth0 authentication gates the student workspace routes. The shared `TopicWorkspaceLayout` supplies the common eight-stage navigation; topic-specific studios render the learning content and visualizations.
- **Student state:** Zustand stores coordinate the current UI and authenticated student state. Persistence is performed through the API client in `frontend/src/lib/api.ts`; authenticated data is hydrated from backend responses rather than relying on browser storage as the source of truth.
- **API:** `backend/app/api/v1/` exposes health, authentication/student, progress, and execution endpoints. Security dependencies validate Auth0 access tokens, and student repositories resolve the backend student associated with the authenticated subject.
- **Persistence:** SQLAlchemy models in `backend/app/models/` and repositories/services provide PostgreSQL access. `backend/migrations/` contains the append-only Alembic history; retain existing revisions.
- **Execution:** Execution requests pass from FastAPI through `backend/app/engine_bridge/` and CFFI into the C11 library in `dsa-engine/src/`. Structured traces are parsed/validated by the backend and rendered by the frontend. The engine is built and its unit tests are registered by `dsa-engine/CMakeLists.txt`.

## Learning workspaces

The shared studio page routes topic IDs to the twelve workspaces under `frontend/src/components/topics/`: memory allocation, singly linked lists, doubly linked lists, circular linked lists, polynomial applications, stacks, queues, trees, advanced trees, heaps, graphs, and hashing. Shared animation and stage navigation code lives outside those topic directories; topic-specific content remains in each workspace.

All twelve workspaces use the shared eight-stage learning flow. The execution source for each topic's core interactive examples is:

| Topic | Route | Core execution source |
| --- | --- | --- |
| Memory allocation | `/learn/static-dynamic-memory` | Deterministic frontend simulation of memory operations |
| Singly linked lists | `/learn/singly-linked-list` | Native C11 engine through FastAPI and CFFI |
| Doubly linked lists | `/learn/doubly-linked-list` | Native C11 engine through FastAPI and CFFI |
| Circular linked lists | `/learn/circular-linked-list` | Native C11 engine through FastAPI and CFFI |
| Polynomial applications | `/learn/polynomial-applications` | Native C11 engine through FastAPI and CFFI |
| Stacks | `/learn/stacks` | Native C11 for stack operations; deterministic client simulation for stack applications |
| Queues | `/learn/queues` | Native C11 engine through FastAPI and CFFI |
| Binary search trees | `/learn/trees` | Native C11 engine through FastAPI and CFFI |
| Heaps | `/learn/heaps` | Native C11 engine through FastAPI and CFFI |
| Advanced trees | `/learn/advanced-trees` | Native C11 engine through FastAPI and CFFI |
| Graphs | `/learn/graphs` | Native C11 engine through FastAPI and CFFI |
| Hashing | `/learn/hashing` | Native C11 engine through FastAPI and CFFI |

## Key contracts

- [API contract](api-contract.md) documents HTTP endpoints and payload shapes.
- [Execution trace specification](execution-trace-spec.md) documents the native engine trace format.
- PostgreSQL schema changes are made with new Alembic migrations; do not rewrite historical migrations.
- Student-owned reads and writes must remain scoped to the authenticated student resolved by the backend.
