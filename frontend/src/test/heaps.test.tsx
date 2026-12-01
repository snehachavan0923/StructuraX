import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HeapsStudio } from "../components/topics/heaps/HeapsStudio";
import { buildHeapTraceFrames } from "../components/topics/heaps/heapTracePlayer";
import { HeapVisualizer } from "../components/topics/heaps/HeapVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Heap Trace Player & Dual Visualizer", () => {
  it("synchronizes tree and 0-indexed array representations across sift-up swaps", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "heap-max_heap-INSERT-4",
      operation: "INSERT",
      initial_state: {
        size: 3,
        capacity: 7,
        impl: "max_heap",
        is_empty: false,
        is_full: false,
        nodes: [50, 30, 40],
      },
      final_state: {
        size: 4,
        capacity: 7,
        impl: "max_heap",
        is_empty: false,
        is_full: false,
        nodes: [60, 50, 40, 30],
      },
      events: [
        {
          step: 1,
          event_type: "ALLOCATE_NODE",
          node_id: "idx-3",
          payload: { index: 3, value: 60 },
          pointers: {},
          counters: { visits: 0, allocations: 1, steps: 1 },
        },
        {
          step: 2,
          event_type: "COMPARE",
          node_id: "idx-3",
          payload: { parent_idx: 1, parent_val: 30, child_idx: 3, child_val: 60, phase: "heapify_up" },
          pointers: {},
          counters: { visits: 1, allocations: 1, steps: 2 },
        },
        {
          step: 3,
          event_type: "SWAP_NODES",
          node_id: "idx-1",
          payload: { from_idx: 3, to_idx: 1, direction: "up" },
          pointers: {},
          counters: { visits: 1, allocations: 1, steps: 3 },
        },
        {
          step: 4,
          event_type: "OPERATION_COMPLETE",
          node_id: "idx-0",
          payload: { index: 0, value: 60 },
          pointers: {},
          counters: { visits: 2, allocations: 1, steps: 4 },
        },
      ],
      validation: { valid: true, message: "Inserted 60 and sifted up (2 swaps) -> settled at index 0" },
      counters: { visits: 2, allocations: 1, steps: 4 },
    };

    const frames = buildHeapTraceFrames(trace);
    expect(frames.length).toBe(5);
    expect(frames[2].activeLineId).toBe("compare_up");
    expect(frames[3].activeLineId).toBe("swap_up");
    expect(frames[4].items).toEqual([60, 50, 40, 30]);

    render(<HeapVisualizer frame={frames[4]} />);
    expect(screen.getByTestId("heap-tree-node-0")).toBeDefined();
    expect(screen.getByTestId("heap-array-slot-0")).toBeDefined();
    expect(screen.getByTestId("heap-array-slot-3")).toBeDefined();
  });
});

describe("HeapsStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("min-max-heap");
  });

  it("renders Concept stage covering all 5 lessons and switches to Try It & AI Tutor", () => {
    render(
      <MemoryRouter>
        <HeapsStudio
          topicId="min-max-heap"
          topicTitle="Binary & Priority Heaps"
          categoryTitle="Heaps"
          topicPath="/learn/heaps"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Heap Concepts/i)).toBeDefined();
    expect(screen.getAllByText(/2\. Array & Tree Mapping/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/5\. Bottom-Up Build Heap, Heap Sort/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Interactive Heap Sandbox/i)).toBeDefined();
    expect(screen.getByRole("button", { name: "Min Heap" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Run Heap Sort" })).toBeDefined();
  });
});
