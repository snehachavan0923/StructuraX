# Topic 12: Hashing Learning Studio — Completion Report

## 1. Exact PRD §6.9 Syllabus Mapping

Implemented completely at `/learn/hashing` adhering strictly to StructuraX PRD §6.9:

- **Hash Tables & Hash Functions**: Modulo compression `((key % cap) + cap) % cap` mapping integer keys safely into `[0..capacity - 1]` (non-negative even for negative keys).
- **Collisions & Collision Examples**: Explicit collision detection (`COLLISION` trace event), visual highlights on target colliding indices, and per-step collision counts.
- **Open Hashing / Separate Chaining (`impl_mode = "chaining"`)**: True per-bucket dynamic singly linked list nodes (`malloc`/`free`) in C11 supporting `INSERT`, duplicate-key check, `SEARCH` (`VISIT_CHAIN_NODE`), and `DELETE` (`UNLINK_CHAIN_NODE` updating `buckets[idx]` head or predecessor safely).
- **Closed Hashing / Open Addressing**:
  - **Linear Probing (`linear_probing`)**: `(h1 + i) % cap` with wraparound tracking (`wrapped: true`).
  - **Quadratic Probing (`quadratic_probing`)**: `(h1 + i * i) % cap`.
  - **Double Hashing (`double_hashing`)**: Secondary prime `R < cap` (`5->3, 7->5, 11->7, 13->11, 17->13, 19->17`) with non-zero stride `h2(k) = R - (|k| % R)` probing `(h1 + i * h2) % cap`.
- **Tombstones, Wraparound & Load Factor**:
  - Deletion in open addressing marks `SLOT_TOMBSTONE` (`MARK_TOMBSTONE`) so Search skips tombstones and stops strictly on `SLOT_EMPTY`; Insert recycles first seen tombstone after confirming no duplicate key exists further in the chain.
  - Real-time `load_factor` (`size / capacity`) computation and `REHASH` resizing (`5->11`, `7->13`, `11->19`) clearing tombstones and relocating occupied keys (`REHASH_MOVE`).
- **Boundary Cases**: Rejects duplicate keys (`duplicate_key`), missing keys (`not_found`), empty-table search/delete (`empty_table`), and full open-address tables (`table_full`).

---

## 2. Files Created & Modified

### Native C11 Engine (`dsa-engine/`)
- [hash_table.h](file:///Users/sujalchavan/Documents/StructureX/dsa-engine/include/hash_table.h): Defines `STRUCTURAX_HASH_MIN_CAP` (`5`), `STRUCTURAX_HASH_MAX_CAP` (`19`), `hash_impl_t`, `hash_op_t`, and `structurax_hash_execute`.
- [hash_table.c](file:///Users/sujalchavan/Documents/StructureX/dsa-engine/src/hashing/hash_table.c): Native C11 implementations of Separate Chaining, Linear Probing, Quadratic Probing, Double Hashing, Tombstone lifecycle, and Prime Rehash emitting Schema `1.0.0` JSON traces.
- [test_hash_table.c](file:///Users/sujalchavan/Documents/StructureX/dsa-engine/tests/test_hash_table.c): Unit tests covering chaining collisions/duplicate/head-unlink/missing, linear wraparound/tombstone search/reuse/full/empty, quadratic probe `[0,1,4]`, double hashing `[3,1]` (`h2=5`), and rehash `5->11`.
- [structurax_engine.h](file:///Users/sujalchavan/Documents/StructureX/dsa-engine/include/structurax_engine.h) & [CMakeLists.txt](file:///Users/sujalchavan/Documents/StructureX/dsa-engine/CMakeLists.txt): Exported C entrypoint and registered `hash_tests` (`hash_unit_tests`).

### Backend Integration (`backend/`)
- [engine.py](file:///Users/sujalchavan/Documents/StructureX/backend/app/engine_bridge/cffi_bridge/engine.py): Added `structurax_hash_execute` CFFI binding.
- [parser.py](file:///Users/sujalchavan/Documents/StructureX/backend/app/engine_bridge/trace_parser/parser.py): Added `call_hash_operation`.
- [engine_service.py](file:///Users/sujalchavan/Documents/StructureX/backend/app/services/engine_service.py): Added `EngineService.run_hash_operation`.
- [execution.py (schemas)](file:///Users/sujalchavan/Documents/StructureX/backend/app/schemas/execution.py): Added `HashOperationType` (`CREATE..REHASH`) and optional `key` field on `ExecutionRunRequest`.
- [execution.py (endpoints)](file:///Users/sujalchavan/Documents/StructureX/backend/app/api/v1/endpoints/execution.py): Routed `/execution/run` for `"hashing"`, plus 5 predictions (`pred_hash_*`), 5 debugging fixes (`debug_hash_*`), and 6 deterministic quiz questions (`"hashing"`).
- [test_execution.py](file:///Users/sujalchavan/Documents/StructureX/backend/tests/test_execution.py): Added `test_execution_hashing`.

### Frontend Studio (`frontend/`)
- [api.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/lib/api.ts): Added `HashBucketSnapshot`, `HashMetaSnapshot`, `HashOperationType`, `ExecutionRunParams` updates.
- [AlgorithmPanel.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/studio/AlgorithmPanel.tsx) & [algorithmDefinitions.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/studio/algorithmDefinitions.ts): Added `"hashing"` topic support and 8 synchronized algorithm definitions (`hash_create`, `hash_chaining_insert/search/delete`, `hash_open_insert/search/delete`, `hash_rehash`).
- `frontend/src/components/topics/hashing/`:
  - [hashingData.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/hashingData.ts)
  - [hashingTracePlayer.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/hashingTracePlayer.ts)
  - [HashingVisualizer.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingVisualizer.tsx)
  - [HashingStudio.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingStudio.tsx)
  - Stages: [HashingConceptStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingConceptStage.tsx), [HashingAnimationStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingAnimationStage.tsx), [HashingTryItStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingTryItStage.tsx), [HashingPredictStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingPredictStage.tsx), [HashingDebugStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingDebugStage.tsx), [HashingQuizStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingQuizStage.tsx), [HashingTutorStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingTutorStage.tsx) (explicit offline disclosure), and [HashingProgressStage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/components/topics/hashing/HashingProgressStage.tsx).
- [navigation.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/src/data/navigation.ts) & [StudioTopicPage.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/pages/StudioTopicPage.tsx): Activated `/learn/hashing` (`isReady: true`) and mounted `HashingStudio`.
- Tests: [hashing.test.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/test/hashing.test.tsx), [algorithm-panel.test.tsx](file:///Users/sujalchavan/Documents/StructureX/frontend/src/test/algorithm-panel.test.tsx), [hashing.spec.ts](file:///Users/sujalchavan/Documents/StructureX/frontend/e2e/hashing.spec.ts).

---

## 3. Observed Verification Results

- **CTest (`cmake --build dsa-engine/build && cd dsa-engine/build && ctest --output-on-failure`)**: `12/12` test suites passed (`0` compiler warnings).
- **Backend (`cd backend && .venv/bin/pytest -v && .venv/bin/ruff check app tests && .venv/bin/mypy app`)**: `21/21` pytest tests passed, Ruff `All checks passed!`, MyPy `Success: no issues found in 33 source files`.
- **Frontend Unit & Build (`cd frontend && npm test -- --run && npm run build`)**: `62/62` Vitest tests across `16` test files passed; `tsc -b` and `vite build` succeeded cleanly.
- **Full Playwright Regression (`cd frontend && HTTP_PROXY= HTTPS_PROXY= http_proxy= https_proxy= NO_PROXY=127.0.0.1,localhost CI=1 npx playwright test --workers=2`)**: `32/32` E2E tests passed across Topics 1–12 (`1.2m`), verifying all 8 stages, hash pipeline, chaining vs. probing modes, tombstones, rehash, Light/Dark/System themes, reload progress persistence, `375x667` mobile zero overflow, and zero console/page errors.

---

## 4. Known Simulation Boundaries

- **Capacity Bounds**: Native C11 table capacity supports prime steps between `5` and `19` (`STRUCTURAX_HASH_MIN_CAP = 5`, `STRUCTURAX_HASH_MAX_CAP = 19`) for clean visual fitting on desktop & mobile viewports; keys are integer-based.
- **AI Tutor**: Stage 07 uses the curated offline knowledge adapter (explicitly disclosed; no live LLM API keys or calls).
