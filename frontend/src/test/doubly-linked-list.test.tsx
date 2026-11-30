import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDllTraceFrames } from "../components/topics/doubly-linked-list/dllTracePlayer";
import { DoublyLinkedListStudio } from "../components/topics/doubly-linked-list/DoublyLinkedListStudio";
import type { ExecutionTrace } from "../lib/api";
import * as api from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

function makeDllTrace(overrides: Partial<ExecutionTrace>): ExecutionTrace {
  return {
    schema_version: "1.0.0",
    operation_id: "dll-test-1",
    operation: "DISPLAY",
    initial_state: { size: 2, nodes: [10, 20], head: "node-0", tail: "node-1" },
    final_state: { size: 2, nodes: [10, 20], head: "node-0", tail: "node-1" },
    events: [
      {
        step: 1,
        event_type: "VISIT_NODE",
        node_id: "node-0",
        payload: { desc: "displaying_dll_state" },
        pointers: {},
        counters: { visits: 1, allocations: 0 },
      },
      {
        step: 2,
        event_type: "OPERATION_COMPLETE",
        node_id: null,
        payload: { status: "displayed" },
        pointers: {},
        counters: { visits: 1, allocations: 0 },
      },
    ],
    validation: { valid: true, message: "Operation completed successfully" },
    counters: { visits: 1, allocations: 0, steps: 2 },
    ...overrides,
  };
}

describe("Doubly Linked List C-Trace Player", () => {
  it("builds frames for INSERT_FRONT preserving head, prev, next, and tail pointers", () => {
    const trace = makeDllTrace({
      operation: "INSERT_FRONT",
      initial_state: { size: 2, nodes: [20, 30], head: "node-0", tail: "node-1" },
      final_state: { size: 3, nodes: [10, 20, 30], head: "node-2", tail: "node-1" },
      events: [
        {
          step: 1,
          event_type: "ALLOCATE_NODE",
          node_id: "node-2",
          payload: { value: 10, address: "0x20" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 2,
          event_type: "SET_NEXT",
          node_id: "node-2",
          payload: { desc: "node->next = head" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 3,
          event_type: "SET_PREVIOUS",
          node_id: "node-0",
          payload: { desc: "head->prev = node" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 4,
          event_type: "UPDATE_HEAD",
          node_id: "node-2",
          payload: { desc: "head = node" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 5,
          event_type: "OPERATION_COMPLETE",
          node_id: "node-2",
          payload: { status: "inserted_front" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
      ],
    });

    const frames = buildDllTraceFrames(trace, { requestedValue: 10 });
    expect(frames).toHaveLength(6);
    expect(frames[0].nodes.map((n) => n.value)).toEqual([20, 30]);
    expect(frames[1].nodes.find((n) => n.id === "node-2")?.role).toBe("new");
    expect(frames[2].nodes.find((n) => n.id === "node-2")?.nextId).toBe("node-0");
    expect(frames[3].nodes.find((n) => n.id === "node-0")?.prevId).toBe("node-2");
    expect(frames[4].headId).toBe("node-2");
    expect(frames[5].nodes.map((n) => n.value)).toEqual([10, 20, 30]);
    expect(frames[5].nodes[0].prevId).toBeNull();
    expect(frames[5].nodes[2].nextId).toBeNull();
  });

  it("builds frames for TRAVERSE_BACKWARD starting at tail and moving via prev pointers", () => {
    const trace = makeDllTrace({
      operation: "TRAVERSE_BACKWARD",
      initial_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2" },
      final_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2" },
      events: [
        {
          step: 1,
          event_type: "VISIT_NODE",
          node_id: "node-2",
          payload: { index: 2, value: 30, direction: "backward" },
          pointers: { dir: "backward" },
          counters: { visits: 1, allocations: 0 },
        },
        {
          step: 2,
          event_type: "VISIT_NODE",
          node_id: "node-1",
          payload: { index: 1, value: 20, direction: "backward" },
          pointers: { dir: "backward" },
          counters: { visits: 2, allocations: 0 },
        },
        {
          step: 3,
          event_type: "VISIT_NODE",
          node_id: "node-0",
          payload: { index: 0, value: 10, direction: "backward" },
          pointers: { dir: "backward" },
          counters: { visits: 3, allocations: 0 },
        },
        {
          step: 4,
          event_type: "TRAVERSE_COMPLETE",
          node_id: null,
          payload: { direction: "backward" },
          pointers: {},
          counters: { visits: 3, allocations: 0 },
        },
        {
          step: 5,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: { status: "backward_traversal_done" },
          pointers: {},
          counters: { visits: 3, allocations: 0 },
        },
      ],
    });

    const frames = buildDllTraceFrames(trace);
    expect(frames).toHaveLength(6);
    expect(frames[1].traversalDirection).toBe("backward");
    expect(frames[1].pointers.curr).toBe("node-2");
    expect(frames[4].stepLabel).toBe("Traversal Complete");
    expect(frames[4].explanation).toContain("Backward traversal finished");
  });

  it("handles REVERSE swapping both prev and next pointers and flipping head and tail", () => {
    const trace = makeDllTrace({
      operation: "REVERSE",
      initial_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2" },
      final_state: { size: 3, nodes: [30, 20, 10], head: "node-2", tail: "node-0" },
      events: [
        {
          step: 1,
          event_type: "UPDATE_POINTER",
          node_id: "node-0",
          payload: { desc: "swapped prev and next" },
          pointers: {},
          counters: {},
        },
        {
          step: 2,
          event_type: "UPDATE_POINTER",
          node_id: "node-1",
          payload: { desc: "swapped prev and next" },
          pointers: {},
          counters: {},
        },
        {
          step: 3,
          event_type: "UPDATE_POINTER",
          node_id: "node-2",
          payload: { desc: "swapped prev and next" },
          pointers: {},
          counters: {},
        },
        {
          step: 4,
          event_type: "UPDATE_HEAD",
          node_id: "node-2",
          payload: { desc: "head updated to old tail" },
          pointers: {},
          counters: {},
        },
        {
          step: 5,
          event_type: "OPERATION_COMPLETE",
          node_id: "node-2",
          payload: { status: "reversed_doubly_linked_list" },
          pointers: {},
          counters: {},
        },
      ],
    });

    const frames = buildDllTraceFrames(trace);
    expect(frames).toHaveLength(6);
    expect(frames[5].headId).toBe("node-2");
    expect(frames[5].tailId).toBe("node-0");
    expect(frames[5].nodes.map((n) => n.value)).toEqual([30, 20, 10]);
    expect(frames[5].nodes.map((n) => n.id)).toEqual(["node-2", "node-1", "node-0"]);
  });
});

describe("DoublyLinkedListStudio Integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useProgressStore.getState().resetTopicProgress("doubly-linked-list");
  });

  it("renders Stage 01 Learn Concept with 7 lessons and allows advancing", async () => {
    vi.spyOn(api, "runExecution").mockResolvedValue(makeDllTrace({}));

    render(
      <MemoryRouter>
        <DoublyLinkedListStudio
          topicId="doubly-linked-list"
          topicTitle="Doubly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/doubly-linked-list"
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: /Doubly Linked List Concept Guide/i })).toBeInTheDocument();
    expect(screen.getByText("1. What is a Doubly Linked List?")).toBeInTheDocument();

    // Click Lesson 2 tab
    const lesson2Tab = screen.getByRole("tab", { name: /02/i });
    fireEvent.click(lesson2Tab);

    expect(screen.getByRole("heading", { name: /Node Anatomy: \[prev \| data \| next\]/i })).toBeInTheDocument();

    // Verify progress tracking recorded concept
    const state = useProgressStore.getState();
    expect(state.topicDetails["doubly-linked-list"]?.conceptsStudied).toContain("concept-node-anatomy");
  });

  it("switches to Try It Yourself, executes an operation via C engine, and updates progress", async () => {
    const mockRun = vi.spyOn(api, "runExecution").mockResolvedValue(
      makeDllTrace({
        operation: "INSERT_FRONT",
        initial_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2" },
        final_state: { size: 4, nodes: [5, 10, 20, 30], head: "node-3", tail: "node-2" },
        events: [
          {
            step: 1,
            event_type: "ALLOCATE_NODE",
            node_id: "node-3",
            payload: { value: 5, address: "0x40" },
            pointers: {},
            counters: {},
          },
          {
            step: 2,
            event_type: "OPERATION_COMPLETE",
            node_id: "node-3",
            payload: { status: "inserted_front" },
            pointers: {},
            counters: {},
          },
        ],
      }),
    );

    render(
      <MemoryRouter>
        <DoublyLinkedListStudio
          topicId="doubly-linked-list"
          topicTitle="Doubly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/doubly-linked-list"
        />
      </MemoryRouter>,
    );

    // Switch to Try It stage tab
    const tryItTab = screen.getByRole("button", { name: /Try It/i });
    fireEvent.click(tryItTab);

    expect(await screen.findByText(/Interactive Doubly Linked List Workspace/i)).toBeInTheDocument();

    // Execute Insert Front
    const insertFrontBtn = screen.getByRole("button", { name: /Insert Front/i });
    fireEvent.click(insertFrontBtn);

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledWith(
        expect.objectContaining({
          topic: "doubly_linked_list",
          operation: 1, // INSERT_FRONT
        }),
      );
    });

    const state = useProgressStore.getState();
    expect(state.topicDetails["doubly-linked-list"]?.tryItOperations).toContain("Insert Front");
  });

  it("exposes target-based and structural native DLL operations", async () => {
    const mockRun = vi.spyOn(api, "runExecution").mockResolvedValue(makeDllTrace({}));

    render(
      <MemoryRouter>
        <DoublyLinkedListStudio
          topicId="doubly-linked-list"
          topicTitle="Doubly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/doubly-linked-list"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Try It/i }));
    expect(await screen.findByText(/Interactive Doubly Linked List Workspace/i)).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /Create Empty/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Insert Before 20/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Insert After 20/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Delete Value 20/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Display List/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Merge Second List/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Insert Before 20/i }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledWith(
        expect.objectContaining({
          topic: "doubly_linked_list",
          operation: 4,
          target_value: 20,
        }),
      );
    });
  });

  it("submits the topic quiz and records score deterministically", async () => {
    render(
      <MemoryRouter>
        <DoublyLinkedListStudio
          topicId="doubly-linked-list"
          topicTitle="Doubly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/doubly-linked-list"
        />
      </MemoryRouter>,
    );

    // Switch to Quiz tab
    const quizTab = screen.getByRole("button", { name: /Quiz/i });
    fireEvent.click(quizTab);

    expect(screen.getByRole("heading", { name: /Doubly Linked List Topic Quiz/i })).toBeInTheDocument();

    // Answer questions
    const optQ1 = screen.getByText(/Data value, previous pointer \(prev\), and next pointer \(next\)/i);
    fireEvent.click(optQ1);

    const optQ2 = screen.getByText(/O\(1\), because `curr->prev` gives instant access to the predecessor/i);
    fireEvent.click(optQ2);

    const optQ3 = screen.getByText(/Starts at `tail` and terminates when `curr->prev` reaches NULL/i);
    fireEvent.click(optQ3);

    const optQ4 = screen.getByText(/For each node, swap its `prev` and `next` pointers, then swap `head` and `tail`/i);
    fireEvent.click(optQ4);

    const optQ5 = screen.getByText(/DLL stores two 8-byte pointers \(16 bytes\) per node vs one 8-byte pointer \(8 bytes\) in SLL/i);
    fireEvent.click(optQ5);

    const optQ6 = screen.getByText(/Both are NULL/i);
    fireEvent.click(optQ6);

    // Submit quiz
    const submitBtn = screen.getByRole("button", { name: /Submit Quiz Answers/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Score: 6 \/ 6 \(100%\)/i)).toBeInTheDocument();

    const state = useProgressStore.getState();
    expect(state.topicDetails["doubly-linked-list"]?.quizScore).toBe(6);
    expect(state.completedStages["doubly-linked-list"]).toContain("quiz");
  });
});
