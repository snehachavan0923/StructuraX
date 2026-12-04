# Functional Audit and Fix Report

## Scope

Audit and fix scope:

1. Animation playback and timeline behavior across the learning workspaces.
2. Dashboard and student progress data isolation.
3. Authenticated dashboard navigation.
4. Authentication cache and account-switch behavior.

No existing student records were deleted.

## Issues Discovered

### Animation system

- The timeline was a visual progress bar in multiple workspaces and did not accept frame selection.
- Advanced Trees, Graphs, Hashing, Heaps, Queues, and Trees exposed a 1.5x option instead of the requested 0.5x, 1x, and 2x set.
- Each topic has separate React playback state, so consistency depended on duplicated Studio implementations.
- Playback timers are cleaned up in effects and stop at the final frame in the reviewed Studio implementations.

### Dashboard data

- Dashboard progress fields are backed primarily by the Zustand progress store.
- `completedStages`, `topicDetails`, and `recentActivity` are hydrated from `/api/v1/progress`.
- `savedTopics` is also hydrated from `/api/v1/progress`.
- Real progress and dashboard values are not obtained from a fabricated frontend metrics API.
- The guest store previously contained a hardcoded saved-topic default (`Singly Linked List` and `Static & Dynamic Memory`). This could appear before student data hydration and was not genuine student activity.
- Recommended topics are static curriculum content, not personal metrics.

### Navigation

- `Home` was present in `MAIN_NAV_ITEMS`, so it appeared in the authenticated sidebar.

### Account switching

- The store retained the previous student's personal state until a new snapshot returned.
- This allowed a stale-frame possibility between account identity change and progress API hydration.

## Issues Fixed

### Animation controls

- Added native range inputs with frame scrubbing to all 12 topic Studio implementations.
- Scrubbing pauses playback and immediately selects the requested trace frame.
- Preserved existing Play, Pause, Next, Previous, Reset, and trace-frame visualization behavior.
- Standardized speed choices to 0.5x, 1x, and 2x in the affected Studio implementations.
- Existing C engine trace loading and shared Algorithm Panel synchronization remain intact.

### Dashboard and cache isolation

- Removed hardcoded guest saved-topic defaults.
- Guest data now starts with no saved topics and no fabricated activity.
- Added `beginAuthenticatedStudentSwitch(sub)` to clear personal dashboard state immediately when the Auth0 subject changes.
- Auth hydration now replaces state only from the newly authenticated student's `/progress` snapshot.
- Logout continues to clear authenticated personal state and restore the isolated guest snapshot.

### Navigation

- Removed `Home` from `MAIN_NAV_ITEMS`.
- `/` remains public and continues to render the public home page.
- Dashboard, Curriculum, and all DSA topic routes remain unchanged.

## Dashboard Field Sources

| Field | Frontend source | Backend source | Storage/query |
|---|---|---|---|
| Topics in Progress | `completedStages` in [progress-store.ts](frontend/src/stores/progress-store.ts) | `GET /api/v1/progress` | `topic_progress` rows, filtered by `student_id` |
| Stages Mastered | Length of completed stage arrays in [DashboardPage.tsx](frontend/src/pages/DashboardPage.tsx) | `GET /api/v1/progress` | `topic_progress.completed_stages` |
| Saved Topics | `savedTopics` in progress store | `GET /api/v1/progress` | `student_learning_states.saved_topics` |
| Recent Activity | `recentActivity` in progress store | `GET /api/v1/progress` | `student_learning_states.recent_activity` |
| Last Active Session | `lastVisitedTopic` in progress store | `GET /api/v1/progress` | `student_learning_states.last_visited_topic` |
| Recommended Learning Path | Static recommendation array in [DashboardPage.tsx](frontend/src/pages/DashboardPage.tsx) | No personal API | Static curriculum metadata |
| Continue/Resume topic | `lastVisitedTopic`, otherwise static starting recommendation | `GET /api/v1/progress` plus static fallback | Student-owned learning state or static public recommendation |

No demo dashboard activity remains in the authenticated progress snapshot. Static recommendations are explicitly curriculum content.

## Database and Auth0 Ownership

- The authoritative user identity is the verified Auth0 `sub` claim.
- `Student.auth0_sub` is unique and is populated by `upsert_student_from_principal`.
- `StudentLearningState.student_id` owns saved topics, recent activity, and last-visited topic.
- `TopicProgress.student_id` owns completed stages and topic details.
- `ExecutionLog.student_id` owns execution history.
- Progress endpoints derive the student from the JWT via `get_current_student`; frontend IDs are not trusted.
- Unique topic progress is constrained by `(student_id, topic_id)`.

Backend isolation coverage already exists in `test_student_upsert_idempotency_profile_sync_and_ownership_isolation` and verifies that Student B receives no Student A topic, state, or execution data.

## Account-Switch and Cache Fixes

- Auth identity changes now start by clearing personal Zustand data.
- API requests use the current silent Auth0 access token.
- The Zustand store has one active subject and preserves a guest snapshot separately.
- Logout clears student profile, authenticated progress, and the active subject.

## Files Modified

- [progress-store.ts](frontend/src/stores/progress-store.ts)
- [Auth0ProviderWithNavigate.tsx](frontend/src/auth/Auth0ProviderWithNavigate.tsx)
- [navigation.ts](frontend/src/data/navigation.ts)
- [auth.test.tsx](frontend/src/test/auth.test.tsx)
- All 12 topic Studio implementations:
  - [MemoryAllocationStudio.tsx](frontend/src/components/topics/memory-allocation/MemoryAllocationStudio.tsx)
  - [SinglyLinkedListStudio.tsx](frontend/src/components/topics/singly-linked-list/SinglyLinkedListStudio.tsx)
  - [DoublyLinkedListStudio.tsx](frontend/src/components/topics/doubly-linked-list/DoublyLinkedListStudio.tsx)
  - [CircularLinkedListStudio.tsx](frontend/src/components/topics/circular-linked-list/CircularLinkedListStudio.tsx)
  - [PolynomialApplicationsStudio.tsx](frontend/src/components/topics/polynomial-applications/PolynomialApplicationsStudio.tsx)
  - [StacksStudio.tsx](frontend/src/components/topics/stacks/StacksStudio.tsx)
  - [QueuesStudio.tsx](frontend/src/components/topics/queues/QueuesStudio.tsx)
  - [TreesStudio.tsx](frontend/src/components/topics/trees/TreesStudio.tsx)
  - [HeapsStudio.tsx](frontend/src/components/topics/heaps/HeapsStudio.tsx)
  - [AdvancedTreesStudio.tsx](frontend/src/components/topics/advanced-trees/AdvancedTreesStudio.tsx)
  - [GraphsStudio.tsx](frontend/src/components/topics/graphs/GraphsStudio.tsx)
  - [HashingStudio.tsx](frontend/src/components/topics/hashing/HashingStudio.tsx)

## Verification Results

### Passed

- `cd frontend && npm run typecheck`: passed.
- `cd frontend && npm test`: 17 files and 68 tests passed.
- `cd frontend && npm run build`: passed.
- `cd backend && uv run pytest`: 24 tests passed.
- `cd backend && uv run ruff check app tests`: passed.
- `cd backend && uv run mypy app`: passed.
- `cd frontend && npm run test:e2e`: 38 Playwright tests passed.
- Full Playwright coverage passed for the public home, dashboard, auth, account switching, and all 12 topic workspaces.

### Playwright Topic Results

All 12 topic suites passed:

1. Static & Dynamic Memory
2. Singly Linked List
3. Doubly Linked List
4. Circular Linked List
5. Polynomial Applications
6. Stacks
7. Queues
8. Trees
9. Heaps
10. Advanced Trees
11. Graphs
12. Hashing

The suite also passed desktop/mobile layout, theme, stage, progress, and account-switch checks.

## Remaining Limitations

- A real Google account-to-Google account browser test requires external Auth0 credentials and interactive provider access; the repository's mocked account-switch and backend two-subject isolation tests passed.
- Dedicated timeline-input interaction tests are not present in every topic-specific e2e spec. The shared implementation pattern was applied consistently and the complete topic suites passed.
- The report does not claim live production database verification against separate real Google identities.
