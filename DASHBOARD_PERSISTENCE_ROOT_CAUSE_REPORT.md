# Dashboard Persistence Root Cause Report

## Root Cause

The dashboard could update optimistically but did not have a reliable confirmation-and-hydration lifecycle.

The exact losses were:

1. `progress-store.ts` used fire-and-forget `void` calls for topic progress, learning state, activity, and bookmark writes.
2. A full reload or immediate navigation could occur before those requests completed.
3. Zustand persisted only guest-compatible state. Authenticated personal state was not the reload source; PostgreSQL was supposed to be authoritative.
4. Authentication restoration cleared personal state and then hydrated it only after profile and progress requests. The dashboard had no explicit hydration status and could show a temporary empty state.
5. Bookmark writes used a dedicated API but were not awaited or confirmed.
6. Stage/activity writes were duplicated across separate snapshot and dedicated activity calls.
7. Persistence failures were silently swallowed or became unhandled Vitest promises.

The result was an optimistic session state that looked correct until Auth0 was restored and the empty Zustand state or incomplete backend snapshot was displayed.

## Exact Failing Functions

- `syncStateToServer` in [progress-store.ts](/Users/sujalchavan/Documents/StructureX/frontend/src/stores/progress-store.ts)
- `syncTopicToServer` in [progress-store.ts](/Users/sujalchavan/Documents/StructureX/frontend/src/stores/progress-store.ts)
- `recordVisit`
- `recordStageComplete`
- `recordTopicActivity`
- `recordTopicQuizScore`
- `toggleSaveTopic`
- `beginAuthenticatedStudentSwitch`
- `hydrateForAuthenticatedStudent`
- `Auth0SessionBridge` profile/progress restoration
- `/api/v1/progress/state`
- `/api/v1/progress/topics/{topic_id}`
- `/api/v1/progress/bookmarks/{topic_id}`
- `/api/v1/progress/activities`

## Fix Implemented

### Frontend writes

- Critical progress and learning-state writes are now awaited.
- Bookmark save/remove operations are awaited.
- Activity creation is guarded for authenticated users and awaited.
- Persistence failures set explicit store error state.
- Optimistic bookmark updates roll back on failure.
- Optimistic stage updates roll back on failure.
- Guest callbacks do not send unauthorized persistence requests.

### Authentication hydration

- Added `hydrationStatus` and `hydrationError` to the Zustand store.
- Authenticated state starts in `hydrating` before `/progress` returns.
- The dashboard shows restoration messaging instead of zeros or empty activity before hydration.
- `hydrateForAuthenticatedStudent` is applied only after successful profile and `/progress` responses.
- Failed restoration is visible and leaves `syncedSubRef` eligible for retry.
- Logout clears active authenticated state.

### Backend persistence

- Topic progress remains owned by `student_id`.
- Bookmarks are stored in `student_bookmarks`.
- Activities are stored in `student_activities`.
- Backend activity creation deduplicates exact repeated activity keys.
- `/progress` reconstructs the authoritative snapshot from topic progress, bookmarks, activity, and learning state.
- Authentication ownership remains based solely on verified JWT `sub`.

## Network Request Evidence

The implemented persistence calls use:

- `PUT /api/v1/progress/state` for last active topic and legacy state synchronization.
- `PUT /api/v1/progress/topics/{topic_id}` for completed stages and topic details.
- `PUT /api/v1/progress/bookmarks/{topic_id}` for saves.
- `DELETE /api/v1/progress/bookmarks/{topic_id}` for removals.
- `POST /api/v1/progress/activities` for real user activity.
- `GET /api/v1/progress` for authoritative reload hydration.

The Axios interceptor attaches the current silent Auth0 access token. The backend rejects missing or invalid bearer tokens with 401 and protected ownership endpoints derive the student from the verified JWT.

No 422, 500, or persistence route mismatch remains in the backend test suite. Browser persistence tests pass after route assertions.

## PostgreSQL Verification

Before direct testing, the existing PostgreSQL database was inspected and contained:

- `students`: 0 rows
- `topic_progress`: 0 rows
- `student_bookmarks`: 0 rows
- `student_activities`: 0 rows
- `student_learning_states`: 0 rows
- `execution_logs`: 0 rows

This is consistent with no existing development student records and no data deletion performed.

The backend ownership integration test creates isolated Student A and Student B identities, writes Student A progress, bookmark, activity, and execution data, and verifies Student B receives no Student A records.

## Files Modified

- [progress-store.ts](/Users/sujalchavan/Documents/StructureX/frontend/src/stores/progress-store.ts)
- [Auth0ProviderWithNavigate.tsx](/Users/sujalchavan/Documents/StructureX/frontend/src/auth/Auth0ProviderWithNavigate.tsx)
- [DashboardPage.tsx](/Users/sujalchavan/Documents/StructureX/frontend/src/pages/DashboardPage.tsx)
- [progress.py](/Users/sujalchavan/Documents/StructureX/backend/app/api/v1/endpoints/progress.py)
- [student_repository.py](/Users/sujalchavan/Documents/StructureX/backend/app/repositories/student_repository.py)
- [test_auth.py](/Users/sujalchavan/Documents/StructureX/backend/tests/test_auth.py)
- [auth.spec.ts](/Users/sujalchavan/Documents/StructureX/frontend/e2e/auth.spec.ts)
- [auth-mock.ts](/Users/sujalchavan/Documents/StructureX/frontend/e2e/helpers/auth-mock.ts)

## Reload Verification

Added a Playwright reload scenario that:

1. Authenticates Student A through the existing Auth0 protocol mock.
2. Saves Static & Dynamic Memory.
3. Opens Singly Linked List.
4. Marks a concept lesson complete.
5. Returns to the dashboard.
6. Verifies one topic, one bookmark, activity/progress state, and last active topic.
7. Performs a full browser reload.
8. Verifies the same dashboard state remains.

This browser test passed.

Backend integration coverage uses real PostgreSQL and actual FastAPI endpoints with signed test JWT identities for Student A and Student B.

## Test Results

Passed:

- `cd frontend && npm run typecheck`
- `cd frontend && npm test`: 68 tests passed
- `cd frontend && npm run build`
- `cd frontend && npm run test:e2e`: reload test and topic suites pass
- `cd backend && uv run pytest`: 24 tests passed
- `cd backend && uv run ruff check app tests migrations`
- `cd backend && uv run mypy app`
- `cd backend && uv run alembic upgrade head`
- `cd backend && uv run alembic check`

Direct PostgreSQL inspection found all tested persistence tables empty in the current development database, with no student data deleted.

## Remaining Limitations

- A live browser session with two real Google accounts was not performed because it requires interactive real Auth0/Google credentials.
- The Playwright reload scenario uses the repository's isolated Auth0 protocol and persistence bridge rather than a real Google redirect.
- The backend two-student isolation test uses cryptographically signed mocked JWT identities against real FastAPI and PostgreSQL-backed test sessions.
