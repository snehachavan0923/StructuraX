import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueuesStudio } from "../components/topics/queues/QueuesStudio";
import { buildQueueTraceFrames } from "../components/topics/queues/queueTracePlayer";
import { QueueVisualizer } from "../components/topics/queues/QueueVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Queue Trace Player & Visualizer", () => {
  it("builds frames preserving wraparound and slots for Circular Queue Enqueue", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "queue-circular-ENQUEUE-3",
      operation: "ENQUEUE",
      initial_state: {
        size: 2,
        nodes: [30, 40],
        slots: [null, null, 30, 40],
        capacity: 4,
        front_index: 2,
        rear_index: 3,
        impl: "circular",
        is_empty: false,
        is_full: false,
      },
      final_state: {
        size: 3,
        nodes: [30, 40, 50],
        slots: [50, null, 30, 40],
        capacity: 4,
        front_index: 2,
        rear_index: 0,
        impl: "circular",
        is_empty: false,
        is_full: false,
      },
      events: [
        {
          step: 1,
          event_type: "UPDATE_REAR",
          node_id: null,
          payload: { rear: 0, wraparound: true },
          pointers: {},
          counters: { visits: 0, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "ALLOCATE_NODE",
          node_id: "slot-0",
          payload: { index: 0, value: 50 },
          pointers: {},
          counters: { visits: 0, allocations: 1, steps: 2 },
        },
        {
          step: 3,
          event_type: "OPERATION_COMPLETE",
          node_id: "slot-0",
          payload: { index: 0, value: 50 },
          pointers: {},
          counters: { visits: 0, allocations: 1, steps: 3 },
        },
      ],
      validation: { valid: true, message: "Circular enqueue wrapped rear to slot 0" },
      counters: { visits: 0, allocations: 1, steps: 3 },
    };

    const frames = buildQueueTraceFrames(trace);
    expect(frames.length).toBe(4);
    expect(frames[1].wraparound).toBe(true);
    expect(frames[1].activeLineId).toBe("update_rear");
    expect(frames[3].slots[0].value).toBe(50);
    expect(frames[3].slots[0].isRear).toBe(true);
    expect(frames[3].slots[2].isFront).toBe(true);

    render(<QueueVisualizer frame={frames[1]} />);
    expect(screen.getByText(/Modulo Wraparound Active/i)).toBeDefined();
  });
});

describe("QueuesStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("queues");
  });

  it("renders Concept stage with all 5 queue variants and switches to Try It", () => {
    render(
      <MemoryRouter>
        <QueuesStudio
          topicId="queues"
          topicTitle="Queues"
          categoryTitle="Queues"
          topicPath="/learn/queues"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Queue Concepts/i)).toBeDefined();
    expect(screen.getAllByText(/2\. Linked-List Queue/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/3\. Circular Queue/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/4\. Deque/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/5\. Priority Queue/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Interactive Queue Sandbox/i)).toBeDefined();
    expect(screen.getByRole("tab", { name: /Circular Queue/i })).toBeDefined();
    expect(screen.getByRole("tab", { name: /Priority Queue/i })).toBeDefined();
  });
});
