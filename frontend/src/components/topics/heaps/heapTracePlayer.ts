import type { ExecutionTrace } from "../../../lib/api";

export type HeapImplMode = "max" | "min";

export type HeapCellRole =
  | "normal"
  | "comparing"
  | "swapping"
  | "allocated"
  | "root_action"
  | "sorted"
  | "visiting";

export interface HeapAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  implMode: HeapImplMode;
  capacity: number;
  items: number[];
  activeHeapSize: number;
  sortedFrom: number | null;
  highlightIndices: number[];
  roleByIndex: Record<number, HeapCellRole>;
  beforeItems: number[];
  afterItems: number[];
  resultValue?: number | null;
  activeLineId?: string | null;
  isError?: boolean;
  isNativeEngine: true;
}

export function buildHeapTraceFrames(trace: ExecutionTrace): HeapAnimationFrame[] {
  const implMode: HeapImplMode =
    trace.final_state.impl === "min_heap" || trace.initial_state.impl === "min_heap"
      ? "min"
      : "max";
  const capacity = trace.final_state.capacity ?? trace.initial_state.capacity ?? 7;
  const initNodes = trace.initial_state.nodes ?? [];
  const finalNodes = trace.final_state.nodes ?? initNodes;
  const finalSortedFrom = trace.final_state.sorted_from ?? null;
  const op = trace.operation.toUpperCase();

  let curItems = [...initNodes];
  let curHeapSize = curItems.length;
  let curSortedFrom: number | null = op === "HEAPSORT" ? curItems.length : null;

  const frames: HeapAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Initial Heap State",
      explanation:
        initNodes.length === 0
          ? `Starting with an empty ${implMode === "min" ? "Min Heap" : "Max Heap"} (size = 0, cap = ${capacity}).`
          : `Starting ${implMode === "min" ? "Min Heap" : "Max Heap"} array: [${initNodes.join(", ")}] (size = ${initNodes.length}/${capacity}).`,
      pointerSummary: `mode = ${implMode.toUpperCase()} | size = ${curHeapSize}/${capacity}`,
      implMode,
      capacity,
      items: [...curItems],
      activeHeapSize: curHeapSize,
      sortedFrom: curSortedFrom,
      highlightIndices: [],
      roleByIndex: {},
      beforeItems: initNodes,
      afterItems: finalNodes,
      activeLineId:
        op === "CREATE"
          ? "init"
          : op === "EXTRACT" || op === "PEEK" || op === "DISPLAY"
            ? "check_empty"
            : op === "BUILD_HEAP"
              ? "start_internal"
              : op === "HEAPSORT"
                ? "build_phase"
                : "check_full",
      isNativeEngine: true,
    },
  ];

  const events = trace.events ?? [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const pl = ev.payload ?? {};
    const roleByIndex: Record<number, HeapCellRole> = {};
    const highlightIndices: number[] = [];

    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = trace.validation.message;
    let activeLineId: string | null = null;
    let isError = false;
    let resultValue: number | null | undefined = undefined;

    switch (ev.event_type) {
      case "ALLOCATE_NODE": {
        const idx = typeof pl.index === "number" ? pl.index : curItems.length;
        const val = typeof pl.value === "number" ? pl.value : 0;
        curItems = [...curItems, val];
        curHeapSize = curItems.length;
        roleByIndex[idx] = "allocated";
        highlightIndices.push(idx);
        stepLabel = `Append ${val} at index ${idx}`;
        explanation = `Appended ${val} at next complete-tree leaf slot arr[${idx}] (parent = ${idx > 0 ? Math.floor((idx - 1) / 2) : "root"}).`;
        activeLineId = "append";
        break;
      }

      case "COMPARE": {
        const pIdx = typeof pl.parent_idx === "number" ? pl.parent_idx : 0;
        const cIdx = typeof pl.child_idx === "number" ? pl.child_idx : 0;
        roleByIndex[pIdx] = "comparing";
        roleByIndex[cIdx] = "comparing";
        highlightIndices.push(pIdx, cIdx);
        stepLabel = `Compare arr[${pIdx}]=${pl.parent_val ?? "?"} vs arr[${cIdx}]=${pl.child_val ?? "?"}`;
        explanation =
          pl.phase === "heapify_up"
            ? `Comparing child arr[${cIdx}] (${pl.child_val}) against parent arr[${pIdx}] (${pl.parent_val}).`
            : `Comparing node arr[${pIdx}] (${pl.parent_val}) against ${pl.side ?? "child"} arr[${cIdx}] (${pl.child_val}).`;
        activeLineId = pl.phase === "heapify_up" ? "compare_up" : "compare_down";
        break;
      }

      case "SWAP_NODES": {
        const fromIdx = typeof pl.from_idx === "number" ? pl.from_idx : 0;
        const toIdx = typeof pl.to_idx === "number" ? pl.to_idx : 0;
        if (pl.direction === "promote_last") {
          curItems[0] = curItems[curItems.length - 1];
          curItems = curItems.slice(0, curItems.length - 1);
          curHeapSize = curItems.length;
          roleByIndex[0] = "root_action";
          highlightIndices.push(0);
          stepLabel = `Promote Last Leaf arr[${fromIdx}] -> Root arr[0]`;
          explanation = `Moved last leaf (${curItems[0]}) to index 0 to preserve Complete Binary Tree shape.`;
          activeLineId = "move_last";
        } else {
          const tmp = curItems[fromIdx];
          curItems[fromIdx] = curItems[toIdx];
          curItems[toIdx] = tmp;
          roleByIndex[fromIdx] = "swapping";
          roleByIndex[toIdx] = "swapping";
          highlightIndices.push(fromIdx, toIdx);
          stepLabel = `Swap indices ${fromIdx} <-> ${toIdx}`;
          explanation =
            pl.direction === "up"
              ? `Bubbled element upward: swapped arr[${fromIdx}] and arr[${toIdx}].`
              : `Sifted element downward: swapped arr[${fromIdx}] and arr[${toIdx}].`;
          activeLineId = pl.direction === "up" ? "swap_up" : "swap_down";
        }
        break;
      }

      case "EXTRACT_ROOT": {
        resultValue = typeof pl.root_value === "number" ? pl.root_value : curItems[0];
        roleByIndex[0] = "root_action";
        highlightIndices.push(0);
        if (curItems.length === 1) {
          curItems = [];
          curHeapSize = 0;
        }
        stepLabel = `Extract Root ${resultValue}`;
        explanation = `Captured ${implMode === "min" ? "minimum" : "maximum"} root element ${resultValue} at index 0.`;
        activeLineId = "read_root";
        break;
      }

      case "SORTED_STEP": {
        const toIdx = typeof pl.to_idx === "number" ? pl.to_idx : curHeapSize - 1;
        const tmp = curItems[0];
        curItems[0] = curItems[toIdx];
        curItems[toIdx] = tmp;
        curHeapSize = typeof pl.sorted_from === "number" ? pl.sorted_from : toIdx;
        curSortedFrom = curHeapSize;
        roleByIndex[0] = "swapping";
        roleByIndex[toIdx] = "sorted";
        highlightIndices.push(0, toIdx);
        stepLabel = `Lock Sorted Slot [${toIdx}] = ${curItems[toIdx]}`;
        explanation = `Extracted root ${curItems[toIdx]} to sorted suffix index ${toIdx}; active heap shrinks to [0..${Math.max(0, curHeapSize - 1)}].`;
        activeLineId = "extract_swap";
        break;
      }

      case "PEEK_VALUE": {
        resultValue = typeof pl.value === "number" ? pl.value : curItems[0];
        roleByIndex[0] = "root_action";
        highlightIndices.push(0);
        stepLabel = `Peek Root: ${resultValue}`;
        explanation = trace.validation.message;
        activeLineId = "peek_root";
        break;
      }

      case "VISIT_NODE": {
        const idx = typeof pl.index === "number" ? pl.index : undefined;
        if (idx !== undefined) {
          roleByIndex[idx] = "visiting";
          highlightIndices.push(idx);
          stepLabel = `Inspect arr[${idx}] = ${pl.value ?? curItems[idx]}`;
          explanation = `Index ${idx}: left = ${2 * idx + 1}, right = ${2 * idx + 2}${idx > 0 ? `, parent = ${Math.floor((idx - 1) / 2)}` : " (ROOT)"}.`;
        } else {
          stepLabel = "Inspect Empty Heap";
          explanation = "Heap has 0 elements.";
        }
        activeLineId = "visit_item";
        break;
      }

      case "OPERATION_ERROR": {
        isError = true;
        stepLabel = pl.error === "overflow" ? "Heap Overflow Blocked" : "Heap Underflow Blocked";
        explanation = trace.validation.message;
        activeLineId = pl.error === "overflow" ? "check_full" : "check_empty";
        break;
      }

      case "OPERATION_COMPLETE": {
        curItems = [...finalNodes];
        curSortedFrom = finalSortedFrom ?? curSortedFrom;
        curHeapSize = op === "HEAPSORT" ? 0 : finalNodes.length;
        resultValue = trace.final_state.result_value ?? undefined;
        stepLabel = "Operation Complete";
        explanation = trace.validation.message;
        activeLineId = "done";
        break;
      }

      default:
        break;
    }

    if (curSortedFrom !== null) {
      for (let s = curSortedFrom; s < curItems.length; s++) {
        if (!roleByIndex[s]) roleByIndex[s] = "sorted";
      }
    }

    frames.push({
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary:
        op === "HEAPSORT"
          ? `activeHeap = ${curHeapSize} | sortedSuffix = ${curItems.length - curHeapSize} | n = ${curItems.length}`
          : `mode = ${implMode.toUpperCase()} | root = ${curItems[0] ?? "empty"} | size = ${curItems.length}/${capacity}`,
      implMode,
      capacity,
      items: [...curItems],
      activeHeapSize: curHeapSize,
      sortedFrom: curSortedFrom,
      highlightIndices,
      roleByIndex,
      beforeItems: initNodes,
      afterItems: finalNodes,
      resultValue,
      activeLineId,
      isError,
      isNativeEngine: true,
    });
  }

  return frames;
}
