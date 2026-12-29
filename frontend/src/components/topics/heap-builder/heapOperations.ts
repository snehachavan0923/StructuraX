import {
  deriveHeapArrayFromTree,
  heapLeftIndex,
  heapParentIndex,
  heapRightIndex,
  layoutHeapNodes,
  validateManualHeap,
  type HeapSortOrder,
  type ManualHeapNode,
} from "./heapBuilderCore";

export interface HeapOpStep {
  nodes: ManualHeapNode[];
  rootId: string | null;
  arrayValues: number[];
  comparingIndices: number[];
  swappingIndices: number[];
  activeIndices: number[];
  sortedFrom: number | null;
  explanation: string;
}

export interface HeapOpOutcome {
  steps: HeapOpStep[];
  finalNodes: ManualHeapNode[];
  finalRootId: string | null;
  extractedValue?: number;
  highlightIds: string[];
  message: string;
  error?: string;
}

function heapBetter(mode: "max" | "min", a: number, b: number): boolean {
  return mode === "min" ? a < b : a > b;
}

function snapshotFromParallel(
  ids: string[],
  vals: number[],
  canvasWidth: number,
): { nodes: ManualHeapNode[]; rootId: string | null } {
  if (ids.length === 0) return { nodes: [], rootId: null };
  const raw: ManualHeapNode[] = ids.map((id, i) => {
    const l = heapLeftIndex(i);
    const r = heapRightIndex(i);
    return {
      id,
      x: 0,
      y: 0,
      value: vals[i],
      leftId: l < ids.length ? ids[l] : null,
      rightId: r < ids.length ? ids[r] : null,
    };
  });
  return {
    nodes: layoutHeapNodes(raw, ids, canvasWidth),
    rootId: ids[0],
  };
}

function extractCurrentParallel(
  nodes: ManualHeapNode[],
  rootId: string | null,
): { ok: true; ids: string[]; vals: number[] } | { ok: false; error: string } {
  if (nodes.length === 0) return { ok: true, ids: [], vals: [] };
  const mapping = deriveHeapArrayFromTree(nodes, rootId);
  if (!mapping.isComplete) {
    return {
      ok: false,
      error:
        "Fix incomplete or disconnected links first (click Check or Reset) so the heap maps cleanly to a contiguous array.",
    };
  }
  return {
    ok: true,
    ids: mapping.slots.map((s) => s.node.id),
    vals: mapping.slots.map((s) => s.node.value),
  };
}

function runSiftUpTrace(
  ids: string[],
  vals: number[],
  startIdx: number,
  mode: "max" | "min",
  canvasWidth: number,
  steps: HeapOpStep[],
): number {
  let idx = startIdx;
  while (idx > 0) {
    const p = heapParentIndex(idx);
    const cmpSnap = snapshotFromParallel(ids, vals, canvasWidth);
    const beats = heapBetter(mode, vals[idx], vals[p]);
    steps.push({
      nodes: cmpSnap.nodes,
      rootId: cmpSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: [p, idx],
      swappingIndices: [],
      activeIndices: [idx],
      sortedFrom: null,
      explanation: beats
        ? `Compare child ${vals[idx]} (idx ${idx}) with parent ${vals[p]} (idx ${p}): ${vals[idx]} ${mode === "max" ? ">" : "<"} ${vals[p]} → Swap up.`
        : `Compare child ${vals[idx]} (idx ${idx}) with parent ${vals[p]} (idx ${p}): heap order satisfied.`,
    });
    if (!beats) break;

    [ids[idx], ids[p]] = [ids[p], ids[idx]];
    [vals[idx], vals[p]] = [vals[p], vals[idx]];
    const swapSnap = snapshotFromParallel(ids, vals, canvasWidth);
    steps.push({
      nodes: swapSnap.nodes,
      rootId: swapSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: [],
      swappingIndices: [p, idx],
      activeIndices: [p],
      sortedFrom: null,
      explanation: `Swapped index ${idx} ↔ parent index ${p}.`,
    });
    idx = p;
  }
  return idx;
}

function runSiftDownTrace(
  ids: string[],
  vals: number[],
  startIdx: number,
  heapLen: number,
  mode: "max" | "min",
  sortedFrom: number | null,
  canvasWidth: number,
  steps: HeapOpStep[],
): number {
  let idx = startIdx;
  while (true) {
    const l = heapLeftIndex(idx);
    const r = heapRightIndex(idx);
    if (l >= heapLen) break;

    let best = idx;
    if (heapBetter(mode, vals[l], vals[best])) best = l;
    if (r < heapLen && heapBetter(mode, vals[r], vals[best])) best = r;

    const comparePair = r < heapLen ? [idx, l, r] : [idx, l];
    const cmpSnap = snapshotFromParallel(ids, vals, canvasWidth);
    steps.push({
      nodes: cmpSnap.nodes,
      rootId: cmpSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: comparePair,
      swappingIndices: [],
      activeIndices: [idx],
      sortedFrom,
      explanation:
        best !== idx
          ? `Compare ${vals[idx]} (idx ${idx}) with children: ${vals[best]} (idx ${best}) is ${
              mode === "max" ? "larger" : "smaller"
            } → Swap down.`
          : `Compare ${vals[idx]} (idx ${idx}) with children: heap order holds.`,
    });

    if (best === idx) break;
    [ids[idx], ids[best]] = [ids[best], ids[idx]];
    [vals[idx], vals[best]] = [vals[best], vals[idx]];
    const swapSnap = snapshotFromParallel(ids, vals, canvasWidth);
    steps.push({
      nodes: swapSnap.nodes,
      rootId: swapSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: [],
      swappingIndices: [idx, best],
      activeIndices: [best],
      sortedFrom,
      explanation: `Swapped index ${idx} ↔ child index ${best}.`,
    });
    idx = best;
  }
  return idx;
}

// ============================================================================
// HEAP OPERATIONS (operating on the same canvas ManualHeapNode[] state)
// ============================================================================

export function buildHeapInsertSteps(args: {
  nodes: ManualHeapNode[];
  rootId: string | null;
  mode: "max" | "min";
  value: number;
  createId: () => string;
  canvasWidth?: number;
}): HeapOpOutcome {
  const { nodes, rootId, mode, value, createId, canvasWidth = 680 } = args;
  const base = extractCurrentParallel(nodes, rootId);
  if (!base.ok) {
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: base.error,
      message: base.error,
    };
  }

  const ids = [...base.ids];
  const vals = [...base.vals];
  const newId = createId();
  ids.push(newId);
  vals.push(value);

  const steps: HeapOpStep[] = [];
  const appendIdx = vals.length - 1;
  const appendSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: appendSnap.nodes,
    rootId: appendSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [appendIdx],
    sortedFrom: null,
    explanation: `Appended ${value} at next complete index [${appendIdx}].`,
  });

  const settledIdx = runSiftUpTrace(ids, vals, appendIdx, mode, canvasWidth, steps);
  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg = `Inserted ${value} into ${mode === "max" ? "Max" : "Min"} Heap -> settled at index [${settledIdx}].`;

  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [settledIdx],
    sortedFrom: null,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    highlightIds: [ids[settledIdx]],
    message: msg,
  };
}

export function buildHeapExtractSteps(args: {
  nodes: ManualHeapNode[];
  rootId: string | null;
  mode: "max" | "min";
  canvasWidth?: number;
}): HeapOpOutcome {
  const { nodes, rootId, mode, canvasWidth = 680 } = args;
  if (nodes.length === 0) {
    const err = "Heap Underflow: cannot extract root from an empty heap.";
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: err,
      message: err,
    };
  }

  const base = extractCurrentParallel(nodes, rootId);
  if (!base.ok) {
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: base.error,
      message: base.error,
    };
  }

  const preCheck = validateManualHeap({ mode, nodes, rootId });
  if (!preCheck.valid) {
    const err = `Fix heap order before Extract Root (${preCheck.issues[0]?.message ?? ""}).`;
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: err,
      message: err,
    };
  }

  const ids = [...base.ids];
  const vals = [...base.vals];
  const extracted = vals[0];
  const steps: HeapOpStep[] = [];

  if (vals.length === 1) {
    steps.push({
      nodes: [],
      rootId: null,
      arrayValues: [],
      comparingIndices: [],
      swappingIndices: [],
      activeIndices: [],
      sortedFrom: null,
      explanation: `Extracted root ${extracted}; heap is now empty.`,
    });
    return {
      steps,
      finalNodes: [],
      finalRootId: null,
      extractedValue: extracted,
      highlightIds: [],
      message: `Extracted ${mode === "max" ? "max" : "min"} root ${extracted}; heap is now empty.`,
    };
  }

  const lastId = ids.pop()!;
  const lastVal = vals.pop()!;
  ids[0] = lastId;
  vals[0] = lastVal;

  const promoSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: promoSnap.nodes,
    rootId: promoSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [0],
    activeIndices: [0],
    sortedFrom: null,
    explanation: `Removed ${mode} root ${extracted}; moved last leaf ${lastVal} to index [0].`,
  });

  runSiftDownTrace(ids, vals, 0, vals.length, mode, null, canvasWidth, steps);
  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg = `Extracted ${mode === "max" ? "Max" : "Min"} root ${extracted} and restored ${mode === "max" ? "Max" : "Min"} Heap via Heapify-Down.`;

  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: finalSnap.rootId ? [0] : [],
    sortedFrom: null,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    extractedValue: extracted,
    highlightIds: ids[0] ? [ids[0]] : [],
    message: msg,
  };
}

export function buildHeapDeleteSteps(args: {
  nodes: ManualHeapNode[];
  rootId: string | null;
  mode: "max" | "min";
  value: number;
  canvasWidth?: number;
}): HeapOpOutcome {
  const { nodes, rootId, mode, value, canvasWidth = 680 } = args;
  const base = extractCurrentParallel(nodes, rootId);
  if (!base.ok) {
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: base.error,
      message: base.error,
    };
  }
  const idx = base.vals.indexOf(value);
  if (idx === -1) {
    const err = `Value ${value} not found in the Heap.`;
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: err,
      message: err,
    };
  }

  const ids = [...base.ids];
  const vals = [...base.vals];
  const steps: HeapOpStep[] = [];

  if (idx === vals.length - 1) {
    ids.pop();
    vals.pop();
    const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
    const msg = `Deleted leaf ${value} from index [${idx}].`;
    steps.push({
      nodes: finalSnap.nodes,
      rootId: finalSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: [],
      swappingIndices: [],
      activeIndices: [],
      sortedFrom: null,
      explanation: msg,
    });
    return {
      steps,
      finalNodes: finalSnap.nodes,
      finalRootId: finalSnap.rootId,
      highlightIds: [],
      message: msg,
    };
  }

  const lastId = ids.pop()!;
  const lastVal = vals.pop()!;
  ids[idx] = lastId;
  vals[idx] = lastVal;

  const repSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: repSnap.nodes,
    rootId: repSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [idx],
    activeIndices: [idx],
    sortedFrom: null,
    explanation: `Replaced deleted ${value} at index [${idx}] with final element ${lastVal}.`,
  });

  if (idx > 0 && heapBetter(mode, vals[idx], vals[heapParentIndex(idx)])) {
    runSiftUpTrace(ids, vals, idx, mode, canvasWidth, steps);
  } else {
    runSiftDownTrace(ids, vals, idx, vals.length, mode, null, canvasWidth, steps);
  }

  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg = `Deleted ${value} and restored ${mode === "max" ? "Max" : "Min"} Heap.`;
  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [],
    sortedFrom: null,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    highlightIds: [],
    message: msg,
  };
}

export function searchHeapOp(args: {
  nodes: ManualHeapNode[];
  rootId: string | null;
  value: number;
}): { found: boolean; highlightIds: string[]; index: number | null; message: string } {
  const { nodes, rootId, value } = args;
  if (nodes.length === 0) {
    return { found: false, highlightIds: [], index: null, message: "Heap is empty." };
  }
  const mapping = deriveHeapArrayFromTree(nodes, rootId);
  const slot = mapping.slots.find((s) => s.node.value === value);
  if (slot) {
    const i = slot.index;
    const parentText = i === 0 ? "root" : `parent idx ${heapParentIndex(i)}`;
    return {
      found: true,
      highlightIds: [slot.node.id],
      index: i,
      message: `Found ${value} at array index [${i}] (${parentText}, L=${heapLeftIndex(i)}, R=${heapRightIndex(i)}).`,
    };
  }
  const unreached = mapping.unreachableNodes.find((n) => n.value === value);
  if (unreached) {
    return {
      found: true,
      highlightIds: [unreached.id],
      index: null,
      message: `Found disconnected node ${value} (not linked under root).`,
    };
  }
  return {
    found: false,
    highlightIds: [],
    index: null,
    message: `Value ${value} not found in the Heap.`,
  };
}

export function buildBottomUpHeapSteps(args: {
  values: number[];
  existingIds?: string[];
  mode: "max" | "min";
  createId: () => string;
  canvasWidth?: number;
}): HeapOpOutcome {
  const { values, existingIds, mode, createId, canvasWidth = 680 } = args;
  if (values.length === 0) {
    return {
      steps: [],
      finalNodes: [],
      finalRootId: null,
      highlightIds: [],
      error: "Enter at least one number to build a Heap.",
      message: "Enter at least one number to build a Heap.",
    };
  }

  const ids =
    existingIds && existingIds.length === values.length
      ? [...existingIds]
      : values.map(() => createId());
  const vals = [...values];
  const steps: HeapOpStep[] = [];

  const initSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: initSnap.nodes,
    rootId: initSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [],
    sortedFrom: null,
    explanation: `Initial array [${vals.join(", ")}] — running bottom-up Build ${
      mode === "max" ? "Max" : "Min"
    } Heap from index ${Math.floor(vals.length / 2) - 1} down to 0.`,
  });

  for (let i = Math.floor(vals.length / 2) - 1; i >= 0; i -= 1) {
    runSiftDownTrace(ids, vals, i, vals.length, mode, null, canvasWidth, steps);
  }

  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg = `Built ${mode === "max" ? "Max" : "Min"} Heap bottom-up: [${vals.join(", ")}].`;
  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [0],
    sortedFrom: null,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    highlightIds: finalSnap.rootId ? [finalSnap.rootId] : [],
    message: msg,
  };
}

export function buildHeapifyNodeSteps(args: {
  nodes: ManualHeapNode[];
  rootId: string | null;
  mode: "max" | "min";
  direction: "up" | "down" | "restore";
  nodeId?: string | null;
  createId: () => string;
  canvasWidth?: number;
}): HeapOpOutcome {
  const { nodes, rootId, mode, direction, nodeId, createId, canvasWidth = 680 } = args;
  const base = extractCurrentParallel(nodes, rootId);
  if (!base.ok) {
    return {
      steps: [],
      finalNodes: nodes,
      finalRootId: rootId,
      highlightIds: [],
      error: base.error,
      message: base.error,
    };
  }
  if (base.vals.length === 0) {
    const err = "Heap is empty — add nodes before running Heapify.";
    return { steps: [], finalNodes: nodes, finalRootId: rootId, highlightIds: [], error: err, message: err };
  }

  if (direction === "restore") {
    return buildBottomUpHeapSteps({
      values: base.vals,
      existingIds: base.ids,
      mode,
      createId,
      canvasWidth,
    });
  }

  const targetIdx = nodeId ? base.ids.indexOf(nodeId) : 0;
  const idx = targetIdx >= 0 ? targetIdx : 0;
  const ids = [...base.ids];
  const vals = [...base.vals];
  const steps: HeapOpStep[] = [];

  if (direction === "up") {
    runSiftUpTrace(ids, vals, idx, mode, canvasWidth, steps);
  } else {
    runSiftDownTrace(ids, vals, idx, vals.length, mode, null, canvasWidth, steps);
  }

  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg =
    steps.length === 0
      ? `Node [${idx}] (${vals[idx]}) already satisfies ${direction === "up" ? "Heapify-Up" : "Heapify-Down"} order.`
      : `Completed Heapify-${direction === "up" ? "Up" : "Down"} starting at index [${idx}].`;

  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [idx],
    sortedFrom: null,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    highlightIds: ids[0] ? [ids[0]] : [],
    message: msg,
  };
}

// ============================================================================
// HEAP SORT (Ascending with Max Heap, Descending with Min Heap)
// ============================================================================

export function buildHeapSortSteps(args: {
  values: number[];
  existingIds?: string[];
  sortOrder: HeapSortOrder;
  createId: () => string;
  canvasWidth?: number;
}): HeapOpOutcome {
  const { values, existingIds, sortOrder, createId, canvasWidth = 680 } = args;
  if (values.length === 0) {
    const err = "Add nodes or enter array values first to run Heap Sort.";
    return { steps: [], finalNodes: [], finalRootId: null, highlightIds: [], error: err, message: err };
  }

  const mode: "max" | "min" = sortOrder === "descending" ? "min" : "max";
  const ids =
    existingIds && existingIds.length === values.length
      ? [...existingIds]
      : values.map(() => createId());
  const vals = [...values];
  const steps: HeapOpStep[] = [];

  const initSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: initSnap.nodes,
    rootId: initSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [],
    sortedFrom: null,
    explanation: `Step 1 — Initial unsorted array [${vals.join(", ")}]. Using ${
      mode === "max" ? "Max Heap for Ascending sort" : "Min Heap for Descending sort"
    }.`,
  });

  // Phase 1: Bottom-up Build Heap
  for (let i = Math.floor(vals.length / 2) - 1; i >= 0; i -= 1) {
    runSiftDownTrace(ids, vals, i, vals.length, mode, null, canvasWidth, steps);
  }

  const builtSnap = snapshotFromParallel(ids, vals, canvasWidth);
  steps.push({
    nodes: builtSnap.nodes,
    rootId: builtSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [0],
    sortedFrom: vals.length,
    explanation: `Built initial ${mode === "max" ? "Max" : "Min"} Heap [${vals.join(", ")}]. Ready to extract root into sorted suffix.`,
  });

  // Phase 2: Repeated root extraction + swap with heap tail + heapify-down
  for (let heapLen = vals.length; heapLen > 1; heapLen -= 1) {
    const tailIdx = heapLen - 1;
    const rootVal = vals[0];
    [ids[0], ids[tailIdx]] = [ids[tailIdx], ids[0]];
    [vals[0], vals[tailIdx]] = [vals[tailIdx], vals[0]];

    const extSnap = snapshotFromParallel(ids, vals, canvasWidth);
    steps.push({
      nodes: extSnap.nodes,
      rootId: extSnap.rootId,
      arrayValues: [...vals],
      comparingIndices: [],
      swappingIndices: [0, tailIdx],
      activeIndices: [0],
      sortedFrom: tailIdx,
      explanation: `Extracted root ${rootVal} → swapped index [0] with index [${tailIdx}]; sorted suffix starts at [${tailIdx}].`,
    });

    runSiftDownTrace(ids, vals, 0, tailIdx, mode, tailIdx, canvasWidth, steps);
  }

  const finalSnap = snapshotFromParallel(ids, vals, canvasWidth);
  const msg = `Heap Sort completed (${sortOrder} via ${mode === "max" ? "Max" : "Min"} Heap): [${vals.join(", ")}].`;
  steps.push({
    nodes: finalSnap.nodes,
    rootId: finalSnap.rootId,
    arrayValues: [...vals],
    comparingIndices: [],
    swappingIndices: [],
    activeIndices: [],
    sortedFrom: 0,
    explanation: msg,
  });

  return {
    steps,
    finalNodes: finalSnap.nodes,
    finalRootId: finalSnap.rootId,
    highlightIds: [],
    message: msg,
  };
}
