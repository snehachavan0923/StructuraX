import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueueBuilderStage } from "../components/topics/queue-builder/QueueBuilderStage";
import { QueueTryItWrapper } from "../components/topics/queue-builder/QueueTryItWrapper";
import { QueuesStudio } from "../components/topics/queues/QueuesStudio";
import {
  validateQueue,
  type QueueBuilderItem,
  type QueueOperationRecord,
} from "../components/topics/queue-builder/queueBuilderCore";
import { useProgressStore } from "../stores/progress-store";

function makeItem(
  seq: number,
  value: number,
  opts: Partial<QueueBuilderItem> = {},
): QueueBuilderItem {
  return {
    id: `queue-item-${seq}`,
    value,
    priority: 1,
    insertSeq: seq,
    slotIndex: seq - 1,
    address: `0x${(0x20 + (seq - 1) * 16).toString(16).toUpperCase()}`,
    nextId: null,
    ...opts,
  };
}

describe("queueBuilderCore validation", () => {
  it("rejects empty queues", () => {
    const emptyLinear = validateQueue({
      impl: "linear_array",
      capacity: 5,
      items: [],
      slots: [null, null, null, null, null],
      frontIndex: -1,
      rearIndex: -1,
      frontId: null,
      rearId: null,
      operations: [],
    });
    expect(emptyLinear.valid).toBe(false);
    expect(emptyLinear.issues[0]?.code).toBe("empty_queue");

    const emptyLinked = validateQueue({
      impl: "linked_list",
      capacity: 5,
      items: [],
      slots: [],
      frontIndex: -1,
      rearIndex: -1,
      frontId: null,
      rearId: null,
      operations: [],
    });
    expect(emptyLinked.valid).toBe(false);
    expect(emptyLinked.issues[0]?.code).toBe("empty_queue");
  });

  it("validates Circular Queue wraparound and flags modulo mismatch", () => {
    const a = makeItem(1, 20, { slotIndex: 3 });
    const b = makeItem(2, 30, { slotIndex: 0 });
    const ops: QueueOperationRecord[] = [
      { op: "enqueue", value: 10, impl: "circular", succeeded: true },
      { op: "enqueue", value: 15, impl: "circular", succeeded: true },
      { op: "enqueue", value: 18, impl: "circular", succeeded: true },
      { op: "dequeue", value: 10, impl: "circular", succeeded: true },
      { op: "dequeue", value: 15, impl: "circular", succeeded: true },
      { op: "dequeue", value: 18, impl: "circular", succeeded: true },
      { op: "enqueue", value: 20, impl: "circular", succeeded: true },
      { op: "enqueue", value: 30, impl: "circular", succeeded: true },
    ];
    // Reconstruct physical state after 3 enqueue/dequeue + 2 enqueue on cap=4: front=3, rear=0
    expect(
      validateQueue({
        impl: "circular",
        capacity: 4,
        items: [a, b],
        slots: [b, null, null, a],
        frontIndex: 3,
        rearIndex: 0,
        frontId: a.id,
        rearId: b.id,
        operations: ops,
      }).valid,
    ).toBe(true);

    const badWrap = validateQueue({
      impl: "circular",
      capacity: 4,
      items: [a, b],
      slots: [b, null, null, a],
      frontIndex: 3,
      rearIndex: 2,
      frontId: a.id,
      rearId: b.id,
      operations: ops,
    });
    expect(badWrap.valid).toBe(false);
    expect(badWrap.issues.some((i) => i.code === "circular_wrap_mismatch")).toBe(true);
  });

  it("validates Priority Queue sorting and FIFO tie-breaking", () => {
    const p1 = makeItem(2, 99, { priority: 1, slotIndex: 0 });
    const p3a = makeItem(1, 10, { priority: 3, slotIndex: 1 });
    const p3b = makeItem(3, 20, { priority: 3, slotIndex: 2 });
    const ops: QueueOperationRecord[] = [
      { op: "enqueue", value: 10, priority: 3, impl: "priority", succeeded: true },
      { op: "enqueue", value: 99, priority: 1, impl: "priority", succeeded: true },
      { op: "enqueue", value: 20, priority: 3, impl: "priority", succeeded: true },
    ];

    expect(
      validateQueue({
        impl: "priority",
        capacity: 5,
        items: [p1, p3a, p3b],
        slots: [p1, p3a, p3b, null, null],
        frontIndex: 0,
        rearIndex: 2,
        frontId: p1.id,
        rearId: p3b.id,
        operations: ops,
      }).valid,
    ).toBe(true);

    // Out-of-order priority: P3 before P1
    const wrongPrio = validateQueue({
      impl: "priority",
      capacity: 5,
      items: [p3a, p1],
      slots: [p3a, p1, null, null, null],
      frontIndex: 0,
      rearIndex: 1,
      frontId: p3a.id,
      rearId: p1.id,
      operations: ops.slice(0, 2),
    });
    expect(wrongPrio.valid).toBe(false);
    expect(wrongPrio.issues.some((i) => i.code === "priority_order_violation")).toBe(true);
  });

  it("detects broken pointers or cycles in Linked Queue", () => {
    const n2 = makeItem(2, 20, { slotIndex: -1, nextId: null });
    const n1 = makeItem(1, 10, { slotIndex: -1, nextId: n2.id });
    const ops: QueueOperationRecord[] = [
      { op: "enqueue", value: 10, impl: "linked_list", succeeded: true },
      { op: "enqueue", value: 20, impl: "linked_list", succeeded: true },
    ];

    expect(
      validateQueue({
        impl: "linked_list",
        capacity: 5,
        items: [n1, n2],
        slots: [],
        frontIndex: 0,
        rearIndex: 1,
        frontId: n1.id,
        rearId: n2.id,
        operations: ops,
      }).valid,
    ).toBe(true);

    const cyclic = validateQueue({
      impl: "linked_list",
      capacity: 5,
      items: [n1, { ...n2, nextId: n1.id }],
      slots: [],
      frontIndex: 0,
      rearIndex: 1,
      frontId: n1.id,
      rearId: n2.id,
      operations: ops,
    });
    expect(cyclic.valid).toBe(false);
    expect(cyclic.issues.some((i) => i.code === "broken_linked_queue")).toBe(true);
  });
});

describe("QueueBuilderStage UI — all 5 variants", () => {
  it("supports Linear Queue Enqueue, Dequeue, False Overflow, Peek Front/Rear, Check, Reset", () => {
    const onExecuted = vi.fn();
    const { container } = render(
      <QueueBuilderStage defaultImpl="linear_array" onOperationExecuted={onExecuted} />,
    );

    expect(container.querySelectorAll("[data-socket-node]")).toHaveLength(0);

    // Rejects Check on empty queue
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Queue is empty/i);

    // Underflow on empty Dequeue & empty Peek
    fireEvent.click(screen.getByRole("button", { name: "Dequeue" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Queue Underflow/i);
    fireEvent.click(screen.getByRole("button", { name: "Peek Front" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Empty Queue/i);

    // Set capacity to 4 and fill all 4 slots (10, 20, 30, 40)
    fireEvent.change(screen.getByLabelText("Queue capacity"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 10/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 20/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 30/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 40/i }));

    // Dequeue slot[0] -> vacated, then try Enqueue -> False Overflow!
    fireEvent.click(screen.getByRole("button", { name: "Dequeue" }));
    expect(screen.getByTestId("linear-queue-vessel")).toHaveTextContent("VACATED");
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 50/i }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/False Overflow/i);

    // Peek Front & Peek Rear
    fireEvent.click(screen.getByRole("button", { name: "Peek Front" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Peek Front: 20/i);
    fireEvent.click(screen.getByRole("button", { name: "Peek Rear" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Peek Rear: 40/i);

    // Check validates active Linear Queue
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("FRONT → [20, 30, 40] → REAR");
    expect(onExecuted).toHaveBeenCalledWith("Build LIN Queue");

    // Reset clears back to empty
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByTestId("linear-queue-vessel")).toHaveTextContent("front = -1 | rear = -1");
  });

  it("supports Circular Queue modulo wraparound in ring view", () => {
    render(<QueueBuilderStage defaultImpl="circular" />);
    expect(screen.getByTestId("circular-queue-ring")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Queue capacity"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 10/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 20/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 30/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 40/i }));

    // Full check
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 50/i }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Circular Queue Overflow/i);

    // Dequeue slot 0, then Enqueue 50 wraps rear to slot 0!
    fireEvent.click(screen.getByRole("button", { name: "Dequeue" }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 50/i }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Wrapped rear around/i);

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("FRONT → [20, 30, 40, 50] → REAR");
  });

  it("supports Priority Queue sorted insertion and FIFO tie-breaking", () => {
    render(<QueueBuilderStage defaultImpl="priority" />);
    const valInput = screen.getByLabelText("Custom queue value");
    const prioInput = screen.getByLabelText("Element priority");

    fireEvent.change(valInput, { target: { value: "10" } });
    fireEvent.change(prioInput, { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 10 \(P4\)/i }));

    fireEvent.change(valInput, { target: { value: "99" } });
    fireEvent.change(prioInput, { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 99 \(P1\)/i }));

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("99(P1) → 10(P4)");
    expect(screen.getByTestId("priority-queue-vessel")).toHaveTextContent("NEXT / FRONT");

    fireEvent.click(screen.getByRole("button", { name: "Dequeue" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Dequeued highest-priority 99 \(P1\)/i);
  });

  it("supports Linked Queue horizontal nodes without pointer sockets", () => {
    const { container } = render(<QueueBuilderStage defaultImpl="linked_list" />);
    expect(screen.getByTestId("linked-queue-vessel")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-socket-node]")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /Enqueue 10/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 20/i }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("front → 10 → 20 → NULL");

    fireEvent.click(screen.getByRole("button", { name: "Dequeue" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Advanced front to 20/i);
  });

  it("supports Deque Insert Front, Insert Rear, Delete Front, Delete Rear, and restrictions", () => {
    render(<QueueBuilderStage defaultImpl="deque" />);
    expect(screen.getByTestId("deque-vessel")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Insert Rear" }));
    fireEvent.change(screen.getByLabelText("Custom queue value"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Insert Front" }));

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("FRONT → [5, 10] → REAR");

    fireEvent.click(screen.getByRole("button", { name: "Delete Rear" }));
    expect(screen.getByTestId("queue-builder-feedback")).toHaveTextContent(/Deleted 10 from REAR/i);

    // Input-restricted disables Insert Front; Output-restricted disables Delete Rear
    fireEvent.click(screen.getByRole("button", { name: /Input-Restricted/i }));
    expect(screen.getByRole("button", { name: "Insert Front" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Output-Restricted/i }));
    expect(screen.getByRole("button", { name: "Delete Rear" })).toBeDisabled();
  });
});

describe("QueueTryItWrapper & QueuesStudio integration", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("queues");
  });

  it("defaults to C Engine Sandbox and switches to Queue Build It Yourself inside Stage 03", () => {
    render(
      <QueueTryItWrapper onOperationExecuted={vi.fn()}>
        <div>QUEUE_SANDBOX_CONTENT</div>
      </QueueTryItWrapper>,
    );

    expect(screen.getByText("QUEUE_SANDBOX_CONTENT")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.queryByText("QUEUE_SANDBOX_CONTENT")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.getByTestId("linear-queue-vessel")).toBeInTheDocument();
  });

  it("integrates cleanly inside QueuesStudio -> Try It Yourself", () => {
    render(
      <MemoryRouter>
        <QueuesStudio
          topicId="queues"
          topicTitle="Queues"
          categoryTitle="Queues"
          topicPath="/learn/queues"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Try It Yourself/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    fireEvent.click(screen.getByRole("button", { name: /Enqueue 10/i }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("FRONT → [10] → REAR");
  });
});
