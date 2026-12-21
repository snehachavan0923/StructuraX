export type StackImplKind = "array" | "linked_list";

export interface StackBuilderItem {
  id: string;
  value: number;
  /** Monotonic push sequence number used to verify LIFO ordering. */
  pushSeq: number;
  /** Memory-style address shown in Linked-List Stack mode. */
  address: string;
  /** Next node id below this node in Linked-List Stack mode (null at bottom). */
  nextId: string | null;
}

export interface StackOperationRecord {
  op: "push" | "pop" | "peek";
  value: number | null;
  impl: StackImplKind;
  succeeded: boolean;
}

export interface StackBuildIssue {
  code:
    | "empty_stack"
    | "overflow"
    | "top_index_mismatch"
    | "broken_link"
    | "lifo_mismatch";
  message: string;
}

export interface StackValidationResult {
  valid: boolean;
  issues: StackBuildIssue[];
}

export const ALL_STACK_IMPLS: StackImplKind[] = ["array", "linked_list"];
export const STACK_CAPACITY_OPTIONS = [3, 4, 5, 6, 8] as const;
export const DEFAULT_STACK_CAPACITY = 5;

export function stackImplLabel(impl: StackImplKind): string {
  return impl === "array" ? "Array Stack" : "Linked-List Stack";
}

export function stackImplShort(impl: StackImplKind): string {
  return impl === "array" ? "ARR" : "LL";
}

/**
 * Computes the expected bottom-to-top stack values by replaying valid
 * push/pop operations under strict LIFO semantics.
 */
export function replayLifoValues(
  operations: StackOperationRecord[],
  impl: StackImplKind,
  capacity: number,
): number[] {
  const expected: number[] = [];
  for (const record of operations) {
    if (!record.succeeded) continue;
    if (record.op === "push" && record.value !== null) {
      if (impl === "array" && expected.length >= capacity) continue;
      expected.push(record.value);
    } else if (record.op === "pop") {
      if (expected.length > 0) expected.pop();
    }
  }
  return expected;
}

export interface ValidateStackArgs {
  impl: StackImplKind;
  capacity: number;
  items: StackBuilderItem[];
  topIndex: number;
  topId: string | null;
  operations: StackOperationRecord[];
}

/**
 * Validates the constructed stack's structural invariants and LIFO behaviour:
 * - Non-empty stack when checking so LIFO state is observable.
 * - Fixed capacity bound respected for Array Stack.
 * - TOP index (array) or top pointer chain without cycles/orphans (linked list).
 * - Strictly increasing push sequence from bottom to TOP and exact match
 *   against an independent LIFO operation replay.
 */
export function validateStack({
  impl,
  capacity,
  items,
  topIndex,
  topId,
  operations,
}: ValidateStackArgs): StackValidationResult {
  const issues: StackBuildIssue[] = [];

  if (items.length === 0) {
    issues.push({
      code: "empty_stack",
      message:
        impl === "array"
          ? "Stack is empty (top = -1). Push at least one element onto the stack before checking."
          : "Stack is empty (top → NULL). Push at least one node onto the stack before checking.",
    });
    return { valid: false, issues };
  }

  if (impl === "array") {
    if (items.length > capacity) {
      issues.push({
        code: "overflow",
        message: `Stack Overflow: ${items.length} elements exceed the fixed capacity of ${capacity}.`,
      });
    }
    if (topIndex !== items.length - 1) {
      issues.push({
        code: "top_index_mismatch",
        message: `TOP index (${topIndex}) does not match the topmost slot (${items.length - 1}).`,
      });
    }
  } else {
    const expectedTop = items[items.length - 1];
    if (topId !== expectedTop.id) {
      issues.push({
        code: "top_index_mismatch",
        message: "TOP pointer does not reference the topmost node in the stack.",
      });
    }

    // Walk top -> next downward and ensure every node is visited once ending at NULL.
    const byId = new Map(items.map((item) => [item.id, item]));
    const visited = new Set<string>();
    const expectedOrder = [...items].reverse().map((item) => item.id);
    const walked: string[] = [];
    let current: string | null = topId;
    let guard = 0;

    while (current && guard++ <= items.length + 1) {
      if (visited.has(current)) {
        issues.push({
          code: "broken_link",
          message: "Linked-List Stack contains a cycle instead of terminating at NULL.",
        });
        break;
      }
      const node = byId.get(current);
      if (!node) {
        issues.push({
          code: "broken_link",
          message: "TOP or next pointer references a node that is no longer in the stack.",
        });
        break;
      }
      visited.add(current);
      walked.push(current);
      current = node.nextId;
    }

    if (
      issues.every((i) => i.code !== "broken_link") &&
      (walked.length !== expectedOrder.length ||
        walked.some((id, idx) => id !== expectedOrder[idx]))
    ) {
      issues.push({
        code: "broken_link",
        message: "Linked-List Stack next pointers do not chain linearly from TOP down to NULL.",
      });
    }
  }

  for (let i = 1; i < items.length; i += 1) {
    if (items[i].pushSeq <= items[i - 1].pushSeq) {
      issues.push({
        code: "lifo_mismatch",
        message: `LIFO order violation between ${items[i - 1].value} and newer element ${items[i].value}.`,
      });
      break;
    }
  }

  if (operations.some((record) => record.succeeded && record.op === "push")) {
    const expectedValues = replayLifoValues(operations, impl, capacity);
    const actualValues = items.map((item) => item.value);
    const matches =
      expectedValues.length === actualValues.length &&
      expectedValues.every((value, idx) => value === actualValues[idx]);
    if (!matches) {
      issues.push({
        code: "lifo_mismatch",
        message: `Stack contents [${actualValues.join(", ")}] do not match expected LIFO order [${expectedValues.join(", ")}].`,
      });
    }
  }

  return { valid: issues.length === 0, issues };
}
