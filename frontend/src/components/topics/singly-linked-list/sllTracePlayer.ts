import type { ExecutionTrace } from "../../../lib/api";

export type SllNodeVisualRole =
  | "normal"
  | "new"
  | "visiting"
  | "found"
  | "detached"
  | "freed";

export interface SllVisualNode {
  id: string;
  value: number;
  address: string;
  nextId: string | null;
  role: SllNodeVisualRole;
}

export interface SllAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  headId: string | null;
  nodes: SllVisualNode[];
  pointers: {
    curr?: string | null;
    prev?: string | null;
    next?: string | null;
    newNode?: string | null;
  };
  highlightedEdgeFromId: string | null;
  activeLineId?: string | null;
  isReversedPreview?: boolean;
  isError?: boolean;
}

export interface TraceBuildContext {
  requestedValue?: number;
  requestedPosition?: number;
}

function addressForIndex(idx: number): string {
  return `0x${((idx + 1) * 16).toString(16).toUpperCase()}`;
}

function cloneNodes(nodes: SllVisualNode[]): SllVisualNode[] {
  return nodes.map((n) => ({ ...n }));
}

function orderNodesFromHead(
  nodes: SllVisualNode[],
  headId: string | null,
): SllVisualNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ordered: SllVisualNode[] = [];
  const visited = new Set<string>();

  let cursor = headId;
  while (cursor && !visited.has(cursor)) {
    const node = byId.get(cursor);
    if (!node) break;
    visited.add(cursor);
    ordered.push(node);
    cursor = node.nextId;
  }

  // Append any unlinked/newly allocated/detached nodes so they stay visible on canvas
  for (const n of nodes) {
    if (!visited.has(n.id)) {
      ordered.push(n);
    }
  }
  return ordered;
}

function nodeValueLabel(nodes: SllVisualNode[], id: string | null | undefined): string {
  if (!id) return "NULL";
  const match = nodes.find((n) => n.id === id);
  return match ? `${match.value} (${match.address})` : id;
}

export function buildSllTraceFrames(
  trace: ExecutionTrace,
  context: TraceBuildContext = {},
): SllAnimationFrame[] {
  const initialValues = trace.initial_state.nodes ?? [];
  let nodes: SllVisualNode[] = initialValues.map((val, idx) => ({
    id: `node-${idx}`,
    value: val,
    address: addressForIndex(idx),
    nextId: idx < initialValues.length - 1 ? `node-${idx + 1}` : null,
    role: "normal",
  }));

  let headId: string | null = nodes.length > 0 ? "node-0" : null;
  let allocatedId: string | null = null;
  let lastVisitedId: string | null = null;
  let lastUnwoundId: string | null = null;
  let foundNodeId: string | null = null;

  const frames: SllAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Starting List",
      explanation:
        nodes.length === 0
          ? "Starting with an empty list: head points to NULL."
          : `Starting with ${nodes.length} node${nodes.length > 1 ? "s" : ""}: head points to ${nodes[0].value}.`,
      pointerSummary: headId ? `head → ${nodeValueLabel(nodes, headId)}` : "head → NULL",
      headId,
      nodes: cloneNodes(nodes),
      pointers: {},
      highlightedEdgeFromId: null,
      activeLineId: "init",
    },
  ];

  for (let i = 0; i < trace.events.length; i++) {
    const ev = trace.events[i];
    const payload = ev.payload ?? {};
    let pointers: SllAnimationFrame["pointers"] = {};
    let highlightedEdgeFromId: string | null = null;
    let activeLineId: string | null = null;
    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = "";
    let isError = false;

    // Reset transient visiting/found highlights on normal nodes each step
    nodes = nodes.map((n) =>
      n.role === "visiting" ? { ...n, role: "normal" } : n,
    );

    switch (ev.event_type) {
      case "ALLOCATE_NODE": {
        activeLineId = "alloc";
        const nodeId = ev.node_id ?? `node-${nodes.length}`;
        const val =
          typeof payload.value === "number"
            ? payload.value
            : (context.requestedValue ?? 0);
        const addr =
          typeof payload.address === "string"
            ? payload.address
            : addressForIndex(nodes.length);

        const newNode: SllVisualNode = {
          id: nodeId,
          value: val,
          address: addr,
          nextId: null,
          role: "new",
        };
        nodes = [...nodes, newNode];
        allocatedId = nodeId;
        pointers = { newNode: nodeId };
        stepLabel = "Allocate New Node";
        explanation = `Created a new node with value ${val} at ${addr}. Its next pointer starts as NULL.`;
        break;
      }

      case "VISIT_NODE": {
        if (trace.operation.includes("SEARCH")) {
          activeLineId = "loop";
        } else if (trace.operation.includes("TRAVERSE")) {
          activeLineId = "visit";
        } else if (trace.operation.includes("REVERSE")) {
          activeLineId = "loop";
        } else if (payload.seeking_position || payload.traverse_to_index) {
          activeLineId = "find_pos";
        } else if (payload.target_for_deletion || payload.target_at_position) {
          activeLineId = "temp";
        } else if (payload.seeking_second_last || payload.find_tail) {
          activeLineId = "find_tail";
        } else {
          activeLineId = "advance";
        }
        if (ev.node_id) {
          lastVisitedId = ev.node_id;
          nodes = nodes.map((n) =>
            n.id === ev.node_id && n.role === "normal"
              ? { ...n, role: "visiting" }
              : n,
          );
          pointers = { curr: ev.node_id, newNode: allocatedId };
        }
        const vLabel = nodeValueLabel(nodes, ev.node_id);
        stepLabel = "Visit Node";
        if (payload.tail_found || payload.desc === "tail found") {
          explanation = `Reached the tail node ${vLabel} because its next pointer is NULL.`;
        } else if (payload.seeking_second_last) {
          explanation = `Walking through ${vLabel} to find the node right before the tail.`;
        } else if (payload.seeking_position || payload.traverse_to_index) {
          explanation = `Stepping through ${vLabel} to reach the target position.`;
        } else if (payload.target_for_deletion || payload.target_at_position) {
          explanation = `Marked ${vLabel} as the node to remove.`;
        } else if (typeof payload.recursion_depth === "number") {
          explanation = `Recursive call #${Number(payload.recursion_depth) + 1}: walking forward to ${vLabel}.`;
        } else {
          explanation = ev.node_id
            ? `Visiting ${vLabel} by following next pointers.`
            : "Checking empty list (head is NULL).";
        }
        break;
      }

      case "COMPARE": {
        const nodeId = ev.node_id;
        const nodeVal = payload.node_value;
        const target = payload.target;
        const idx = payload.index;
        const matched = nodeVal === target;
        activeLineId = matched ? "compare" : "advance";
        if (nodeId) {
          pointers = { curr: nodeId };
          nodes = nodes.map((n) =>
            n.id === nodeId
              ? { ...n, role: matched ? "found" : "visiting" }
              : n,
          );
        }
        stepLabel = matched ? "Match Found" : "Compare Value";
        explanation = matched
          ? `Checked index ${idx}: ${nodeVal} equals ${target}!`
          : `Checked index ${idx}: ${nodeVal} ≠ ${target}, moving to the next node.`;
        break;
      }

      case "UPDATE_POINTER": {
        activeLineId = "save_next";
        const curr = (payload.curr as string | null) ?? ev.node_id;
        const prev = (payload.prev as string | null) ?? null;
        const next = (payload.next as string | null) ?? null;
        pointers = { curr, prev, next };
        if (curr) {
          nodes = nodes.map((n) =>
            n.id === curr ? { ...n, role: "visiting" } : n,
          );
        }
        stepLabel = "Save Next Pointer";
        explanation = `Saved next (${nodeValueLabel(nodes, next)}) before flipping ${nodeValueLabel(nodes, curr)}'s arrow to ${nodeValueLabel(nodes, prev)}.`;
        break;
      }

      case "SET_NEXT": {
        const targetId = ev.node_id;
        highlightedEdgeFromId = targetId;
        stepLabel = "Update Next Pointer";

        if (
          trace.operation === "REVERSE_ITERATIVE" &&
          targetId
        ) {
          activeLineId = "reverse_ptr";
          const newNext = (payload.target as string | null) ?? null;
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, nextId: newNext } : n,
          );
          pointers = { curr: targetId, prev: newNext };
          explanation = `Flipped ${nodeValueLabel(nodes, targetId)}'s next arrow to point to ${nodeValueLabel(nodes, newNext)}.`;
        } else if (
          trace.operation === "REVERSE_RECURSIVE" &&
          targetId
        ) {
          activeLineId = "reverse_ptr";
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, nextId: lastUnwoundId } : n,
          );
          pointers = { curr: targetId, prev: lastUnwoundId };
          explanation = `Unwinding recursion: pointed ${nodeValueLabel(nodes, targetId)}'s next arrow to ${nodeValueLabel(nodes, lastUnwoundId)}.`;
          lastUnwoundId = targetId;
        } else if (trace.operation === "INSERT_FRONT" && targetId) {
          activeLineId = "set_next";
          const nextTarget =
            "target" in payload
              ? (payload.target as string | null)
              : headId;
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, nextId: nextTarget } : n,
          );
          pointers = { newNode: targetId };
          explanation = `Connected new node's next arrow to the current head (${nodeValueLabel(nodes, nextTarget)}) so the existing list is not lost.`;
        } else if (trace.operation === "INSERT_BACK" && targetId && allocatedId) {
          activeLineId = "link_tail";
          const nextTarget =
            "target" in payload && typeof payload.target === "string"
              ? payload.target
              : allocatedId;
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, nextId: nextTarget } : n,
          );
          pointers = { curr: targetId, newNode: nextTarget };
          explanation = `Connected tail node ${nodeValueLabel(nodes, targetId)}'s next arrow to the new node (${nodeValueLabel(nodes, nextTarget)}).`;
        } else if (trace.operation === "INSERT_AT" && targetId && allocatedId) {
          if (targetId === allocatedId) {
            const hasPred = typeof payload.pred === "string";
            const isPositionZero =
              !hasPred &&
              (typeof payload.desc === "string"
                ? payload.desc.includes("head")
                : (context.requestedPosition ?? 0) === 0);

            if (isPositionZero) {
              // Position 0: new_node->next = head
              activeLineId = "set_next";
              const nextTarget =
                "target" in payload ? (payload.target as string | null) : headId;
              nodes = nodes.map((n) =>
                n.id === allocatedId ? { ...n, nextId: nextTarget } : n,
              );
              pointers = { newNode: allocatedId };
              explanation = `Connected new node's next arrow to ${nodeValueLabel(nodes, nextTarget)} before updating head.`;
            } else {
              activeLineId = "link_new";
              const inferredNextPred = trace.events
                .slice(i + 1)
                .find((e) => e.event_type === "SET_NEXT")?.node_id;
              const predId =
                typeof payload.pred === "string"
                  ? payload.pred
                  : (inferredNextPred ?? lastVisitedId ?? "node-0");
              const pred = nodes.find((n) => n.id === predId);
              const successorId =
                "target" in payload
                  ? (payload.target as string | null)
                  : (pred?.nextId ?? null);
              nodes = nodes.map((n) =>
                n.id === allocatedId ? { ...n, nextId: successorId } : n,
              );
              pointers = { newNode: allocatedId, curr: pred?.id ?? null };
              explanation = `Connected new node's next arrow to ${nodeValueLabel(nodes, successorId)} first.`;
            }
          } else {
            activeLineId = "link_curr";
            const nextTarget =
              "target" in payload && typeof payload.target === "string"
                ? payload.target
                : allocatedId;
            nodes = nodes.map((n) =>
              n.id === targetId ? { ...n, nextId: nextTarget } : n,
            );
            pointers = { curr: targetId, newNode: nextTarget };
            explanation = `Updated ${nodeValueLabel(nodes, targetId)}'s next arrow to point to ${nodeValueLabel(nodes, nextTarget)}.`;
          }
        } else if (trace.operation === "DELETE_BACK" && targetId) {
          activeLineId = "unlink_tail";
          const oldTailId = nodes.find((n) => n.id === targetId)?.nextId ?? null;
          nodes = nodes.map((n) => {
            if (n.id === targetId) return { ...n, nextId: null };
            if (n.id === oldTailId) return { ...n, role: "detached" };
            return n;
          });
          pointers = { curr: targetId };
          explanation = `Set ${nodeValueLabel(nodes, targetId)}'s next pointer to NULL, disconnecting the old tail.`;
        } else if (trace.operation === "DELETE_AT" && targetId) {
          activeLineId = "unlink";
          const bypassedId = nodes.find((n) => n.id === targetId)?.nextId ?? null;
          const afterBypassId = bypassedId
            ? nodes.find((n) => n.id === bypassedId)?.nextId ?? null
            : null;
          nodes = nodes.map((n) => {
            if (n.id === targetId) return { ...n, nextId: afterBypassId };
            if (n.id === bypassedId) return { ...n, role: "detached" };
            return n;
          });
          pointers = { curr: targetId };
          explanation = `Updated ${nodeValueLabel(nodes, targetId)}'s next arrow to skip ${nodeValueLabel(nodes, bypassedId)} and point to ${nodeValueLabel(nodes, afterBypassId)}.`;
        } else if (trace.operation === "MERGE" && targetId && allocatedId) {
          activeLineId = "link_tail";
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, nextId: allocatedId } : n,
          );
          explanation = `Linked tail ${nodeValueLabel(nodes, targetId)} to ${nodeValueLabel(nodes, allocatedId)}.`;
        }
        break;
      }

      case "UPDATE_HEAD": {
        stepLabel = "Update Head Pointer";
        if (trace.operation === "CREATE_LIST") {
          activeLineId = "init";
          nodes = [];
          headId = null;
          explanation = "Initialized an empty list: head now points to NULL.";
        } else if (ev.node_id === null) {
          activeLineId = "advance_head";
          const prevHead = headId;
          headId = null;
          nodes = nodes.map((n) =>
            n.id === prevHead ? { ...n, role: "detached" } : n,
          );
          explanation = "The list is now empty, so head points to NULL.";
        } else if (
          trace.operation === "DELETE_FRONT" ||
          trace.operation === "DELETE_AT"
        ) {
          activeLineId = "advance_head";
          const oldHead = nodes.find((n) => n.id === headId);
          const nextHeadId = oldHead?.nextId ?? null;
          nodes = nodes.map((n) =>
            n.id === headId ? { ...n, role: "detached" } : n,
          );
          headId = nextHeadId;
          explanation = `Moved head to ${nodeValueLabel(nodes, headId)} before freeing the old first node.`;
        } else if (
          trace.operation === "INSERT_AT" &&
          context.requestedPosition === 0 &&
          allocatedId
        ) {
          activeLineId = "update_head";
          const allocNode = nodes.find((n) => n.id === allocatedId);
          if (allocNode && allocNode.nextId === null && headId !== null) {
            nodes = nodes.map((n) =>
              n.id === allocatedId ? { ...n, nextId: headId } : n,
            );
          }
          headId = ev.node_id ?? allocatedId;
          explanation = `Updated head to point to ${nodeValueLabel(nodes, headId)}.`;
        } else {
          activeLineId = "update_head";
          headId = ev.node_id;
          explanation = `Updated head to point to ${nodeValueLabel(nodes, headId)}.`;
        }
        break;
      }

      case "RELEASE_NODE": {
        activeLineId = "free";
        stepLabel = "Free Removed Node";
        const targetId = ev.node_id;
        if (targetId) {
          nodes = nodes.map((n) =>
            n.id === targetId ? { ...n, role: "freed" } : n,
          );
        }
        explanation = `Released the removed node (${payload.freed_value ?? ""}) back to free memory with free().`;
        break;
      }

      case "TRAVERSE_COMPLETE": {
        activeLineId = "done";
        stepLabel = "Traversal Complete";
        explanation = `Reached NULL after visiting all ${payload.visited_count ?? nodes.length} node(s).`;
        break;
      }

      case "OPERATION_ERROR": {
        stepLabel = "Validation Blocked Operation";
        isError = true;
        explanation = trace.validation.message;
        break;
      }

      case "OPERATION_COMPLETE": {
        stepLabel = "Operation Complete";
        if (trace.operation === "SEARCH") {
          activeLineId = payload.found ? "compare" : "not_found";
        } else if (
          trace.operation === "REVERSE_ITERATIVE" ||
          trace.operation === "REVERSE_RECURSIVE"
        ) {
          activeLineId = "update_head";
        } else {
          activeLineId = "done";
        }
        // Prune freed nodes and normalize roles (preserving found highlight on Search)
        if (trace.operation === "SEARCH" && payload.found && ev.node_id) {
          foundNodeId = ev.node_id;
        }
        nodes = nodes
          .filter((n) => n.role !== "freed" && n.role !== "detached")
          .map((n) => ({
            ...n,
            role: n.id === foundNodeId ? "found" : "normal",
          }));

        if (trace.operation === "SEARCH") {
          explanation = payload.found
            ? `Search succeeded: found ${payload.value} at index ${payload.index}.`
            : `Search finished: reached NULL — ${payload.searched_value} is not in the list.`;
        } else if (trace.operation === "CREATE_LIST") {
          explanation = "Empty Singly Linked List created (head = NULL).";
        } else if (
          trace.operation === "REVERSE_ITERATIVE" ||
          trace.operation === "REVERSE_RECURSIVE"
        ) {
          explanation = `List reversed! head now points to ${nodeValueLabel(nodes, headId)}.`;
        } else if (trace.operation === "DISPLAY") {
          explanation =
            nodes.length === 0
              ? "List is currently empty (head = NULL)."
              : `Displaying ${nodes.length} node(s) from head to NULL.`;
        } else if (trace.operation === "TRAVERSE") {
          explanation = `Traversal finished across ${nodes.length} node(s).`;
        } else {
          explanation = `${stepLabel}: list now has ${trace.final_state.size} node(s).`;
        }
        allocatedId = null;
        break;
      }

      default:
        explanation = trace.validation.message;
        break;
    }

    const ordered = orderNodesFromHead(nodes, headId);
    const pointerParts: string[] = [
      `head → ${nodeValueLabel(ordered, headId)}`,
    ];
    if (pointers.curr) pointerParts.push(`curr → ${nodeValueLabel(ordered, pointers.curr)}`);
    if (pointers.prev) pointerParts.push(`prev → ${nodeValueLabel(ordered, pointers.prev)}`);
    if (pointers.newNode) pointerParts.push(`new_node → ${nodeValueLabel(ordered, pointers.newNode)}`);

    frames.push({
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary: pointerParts.join("  •  "),
      headId,
      nodes: cloneNodes(ordered),
      pointers,
      highlightedEdgeFromId,
      activeLineId,
      isReversedPreview:
        (trace.operation === "REVERSE_ITERATIVE" ||
          trace.operation === "REVERSE_RECURSIVE") &&
        ev.event_type !== "OPERATION_COMPLETE",
      isError,
    });
  }

  return frames;
}
