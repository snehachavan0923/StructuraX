import type { ExecutionTrace } from "../../../lib/api";

export type CllNodeVisualRole =
  | "normal"
  | "new"
  | "visiting"
  | "found"
  | "detached"
  | "freed";

export interface CllVisualNode {
  id: string;
  value: number;
  address: string;
  nextId: string | null;
  role: CllNodeVisualRole;
}

export interface CllAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  headId: string | null;
  tailId: string | null;
  nodes: CllVisualNode[];
  pointers: {
    curr?: string | null;
    prev?: string | null;
    next?: string | null;
    newNode?: string | null;
    tail?: string | null;
  };
  highlightedEdgeFromId: string | null;
  activeLineId?: string | null;
  isSelfLoop?: boolean;
  cycleClosed?: boolean;
  isReversedPreview?: boolean;
  isError?: boolean;
}

export interface CllTraceBuildContext {
  requestedValue?: number;
  requestedPosition?: number;
}

function addressForIndex(idx: number): string {
  return `0x${((idx + 1) * 16).toString(16).toUpperCase()}`;
}

function cloneNodes(nodes: CllVisualNode[]): CllVisualNode[] {
  return nodes.map((n) => ({ ...n }));
}

function orderNodesFromHead(
  nodes: CllVisualNode[],
  headId: string | null,
): CllVisualNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ordered: CllVisualNode[] = [];
  const visited = new Set<string>();

  let cursor = headId;
  while (cursor && !visited.has(cursor)) {
    const node = byId.get(cursor);
    if (!node) break;
    visited.add(cursor);
    ordered.push(node);
    cursor = node.nextId;
  }

  // Append any unlinked or newly allocated nodes so they remain visible
  for (const n of nodes) {
    if (!visited.has(n.id)) {
      ordered.push(n);
    }
  }
  return ordered;
}

function nodeValueLabel(nodes: CllVisualNode[], id: string | null | undefined): string {
  if (!id) return "NULL";
  const match = nodes.find((n) => n.id === id);
  return match ? `${match.value} (${match.address})` : id;
}

export function buildCllTraceFrames(
  trace: ExecutionTrace,
  context: CllTraceBuildContext = {},
): CllAnimationFrame[] {
  const initialValues = trace.initial_state.nodes ?? [];
  let nodes: CllVisualNode[] = initialValues.map((val, idx) => ({
    id: `node-${idx}`,
    value: val,
    address: addressForIndex(idx),
    nextId:
      initialValues.length === 1
        ? "node-0"
        : idx < initialValues.length - 1
          ? `node-${idx + 1}`
          : "node-0",
    role: "normal",
  }));

  let headId: string | null = nodes.length > 0 ? "node-0" : null;
  let tailId: string | null = nodes.length > 0 ? `node-${nodes.length - 1}` : null;
  let allocatedId: string | null = null;
  let lastVisitedId: string | null = null;
  let foundNodeId: string | null = null;
  let cycleClosed = nodes.length > 0;

  const frames: CllAnimationFrame[] = [];

  // Frame 0: Baseline state
  frames.push({
    stepIndex: 0,
    eventType: "INITIAL_STATE",
    stepLabel: "Initial Circular State",
    explanation:
      nodes.length === 0
        ? "Empty circular list (head = NULL, tail = NULL)."
        : nodes.length === 1
          ? `Single-node circular list with value ${nodes[0].value}. Its next pointer loops directly into itself.`
          : `Circular linked list with ${nodes.length} nodes: tail node (${nodes[nodes.length - 1].value}) points back to head (${nodes[0].value}).`,
    pointerSummary: `head: ${nodeValueLabel(nodes, headId)} | tail: ${nodeValueLabel(nodes, tailId)}`,
    headId,
    tailId,
    nodes: cloneNodes(orderNodesFromHead(nodes, headId)),
    pointers: { tail: tailId },
    highlightedEdgeFromId: null,
    activeLineId: "init",
    isSelfLoop: nodes.length === 1,
    cycleClosed,
  });

  const events = trace.events ?? [];

  for (let idx = 0; idx < events.length; idx++) {
    const ev = events[idx];
    const eventType = ev.event_type;
    const targetNodeId = ev.node_id ?? null;
    const desc = (ev.payload?.desc as string) || (ev.payload?.status as string) || (ev.payload?.action as string) || "";

    // Reset roles that are purely step-local
    nodes = nodes.map((n) => {
      if (n.role === "visiting" && n.id !== foundNodeId) {
        return { ...n, role: "normal" };
      }
      return n;
    });

    let currentLabel = eventType;
    let explanation = desc || `Executed ${eventType} on native C engine.`;
    let highlightedEdge: string | null = null;
    let activeLineId: string | null = null;
    let isError = false;

    switch (eventType) {
      case "ALLOCATE_NODE": {
        activeLineId = "alloc";
        const val = context.requestedValue ?? (ev.payload?.value as number) ?? 42;
        const newId = targetNodeId ?? `node-${nodes.length}`;
        allocatedId = newId;
        const newAddress = addressForIndex(nodes.length);

        const newNode: CllVisualNode = {
          id: newId,
          value: val,
          address: newAddress,
          nextId: null,
          role: "new",
        };
        nodes = [...nodes, newNode];
        currentLabel = "Allocate Node (malloc)";
        explanation = `Allocated new node with value ${val} at memory address ${newAddress}.`;
        break;
      }

      case "SET_NEXT": {
        if (trace.operation.includes("FRONT")) {
          activeLineId = "link_new";
        } else if (trace.operation.includes("BACK")) {
          activeLineId = "link_new";
        } else if (trace.operation.includes("REVERSE")) {
          activeLineId = "reverse_ptr";
        } else if (trace.operation.includes("DELETE")) {
          activeLineId = "link_curr";
        } else {
          activeLineId = "link_new";
        }

        if (targetNodeId) {
          highlightedEdge = targetNodeId;
          currentLabel = "Rewire Pointer (next)";

          if (desc.includes("self-loop") || (headId && targetNodeId === headId && nodes.length === 1)) {
            nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, nextId: targetNodeId } : n));
            explanation = `${targetNodeId}->next set to itself, completing a single-node circular self-loop.`;
          } else if (desc.includes("head") || desc.includes("circular")) {
            nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, nextId: headId } : n));
            explanation = `${targetNodeId}->next linked to head (${nodeValueLabel(nodes, headId)}), maintaining the circular loop.`;
          } else if (allocatedId && targetNodeId !== allocatedId) {
            nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, nextId: allocatedId } : n));
            explanation = `${targetNodeId}->next linked to new node ${nodeValueLabel(nodes, allocatedId)}.`;
          } else if (targetNodeId === allocatedId && headId) {
            nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, nextId: headId } : n));
            explanation = `New node's next pointer linked to existing head (${nodeValueLabel(nodes, headId)}).`;
          } else {
            explanation = desc || `Updated next pointer for ${targetNodeId}.`;
          }
        }
        break;
      }

      case "UPDATE_HEAD": {
        activeLineId = "update_head";
        headId = targetNodeId;
        currentLabel = "Update Head Pointer";
        if (headId === null) {
          explanation = "Head updated to NULL. List is now completely empty.";
          tailId = null;
        } else {
          explanation = `Head pointer updated to anchor at node ${nodeValueLabel(nodes, headId)}.`;
          if (nodes.length === 1) {
            tailId = headId;
          }
        }
        break;
      }

      case "UPDATE_TAIL": {
        activeLineId = "update_tail";
        tailId = targetNodeId;
        currentLabel = "Update Tail Pointer";
        if (tailId === null) {
          explanation = "Tail updated to NULL.";
        } else {
          explanation = `Tail pointer updated to point to node ${nodeValueLabel(nodes, tailId)}.`;
          if (nodes.length === 1) {
            headId = tailId;
          }
        }
        break;
      }

      case "VISIT_NODE": {
        if (trace.operation.includes("SEARCH")) {
          activeLineId = "advance";
        } else if (trace.operation.includes("TRAVERSE")) {
          activeLineId = "visit";
        } else if (trace.operation.includes("REVERSE")) {
          activeLineId = "advance";
        } else {
          activeLineId = "find_pos";
        }

        lastVisitedId = targetNodeId;
        currentLabel = "Visit Node";
        if (targetNodeId) {
          nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, role: "visiting" } : n));
        }
        if (desc.includes("cycle_loop_detected") || ev.pointers?.circle_closed) {
          explanation = "Traversal followed tail->next and arrived back at head. The circular loop is complete and safely terminates!";
        } else {
          explanation = desc ? `Visiting: ${desc}` : `Inspecting node ${nodeValueLabel(nodes, targetNodeId)}.`;
        }
        break;
      }

      case "COMPARE": {
        activeLineId = "compare";
        lastVisitedId = targetNodeId;
        currentLabel = "Compare Value";
        if (targetNodeId) {
          nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, role: "visiting" } : n));
        }
        const nodeVal = ev.payload?.node_value;
        const targetVal = ev.payload?.target;
        explanation = `Comparing node value ${nodeVal} with target ${targetVal}.`;
        break;
      }

      case "RELEASE_NODE": {
        activeLineId = "free";
        currentLabel = "Free Memory (free)";
        if (targetNodeId) {
          nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, role: "freed" } : n));
          explanation = `Deallocating memory for node ${targetNodeId} via free().`;
        }
        break;
      }

      case "TRAVERSE_COMPLETE": {
        activeLineId = "done";
        currentLabel = "Circular Traversal Complete";
        explanation = "Full circular cycle traversed. Stop condition (curr == head) satisfied without infinite looping.";
        break;
      }

      case "OPERATION_ERROR": {
        currentLabel = "Engine Boundary Error";
        isError = true;
        explanation = trace.validation?.message || (ev.payload?.error as string) || "Invalid operation attempted.";
        break;
      }

      case "OPERATION_COMPLETE": {
        currentLabel = "Operation Complete";
        const found = ev.payload?.found;
        if (trace.operation.includes("SEARCH")) {
          activeLineId = found ? "compare" : "not_found";
        } else {
          activeLineId = "done";
        }

        if (found === true && targetNodeId) {
          foundNodeId = targetNodeId;
          nodes = nodes.map((n) => (n.id === targetNodeId ? { ...n, role: "found" } : n));
          explanation = `Target value found at node ${nodeValueLabel(nodes, targetNodeId)}!`;
        } else if (found === false) {
          explanation = "Search concluded: Target value does not exist in the circular list.";
        } else {
          explanation = desc || "Operation successfully finished. Circular invariants verified.";
        }

        // Clean up any remaining freed nodes from state
        nodes = nodes.filter((n) => n.role !== "freed");
        break;
      }

      default:
        currentLabel = eventType;
        explanation = desc || `Step ${ev.step}: ${eventType}`;
        break;
    }

    // Determine circular flags
    const activeNodes = nodes.filter((n) => n.role !== "freed");
    const isSelfLoop = activeNodes.length === 1 && headId === tailId;
    cycleClosed = activeNodes.length > 0 && headId !== null && tailId !== null;

    frames.push({
      stepIndex: idx + 1,
      eventType,
      stepLabel: currentLabel,
      explanation,
      pointerSummary: `head: ${nodeValueLabel(nodes, headId)} | tail: ${nodeValueLabel(nodes, tailId)}${allocatedId ? ` | new: ${nodeValueLabel(nodes, allocatedId)}` : ""}`,
      headId,
      tailId,
      nodes: cloneNodes(orderNodesFromHead(nodes, headId)),
      pointers: {
        curr: lastVisitedId,
        newNode: allocatedId,
        tail: tailId,
      },
      highlightedEdgeFromId: highlightedEdge,
      activeLineId,
      isSelfLoop,
      cycleClosed,
      isError,
    });
  }

  return frames;
}
