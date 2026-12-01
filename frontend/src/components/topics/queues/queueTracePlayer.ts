import type { ExecutionTrace } from "../../../lib/api";

export type QueueImplMode =
  | "linear_array"
  | "linked_list"
  | "circular"
  | "deque"
  | "priority";

export type QueueCellRole = "empty" | "vacated" | "normal" | "new" | "visiting" | "dequeuing" | "comparing";

export interface QueueSlotCell {
  index: number;
  value: number | null;
  priority?: number;
  role: QueueCellRole;
  isFront: boolean;
  isRear: boolean;
}

export interface QueueLinkedNode {
  id: string;
  value: number;
  address: string;
  role: "normal" | "new" | "visiting" | "dequeuing";
}

export interface QueueAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  implMode: QueueImplMode;
  capacity: number;
  frontIndex: number;
  rearIndex: number;
  wraparound: boolean;
  slots: QueueSlotCell[];
  linkedNodes: QueueLinkedNode[];
  beforeItems: number[];
  afterItems: number[];
  afterFrontIndex: number;
  afterRearIndex: number;
  afterPriorities?: number[];
  resultValue?: number | null;
  activeLineId?: string | null;
  isError?: boolean;
  isNativeEngine: true;
}

function addressForIndex(idx: number): string {
  return `0x${(0x20 + idx * 16).toString(16).toUpperCase()}`;
}

function normalizeImpl(raw?: string): QueueImplMode {
  if (raw === "linked_list") return "linked_list";
  if (raw === "circular") return "circular";
  if (raw === "deque") return "deque";
  if (raw === "priority") return "priority";
  return "linear_array";
}

function buildSlotsFromState(
  implMode: QueueImplMode,
  capacity: number,
  frontIndex: number,
  rearIndex: number,
  rawSlots: (number | null)[] | undefined,
  activeNodes: number[],
  activePriorities: number[] | undefined,
  highlightIdx?: number,
  highlightRole: QueueCellRole = "visiting"
): QueueSlotCell[] {
  const result: QueueSlotCell[] = [];

  if (implMode === "priority") {
    for (let i = 0; i < capacity; i++) {
      const val = i < activeNodes.length ? activeNodes[i] : null;
      const isOccupied = val !== null;
      result.push({
        index: i,
        value: val,
        priority: isOccupied ? (activePriorities?.[i] ?? i + 1) : undefined,
        role:
          highlightIdx === i
            ? highlightRole
            : isOccupied
              ? "normal"
              : "empty",
        isFront: i === frontIndex && isOccupied,
        isRear: i === rearIndex && isOccupied,
      });
    }
    return result;
  }

  for (let i = 0; i < capacity; i++) {
    const val = rawSlots ? (rawSlots[i] ?? null) : (i >= frontIndex && i <= rearIndex && frontIndex >= 0 ? activeNodes[i - frontIndex] ?? null : null);
    const isOccupied = val !== null;
    const isVacatedLinear =
      implMode === "linear_array" && !isOccupied && frontIndex > 0 && i < frontIndex;

    let role: QueueCellRole = isOccupied ? "normal" : isVacatedLinear ? "vacated" : "empty";
    if (highlightIdx === i) {
      role = highlightRole;
    }

    result.push({
      index: i,
      value: val,
      role,
      isFront: i === frontIndex && frontIndex >= 0,
      isRear: i === rearIndex && rearIndex >= 0,
    });
  }
  return result;
}

function buildLinkedFromList(
  nodes: number[],
  highlightIdx?: number,
  role: QueueLinkedNode["role"] = "visiting"
): QueueLinkedNode[] {
  return nodes.map((val, idx) => ({
    id: `qnode-${idx}-${val}`,
    value: val,
    address: addressForIndex(idx),
    role: highlightIdx === idx ? role : "normal",
  }));
}

export function buildQueueTraceFrames(trace: ExecutionTrace): QueueAnimationFrame[] {
  const implMode = normalizeImpl(trace.final_state.impl ?? trace.initial_state.impl);
  const capacity = trace.final_state.capacity ?? trace.initial_state.capacity ?? 5;

  const initNodes = trace.initial_state.nodes ?? [];
  const initPrios = trace.initial_state.priorities ?? [];
  const initFront = trace.initial_state.front_index ?? (initNodes.length > 0 ? 0 : -1);
  const initRear = trace.initial_state.rear_index ?? (initNodes.length > 0 ? initNodes.length - 1 : -1);
  const initSlotsRaw = trace.initial_state.slots;

  const finalNodes = trace.final_state.nodes ?? initNodes;
  const finalPrios = trace.final_state.priorities ?? initPrios;
  const finalFront = trace.final_state.front_index ?? -1;
  const finalRear = trace.final_state.rear_index ?? -1;
  const finalSlotsRaw = trace.final_state.slots;

  let curFront = initFront;
  let curRear = initRear;
  let curSlotsRaw: (number | null)[] = initSlotsRaw
    ? [...initSlotsRaw]
    : Array.from({ length: capacity }, (_, i) => (i < initNodes.length ? initNodes[i] : null));
  let curNodes = [...initNodes];
  let curPrios = [...initPrios];
  let curLinked = buildLinkedFromList(initNodes);

  const initPointerText =
    implMode === "linked_list"
      ? `front -> ${initNodes.length > 0 ? initNodes[0] : "NULL"} | rear -> ${initNodes.length > 0 ? initNodes[initNodes.length - 1] : "NULL"}`
      : `front = ${initFront} | rear = ${initRear} | cap = ${capacity}`;

  const frames: QueueAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Initial Queue State",
      explanation:
        initNodes.length === 0
          ? `Starting with an empty ${implMode.replace("_", " ")} queue.`
          : `Starting queue in FIFO order: [${initNodes.join(", ")}] (${initPointerText}).`,
      pointerSummary: initPointerText,
      implMode,
      capacity,
      frontIndex: curFront,
      rearIndex: curRear,
      wraparound: false,
      slots: buildSlotsFromState(implMode, capacity, curFront, curRear, curSlotsRaw, curNodes, curPrios),
      linkedNodes: curLinked,
      beforeItems: initNodes,
      afterItems: finalNodes,
      afterFrontIndex: finalFront,
      afterRearIndex: finalRear,
      afterPriorities: finalPrios,
      activeLineId: "check_full",
      isNativeEngine: true,
    },
  ];

  const opName = trace.operation.toUpperCase();
  const events = trace.events ?? [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const pl = ev.payload ?? {};
    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = trace.validation.message;
    let activeLineId: string | null = null;
    let isError = false;
    let wraparound = Boolean(pl.wraparound);
    let highlightIdx: number | undefined = undefined;
    let highlightRole: QueueCellRole = "visiting";
    let resultValue: number | null | undefined = undefined;

    switch (ev.event_type) {
      case "OPERATION_ERROR": {
        isError = true;
        stepLabel = pl.error === "overflow" ? "Queue Overflow Blocked" : "Queue Underflow Blocked";
        explanation = trace.validation.message;
        activeLineId = pl.error === "overflow" ? "check_full" : "check_empty";
        break;
      }

      case "COMPARE": {
        const idx = typeof pl.index === "number" ? pl.index : 0;
        highlightIdx = idx;
        highlightRole = "comparing";
        activeLineId = "compare_prio";
        stepLabel = `Compare Priority P${pl.new_prio ?? "?"} vs slot[${idx}] (P${pl.existing_prio ?? "?"})`;
        explanation = `Checking slot[${idx}] priority P${pl.existing_prio ?? "?"} against incoming P${pl.new_prio ?? "?"} (lower number = higher priority).`;
        break;
      }

      case "UPDATE_FRONT": {
        if (typeof pl.front === "number") curFront = pl.front;
        if (typeof pl.rear === "number") curRear = pl.rear;

        if (pl.action === "first_enqueue") {
          stepLabel = "Activate Front = 0";
          explanation = "Queue was empty; setting front = 0 (and rear = 0).";
          activeLineId = "first_init";
        } else if (pl.action === "insert_front_wrap") {
          stepLabel = wraparound ? `Wrap Front -> Slot ${curFront}` : `Step Front -> Slot ${curFront}`;
          explanation = wraparound
            ? `Deque wraparound! front = (front - 1 + ${capacity}) % ${capacity} -> slot ${curFront}.`
            : `Stepping front backward to slot ${curFront}.`;
          activeLineId = "wrap_front";
          highlightIdx = curFront;
          highlightRole = "visiting";
        } else if (pl.action === "reset_empty") {
          curFront = -1;
          curRear = -1;
          curSlotsRaw = Array(capacity).fill(null);
          curNodes = [];
          stepLabel = "Reset Queue Empty";
          explanation = "Removed final item; queue markers reset to empty (-1).";
          activeLineId = "single_reset";
        } else if (pl.action === "advance_front") {
          stepLabel = wraparound
            ? `Circular Advance Front -> Slot ${curFront}`
            : `Advance Front -> Slot ${curFront}`;
          explanation =
            implMode === "linear_array"
              ? `front advanced to ${curFront}, leaving lower index vacated and unusable.`
              : `front advanced to ${curFront}${wraparound ? " via modulo wraparound" : ""}.`;
          activeLineId = "update_front";
          if (curFront >= 0 && curFront - 1 >= 0 && implMode === "linear_array") {
            curSlotsRaw[curFront - 1] = null;
          }
        } else if (pl.action === "advance_front_ptr") {
          stepLabel = "Advance front = front->next";
          explanation = "Linked queue front pointer moves to the second node.";
          activeLineId = "update_front";
        } else if (pl.action === "reset_rear_null") {
          curLinked = [];
          curNodes = [];
          curFront = -1;
          curRear = -1;
          stepLabel = "Reset front = NULL & rear = NULL";
          explanation = "Sole node removed, so rear is also reset to NULL to avoid dangling pointers.";
          activeLineId = "reset_rear";
        } else if (pl.action === "shift_front") {
          curNodes = [...finalNodes];
          curPrios = [...finalPrios];
          curSlotsRaw = finalSlotsRaw ? [...finalSlotsRaw] : curSlotsRaw;
          curFront = finalFront;
          curRear = finalRear;
          stepLabel = "Promote Next Priority Item";
          explanation = "Front element removed; next highest-priority item sits at FRONT.";
          activeLineId = "update_front";
        } else {
          curFront = finalFront;
          curRear = finalRear;
          curNodes = [...finalNodes];
          curSlotsRaw = finalSlotsRaw ? [...finalSlotsRaw] : curSlotsRaw;
          stepLabel = "Initialize Empty Queue";
          explanation = trace.validation.message;
          activeLineId = "check_full";
        }
        break;
      }

      case "UPDATE_REAR": {
        if (typeof pl.rear === "number") curRear = pl.rear;
        if (typeof pl.front === "number") curFront = pl.front;

        if (pl.action === "retreat_rear") {
          stepLabel = `Retreat Rear -> Slot ${curRear}`;
          explanation = `Deque deleted rear; rear stepped back to slot ${curRear}${wraparound ? " (wrapped)" : ""}.`;
          activeLineId = "wrap_rear";
        } else {
          stepLabel = wraparound
            ? `Circular Wrap Rear -> Slot ${curRear}`
            : `Advance Rear -> Slot ${curRear}`;
          explanation = wraparound
            ? `Modulo wraparound! rear = (rear + 1) % ${capacity} reused freed slot ${curRear}.`
            : `rear advanced to slot ${curRear} ready to store incoming item.`;
          activeLineId = "update_rear";
          highlightIdx = curRear;
          highlightRole = "visiting";
        }
        break;
      }

      case "ALLOCATE_NODE": {
        const val = typeof pl.value === "number" ? pl.value : 0;
        if (implMode === "linked_list") {
          curLinked = [...buildLinkedFromList(curNodes), { id: "new-node", value: val, address: addressForIndex(curNodes.length), role: "new" }];
          stepLabel = `malloc Node(${val})`;
          explanation = `Allocated new heap node storing ${val} with next = NULL.`;
          activeLineId = "alloc";
        } else {
          const idx = typeof pl.index === "number" ? pl.index : curRear;
          if (idx >= 0 && idx < capacity) {
            curSlotsRaw[idx] = val;
            highlightIdx = idx;
            highlightRole = "new";
          }
          if (implMode === "priority") {
            curNodes = [...finalNodes];
            curPrios = [...finalPrios];
            curSlotsRaw = finalSlotsRaw ? [...finalSlotsRaw] : curSlotsRaw;
            curFront = finalFront;
            curRear = finalRear;
            stepLabel = `Insert ${val} (P${pl.priority ?? 1}) at rank ${idx}`;
            explanation = `Shifted lower-priority entries right and inserted ${val} (P${pl.priority ?? 1}) at index ${idx}.`;
            activeLineId = "write_slot";
          } else {
            stepLabel = `Store ${val} at slot[${idx}]`;
            explanation = `Written ${val} into physical array slot[${idx}].`;
            activeLineId = "write_slot";
          }
        }
        break;
      }

      case "SET_NEXT": {
        stepLabel = pl.action === "first_node" ? "Link front = rear = newNode" : "Link rear->next = newNode";
        explanation =
          pl.action === "first_node"
            ? "First node becomes both front and rear."
            : "Current rear node now points to newNode.";
        activeLineId = "link_rear";
        break;
      }

      case "VISIT_NODE": {
        const val = typeof pl.value === "number" ? pl.value : undefined;
        const idx = typeof pl.index === "number" ? pl.index : undefined;
        if (implMode === "linked_list" && pl.action === "save_front") {
          curLinked = buildLinkedFromList(curNodes, 0, "dequeuing");
          stepLabel = `Save temp = front (${val ?? ""})`;
          explanation = `Saved reference to current front node (${val ?? ""}) before advancing front.`;
          activeLineId = "save_temp";
          resultValue = val;
        } else if (typeof idx === "number") {
          highlightIdx = idx;
          highlightRole = pl.action === "read_front" || pl.action === "read_rear" || pl.action === "dequeue_highest_prio" ? "dequeuing" : "visiting";
          stepLabel = `Visit slot[${idx}] (${val ?? ""})`;
          explanation =
            opName === "DEQUEUE" || opName === "DELETE_REAR"
              ? `Reading element ${val ?? ""} from slot[${idx}] before removal.`
              : `Visiting slot[${idx}] with value ${val ?? ""} in queue order.`;
          activeLineId = opName === "DISPLAY" ? "visit_slot" : "read_val";
          if (pl.action === "read_front" || pl.action === "read_rear") {
            resultValue = val;
            curSlotsRaw[idx] = null;
          }
        } else {
          stepLabel = "Inspect Empty Queue";
          explanation = "No elements present to display.";
          activeLineId = "visit_slot";
        }
        break;
      }

      case "RELEASE_NODE": {
        curNodes = [...finalNodes];
        curLinked = buildLinkedFromList(finalNodes);
        resultValue = typeof pl.freed_value === "number" ? pl.freed_value : undefined;
        stepLabel = `free(temp) [value ${pl.freed_value ?? ""}]`;
        explanation = `Released heap memory of old front node (${pl.freed_value ?? ""}).`;
        activeLineId = "free_node";
        break;
      }

      case "PEEK_VALUE": {
        resultValue = typeof pl.value === "number" ? pl.value : undefined;
        const idx = typeof pl.index === "number" ? pl.index : curFront;
        if (implMode === "linked_list") {
          curLinked = buildLinkedFromList(curNodes, opName === "PEEK_REAR" ? curNodes.length - 1 : 0, "visiting");
        } else if (idx >= 0) {
          highlightIdx = idx;
          highlightRole = "visiting";
        }
        stepLabel = `${opName === "PEEK_REAR" ? "Peek Rear" : "Peek Front"}: ${resultValue ?? ""}`;
        explanation = trace.validation.message;
        activeLineId = "peek_val";
        break;
      }

      case "CHECK_STATUS": {
        stepLabel = pl.check === "is_empty" ? "Check Empty Condition" : "Check Full Condition";
        explanation = trace.validation.message;
        activeLineId = "check_status";
        break;
      }

      case "OPERATION_COMPLETE": {
        curFront = finalFront;
        curRear = finalRear;
        curNodes = [...finalNodes];
        curPrios = [...finalPrios];
        curSlotsRaw = finalSlotsRaw ? [...finalSlotsRaw] : curSlotsRaw;
        curLinked = buildLinkedFromList(finalNodes);
        resultValue = trace.final_state.result_value ?? undefined;
        stepLabel = "Operation Complete";
        explanation = trace.validation.message;
        activeLineId = opName === "LINKED_DEQUEUE" ? "free_node" : "done";
        if (opName === "DEQUEUE" && implMode === "linked_list") activeLineId = "free_node";
        break;
      }

      default:
        break;
    }

    const pointerText =
      implMode === "linked_list"
        ? `front -> ${curNodes.length > 0 ? curNodes[0] : "NULL"} | rear -> ${curNodes.length > 0 ? curNodes[curNodes.length - 1] : "NULL"} | size = ${curNodes.length}`
        : `front = ${curFront} | rear = ${curRear} | size = ${curNodes.length}/${capacity}`;

    frames.push({
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary: pointerText,
      implMode,
      capacity,
      frontIndex: curFront,
      rearIndex: curRear,
      wraparound,
      slots: buildSlotsFromState(
        implMode,
        capacity,
        curFront,
        curRear,
        curSlotsRaw,
        curNodes,
        curPrios,
        highlightIdx,
        highlightRole
      ),
      linkedNodes: curLinked,
      beforeItems: initNodes,
      afterItems: finalNodes,
      afterFrontIndex: finalFront,
      afterRearIndex: finalRear,
      afterPriorities: finalPrios,
      resultValue,
      activeLineId,
      isError,
      isNativeEngine: true,
    });
  }

  return frames;
}
