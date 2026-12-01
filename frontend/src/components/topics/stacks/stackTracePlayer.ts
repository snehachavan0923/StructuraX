import type { ExecutionTrace } from "../../../lib/api";

export type StackNodeRole = "normal" | "new" | "top" | "visiting" | "popping" | "freed";

export interface StackVisualItem {
  id: string;
  value: number;
  address: string;
  role: StackNodeRole;
}

export interface StackCoreFrame {
  kind: "core_stack";
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  implMode: "array" | "linked_list";
  capacity: number;
  topIndex: number;
  items: StackVisualItem[];
  beforeItems: number[];
  afterItems: number[];
  resultValue?: number | null;
  statusFlag?: string | null;
  activeLineId?: string | null;
  isError?: boolean;
  isNativeEngine: true;
}

function addressForIndex(idx: number): string {
  return `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`;
}

export function buildStackTraceFrames(trace: ExecutionTrace): StackCoreFrame[] {
  const implMode: "array" | "linked_list" =
    trace.initial_state.impl === "linked_list" || trace.final_state.impl === "linked_list"
      ? "linked_list"
      : "array";
  const capacity = trace.initial_state.capacity ?? trace.final_state.capacity ?? 5;
  const initialNodes = trace.initial_state.nodes ?? [];
  const finalNodes = trace.final_state.nodes ?? initialNodes;

  let items: StackVisualItem[] = initialNodes.map((val, idx) => ({
    id: implMode === "array" ? `slot-${idx}` : `node-${idx}`,
    value: val,
    address: addressForIndex(idx),
    role: idx === initialNodes.length - 1 ? "top" : "normal",
  }));
  let topIndex = items.length - 1;

  const frames: StackCoreFrame[] = [
    {
      kind: "core_stack",
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Initial Stack State",
      explanation:
        items.length === 0
          ? `Starting with an empty ${implMode === "array" ? "Array" : "Linked List"} stack (${implMode === "array" ? "top = -1" : "top = NULL"}).`
          : `Starting stack from bottom to top: [${initialNodes.join(", ")}]. TOP points to ${initialNodes[initialNodes.length - 1]}.`,
      pointerSummary:
        implMode === "array"
          ? `top = ${topIndex} / cap ${capacity}`
          : `top → ${items.length > 0 ? items[items.length - 1].value : "NULL"}`,
      implMode,
      capacity,
      topIndex,
      items: items.map((x) => ({ ...x })),
      beforeItems: initialNodes,
      afterItems: finalNodes,
      activeLineId: "init",
      isNativeEngine: true,
    },
  ];

  const events = trace.events ?? [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const pl = ev.payload ?? {};
    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = trace.validation.message;
    let activeLineId: string | null = null;
    let isError = false;
    let resultValue: number | null | undefined = undefined;
    let statusFlag: string | null = null;

    // Reset transient visiting/new roles
    items = items.map((item, idx) => ({
      ...item,
      role: idx === topIndex ? "top" : "normal",
    }));

    switch (ev.event_type) {
      case "UPDATE_TOP": {
        const action = typeof pl.action === "string" ? pl.action : "";
        if (action === "init_array" || action === "init_linked") {
          activeLineId = action === "init_array" ? "update_top" : "init";
          items = [];
          topIndex = -1;
          stepLabel = "Initialize Empty Stack";
          explanation =
            implMode === "array"
              ? "Set array index top = -1 (no slots occupied)."
              : "Set top pointer = NULL and freed prior nodes.";
        } else if (action === "increment_top") {
          activeLineId = "top_inc";
          topIndex = typeof pl.top_index === "number" ? pl.top_index : topIndex + 1;
          stepLabel = `Increment TOP (${topIndex})`;
          explanation = `Moved array top index up to ${topIndex} before storing the new value.`;
        } else if (action === "decrement_top") {
          activeLineId = "top_dec";
          topIndex = typeof pl.top_index === "number" ? pl.top_index : topIndex - 1;
          items = items.slice(0, Math.max(0, topIndex + 1)).map((item, idx) => ({
            ...item,
            role: idx === topIndex ? "top" : "normal",
          }));
          resultValue = typeof pl.popped_value === "number" ? pl.popped_value : undefined;
          stepLabel = `Decrement TOP (${topIndex})`;
          explanation = `Decremented top index to ${topIndex}; slot ${topIndex + 1} is logically discarded.`;
        } else if (action === "move_top_ptr") {
          activeLineId = "update_top";
          topIndex = items.length - 1;
          stepLabel = "Update top = new_node";
          explanation = `Redirected top pointer to the newly pushed node (${pl.value}).`;
        } else if (action === "advance_top_next") {
          activeLineId = "update_top";
          topIndex = Math.max(-1, items.length - 2);
          stepLabel = "Advance top = top->next";
          explanation = `Updated top pointer downward before freeing old node (${pl.popped_value}).`;
        }
        break;
      }

      case "ALLOCATE_NODE": {
        const val = Number(pl.value ?? 0);
        const action = typeof pl.action === "string" ? pl.action : "";
        if (action === "store_slot") {
          activeLineId = "store_item";
          const slotIdx = typeof pl.index === "number" ? pl.index : items.length;
          items = [
            ...items.slice(0, slotIdx).map((it) => ({ ...it, role: "normal" as const })),
            {
              id: `slot-${slotIdx}`,
              value: val,
              address: addressForIndex(slotIdx),
              role: "new" as const,
            },
          ];
          topIndex = slotIdx;
          stepLabel = `Store stack[${slotIdx}] = ${val}`;
          explanation = `Placed ${val} directly into array slot index ${slotIdx}.`;
        } else {
          activeLineId = "alloc";
          const nid = ev.node_id ?? `node-${items.length}`;
          items = [
            ...items.map((it) => ({ ...it, role: "normal" as const })),
            {
              id: nid,
              value: val,
              address: addressForIndex(items.length),
              role: "new" as const,
            },
          ];
          stepLabel = `Allocate Node (${val})`;
          explanation = `Allocated heap memory for new node storing ${val}.`;
        }
        break;
      }

      case "SET_NEXT": {
        activeLineId = "set_next";
        stepLabel = "Link new_node->next = top";
        explanation = "Connected the new node's next pointer down to the previous top node.";
        break;
      }

      case "VISIT_NODE": {
        const action = typeof pl.action === "string" ? pl.action : "";
        if (action === "read_pop" || action === "hold_temp_top") {
          activeLineId = action === "read_pop" ? "read_top" : "temp";
          if (items.length > 0) {
            items[items.length - 1] = { ...items[items.length - 1], role: "popping" };
            resultValue = items[items.length - 1].value;
          }
          stepLabel = `Select Top Item (${pl.value ?? ""})`;
          explanation =
            action === "read_pop"
              ? `Read top value ${pl.value} at index ${pl.index} before decrementing top.`
              : `Saved reference temp = top (${pl.value}) so memory can be freed after moving top.`;
        } else if (pl.empty === true) {
          activeLineId = "visit_slot";
          stepLabel = "Stack Empty";
          explanation = "Nothing to display: stack is empty.";
        } else {
          activeLineId = "visit_slot";
          const targetVal = Number(pl.value ?? 0);
          items = items.map((it) =>
            it.id === ev.node_id || it.value === targetVal
              ? { ...it, role: "visiting" }
              : it,
          );
          stepLabel = `Visit ${targetVal}`;
          explanation = `Displayed element ${targetVal} during LIFO top-to-bottom traversal.`;
        }
        break;
      }

      case "RELEASE_NODE": {
        activeLineId = "free";
        if (items.length > 0) {
          items = items.slice(0, items.length - 1);
        }
        topIndex = items.length - 1;
        stepLabel = `free(temp) (${pl.freed_value ?? ""})`;
        explanation = `Released removed top node (${pl.freed_value ?? ""}) back to heap memory.`;
        break;
      }

      case "PEEK_VALUE": {
        activeLineId = "peek_val";
        resultValue = typeof pl.value === "number" ? pl.value : undefined;
        if (items.length > 0) {
          items[items.length - 1] = { ...items[items.length - 1], role: "visiting" };
        }
        stepLabel = `Peek Top = ${resultValue ?? ""}`;
        explanation = `Inspected top element (${resultValue ?? ""}) without altering the stack.`;
        break;
      }

      case "CHECK_STATUS": {
        activeLineId = "check_status";
        const check = typeof pl.check === "string" ? pl.check : "";
        const res = Boolean(pl.result);
        statusFlag =
          check === "is_empty"
            ? res
              ? "isEmpty() = TRUE"
              : "isEmpty() = FALSE"
            : pl.unbounded
              ? "isFull() = FALSE (Dynamic Linked List)"
              : res
                ? "isFull() = TRUE"
                : "isFull() = FALSE";
        stepLabel = statusFlag;
        explanation = trace.validation.message;
        break;
      }

      case "OPERATION_ERROR": {
        const err = typeof pl.error === "string" ? pl.error : "";
        activeLineId = err === "overflow" ? "overflow" : "underflow";
        isError = true;
        stepLabel = err === "overflow" ? "Stack Overflow!" : "Stack Underflow!";
        explanation = trace.validation.message;
        break;
      }

      case "OPERATION_COMPLETE": {
        activeLineId = "done";
        items = finalNodes.map((val, idx) => ({
          id: implMode === "array" ? `slot-${idx}` : `node-${idx}`,
          value: val,
          address: addressForIndex(idx),
          role: idx === finalNodes.length - 1 ? "top" : "normal",
        }));
        topIndex = items.length - 1;
        resultValue = trace.final_state.result_value ?? resultValue;
        stepLabel = `${trace.operation} Complete`;
        explanation = trace.validation.message;
        break;
      }

      default:
        explanation = trace.validation.message;
        break;
    }

    const ptrSummary =
      implMode === "array"
        ? `top = ${topIndex} / max ${capacity - 1}  •  size = ${items.length}`
        : `top → ${items.length > 0 ? items[items.length - 1].value : "NULL"}  •  size = ${items.length}`;

    frames.push({
      kind: "core_stack",
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary: ptrSummary,
      implMode,
      capacity,
      topIndex,
      items: items.map((x) => ({ ...x })),
      beforeItems: initialNodes,
      afterItems: finalNodes,
      resultValue,
      statusFlag,
      activeLineId,
      isError,
      isNativeEngine: true,
    });
  }

  return frames;
}
