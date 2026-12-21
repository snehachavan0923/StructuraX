export type QueueImplKind =
  | "linear_array"
  | "circular"
  | "priority"
  | "linked_list"
  | "deque";

export type DequeRestriction = "full" | "input_restricted" | "output_restricted";

export interface QueueBuilderItem {
  id: string;
  value: number;
  priority: number;
  /** Monotonic insertion sequence number used to verify FIFO / tie-breaking order. */
  insertSeq: number;
  /** Array slot index for array-backed variants, or -1 for linked_list. */
  slotIndex: number;
  /** Memory-style address shown in Linked Queue mode. */
  address: string;
  /** Next node id toward REAR in Linked Queue mode (null at REAR). */
  nextId: string | null;
}

export interface QueueOperationRecord {
  op: "enqueue" | "dequeue" | "insert_front" | "delete_rear" | "peek_front" | "peek_rear";
  value: number | null;
  priority?: number;
  impl: QueueImplKind;
  dequeMode?: DequeRestriction;
  succeeded: boolean;
}

export interface QueueBuildIssue {
  code:
    | "empty_queue"
    | "overflow"
    | "invalid_pointers"
    | "circular_wrap_mismatch"
    | "priority_order_violation"
    | "broken_linked_queue"
    | "order_mismatch";
  message: string;
}

export interface QueueValidationResult {
  valid: boolean;
  issues: QueueBuildIssue[];
}

export const ALL_QUEUE_IMPLS: QueueImplKind[] = [
  "linear_array",
  "circular",
  "priority",
  "linked_list",
  "deque",
];

export const QUEUE_CAPACITY_OPTIONS = [4, 5, 6, 8] as const;
export const DEFAULT_QUEUE_CAPACITY = 5;

export function queueImplLabel(impl: QueueImplKind): string {
  switch (impl) {
    case "linear_array":
      return "Linear Queue";
    case "circular":
      return "Circular Queue";
    case "priority":
      return "Priority Queue";
    case "linked_list":
      return "Linked Queue";
    case "deque":
      return "Deque";
  }
}

export function queueImplShort(impl: QueueImplKind): string {
  switch (impl) {
    case "linear_array":
      return "LIN";
    case "circular":
      return "CIR";
    case "priority":
      return "PRIO";
    case "linked_list":
      return "LL";
    case "deque":
      return "DEQ";
  }
}

export interface ReplayQueueResult {
  values: number[];
  priorities: number[];
  frontIndex: number;
  rearIndex: number;
  slotValues: (number | null)[];
}

/**
 * Independently replays valid operations to compute the expected Queue state
 * (values, priorities, physical slot occupancy, FRONT, and REAR).
 */
export function replayQueueOperations(
  operations: QueueOperationRecord[],
  impl: QueueImplKind,
  capacity: number,
): ReplayQueueResult {
  const slots: (number | null)[] = Array.from({ length: capacity }, () => null);
  const items: { value: number; priority: number }[] = [];
  let front = -1;
  let rear = -1;

  for (const rec of operations) {
    if (!rec.succeeded) continue;

    if (impl === "linear_array") {
      if (rec.op === "enqueue" && rec.value !== null) {
        if (rear >= capacity - 1 && items.length > 0) continue;
        if (front === -1) {
          front = 0;
          rear = 0;
        } else {
          rear += 1;
        }
        slots[rear] = rec.value;
        items.push({ value: rec.value, priority: 1 });
      } else if (rec.op === "dequeue" && items.length > 0) {
        slots[front] = null;
        items.shift();
        if (front === rear) {
          front = -1;
          rear = -1;
        } else {
          front += 1;
        }
      }
    } else if (impl === "circular" || impl === "deque") {
      if (rec.op === "enqueue" && rec.value !== null) {
        if (items.length >= capacity) continue;
        if (front === -1) {
          front = 0;
          rear = 0;
        } else {
          rear = (rear + 1) % capacity;
        }
        slots[rear] = rec.value;
        items.push({ value: rec.value, priority: 1 });
      } else if (rec.op === "insert_front" && impl === "deque" && rec.value !== null) {
        if (items.length >= capacity) continue;
        if (front === -1) {
          front = 0;
          rear = 0;
        } else {
          front = (front - 1 + capacity) % capacity;
        }
        slots[front] = rec.value;
        items.unshift({ value: rec.value, priority: 1 });
      } else if (rec.op === "dequeue" && items.length > 0) {
        slots[front] = null;
        items.shift();
        if (items.length === 0) {
          front = -1;
          rear = -1;
        } else {
          front = (front + 1) % capacity;
        }
      } else if (rec.op === "delete_rear" && impl === "deque" && items.length > 0) {
        slots[rear] = null;
        items.pop();
        if (items.length === 0) {
          front = -1;
          rear = -1;
        } else {
          rear = (rear - 1 + capacity) % capacity;
        }
      }
    } else if (impl === "priority") {
      if (rec.op === "enqueue" && rec.value !== null) {
        if (items.length >= capacity) continue;
        const prio = rec.priority ?? 1;
        let insertAt = items.length;
        for (let i = 0; i < items.length; i += 1) {
          if (prio < items[i].priority) {
            insertAt = i;
            break;
          }
        }
        items.splice(insertAt, 0, { value: rec.value, priority: prio });
      } else if (rec.op === "dequeue" && items.length > 0) {
        items.shift();
      }
      for (let i = 0; i < capacity; i += 1) {
        slots[i] = i < items.length ? items[i].value : null;
      }
      front = items.length > 0 ? 0 : -1;
      rear = items.length > 0 ? items.length - 1 : -1;
    } else if (impl === "linked_list") {
      if (rec.op === "enqueue" && rec.value !== null) {
        items.push({ value: rec.value, priority: 1 });
      } else if (rec.op === "dequeue" && items.length > 0) {
        items.shift();
      }
      front = items.length > 0 ? 0 : -1;
      rear = items.length > 0 ? items.length - 1 : -1;
    }
  }

  return {
    values: items.map((item) => item.value),
    priorities: items.map((item) => item.priority),
    frontIndex: front,
    rearIndex: rear,
    slotValues: slots,
  };
}

export interface ValidateQueueArgs {
  impl: QueueImplKind;
  capacity: number;
  items: QueueBuilderItem[];
  slots: (QueueBuilderItem | null)[];
  frontIndex: number;
  rearIndex: number;
  frontId: string | null;
  rearId: string | null;
  operations: QueueOperationRecord[];
}

/**
 * Validates the constructed Queue invariants based on the selected Queue variant:
 * - Non-empty check so FRONT/REAR and ordering invariants are observable.
 * - Fixed capacity bounds (except Linked Queue).
 * - Variant-specific FRONT/REAR indexing, circular modulo buffer mapping,
 *   priority ordering (lower # = higher priority with FIFO tie-breaking),
 *   linked next pointers without cycles/orphans, and independent replay parity.
 */
export function validateQueue({
  impl,
  capacity,
  items,
  slots,
  frontIndex,
  rearIndex,
  frontId,
  rearId,
  operations,
}: ValidateQueueArgs): QueueValidationResult {
  const issues: QueueBuildIssue[] = [];

  if (items.length === 0) {
    issues.push({
      code: "empty_queue",
      message:
        impl === "linked_list"
          ? "Queue is empty (front → NULL, rear → NULL). Enqueue at least one node before checking."
          : "Queue is empty (front = -1, rear = -1). Enqueue at least one element before checking.",
    });
    return { valid: false, issues };
  }

  if (impl !== "linked_list" && items.length > capacity) {
    issues.push({
      code: "overflow",
      message: `Queue Overflow: ${items.length} elements exceed the capacity of ${capacity}.`,
    });
  }

  if (impl === "linear_array") {
    if (
      frontIndex < 0 ||
      rearIndex < frontIndex ||
      rearIndex >= capacity ||
      rearIndex - frontIndex + 1 !== items.length
    ) {
      issues.push({
        code: "invalid_pointers",
        message: `FRONT (${frontIndex}) and REAR (${rearIndex}) do not span the ${items.length} active item(s).`,
      });
    } else {
      for (let i = 0; i < items.length; i += 1) {
        const expectedSlot = frontIndex + i;
        const occupant = slots[expectedSlot];
        if (!occupant || occupant.id !== items[i].id) {
          issues.push({
            code: "invalid_pointers",
            message: `Linear slot[${expectedSlot}] does not hold expected item ${items[i].value}.`,
          });
          break;
        }
      }
      for (let s = 0; s < capacity; s += 1) {
        const inside = s >= frontIndex && s <= rearIndex;
        if (!inside && slots[s] !== null) {
          issues.push({
            code: "invalid_pointers",
            message: `Slot[${s}] outside [FRONT..REAR] still contains stale data.`,
          });
          break;
        }
      }
    }
  } else if (impl === "circular" || impl === "deque") {
    if (
      frontIndex < 0 ||
      frontIndex >= capacity ||
      rearIndex < 0 ||
      rearIndex >= capacity
    ) {
      issues.push({
        code: "invalid_pointers",
        message: `FRONT (${frontIndex}) or REAR (${rearIndex}) index is out of circular bounds [0..${capacity - 1}].`,
      });
    } else {
      const expectedRear = (frontIndex + items.length - 1) % capacity;
      if (rearIndex !== expectedRear) {
        issues.push({
          code: "circular_wrap_mismatch",
          message: `Modulo wraparound error: with FRONT = ${frontIndex} and size = ${items.length}, REAR must be (${frontIndex} + ${items.length - 1}) % ${capacity} = ${expectedRear} (got ${rearIndex}).`,
        });
      }

      const activeSlotSet = new Set<number>();
      for (let i = 0; i < items.length; i += 1) {
        const idx = (frontIndex + i) % capacity;
        activeSlotSet.add(idx);
        const occupant = slots[idx];
        if (!occupant || occupant.id !== items[i].id) {
          issues.push({
            code: "circular_wrap_mismatch",
            message: `Circular slot[${idx}] does not match expected FIFO/Deque position ${i + 1}.`,
          });
          break;
        }
      }
      for (let s = 0; s < capacity; s += 1) {
        if (!activeSlotSet.has(s) && slots[s] !== null) {
          issues.push({
            code: "circular_wrap_mismatch",
            message: `Unused circular slot[${s}] is unexpectedly occupied.`,
          });
          break;
        }
      }
    }
  } else if (impl === "priority") {
    if (frontIndex !== 0 || rearIndex !== items.length - 1) {
      issues.push({
        code: "invalid_pointers",
        message: `Priority Queue FRONT must be 0 and REAR must be ${items.length - 1} (got front=${frontIndex}, rear=${rearIndex}).`,
      });
    }
    for (let i = 1; i < items.length; i += 1) {
      const prev = items[i - 1];
      const curr = items[i];
      if (prev.priority > curr.priority) {
        issues.push({
          code: "priority_order_violation",
          message: `Priority violation: ${prev.value} (P${prev.priority}) sits ahead of higher-urgency ${curr.value} (P${curr.priority}).`,
        });
        break;
      }
      if (prev.priority === curr.priority && prev.insertSeq > curr.insertSeq) {
        issues.push({
          code: "priority_order_violation",
          message: `Tie-breaking violation: equal-priority items ${prev.value} and ${curr.value} (P${prev.priority}) must preserve FIFO order.`,
        });
        break;
      }
    }
  } else if (impl === "linked_list") {
    const expectedFront = items[0];
    const expectedRear = items[items.length - 1];
    if (frontId !== expectedFront.id || rearId !== expectedRear.id) {
      issues.push({
        code: "broken_linked_queue",
        message: "FRONT and REAR pointers must reference the first and last nodes in the linked queue.",
      });
    } else {
      const byId = new Map(items.map((node) => [node.id, node]));
      const visited = new Set<string>();
      const walked: string[] = [];
      let current: string | null = frontId;
      let guard = 0;

      while (current && guard++ <= items.length + 1) {
        if (visited.has(current)) {
          issues.push({
            code: "broken_linked_queue",
            message: "Linked Queue contains a cycle instead of terminating at REAR → NULL.",
          });
          break;
        }
        const node = byId.get(current);
        if (!node) {
          issues.push({
            code: "broken_linked_queue",
            message: "Linked Queue pointer references a missing node.",
          });
          break;
        }
        visited.add(current);
        walked.push(current);
        current = node.nextId;
      }

      if (
        issues.every((issue) => issue.code !== "broken_linked_queue") &&
        (walked.length !== items.length ||
          walked.some((id, idx) => id !== items[idx].id) ||
          expectedRear.nextId !== null)
      ) {
        issues.push({
          code: "broken_linked_queue",
          message: "Linked Queue next pointers do not form a valid chain ending in NULL.",
        });
      }
    }
  }

  const hasSuccessfulMutator = operations.some(
    (rec) =>
      rec.succeeded &&
      (rec.op === "enqueue" ||
        rec.op === "dequeue" ||
        rec.op === "insert_front" ||
        rec.op === "delete_rear"),
  );
  if (hasSuccessfulMutator) {
    const replay = replayQueueOperations(operations, impl, capacity);
    const actualValues = items.map((item) => item.value);
    const valuesMatch =
      replay.values.length === actualValues.length &&
      replay.values.every((val, idx) => val === actualValues[idx]);
    if (!valuesMatch) {
      issues.push({
        code: "order_mismatch",
        message: `Queue elements [${actualValues.join(", ")}] do not match expected ${queueImplLabel(impl)} order [${replay.values.join(", ")}].`,
      });
    }
  }

  return { valid: issues.length === 0, issues };
}
