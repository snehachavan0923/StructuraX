export type LLKind = "singly" | "doubly" | "circular" | "circular-doubly";
export type PointerField = "prev" | "next";

export interface BuilderNode {
  id: string;
  data: number;
  x: number;
  y: number;
}

export interface PointerState {
  prev: string | null;
  next: string | null;
}

export interface BuildIssue {
  /** Node the issue belongs to (highlighted on the canvas). */
  nodeId: string;
  /** Which pointer socket is wrong, or "node" when the whole node is the problem. */
  target: PointerField | "node";
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: BuildIssue[];
}

export const ALL_LL_KINDS: LLKind[] = ["singly", "doubly", "circular", "circular-doubly"];

export function isDoublyKind(kind: LLKind): boolean {
  return kind === "doubly" || kind === "circular-doubly";
}

export function isCircularKind(kind: LLKind): boolean {
  return kind === "circular" || kind === "circular-doubly";
}

export function pointerFields(kind: LLKind): PointerField[] {
  return isDoublyKind(kind) ? ["prev", "next"] : ["next"];
}

export function kindLabel(kind: LLKind): string {
  if (kind === "singly") return "Singly Linked List";
  if (kind === "doubly") return "Doubly Linked List";
  if (kind === "circular") return "Singly Circular Linked List";
  return "Doubly Circular Linked List";
}

/** Compact label used by the implementation picker. */
export function kindPickerLabel(kind: LLKind): string {
  if (kind === "singly") return "Singly Linked List";
  if (kind === "doubly") return "Doubly Linked List";
  if (kind === "circular") return "Singly Circular";
  return "Doubly Circular";
}

export function kindShort(kind: LLKind): string {
  if (kind === "singly") return "SLL";
  if (kind === "doubly") return "DLL";
  if (kind === "circular") return "CLL";
  return "CDLL";
}

export interface ValidateArgs {
  kind: LLKind;
  nodes: BuilderNode[];
  pointers: Record<string, PointerState>;
  headId: string;
}

/**
 * Validates the user-built structure.
 *
 * - singly:  single linear chain from head covering every node, tail.next === NULL.
 * - doubly:  same as singly, plus every link mirrored (target.prev === source) and
 *            head.prev === NULL.
 * - circular: every node.next is set and the chain loops back to head visiting
 *             every node exactly once.
 * - circular-doubly: same as circular, plus every node.prev points to its
 *             predecessor (head.prev points to the tail).
 */
export function validateList({ kind, nodes, pointers, headId }: ValidateArgs): ValidationResult {
  const issues: BuildIssue[] = [];

  if (nodes.length < 2) {
    issues.push({
      nodeId: headId,
      target: "node",
      message: "Add at least one more node from the palette, then connect the pointers before checking.",
    });
    return { valid: false, issues };
  }

  if (isCircularKind(kind)) {
    validateCircular(kind, nodes, pointers, headId, issues);
  } else {
    validateLinear(kind, nodes, pointers, headId, issues);
  }

  const seen = new Set<string>();
  const deduped = issues.filter((issue) => {
    const key = `${issue.nodeId}|${issue.target}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { valid: deduped.length === 0, issues: deduped };
}

function validateLinear(
  kind: LLKind,
  nodes: BuilderNode[],
  pointers: Record<string, PointerState>,
  headId: string,
  issues: BuildIssue[],
): void {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const dataOf = (id: string) => byId.get(id)?.data ?? "?";

  const seen = new Set<string>();
  const pred = new Map<string, string>();
  let stopAtNull: string | null = null;

  let cur: string | null = headId;
  let guard = 0;
  while (cur && guard++ <= nodes.length + 1) {
    seen.add(cur);
    const nextId: string | null = pointers[cur]?.next ?? null;
    if (!nextId) {
      stopAtNull = cur;
      break;
    }
    if (!byId.has(nextId)) {
      issues.push({
        nodeId: cur,
        target: "next",
        message: `Node ${dataOf(cur)}.next points to a node that no longer exists.`,
      });
      break;
    }
    if (nextId === cur) {
      issues.push({
        nodeId: cur,
        target: "next",
        message: `Node ${dataOf(cur)}.next points to itself (self-loop).`,
      });
      break;
    }
    if (seen.has(nextId)) {
      issues.push({
        nodeId: cur,
        target: "next",
        message: `Node ${dataOf(cur)}.next → ${dataOf(nextId)} creates a cycle (${dataOf(nextId)} is already linked earlier in the chain).`,
      });
      break;
    }
    pred.set(nextId, cur);
    cur = nextId;
  }

  const orphans = nodes.filter((node) => !seen.has(node.id));

  if (stopAtNull !== null && orphans.length > 0) {
    issues.push({
      nodeId: stopAtNull,
      target: "next",
      message: `Node ${dataOf(stopAtNull)}.next is NULL, but ${orphans.length} node(s) are still not connected to the chain.`,
    });
  }

  for (const orphan of orphans) {
    const state = pointers[orphan.id];
    const outTarget = state?.next && byId.has(state.next) ? state.next : null;
    const prevTarget = state?.prev && byId.has(state.prev) ? state.prev : null;
    const outWrong = outTarget !== null && seen.has(outTarget);
    const prevWrong = kind === "doubly" && prevTarget !== null && seen.has(prevTarget);

    if (outWrong) {
      issues.push({
        nodeId: orphan.id,
        target: "next",
        message: `Node ${dataOf(orphan.id)}.next → ${dataOf(outTarget!)} is wrong: node ${dataOf(orphan.id)} is not part of the chain.`,
      });
    }
    if (prevWrong) {
      issues.push({
        nodeId: orphan.id,
        target: "prev",
        message: `Node ${dataOf(orphan.id)}.prev → ${dataOf(prevTarget!)} is wrong: node ${dataOf(orphan.id)} is not part of the chain.`,
      });
    }
    if (!outWrong && !prevWrong) {
      issues.push({
        nodeId: orphan.id,
        target: "node",
        message: `Node ${dataOf(orphan.id)} is not connected to the list.`,
      });
    }
  }

  for (const node of nodes) {
    if (!seen.has(node.id)) continue;
    const nextId = pointers[node.id]?.next ?? null;
    if (!nextId || !byId.has(nextId) || !seen.has(nextId)) continue;
    if (pred.get(nextId) === node.id) continue;
    issues.push({
      nodeId: node.id,
      target: "next",
      message: `Node ${dataOf(node.id)}.next → ${dataOf(nextId)} is wrong: ${dataOf(nextId)} already has a different predecessor.`,
    });
  }

  if (kind === "doubly") {
    const headPrev = pointers[headId]?.prev ?? null;
    if (headPrev) {
      issues.push({
        nodeId: headId,
        target: "prev",
        message: `head.prev must be NULL, but it points to node ${dataOf(headPrev)}.`,
      });
    }
    for (const [nodeId, predecessor] of pred) {
      const prevId = pointers[nodeId]?.prev ?? null;
      if (prevId !== predecessor) {
        issues.push({
          nodeId,
          target: "prev",
          message: `Node ${dataOf(nodeId)}.prev should point to node ${dataOf(predecessor)}${
            prevId ? ` (it currently points to ${dataOf(prevId)})` : " (it is currently NULL)"
          }.`,
        });
      }
    }
  }
}

function validateCircular(
  kind: LLKind,
  nodes: BuilderNode[],
  pointers: Record<string, PointerState>,
  headId: string,
  issues: BuildIssue[],
): void {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const dataOf = (id: string) => byId.get(id)?.data ?? "?";

  for (const node of nodes) {
    if (!pointers[node.id]?.next) {
      issues.push({
        nodeId: node.id,
        target: "next",
        message: `Node ${dataOf(node.id)}.next is NULL — in a circular list every node must point somewhere (the last one loops back to head).`,
      });
    }
  }

  const seen = new Set<string>([headId]);
  let last = headId;
  let cur = pointers[headId]?.next ?? null;
  let closed = false;
  let guard = 0;
  while (cur && guard++ <= nodes.length + 1) {
    if (cur === headId) {
      closed = true;
      break;
    }
    if (seen.has(cur)) {
      issues.push({
        nodeId: last,
        target: "next",
        message: `Node ${dataOf(last)}.next → ${dataOf(cur)} creates a loop that skips other nodes.`,
      });
      break;
    }
    seen.add(cur);
    last = cur;
    cur = pointers[cur]?.next ?? null;
  }

  const orphans = nodes.filter((node) => !seen.has(node.id));
  for (const orphan of orphans) {
    const out = pointers[orphan.id]?.next ?? null;
    if (out && seen.has(out)) {
      issues.push({
        nodeId: orphan.id,
        target: "next",
        message: `Node ${dataOf(orphan.id)}.next → ${dataOf(out)} is wrong: node ${dataOf(orphan.id)} is not part of the main loop.`,
      });
    } else if (!out) {
      // The NULL next pointer is already reported above.
    } else {
      issues.push({
        nodeId: orphan.id,
        target: "node",
        message: `Node ${dataOf(orphan.id)} is not connected to the main loop.`,
      });
    }
  }

  if (!closed && issues.length === 0) {
    issues.push({
      nodeId: last,
      target: "next",
      message: `Node ${dataOf(last)}.next should loop back to head (${dataOf(headId)}).`,
    });
  }

  if (kind === "circular-doubly") {
    // Every node's prev must point to the node whose next points at it
    // (so head.prev ends up pointing to the tail).
    const expectedPrev = new Map<string, string>();
    for (const node of nodes) {
      const nextId = pointers[node.id]?.next ?? null;
      if (nextId && byId.has(nextId)) expectedPrev.set(nextId, node.id);
    }
    for (const node of nodes) {
      const prevId = pointers[node.id]?.prev ?? null;
      const expected = expectedPrev.get(node.id) ?? null;
      if (!prevId) {
        issues.push({
          nodeId: node.id,
          target: "prev",
          message: `Node ${dataOf(node.id)}.prev is NULL — in a doubly circular list every node must point to its predecessor (head.prev points to the tail).`,
        });
      } else if (expected && prevId !== expected) {
        issues.push({
          nodeId: node.id,
          target: "prev",
          message: `Node ${dataOf(node.id)}.prev should point to node ${dataOf(expected)} (it currently points to ${dataOf(prevId)}).`,
        });
      } else if (!expected && byId.has(prevId)) {
        issues.push({
          nodeId: node.id,
          target: "prev",
          message: `Node ${dataOf(node.id)}.prev → ${dataOf(prevId)} is wrong: node ${dataOf(prevId)}.next does not point back to node ${dataOf(node.id)}.`,
        });
      }
    }
  }
}
