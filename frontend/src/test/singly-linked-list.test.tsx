import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSllTraceFrames } from "../components/topics/singly-linked-list/sllTracePlayer";
import { SinglyLinkedListStudio } from "../components/topics/singly-linked-list/SinglyLinkedListStudio";
import type { ExecutionTrace } from "../lib/api";
import * as api from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

function makeTrace(overrides: Partial<ExecutionTrace>): ExecutionTrace {
  return {
    schema_version: "1.0.0",
    operation_id: "sll-test-1",
    operation: "DISPLAY",
    initial_state: { size: 2, nodes: [10, 20], head: "node-0" },
    final_state: { size: 2, nodes: [10, 20], head: "node-0" },
    events: [
      {
        step: 1,
        event_type: "VISIT_NODE",
        node_id: "node-0",
        payload: { desc: "displaying_current_state" },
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

describe("Singly Linked List C-Trace Player", () => {
  it("builds frames for INSERT_FRONT preserving head and new node pointer wiring", () => {
    const trace = makeTrace({
      operation: "INSERT_FRONT",
      initial_state: { size: 2, nodes: [10, 20], head: "node-0" },
      final_state: { size: 3, nodes: [5, 10, 20], head: "node-0" },
      events: [
        {
          step: 1,
          event_type: "ALLOCATE_NODE",
          node_id: "node-2",
          payload: { value: 5, address: "0x30" },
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
          event_type: "UPDATE_HEAD",
          node_id: "node-2",
          payload: { desc: "head = new_node" },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
        {
          step: 4,
          event_type: "OPERATION_COMPLETE",
          node_id: "node-2",
          payload: { inserted_value: 5 },
          pointers: {},
          counters: { visits: 0, allocations: 1 },
        },
      ],
    });

    const frames = buildSllTraceFrames(trace, { requestedValue: 5 });
    expect(frames).toHaveLength(5);
    expect(frames[0].nodes.map((n) => n.value)).toEqual([10, 20]);
    expect(frames[1].nodes.find((n) => n.id === "node-2")?.role).toBe("new");
    expect(frames[2].nodes.find((n) => n.id === "node-2")?.nextId).toBe("node-0");
    expect(frames[3].headId).toBe("node-2");
    expect(frames[4].nodes.map((n) => n.value)).toEqual([5, 10, 20]);
    expect(frames[4].nodes[2].nextId).toBeNull();
  });

  it("handles REVERSE_ITERATIVE arrow flips and final reversed head", () => {
    const trace = makeTrace({
      operation: "REVERSE_ITERATIVE",
      initial_state: { size: 3, nodes: [10, 20, 30], head: "node-0" },
      final_state: { size: 3, nodes: [30, 20, 10], head: "node-0" },
      events: [
        { step: 1, event_type: "UPDATE_POINTER", node_id: "node-0", payload: { curr: "node-0", next: "node-1", prev: null }, pointers: {}, counters: {} },
        { step: 2, event_type: "SET_NEXT", node_id: "node-0", payload: { target: null }, pointers: {}, counters: {} },
        { step: 3, event_type: "UPDATE_POINTER", node_id: "node-1", payload: { curr: "node-1", next: "node-2", prev: "node-0" }, pointers: {}, counters: {} },
        { step: 4, event_type: "SET_NEXT", node_id: "node-1", payload: { target: "node-0" }, pointers: {}, counters: {} },
        { step: 5, event_type: "UPDATE_POINTER", node_id: "node-2", payload: { curr: "node-2", next: null, prev: "node-1" }, pointers: {}, counters: {} },
        { step: 6, event_type: "SET_NEXT", node_id: "node-2", payload: { target: "node-1" }, pointers: {}, counters: {} },
        { step: 7, event_type: "UPDATE_HEAD", node_id: "node-2", payload: { desc: "head = prev" }, pointers: {}, counters: {} },
        { step: 8, event_type: "OPERATION_COMPLETE", node_id: "node-2", payload: { status: "reversed_iterative" }, pointers: {}, counters: {} },
      ],
    });

    const frames = buildSllTraceFrames(trace);
    const finalFrame = frames[frames.length - 1];
    expect(finalFrame.headId).toBe("node-2");
    expect(finalFrame.nodes.map((n) => n.value)).toEqual([30, 20, 10]);
    expect(finalFrame.nodes[2].nextId).toBeNull();
  });

  it("handles SEARCH not-found and OPERATION_ERROR cleanly", () => {
    const missTrace = makeTrace({
      operation: "SEARCH",
      initial_state: { size: 2, nodes: [10, 20], head: "node-0" },
      final_state: { size: 2, nodes: [10, 20], head: "node-0" },
      events: [
        { step: 1, event_type: "COMPARE", node_id: "node-0", payload: { index: 0, node_value: 10, target: 99 }, pointers: {}, counters: {} },
        { step: 2, event_type: "COMPARE", node_id: "node-1", payload: { index: 1, node_value: 20, target: 99 }, pointers: {}, counters: {} },
        { step: 3, event_type: "OPERATION_COMPLETE", node_id: null, payload: { found: false, searched_value: 99 }, pointers: {}, counters: {} },
      ],
      validation: { valid: true, message: "Value 99 not found in linked list" },
    });

    const missFrames = buildSllTraceFrames(missTrace, { requestedValue: 99 });
    expect(missFrames[missFrames.length - 1].explanation).toMatch(/99 is not in the list/i);

    const errTrace = makeTrace({
      operation: "INSERT_AT",
      events: [
        { step: 1, event_type: "OPERATION_ERROR", node_id: null, payload: { error: "out_of_bounds" }, pointers: {}, counters: {} },
      ],
      validation: { valid: false, message: "Invalid position 5 for list of size 2" },
    });

    const errFrames = buildSllTraceFrames(errTrace);
    expect(errFrames[1].isError).toBe(true);
    expect(errFrames[1].explanation).toMatch(/Invalid position 5/i);
  });
});

describe("SinglyLinkedListStudio 8-Stage Workspace", () => {
  beforeEach(() => {
    localStorage.clear();
    useProgressStore.getState().resetTopicProgress("singly-linked-list");
    vi.restoreAllMocks();
  });

  it("renders full-width without Stage Guide and separates visited vs completed stages", async () => {
    vi.spyOn(api, "runExecution").mockResolvedValue(makeTrace({}));

    render(
      <MemoryRouter>
        <SinglyLinkedListStudio
          topicId="singly-linked-list"
          topicTitle="Singly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/singly-linked-list"
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Singly Linked List Concepts")).toBeInTheDocument();
    expect(screen.queryByLabelText("Supporting stage information")).not.toBeInTheDocument();
    expect(screen.queryByText(/C Code/i)).not.toBeInTheDocument();

    // Merely opening Concept stage does NOT mark it mastered
    expect(useProgressStore.getState().topicDetails["singly-linked-list"]?.stagesVisited).toContain("concept");
    expect(useProgressStore.getState().completedStages["singly-linked-list"] ?? []).not.toContain("concept");

    // Stage 03 Try It Yourself -> calls C engine via runExecution
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    await waitFor(() => expect(api.runExecution).toHaveBeenCalled());
    expect(screen.getByText(/Native C11 Engine/i)).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Stage 05 Debugging -> repair Broken Next Pointer
    fireEvent.click(screen.getByRole("button", { name: /05 Debugging/i }));
    fireEvent.click(screen.getByRole("tab", { name: "Broken Next Pointer" }));
    fireEvent.click(screen.getByRole("button", { name: /Connect node20->next = node30/i }));
    expect(screen.getByText(/20->next points to 30 again/i)).toBeInTheDocument();

    // Stage 08 Progress -> separated cards
    fireEvent.click(screen.getByRole("button", { name: /08 Progress/i }));
    expect(screen.getByText("Stages Visited")).toBeInTheDocument();
    expect(screen.getByText("Activities Completed")).toBeInTheDocument();
  });

  it("handles C engine errors gracefully without fabricating native results", async () => {
    vi.spyOn(api, "runExecution").mockRejectedValue(new Error("Network down"));

    render(
      <MemoryRouter>
        <SinglyLinkedListStudio
          topicId="singly-linked-list"
          topicTitle="Singly Linked List"
          categoryTitle="Linked Lists"
          topicPath="/learn/singly-linked-list"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /02 Watch Animation/i }));
    await waitFor(() =>
      expect(screen.getByText("Could Not Load Trace from Native C Engine")).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: /Retry C Engine Call/i })).toBeInTheDocument();
  });
});
