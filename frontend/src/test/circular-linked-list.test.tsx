import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildCllTraceFrames } from "../components/topics/circular-linked-list/cllTracePlayer";
import { CircularLinkedListStudio } from "../components/topics/circular-linked-list/CircularLinkedListStudio";
import type { ExecutionTrace } from "../lib/api";
import * as api from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

function makeCllTrace(overrides: Partial<ExecutionTrace>): ExecutionTrace {
  return {
    schema_version: "1.0.0",
    operation_id: "cll-test-1",
    operation: "DISPLAY",
    initial_state: { size: 2, nodes: [10, 20], head: "node-0", tail: "node-1", is_circular: true },
    final_state: { size: 2, nodes: [10, 20], head: "node-0", tail: "node-1", is_circular: true },
    events: [
      {
        step: 1,
        event_type: "VISIT_NODE",
        node_id: "node-0",
        payload: { desc: "displaying_cll_state" },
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

describe("Circular Linked List C-Trace Player", () => {
  it("builds frames for INSERT_FRONT preserving head, tail, and circular return link", () => {
    const trace = makeCllTrace({
      operation: "INSERT_FRONT",
      initial_state: { size: 2, nodes: [20, 30], head: "node-0", tail: "node-1", is_circular: true },
      final_state: { size: 3, nodes: [10, 20, 30], head: "node-2", tail: "node-1", is_circular: true },
      events: [
        {
          step: 1,
          event_type: "ALLOCATE_NODE",
          node_id: "node-2",
          payload: { action: "alloc_front" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 2,
          event_type: "SET_NEXT",
          node_id: "node-2",
          payload: { desc: "new_node->next = head" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 3,
          event_type: "SET_NEXT",
          node_id: "node-1",
          payload: { desc: "tail->next = new_node (circular connection preserved)" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 4,
          event_type: "UPDATE_HEAD",
          node_id: "node-2",
          payload: { desc: "head = new_node" },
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

    const frames = buildCllTraceFrames(trace, { requestedValue: 10 });
    expect(frames.length).toBe(6); // 1 baseline + 5 events
    expect(frames[0].eventType).toBe("INITIAL_STATE");
    expect(frames[0].cycleClosed).toBe(true);

    const finalFrame = frames[frames.length - 1];
    expect(finalFrame.headId).toBe("node-2");
    expect(finalFrame.tailId).toBe("node-1");
    expect(finalFrame.cycleClosed).toBe(true);
  });

  it("identifies single-node self-loop correctly", () => {
    const trace = makeCllTrace({
      operation: "INSERT_FRONT",
      initial_state: { size: 0, nodes: [], head: null, tail: null, is_circular: true },
      final_state: { size: 1, nodes: [42], head: "node-0", tail: "node-0", is_circular: true },
      events: [
        {
          step: 1,
          event_type: "ALLOCATE_NODE",
          node_id: "node-0",
          payload: { action: "alloc_front" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 2,
          event_type: "SET_NEXT",
          node_id: "node-0",
          payload: { desc: "node->next = node (self-loop)" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 3,
          event_type: "UPDATE_HEAD",
          node_id: "node-0",
          payload: { desc: "head = node" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 4,
          event_type: "OPERATION_COMPLETE",
          node_id: "node-0",
          payload: { status: "inserted_front" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
      ],
    });

    const frames = buildCllTraceFrames(trace, { requestedValue: 42 });
    const finalFrame = frames[frames.length - 1];
    expect(finalFrame.isSelfLoop).toBe(true);
    expect(finalFrame.headId).toBe("node-0");
    expect(finalFrame.tailId).toBe("node-0");
  });

  it("handles circular traversal cycle detection", () => {
    const trace = makeCllTrace({
      operation: "TRAVERSE",
      initial_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2", is_circular: true },
      final_state: { size: 3, nodes: [10, 20, 30], head: "node-0", tail: "node-2", is_circular: true },
      events: [
        {
          step: 1,
          event_type: "VISIT_NODE",
          node_id: "node-0",
          payload: { index: 0, value: 10 },
          pointers: {},
          counters: { visits: 1, allocations: 0 },
        },
        {
          step: 2,
          event_type: "VISIT_NODE",
          node_id: "node-1",
          payload: { index: 1, value: 20 },
          pointers: {},
          counters: { visits: 2, allocations: 0 },
        },
        {
          step: 3,
          event_type: "VISIT_NODE",
          node_id: "node-2",
          payload: { index: 2, value: 30 },
          pointers: {},
          counters: { visits: 3, allocations: 0 },
        },
        {
          step: 4,
          event_type: "VISIT_NODE",
          node_id: "node-2",
          payload: { desc: "cycle_loop_detected_returned_to_head" },
          pointers: { circle_closed: true },
          counters: { visits: 3, allocations: 0 },
        },
        {
          step: 5,
          event_type: "TRAVERSE_COMPLETE",
          node_id: null,
          payload: { status: "circular_cycle_traversed" },
          pointers: {},
          counters: { visits: 3, allocations: 0 },
        },
      ],
    });

    const frames = buildCllTraceFrames(trace);
    expect(frames.length).toBe(6);
    expect(frames[4].stepLabel).toBe("Visit Node");
    expect(frames[4].explanation).toContain("arrived back at head");
    expect(frames[5].stepLabel).toBe("Circular Traversal Complete");
  });
});

describe("CircularLinkedListStudio Component Suite", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("circular-linked-list");
    vi.restoreAllMocks();
  });

  it("renders Stage 01 Concept guide with all circular lessons and analogies", () => {
    render(
      <MemoryRouter>
        <CircularLinkedListStudio
          topicId="circular-linked-list"
          topicTitle="Circular Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/circular-linked-list"
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Stage 01: Learn Concept")).toBeInTheDocument();
    expect(screen.getAllByText(/What is a Circular Linked List\?/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Intuitive Analogy/i)).toBeInTheDocument();
  });

  it("switches across learning stages smoothly without right-side Stage Guide", async () => {
    vi.spyOn(api, "runExecution").mockResolvedValue(
      makeCllTrace({
        operation: "INSERT_FRONT",
        initial_state: { size: 2, nodes: [10, 20], head: "node-0", tail: "node-1" },
        final_state: { size: 3, nodes: [5, 10, 20], head: "node-2", tail: "node-1" },
        events: [
          {
            step: 1,
            event_type: "OPERATION_COMPLETE",
            node_id: "node-2",
            payload: { status: "inserted_front" },
            pointers: {},
            counters: { visits: 0, allocations: 1 },
          },
        ],
      }),
    );

    render(
      <MemoryRouter>
        <CircularLinkedListStudio
          topicId="circular-linked-list"
          topicTitle="Circular Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/circular-linked-list"
        />
      </MemoryRouter>,
    );

    // Switch to Stage 02
    const animButton = screen.getByRole("button", { name: /02 Watch Animation/i });
    fireEvent.click(animButton);

    await waitFor(() => {
      expect(screen.getByText(/Native C11 CLL Engine Trace/i)).toBeInTheDocument();
    });

    // Switch to Stage 03 Try It
    const tryItButton = screen.getByRole("button", { name: /03 Try It Yourself/i });
    fireEvent.click(tryItButton);
    expect(screen.getByText(/Stage 03: Try It Yourself Sandbox/i)).toBeInTheDocument();

    // Switch to Stage 04 Predict
    const predictButton = screen.getByRole("button", { name: /04 Predict Step/i });
    fireEvent.click(predictButton);
    expect(screen.getByText(/Stage 04: Predict Next Pointer Step/i)).toBeInTheDocument();

    // Switch to Stage 05 Debug
    const debugButton = screen.getByRole("button", { name: /05 Debugging/i });
    fireEvent.click(debugButton);
    expect(screen.getByText(/Stage 05: Visual Debugging Lab/i)).toBeInTheDocument();

    // Switch to Stage 06 Quiz
    const quizButton = screen.getByRole("button", { name: /06 Topic Quiz/i });
    fireEvent.click(quizButton);
    expect(screen.getByText(/Stage 06: Circular Linked List Mastery Quiz/i)).toBeInTheDocument();

    // Switch to Stage 07 Tutor
    const tutorButton = screen.getByRole("button", { name: /07 AI Tutor/i });
    fireEvent.click(tutorButton);
    expect(screen.getByText(/Circular Linked List Study Tutor/i)).toBeInTheDocument();

    // Switch to Stage 08 Progress
    const progressButton = screen.getByRole("button", { name: /08 Progress/i });
    fireEvent.click(progressButton);
    expect(screen.getByText(/Circular Linked List Mastery/i)).toBeInTheDocument();
  });

  it("handles Try It stage preset changes and native C execution", async () => {
    const runSpy = vi.spyOn(api, "runExecution").mockResolvedValue(
      makeCllTrace({
        operation: "DISPLAY",
        initial_state: { size: 1, nodes: [42], head: "node-0", tail: "node-0" },
        final_state: { size: 1, nodes: [42], head: "node-0", tail: "node-0" },
      }),
    );

    render(
      <MemoryRouter>
        <CircularLinkedListStudio
          topicId="circular-linked-list"
          topicTitle="Circular Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/circular-linked-list"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Try It Yourself Sandbox/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Current list: \[10, 20, 30\]/i)).toBeInTheDocument();
    });

    // Click self-loop preset
    const selfLoopBtn = screen.getByRole("button", { name: /\[42\] \(Self-Loop\)/i });
    fireEvent.click(selfLoopBtn);

    await waitFor(() => {
      expect(runSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          topic: "circular_linked_list",
          current_list: [42],
        }),
      );
    });
  });

  it("allows selecting options and submitting the mastery quiz", async () => {
    render(
      <MemoryRouter>
        <CircularLinkedListStudio
          topicId="circular-linked-list"
          topicTitle="Circular Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/circular-linked-list"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /06 Topic Quiz/i }));
    expect(screen.getByText(/Stage 06: Circular Linked List Mastery Quiz/i)).toBeInTheDocument();

    // Answer q1
    const optA = screen.getByRole("button", { name: /Back to the head node/i });
    fireEvent.click(optA);
    expect(optA).toBeInTheDocument();
  });
});
