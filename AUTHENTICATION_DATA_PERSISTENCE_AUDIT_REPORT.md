# Authentication, Student Identity, and Data Persistence Audit Report

## 1. Root Causes Discovered

The application had two separate persistence mechanisms that could disagree:

- Topic progress was stored in PostgreSQL through `/api/v1/progress`.
- Recent Activity and saved topics were maintained as JSON snapshots and frontend Zustand state.

The JSON snapshot path allowed the UI to overwrite or replace personal state and did not provide independent bookmark/activity ownership tables. Auth identity hydration could also clear and then replace personal state, while guest and authenticated state shared a persisted browser store.

The previous implementation also lacked explicit application roles, account status, dedicated bookmark records, and dedicated activity records.

## 2. Authentication Architecture

- Google remains the only login provider and is selected through Auth0 `connection=google-oauth2`.
- FastAPI validates the Auth0 RS256 access token against JWKS.
- Issuer, audience, expiry, signature, subject, and signing algorithm are validated.
- The backend derives ownership exclusively from the verified JWT `sub`.
- Frontend access tokens remain in Auth0 SDK memory and are not manually persisted in localStorage.

## 3. Student Identity Mapping

The `students` table is keyed by a unique `auth0_sub`. Repeated logins upsert the same student record.

Migration `0004` adds:

- `student_uuid`: stable UUID external to the integer database primary key.
- `role`: defaults to `student`.
- `account_status`: defaults to `active`.

Student profile responses include the UUID, role, and account status. Email is profile metadata and is never used as the ownership key.

Student endpoints derive the internal student through `get_current_student`; request bodies cannot supply identity or ownership.

## 4. Role-Based Authorization

- Every new or existing student login is assigned/kept with the `student` role.
- Protected student dependencies reject inactive accounts and non-student roles.
- No frontend role is trusted.
- The role fields are explicit and extensible for future server-side authorization checks.
- No admin or faculty permissions or dashboards were introduced.

## 5. Database Tables and Relationships

Student-owned tables:

- `students`
- `student_learning_states`
- `topic_progress`
- `execution_logs`
- `student_bookmarks`
- `student_activities`

Ownership relationships:

- `student_learning_states.student_id -> students.id`
- `topic_progress.student_id -> students.id`
- `execution_logs.student_id -> students.id`
- `student_bookmarks.student_id -> students.id`
- `student_activities.student_id -> students.id`

Constraints:

- Unique `students.auth0_sub`
- Unique `students.student_uuid`
- Unique `topic_progress(student_id, topic_id)`
- Unique `student_bookmarks(student_id, topic_id)`

## 6. Alembic Migrations

Added `0004_student_roles_bookmarks_activity.py`.

Migration behavior:

- Adds UUID, role, and account status columns without dropping data.
- Creates dedicated bookmark and activity tables.
- Copies existing unambiguously student-owned bookmark and activity JSON state into the owned tables.
- Existing records are never deleted or silently reassigned.

Verification:

- `uv run alembic upgrade head`: passed.
- `uv run alembic check`: no new upgrade operations detected.

## 7. APIs Secured or Modified

Student data endpoints remain under `/api/v1/progress` and require authentication.

Added:

- `GET /progress/bookmarks`
- `PUT /progress/bookmarks/{topic_id}`
- `DELETE /progress/bookmarks/{topic_id}`
- `GET /progress/activities`
- `POST /progress/activities`

Existing:

- `GET /progress`
- `PUT /progress/state`
- `PUT /progress/topics/{topic_id}`
- `DELETE /progress/topics/{topic_id}`
- `GET /progress/executions`

Execution and topic endpoints derive the student internally. New bookmark/activity operations use the same internal student dependency.

## 8. Recent Activity Implementation

Recent Activity is now:

- Stored in `student_activities`.
- Scoped by `student_id`.
- Sorted by database timestamp.
- Created for topic visits, stage completions, operations, and explicitly submitted learning activities.
- Returned from the backend progress snapshot and activity endpoint.
- Empty for a student with no activity.

The frontend no longer replaces activity through the `/progress/state` array snapshot.

## 9. Bookmark Persistence Implementation

Bookmarks are now:

- Stored in `student_bookmarks`.
- Saved and removed through dedicated backend endpoints.
- Protected by unique `(student_id, topic_id)`.
- Hydrated from `/progress` and dedicated bookmark retrieval.
- Empty for an account with no saved topics.

The frontend Zustand store no longer initializes authenticated users with demo bookmarks.

## 10. Frontend Account-Switching Behavior

On Auth0 identity change:

- Personal Zustand progress is cleared before profile/progress hydration.
- The active subject is updated immediately.
- No previous student's completed stages, activity, or bookmarks remain visible.
- `/progress` is fetched using the current Auth0 access token.
- The store hydrates only the returned authenticated student's snapshot.

On logout:

- Auth0 identity state is cleared.
- Authenticated profile state is cleared.
- Student-specific Zustand data is cleared/restored to the guest snapshot.
- Auth0 logout redirects to the public home page.

The application does not use React Query caches for personal dashboard data.

## 11. Demo and Fallback Data Removed

Removed:

- Hardcoded guest saved-topic defaults.
- Authenticated-state fallback to demo bookmarks.
- UI replacement of empty activity with fake entries.

Recommended Learning Path remains static curriculum content, separate from personal records.

## 12. Two-Student Isolation Test Results

Backend test coverage in `test_auth.py` passed:

- Student A and Student B receive separate internal IDs.
- Student A topic progress and quiz values are persisted.
- Student A execution history is persisted.
- Student A bookmark is persisted.
- Student A activity is persisted.
- Student B receives no Student A topics, bookmarks, activity, or execution logs.
- Student A retrieves its own bookmark/activity/progress after repeated API calls.
- Missing/malformed/invalid JWT tokens remain rejected.

Playwright account-switch coverage passed for Student A/Student B mock identities.

## 13. Regression Test Results

Passed commands:

- `cd backend && uv run alembic upgrade head`
- `cd backend && uv run alembic check`
- `cd backend && uv run pytest`: 24 passed
- `cd backend && uv run ruff check app tests migrations`: passed
- `cd backend && uv run mypy app`: passed
- `cd frontend && npm run typecheck`: passed
- `cd frontend && npm test`: 68 passed
- `cd frontend && npm run build`: passed
- `cd frontend && npm run test:e2e`: 38 passed

Playwright passed all 12 DSA topic suites, auth, account switching, public home, dashboard, progress, mobile layout, and animation flows.

## 14. Remaining Limitations

- Real second-Google-account browser verification requires live Auth0 credentials and interactive provider access.
- The automated two-account persistence test uses cryptographically signed mocked JWT identities for the backend and isolated test data; it does not claim live Google OAuth validation.
- Ambiguous pre-migration records remain untouched. Records already in the JSON learning-state tables were copied where their ownership was unambiguous.
- Access tokens are still managed only by the Auth0 SDK; no manual token persistence is introduced.
