import type { ExecutionTrace, TraceEvent } from "../../../lib/api";

export type DllNodeVisualRole =
  | "normal"
  | "new"
  | "visiting"
  | "found"
  | "detached"
  | "freed";

export interface DllVisualNode {
  id: string;
  value: number;
  address: string;
  prevId: string | null;
  nextId: string | null;
  role: DllNodeVisualRole;
}

export interface DllPointerEdge {
  fromId: string;
  direction: "next" | "prev";
}

export interface DllAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  headId: string | null;
  tailId: string | null;
  nodes: DllVisualNode[];
  pointers: {
    curr?: string | null;
    prev?: string | null;
    next?: string | null;
    newNode?: string | null;
    tail?: string | null;
  };
  highlightedEdge: DllPointerEdge | null;
  activeLineId?: string | null;
  traversalDirection: "forward" | "backward" | null;
  isError?: boolean;
}

export interface DllTraceBuildContext {
  requestedValue?: number;
  requestedPosition?: number;
}

type PointerKey = "curr" | "prev" | "next" | "head" | "tail";

function cloneNodes(nodes: DllVisualNode[]): DllVisualNode[] {
  return nodes.map((node) => ({ ...node }));
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" ? value : null;
}

function rawPointer(event: TraceEvent, key: PointerKey): string | null | undefined {
  const value = event.pointers?.[key];
  if (value === null) return null;
  if (typeof value === "string") return value;
  return undefined;
}

function pointerOr(
  event: TraceEvent,
  key: PointerKey,
  fallback: string | null,
): string | null {
  const value = rawPointer(event, key);
  return value === undefined ? fallback : value;
}

export function orderDllNodes(
  nodes: DllVisualNode[],
  headId: string | null,
): DllVisualNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const ordered: DllVisualNode[] = [];
  const visited = new Set<string>();

  let cursor = headId;
  while (cursor && !visited.has(cursor)) {
    const node = byId.get(cursor);
    if (!node) break;
    visited.add(cursor);
    ordered.push(node);
    cursor = node.nextId;
  }

  for (const node of nodes) {
    if (!visited.has(node.id)) ordered.push(node);
  }
  return ordered;
}

function nodeValueLabel(
  nodes: DllVisualNode[],
  id: string | null | undefined,
): string {
  if (!id) return "NULL";
  const match = nodes.find((node) => node.id === id);
  return match ? `${match.value} (${match.address})` : id;
}

function buildSummary(
  nodes: DllVisualNode[],
  headId: string | null,
  tailId: string | null,
  pointers: DllAnimationFrame["pointers"],
): string {
  const parts = [
    `head → ${nodeValueLabel(nodes, headId)}`,
    `tail → ${nodeValueLabel(nodes, tailId)}`,
  ];
  if (pointers.curr) parts.push(`curr → ${nodeValueLabel(nodes, pointers.curr)}`);
  if (pointers.prev) parts.push(`prev → ${nodeValueLabel(nodes, pointers.prev)}`);
  if (pointers.next) parts.push(`next → ${nodeValueLabel(nodes, pointers.next)}`);
  if (pointers.newNode) parts.push(`new_node → ${nodeValueLabel(nodes, pointers.newNode)}`);
  if (pointers.tail) parts.push(`tail → ${nodeValueLabel(nodes, pointers.tail)}`);
  return parts.join(" | ");
}

export function buildDllTraceFrames(
  trace: ExecutionTrace,
  context: DllTraceBuildContext = {},
): DllAnimationFrame[] {
  const initialValues = trace.initial_state.nodes ?? [];
  let nodes: DllVisualNode[] = initialValues.map((value, idx) => ({
    id: `node-${idx}`,
    value,
    address: `node-${idx}`,
    prevId: idx > 0 ? `node-${idx - 1}` : null,
    nextId: idx < initialValues.length - 1 ? `node-${idx + 1}` : null,
    role: "normal",
  }));

  let headId: string | null =
    stringValue(trace.initial_state.head) ?? (nodes.length > 0 ? "node-0" : null);
  let tailId: string | null =
    stringValue(trace.initial_state.tail) ??
    (nodes.length > 0 ? `node-${nodes.length - 1}` : null);
  let allocatedId: string | null = null;
  let lastVisitedId: string | null = null;
  let foundNodeId: string | null = null;
  let traversalDirection: "forward" | "backward" | null = null;

  const frames: DllAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Starting List",
      explanation:
        nodes.length === 0
          ? "Starting with an empty doubly linked list: both head and tail point to NULL."
          : `Starting with ${nodes.length} node${nodes.length > 1 ? "s" : ""}: head points to ${nodes[0].value}, tail points to ${nodes[nodes.length - 1].value}.`,
      pointerSummary: buildSummary(nodes, headId, tailId, {}),
      headId,
      tailId,
      nodes: cloneNodes(nodes),
      pointers: {},
      highlightedEdge: null,
      activeLineId: "init",
      traversalDirection: null,
    },
  ];

  for (let i = 0; i < trace.events.length; i++) {
    const event = trace.events[i];
    const payload = event.payload ?? {};
    const operation = trace.operation;
    let pointers: DllAnimationFrame["pointers"] = {};
    let highlightedEdge: DllPointerEdge | null = null;
    let activeLineId: string | null = null;
    let stepLabel = event.event_type.replaceAll("_", " ");
    let explanation = "";
    let isError = false;

    nodes = nodes.map((node) =>
      node.role === "visiting" ? { ...node, role: "normal" } : node,
    );

    switch (event.event_type) {
      case "ALLOCATE_NODE": {
        activeLineId = "alloc";
        const id = event.node_id ?? `node-${nodes.length}`;
        const value =
          numberValue(payload.value) ?? context.requestedValue ?? 0;
        const address =
          stringValue(payload.address) ?? id;
        const existing = nodes.find((node) => node.id === id);
        const allocated: DllVisualNode = {
          id,
          value,
          address,
          prevId: existing?.prevId ?? null,
          nextId: existing?.nextId ?? null,
          role: "new",
        };
        nodes = existing
          ? nodes.map((node) => (node.id === id ? allocated : node))
          : [...nodes, allocated];
        allocatedId = id;
        pointers = { newNode: id };
        stepLabel = "Allocate New Node";
        explanation = `Allocated a new node for value ${value} at ${address}. Both its prev and next pointers start as NULL.`;
        break;
      }

      case "VISIT_NODE": {
        const id = event.node_id;
        if (id) lastVisitedId = id;
        nodes = nodes.map((node) =>
          node.id === id && node.role === "normal"
            ? { ...node, role: "visiting" }
            : node,
        );
        const label = nodeValueLabel(nodes, id);
        const direction =
          stringValue(payload.direction) ?? stringValue(event.pointers?.dir);
        if (direction === "forward" || direction === "backward") {
          activeLineId = direction === "backward" ? "retreat" : "advance";
          traversalDirection = direction;
          pointers = { curr: id };
          stepLabel = direction === "backward" ? "Visit Node (Backward)" : "Visit Node (Forward)";
          explanation = `Step ${(numberValue(payload.index) ?? 0) + 1}: reading node ${label} moving ${direction} via ${direction === "backward" ? "prev" : "next"} pointer.`;
        } else if (payload.desc === "target_to_delete" || payload.desc === "target_at_position" || payload.desc === "value_found_unlinking") {
          activeLineId = "find_pos";
          pointers = { curr: id };
          stepLabel = "Target Identified";
          explanation = `Located node ${label} as the target to operate on.`;
        } else if (operation.includes("SEARCH")) {
          activeLineId = "loop";
          pointers = { curr: id, newNode: allocatedId };
          stepLabel = "Visit Node";
          explanation = id ? `Examining node ${label}.` : "Traversing the doubly linked list.";
        } else if (operation.includes("TRAVERSE")) {
          activeLineId = "visit";
          pointers = { curr: id, newNode: allocatedId };
          stepLabel = "Visit Node";
          explanation = id ? `Examining node ${label}.` : "Traversing the doubly linked list.";
        } else if (operation.includes("AT")) {
          activeLineId = "find_pos";
          pointers = { curr: id, newNode: allocatedId };
          stepLabel = "Visit Node";
          explanation = id ? `Examining node ${label}.` : "Traversing the doubly linked list.";
        } else {
          activeLineId = "loop";
          pointers = { curr: id, newNode: allocatedId };
          stepLabel = "Visit Node";
          explanation = id
            ? `Examining node ${label}.`
            : "Traversing the doubly linked list.";
        }
        break;
      }

      case "COMPARE": {
        const id = event.node_id;
        const nodeValue = numberValue(payload.node_value);
        const target = numberValue(payload.target);
        const matched = nodeValue !== null && target !== null && nodeValue === target;
        activeLineId = matched ? "compare" : "advance";
        if (id) {
          pointers = { curr: id };
          nodes = nodes.map((node) =>
            node.id === id
              ? { ...node, role: matched ? "found" : "visiting" }
              : node,
          );
          if (matched) foundNodeId = id;
        }
        stepLabel = matched ? "Match Found!" : "Compare Value";
        explanation = matched
          ? `Found target ${target} at position ${numberValue(payload.index) ?? 0}! Node matches.`
          : `At position ${numberValue(payload.index) ?? 0}: node value ${nodeValue} ≠ ${target}. Continuing search.`;
        break;
      }

      case "SET_NEXT": {
        if (operation === "INSERT_FRONT") activeLineId = "set_next";
        else if (operation === "INSERT_BACK") activeLineId = "set_next";
        else if (operation === "INSERT_AT") activeLineId = "set_next";
        else if (operation === "DELETE_BACK") activeLineId = "unlink_next";
        else if (operation === "DELETE_AT") activeLineId = "link_prev";
        else activeLineId = "set_next";

        const id = event.node_id;
        let target = pointerOr(event, "next", null);
        if (rawPointer(event, "next") === undefined) {
          if (operation === "INSERT_FRONT" || (operation === "INSERT_AT" && context.requestedPosition === 0)) {
            target = headId;
          } else if (operation === "INSERT_BACK" || (operation === "INSERT_AT" && context.requestedPosition === nodes.length - 1)) {
            target = allocatedId;
          } else if (operation === "INSERT_AT") {
            target = nodes[context.requestedPosition ?? 1]?.id ?? lastVisitedId;
          } else if (operation === "DELETE_BACK" || operation === "DELETE_FRONT") {
            target = null;
          }
        }
        if (id) {
          nodes = nodes.map((node) =>
            node.id === id ? { ...node, nextId: target } : node,
          );
          highlightedEdge = { fromId: id, direction: "next" };
        }
        pointers = { curr: id, next: target, newNode: allocatedId };
        stepLabel = "Connect Next Pointer";
        explanation = `Updated ${nodeValueLabel(nodes, id)}'s next pointer to ${nodeValueLabel(nodes, target)}.`;
        break;
      }

      case "SET_PREVIOUS": {
        if (operation === "INSERT_FRONT") activeLineId = "set_prev";
        else if (operation === "INSERT_BACK") activeLineId = "set_prev";
        else if (operation === "INSERT_AT") activeLineId = "link_succ";
        else if (operation === "DELETE_FRONT") activeLineId = "unlink_prev";
        else if (operation === "DELETE_AT") activeLineId = "link_next";
        else activeLineId = "set_prev";

        const id = event.node_id;
        let target = pointerOr(event, "prev", null);
        if (rawPointer(event, "prev") === undefined) {
          if (operation === "INSERT_FRONT" || (operation === "INSERT_AT" && context.requestedPosition === 0)) {
            target = id === allocatedId ? null : allocatedId;
          } else if (operation === "INSERT_BACK" || (operation === "INSERT_AT" && context.requestedPosition === nodes.length - 1)) {
            target = id === allocatedId ? tailId : allocatedId;
          } else if (operation === "INSERT_AT") {
            target = nodes[(context.requestedPosition ?? 1) - 1]?.id ?? tailId;
          } else if (operation === "DELETE_FRONT") {
            target = null;
          }
        }
        if (id) {
          nodes = nodes.map((node) =>
            node.id === id ? { ...node, prevId: target } : node,
          );
          highlightedEdge = { fromId: id, direction: "prev" };
        }
        pointers = { curr: id, prev: target, newNode: allocatedId };
        stepLabel = "Connect Previous Pointer";
        explanation = `Updated ${nodeValueLabel(nodes, id)}'s prev pointer to ${nodeValueLabel(nodes, target)}.`;
        break;
      }

      case "UPDATE_HEAD": {
        if (payload.action === "init_empty" || operation === "CREATE_LIST") {
          activeLineId = "init";
          nodes = [];
          headId = null;
          tailId = null;
          allocatedId = null;
          explanation = "Initialized an empty doubly linked list: head and tail both point to NULL.";
        } else {
          if (operation === "INSERT_FRONT") activeLineId = "update_head";
          else if (operation === "DELETE_FRONT") activeLineId = "advance_head";
          else if (operation === "REVERSE") activeLineId = "swap_ends";
          else activeLineId = "update_head";

          const pointerHead = rawPointer(event, "head");
          const pointerTail = rawPointer(event, "tail");
          headId = pointerHead !== undefined ? pointerHead : event.node_id;
          if (pointerTail !== undefined) tailId = pointerTail;
          pointers = { curr: headId, tail: tailId };
          explanation = headId
            ? `Shifted head pointer to node ${nodeValueLabel(nodes, headId)}.`
            : "List is now empty: head pointer updated to NULL.";
        }
        stepLabel = "Update Head Pointer";
        break;
      }

      case "UPDATE_TAIL": {
        if (operation === "CREATE_LIST") activeLineId = "init";
        else if (operation === "INSERT_BACK") activeLineId = "update_tail";
        else if (operation === "DELETE_BACK") activeLineId = "retreat_tail";
        else if (operation === "REVERSE") activeLineId = "swap_ends";
        else activeLineId = "update_tail";

        const pointerTail = rawPointer(event, "tail");
        const pointerHead = rawPointer(event, "head");
        tailId = pointerTail !== undefined ? pointerTail : event.node_id;
        if (pointerHead !== undefined) headId = pointerHead;
        pointers = { curr: tailId, tail: tailId };
        stepLabel = "Update Tail Pointer";
        explanation = tailId
          ? `Shifted tail pointer to node ${nodeValueLabel(nodes, tailId)}.`
          : "List is now empty: tail pointer updated to NULL.";
        break;
      }

      case "UPDATE_POINTER": {
        activeLineId = "swap";
        const id = event.node_id;
        const previous = pointerOr(event, "prev", null);
        const next = pointerOr(event, "next", null);
        if (id) {
          nodes = nodes.map((node) => {
            if (node.id !== id) return node;
            return {
              ...node,
              prevId: rawPointer(event, "prev") !== undefined ? previous : node.nextId,
              nextId: rawPointer(event, "next") !== undefined ? next : node.prevId,
              role: "visiting",
            };
          });
          pointers = { curr: id, prev: previous, next };
        }
        stepLabel = "Swap Prev & Next Pointers";
        explanation = `Swapped prev and next pointers of node ${nodeValueLabel(nodes, id)}. Forward and backward arrows reversed!`;
        break;
      }

      case "RELEASE_NODE": {
        activeLineId = "free";
        const id = event.node_id;
        const target = id ? nodes.find((node) => node.id === id) : undefined;
        if (id && target) {
          const oldPrevId = target.prevId;
          const oldNextId = target.nextId;
          nodes = nodes.map((node) => {
            if (node.id === id) return { ...node, role: "freed", prevId: null, nextId: null };
            if (node.id === oldPrevId && node.nextId === id) {
              return { ...node, nextId: oldNextId };
            }
            if (node.id === oldNextId && node.prevId === id) {
              return { ...node, prevId: oldPrevId };
            }
            return node;
          });
          pointers = { curr: id };
        }
        stepLabel = "Free Node Memory";
        explanation = `Called free() on node ${nodeValueLabel(nodes, id)}, safely returning its allocated memory to the heap.`;
        break;
      }

      case "TRAVERSE_COMPLETE": {
        activeLineId = "done";
        const rawDirection = stringValue(payload.direction);
        const direction: "forward" | "backward" =
          rawDirection === "backward"
            ? "backward"
            : rawDirection === "forward"
              ? "forward"
              : (traversalDirection ?? "forward");
        traversalDirection = direction;
        stepLabel = "Traversal Complete";
        explanation =
          traversalDirection === "backward"
            ? "Backward traversal finished: reached head node, whose prev pointer is NULL."
            : "Forward traversal finished: reached tail node, whose next pointer is NULL.";
        break;
      }

      case "OPERATION_ERROR": {
        isError = true;
        stepLabel = "Operation Error";
        const error = stringValue(payload.error);
        if (error === "empty_list") {
          explanation = "Cannot delete: list is empty (head is NULL).";
        } else if (error === "out_of_bounds") {
          explanation = "Position is out of bounds for the current list size.";
        } else if (error === "not_found" || error === "target_not_found") {
          explanation = "The requested value was not found in the list.";
        } else {
          explanation = trace.validation.message || "Operation failed.";
        }
        break;
      }

      case "OPERATION_COMPLETE": {
        if (operation === "SEARCH") {
          activeLineId = payload.found ? "compare" : "not_found";
        } else {
          activeLineId = "done";
        }
        const finalValues = trace.final_state.nodes ?? [];
        const finalHead = stringValue(trace.final_state.head);
        const finalTail = stringValue(trace.final_state.tail);
        headId = finalHead ?? headId;
        tailId = finalTail ?? tailId;

        if (payload.found === true && event.node_id) foundNodeId = event.node_id;
        const active = orderDllNodes(
          nodes.filter((node) => node.role !== "freed" && node.role !== "detached"),
          headId,
        );
        const finalNodes: DllVisualNode[] = [];
        finalValues.forEach((value, idx) => {
          const candidate = active[idx];
          if (candidate) {
            finalNodes.push({
              ...candidate,
              value,
              role: candidate.id === foundNodeId ? "found" : "normal",
            });
          } else {
            const id = `node-${idx}`;
            finalNodes.push({
              id,
              value,
              address: id,
              prevId: idx > 0 ? finalNodes[idx - 1].id : null,
              nextId: idx < finalValues.length - 1 ? `node-${idx + 1}` : null,
              role: "normal",
            });
          }
        });
        nodes = finalNodes;
        if (finalValues.length === 0) {
          headId = null;
          tailId = null;
        } else {
          tailId = finalTail ?? finalNodes[finalNodes.length - 1].id;
        }
        allocatedId = null;

        stepLabel = "Operation Complete";
        if (payload.found === true) {
          explanation = "Search succeeded! Target value found in the doubly linked list.";
        } else if (payload.found === false) {
          explanation = "Search complete: target value was not found in the list.";
        } else if (operation === "CREATE_LIST") {
          explanation = "Empty Doubly Linked List created (head = NULL, tail = NULL).";
        } else if (operation === "REVERSE") {
          explanation = "All node pointers swapped and head/tail inverted: Doubly Linked List is reversed!";
        } else if (operation === "DISPLAY") {
          explanation = nodes.length
            ? `Displaying ${nodes.length} node(s) in both directions.`
            : "List is currently empty (head and tail are NULL).";
        } else if (operation === "TRAVERSE_FORWARD" || operation === "TRAVERSE_BACKWARD") {
          explanation = `Traversal finished across ${nodes.length} node(s).`;
        } else {
          explanation = `Operation executed successfully. Current size: ${trace.final_state.size} node(s).`;
        }
        break;
      }

      default: {
        explanation = `Step ${event.step}: ${event.event_type}`;
        break;
      }
    }

    const ordered = orderDllNodes(nodes, headId);
    frames.push({
      stepIndex: i + 1,
      eventType: event.event_type,
      stepLabel,
      explanation,
      pointerSummary: buildSummary(ordered, headId, tailId, pointers),
      headId,
      tailId,
      nodes: cloneNodes(ordered),
      pointers,
      highlightedEdge,
      activeLineId,
      traversalDirection,
      isError,
    });
  }

  return frames;
}
