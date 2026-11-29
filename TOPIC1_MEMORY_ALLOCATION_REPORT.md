# StructuraX — Topic 1: Static & Dynamic Memory Allocation Report

**Date:** 2026-11-29  
**Route:** `/learn/static-dynamic-memory`  
**Theme:** Midnight Graphite (with Light / Dark / System theme support)  
**Scope:** Complete 8-stage interactive learning experience for Topic 1 (Static & Dynamic Memory Allocation)

---

## 1. Implemented Features (All 8 Stages)

1. **01 — Learn Concept (`ConceptStage.tsx`)**
   - Covers 6 structured lessons:
     1. Static vs Dynamic Memory Allocation (`.data`/`.bss` vs automatic Stack vs dynamic Heap)
     2. Stack vs Heap Regions (with interactive `helper()` frame push/pop preview)
     3. Program Memory Layout & Lifetime (clickable 4-segment `.text`, `.data/.bss`, `Heap ↑`, `Stack ↓` inspector)
     4. Pointers, Symbolic Addresses & `NULL` (interactive `ptr = &score` vs `ptr = NULL` dereference safety guard)
     5. `malloc()`, `calloc()`, `realloc()`, and `free()` (interactive primitive comparison showing `?` indeterminate bytes vs `0` zeroed bytes)
     6. Memory Leaks & Dangling Pointers (interactive Healthy vs Leak vs Dangling lifecycle toggle)
   - Includes an **Intuitive View / C Pointer Details** mode toggle without adding a code editor pane.

2. **02 — Watch Animation (`AnimationStage.tsx` + `MemoryVisualizer.tsx`)**
   - 6 step-by-step deterministic animation scenarios:
     - Static & Automatic Stack Allocation
     - Dynamic `malloc()` Allocation (`?` indeterminate bytes)
     - Pointer Indirection Across Stack & Heap
     - `calloc()` Zero-Initialization (`0` bytes)
     - `realloc()` In-Place vs Relocation
     - `free()` & Neutralizing Dangling Pointers (`ptr = NULL`)
   - Features Static/Global segment strip, Call Stack frames, Heap blocks with symbolic hex addresses (`0x0400`, `0x7FF0`, `0x2000`), SVG pointer arrows (`ResizeObserver` overlay on desktop + inline arrow indicators), allocation status badges, and timeline playback controls (Reset, Step Back, Play/Pause, Step Forward, `0.5x`/`1x`/`2x` speed), respecting `prefers-reduced-motion`.

3. **03 — Try It Yourself (`TryItStage.tsx` + `memorySimulation.ts`)**
   - Interactive 64-byte deterministic Heap Arena & Call Stack workspace allowing learners to:
     - Select preset or custom byte sizes (`4`–`64B`) with post-interaction validation
     - Allocate blocks via `malloc()` (indeterminate `?`) and `calloc()` (zero-initialized `0`)
     - Inspect any Stack pointer or Heap block by clicking it or choosing from the pointer selector
     - Write integers into indexed slots (`ptr[i]`), with deterministic **Buffer Boundary Violation**, **NULL Dereference**, and **Use-After-Free** prevention
     - Resize blocks with `realloc()` (demonstrating in-place growth when adjacent bytes are free, relocation + data copy when blocked, and OOM original-block preservation)
     - Release memory via `free(ptr) + NULL` (safe), `free()` only (dangling pointer demo + Double Free protection), or Drop Pointer (orphaned Memory Leak demo), plus Reset Arena.

4. **04 — Predict Next Step (`PredictStage.tsx`)**
   - 5 deterministic prediction challenges (`malloc()` initial contents, `realloc()` relocation when blocked, `free(p)` pointer retention, returning `&localVar` stack lifetime, and OOM `NULL` return) with pre-execution and revealed post-execution Stack/Heap diagrams and immediate explanations.

5. **05 — Debugging (`DebugStage.tsx`)**
   - 5 visual bug-diagnosis and repair labs:
     1. Memory Leak (orphaned block on pointer reassignment)
     2. Dangling Pointer (stale address kept after `free()`)
     3. Double Free (duplicate `free()` corrupting allocator free-list)
     4. Invalid Memory Access (`NULL` pointer dereference)
     5. Buffer Boundary Violation (off-by-one heap buffer overflow)
   - Each lab visualizes the broken Stack/Heap hazard and transitions to the repaired state when the student selects the correct fix.

6. **06 — Topic Quiz (`QuizStage.tsx`)**
   - 6 Memory Allocation MCQs and scenario questions with deterministic grading, per-question explanations, retake support, and persisted score tracking (`score / 6`).

7. **07 — AI Tutor (`TutorStage.tsx`)**
   - Curated offline Memory Allocation study guide across 6 targeted questions (`Allocation`, `Safety`, `Architecture`, `Debugging`).
   - Explicitly labeled `"Offline Curated Guide • Gemini API Ready"` with a clear notice that live AI API calls are not connected. Built against a clean `TutorAdapter` interface in `memoryData.ts` for future Gemini API integration.

8. **08 — Progress (`ProgressStage.tsx` + `progress-store.ts`)**
   - Persists authentic completion in `useProgressStore` (`localStorage` key `"structurax-learner-progress"`), tracking both overall 8-stage completion (`completedStages["static-dynamic-memory"]`) and granular sub-activities (`conceptsStudied`, `animationsWatched`, `tryItOperations`, `predictionsSolved`, `debuggingSolved`, `quizScore`/`quizTotal`, `tutorQuestionsAsked`), plus Reset Topic Progress and navigation to `/learn/singly-linked-list`.

---

## 2. Engine Integration & Simulation Boundaries

- **Actual C11 Engine Inspection (`dsa-engine/include/structurax_engine.h`, `backend/app/api/v1/endpoints/execution.py`):**
  - The compiled C engine (`libstructurax_engine.dylib`) currently exports only Linked List operations (`structurax_sll_execute`, `structurax_dll_execute`, `structurax_cll_execute`, `structurax_poly_execute`) plus version/init/test helpers.
  - It does **not** implement general stack/heap memory allocation tracing (`malloc`, `calloc`, `realloc`, `free`) and no arbitrary C code execution exists.
- **Simulation Boundary:**
  - All Topic 1 memory allocation visualizations, pointer arithmetic/addressing, bounds checks, and debugging simulations run inside a **deterministic frontend TypeScript simulation** (`frontend/src/components/topics/memory-allocation/memorySimulation.ts`).
  - The workspace UI explicitly labels every visualizer and the Stage Guide as **"Deterministic Frontend Simulation"** / **"Deterministic Frontend Allocator"** and never mislabels it as native C-engine execution.
  - Linked List routes (`/learn/singly-linked-list`, etc.) and backend API endpoints remain untouched.

---

## 3. Files Created & Updated

### Created
- `frontend/src/components/topics/memory-allocation/memorySimulation.ts`
- `frontend/src/components/topics/memory-allocation/memoryData.ts`
- `frontend/src/components/topics/memory-allocation/MemoryVisualizer.tsx`
- `frontend/src/components/topics/memory-allocation/ConceptStage.tsx`
- `frontend/src/components/topics/memory-allocation/AnimationStage.tsx`
- `frontend/src/components/topics/memory-allocation/TryItStage.tsx`
- `frontend/src/components/topics/memory-allocation/PredictStage.tsx`
- `frontend/src/components/topics/memory-allocation/DebugStage.tsx`
- `frontend/src/components/topics/memory-allocation/QuizStage.tsx`
- `frontend/src/components/topics/memory-allocation/TutorStage.tsx`
- `frontend/src/components/topics/memory-allocation/ProgressStage.tsx`
- `frontend/src/components/topics/memory-allocation/MemoryAllocationStudio.tsx`
- `frontend/src/test/memory-allocation.test.tsx`
- `frontend/e2e/memory-allocation.spec.ts`
- `TOPIC1_MEMORY_ALLOCATION_REPORT.md`

### Updated
- `frontend/src/stores/progress-store.ts` — Backward-compatible extension adding `topicDetails` (`TopicMasteryDetails`), `recordTopicActivity`, `recordTopicQuizScore`, and `resetTopicProgress`.
- `frontend/src/pages/StudioTopicPage.tsx` — Routes `/learn/static-dynamic-memory` to `MemoryAllocationStudio` while preserving `DefaultTopicStudio` for existing Linked List routes.
- `frontend/src/components/studio/TopicWorkspaceLayout.tsx` — Fixed Flexbox vertical centering overflow on tall stage canvases (`my-auto` inside `overflow-y-auto` instead of `items-center` clipping top content behind the header) and stacked the Stage Guide panel cleanly below the canvas on `< lg` viewports for mobile responsiveness.

---

## 4. Verification & Test Results

All checks ran after the final code edit:

- **Frontend TypeScript (`cd frontend && npm run typecheck`):** Passed (`0` errors)
- **Frontend Unit & Component Tests (`cd frontend && npm test`):** **4 files, 15 / 15 tests passed** (`1.41s`)
  - `src/test/memory-allocation.test.tsx`: **6/6 passed** (allocator simulation, bounds/UAF/Double-Free guards, `realloc` in-place/relocation/OOM, leak detection, and studio persistence)
  - `src/test/studio.test.tsx`: **3/3 passed**
  - `src/test/theme.test.tsx`: **3/3 passed**
  - `src/App.test.tsx`: **3/3 passed**
- **Frontend Production Build (`cd frontend && npm run build`):** Passed in `255ms` with **0 warnings** (`StudioTopicPage` chunk: `154.82 kB`, `36.24 kB` gzip)
- **Playwright E2E (`cd frontend && npm run test:e2e`):** **8 / 8 passed** (`17.4s`)
  - `e2e/memory-allocation.spec.ts`: **2/2 passed** (all 8 stages, `malloc`/`calloc`/`write`/bounds-check/`realloc` relocation/`free`+`NULL`, debugging repairs, 6/6 quiz, offline tutor honesty check, Light/Dark theme toggle, `localStorage` persistence across reload, `375x667` mobile layout without overflow, `0` console/page errors)
  - `e2e/phase1-redesign.spec.ts`: **6/6 passed**
- **Backend (`cd backend && .venv/bin/pytest -v && .venv/bin/ruff check app tests migrations && .venv/bin/mypy app tests migrations`):** **14 / 14 passed**, Ruff **0 errors**, MyPy **0 errors in 41 files**
- **C Engine (`ctest --test-dir dsa-engine/build --output-on-failure`):** **5 / 5 test suites passed**

---

## 5. Remaining Limitations

- **No Live AI Tutor Backend:** Stage 07 uses deterministic curated guidance (`offlineMemoryTutorAdapter`). Live Gemini API responses will require wiring a backend endpoint and swapping `TutorAdapter`.
- **Simulated Allocator Model:** The 64-byte, 4-byte-word-aligned Heap Arena is a pedagogical deterministic simulation rather than OS `glibc`/`libmalloc` virtual memory or native C execution.
- **Progress Persistence Scope:** Progress persists locally in `localStorage` via Zustand `persist`; cloud database syncing to PostgreSQL (`topic_progress`) remains deferred until authentication/user accounts are introduced.
