# StructuraX — Topic 1: Static & Dynamic Memory Allocation Report

**Date:** 2026-11-29  
**Route:** `/learn/static-dynamic-memory`  
**Theme:** Midnight Graphite (with Light / Dark / System theme support)  
**Scope:** Complete 8-stage beginner-friendly Memory Allocation Studio (full-width workspace, no right-side Stage Guide)

---

## 1. Refinement & Implemented Features (All 8 Stages)

### Workspace Layout Simplification
- **Removed Right-Side Stage Guide:** `TopicWorkspaceLayout.tsx` now hides both the right-side `aside` and its collapse toggle button whenever `supportingPanelContent` is omitted. `MemoryAllocationStudio.tsx` omits `supportingPanelContent`, freeing the full workspace width for memory diagrams and interactive controls while preserving the Stage Guide for other DSA topics.
- **Responsive Overflow Fix:** Adjusted `TopicWorkspaceLayout.tsx` to use `my-auto` inside `overflow-y-auto` instead of `items-center` on the scrollable flex container, preventing tall stage canvases from clipping behind the workspace header.

### Central Visual Language & Beginner Explanations
- **Memory Diagram (`MemoryVisualizer.tsx`):** Displays Static Memory, Stack (Variables & Pointers), and Heap (Allocated Memory Blocks) with a clear color/status legend (`Uninitialized (?)`, `Initialized / Active`, `Freed`, `Hazard`), `"Updated"` badges on changed blocks, and animated SVG pointer arrows (respecting `prefers-reduced-motion`).
- **Plain-English Feedback (`memorySimulation.ts`):** Every operation produces direct answers to *What happened? Why? What changed? Where does the pointer point now?* (e.g., `"p1 now points to the newly allocated memory (0x2000). Its 3 boxes are uninitialized (?) until you write values into them."`, `"These 3 boxes contain zero."`, `"The memory has been released. p1 is now NULL."`) plus a compact `"Pointer Before → Now"` readout.

### All 8 Stages
1. **01 — Learn Concept (`ConceptStage.tsx`):** 6 beginner-friendly lessons covering Static vs Dynamic Memory, Stack vs Heap, Memory Layout & Lifetime, Pointers & `NULL`, `malloc()`/`calloc()`/`realloc()`/`free()`, and Memory Leaks & Dangling Pointers, with interactive diagrams, line-by-line C explanations, and a collapsed-by-default `"Technical Details (Optional)"` toggle.
2. **02 — Watch Animation (`AnimationStage.tsx`):** 6 step-by-step animated scenarios with the memory diagram centered, a `"Before → Now"` pointer readout, simple step explanation below the diagram, `malloc()` vs `calloc()` visual comparison, and timeline controls (Reset, Step Back, Play/Pause, Step Forward, `0.5x`/`1x`/`2x` speed).
3. **03 — Try It Yourself (`TryItStage.tsx`):** Interactive 64-byte deterministic Heap & Stack workspace supporting `malloc()`, `calloc()`, indexed slot writes (with Buffer Boundary Violation and Use-After-Free guards), `realloc()` (in-place growth vs moving & copying), `free() + NULL`, dangling pointer demo, Double Free prevention, leak simulation, and Reset.
4. **04 — Predict Step (`PredictStage.tsx`):** 5 deterministic prediction challenges showing Initial Memory State first and revealing the Changed Memory Diagram with explanation after answer selection.
5. **05 — Debugging (`DebugStage.tsx`):** 5 realistic bug-repair labs (Memory Leak, Dangling Pointer, Double Free, Invalid Memory Access, Buffer Boundary Violation) highlighting the broken pointer/block and showing the repaired state.
6. **06 — Topic Quiz (`QuizStage.tsx`):** 6 topic MCQs and scenario questions with spacious 2-column option cards, deterministic grading, and per-question explanations.
7. **07 — AI Tutor (`TutorStage.tsx`):** Curated offline study guide clearly stating `"Live AI is not connected yet"` with expandable answers backed by a `TutorAdapter` interface for future Gemini integration.
8. **08 — Progress (`ProgressStage.tsx` & `progress-store.ts`):** Separates **Stages Visited (`X / 8`)** from **Activities Completed (`Y / 7 stages`)** so opening a tab never falsely marks it mastered. Tracks genuine lesson completions, watched animations, sandbox actions, predictions, debugging repairs, quiz score, and tutor questions explored.

---

## 2. Correctness & Simulation Boundaries

- **C11 Engine Boundary:** Inspected `dsa-engine/include/structurax_engine.h` and `backend/app/api/v1/endpoints/execution.py`; the native C engine implements Linked List operations only. Topic 1 runs in a deterministic frontend TypeScript simulation (`memorySimulation.ts`) and is explicitly labeled `"Deterministic Frontend Simulation"`.
- **Technical Accuracy Enforced:**
  - `malloc()` always shows uninitialized `?` memory (never guaranteed zeros or predictable old values).
  - `calloc()` initializes every allocated box to `0`.
  - `realloc()` demonstrates both in-place resizing and moving to a new block (copying values and releasing the old block).
  - `free()` releases the Heap block without automatically setting the pointer to `NULL`; setting `ptr = NULL` is explicitly shown as a separate assignment.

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
- `frontend/src/components/studio/TopicWorkspaceLayout.tsx` — Omitted right-side Stage Guide column & toggle button when `supportingPanelContent` is not provided; expanded central padding; fixed Flexbox centering overflow.
- `frontend/src/stores/progress-store.ts` — Added `stagesVisited` tracking separate from `completedStages` and granular `topicDetails` persistence.
- `frontend/src/pages/StudioTopicPage.tsx` — Dispatches `/learn/static-dynamic-memory` to `MemoryAllocationStudio` without altering other DSA topics.

---

## 4. Verification & Test Results

All checks executed after the final edit:

- **Frontend TypeScript (`cd frontend && npm run typecheck`):** Passed (`0` errors)
- **Frontend Unit & Component Tests (`cd frontend && npm test`):** **4 files, 15 / 15 passed** (`1.52s`)
  - `src/test/memory-allocation.test.tsx`: **6/6 passed**
  - `src/test/studio.test.tsx`: **3/3 passed**
  - `src/test/theme.test.tsx`: **3/3 passed**
  - `src/App.test.tsx`: **3/3 passed**
- **Frontend Production Build (`cd frontend && npm run build`):** Passed in `278ms` with **0 warnings** (`StudioTopicPage` chunk: `157.15 kB`, `35.35 kB` gzip)
- **Playwright E2E (`cd frontend && npm run test:e2e`):** **8 / 8 passed** (`26.1s`)
  - `e2e/memory-allocation.spec.ts`: **2/2 passed** (no Stage Guide rendered, collapsed optional technical notes, all 8 stages, `malloc`/`calloc`/`write`/bounds-check/`realloc` relocation/`free`+`NULL`, debugging repairs, 6/6 quiz, offline tutor, separated visited vs completed progress across reload, Light/Dark themes, `375x667` mobile layout without overflow, `0` console/page errors)
  - `e2e/phase1-redesign.spec.ts`: **6/6 passed**
- **Backend (`cd backend && .venv/bin/pytest -v && .venv/bin/ruff check app tests migrations && .venv/bin/mypy app tests migrations`):** **14 / 14 passed**, Ruff **0 errors**, MyPy **0 issues in 41 files**
- **C Engine (`ctest --test-dir dsa-engine/build --output-on-failure`):** **5 / 5 test suites passed**

---

## 5. Remaining Limitations

- **Curated Offline Tutor:** Stage 07 uses deterministic curated guidance; live Gemini API responses are intentionally not connected yet.
- **Frontend Simulation Model:** Topic 1 uses a pedagogical 64-byte deterministic frontend simulation rather than native C execution.
- **Local Progress Storage:** Progress persists in `localStorage` via Zustand `persist` rather than syncing to PostgreSQL (authentication is out of scope).
