export type HeapBuilderVariant = "max" | "min" | "heapsort";
export type HeapSortOrder = "ascending" | "descending";
export type HeapSocketField = "left" | "right";

export const ALL_HEAP_VARIANTS: HeapBuilderVariant[] = ["max", "min", "heapsort"];

export function heapVariantLabel(variant: HeapBuilderVariant): string {
  switch (variant) {
    case "max":
      return "Max Heap";
    case "min":
      return "Min Heap";
    case "heapsort":
      return "Heap Sort";
  }
}

export function heapVariantShort(variant: HeapBuilderVariant): string {
  switch (variant) {
    case "max":
      return "MAX HEAP";
    case "min":
      return "MIN HEAP";
    case "heapsort":
      return "HEAP SORT";
  }
}

export interface ManualHeapNode {
  id: string;
  x: number;
  y: number;
  value: number;
  leftId: string | null;
  rightId: string | null;
}

export interface HeapBuildIssue {
  nodeId: string;
  target: HeapSocketField | "node" | "canvas";
  code:
    | "empty"
    | "no_root"
    | "multi_parent"
    | "cycle"
    | "disconnected"
    | "incomplete"
    | "heap_order";
  message: string;
}

export type HeapCorrectionAction = {
  type: "heapify_restore";
  buttonLabel: string;
};

export interface HeapValidationResult {
  valid: boolean;
  summary: string;
  issues: HeapBuildIssue[];
  correction?: HeapCorrectionAction;
}

export interface ArrayMappingResult {
  /** Contiguous 0-indexed array values when complete; sparse positions mapped cleanly. */
  slots: { index: number; node: ManualHeapNode }[];
  isComplete: boolean;
  firstGapIndex: number | null;
  maxAssignedIndex: number;
  indexByNodeId: Record<string, number>;
  unreachableNodes: ManualHeapNode[];
}

export function heapParentIndex(i: number): number {
  return Math.floor((i - 1) / 2);
}

export function heapLeftIndex(i: number): number {
  return 2 * i + 1;
}

export function heapRightIndex(i: number): number {
  return 2 * i + 2;
}

/**
 * Computes classic Complete Binary Tree coordinates for a contiguous 0-indexed heap array.
 */
export function layoutHeapNodes(
  nodes: ManualHeapNode[],
  orderedIds: string[],
  canvasWidth = 680,
  nodeSizePx = 58,
): ManualHeapNode[] {
  if (orderedIds.length === 0) return nodes;
  const rankMap = new Map<string, number>();
  orderedIds.forEach((id, idx) => rankMap.set(id, idx));

  const rowGap = 92;
  const topPad = 26;
  const usableWidth = Math.max(280, canvasWidth - 32);

  return nodes.map((n) => {
    const idx = rankMap.get(n.id);
    if (idx === undefined) return n;
    const depth = Math.floor(Math.log2(idx + 1));
    const levelStart = Math.pow(2, depth) - 1;
    const posInLevel = idx - levelStart;
    const countInLevel = Math.pow(2, depth);
    const centerX = 16 + ((posInLevel + 0.5) / countInLevel) * usableWidth;
    const x = Math.min(Math.max(Math.round(centerX - nodeSizePx / 2), 12), Math.max(12, canvasWidth - nodeSizePx - 12));
    const y = topPad + depth * rowGap;
    return { ...n, x, y };
  });
}

/**
 * Reconstructs the 0-indexed Complete Binary Tree array from manual parent-child pointers.
 */
export function deriveHeapArrayFromTree(
  nodes: ManualHeapNode[],
  rootId: string | null,
): ArrayMappingResult {
  if (nodes.length === 0 || !rootId) {
    return {
      slots: [],
      isComplete: true,
      firstGapIndex: null,
      maxAssignedIndex: -1,
      indexByNodeId: {},
      unreachableNodes: [],
    };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const activeRoot = byId.has(rootId) ? rootId : nodes[0].id;

  const slotByIdx = new Map<number, ManualHeapNode>();
  const indexByNodeId: Record<string, number> = {};
  const visited = new Set<string>();
  const queue: { id: string; index: number }[] = [{ id: activeRoot, index: 0 }];

  while (queue.length > 0) {
    const { id, index } = queue.shift()!;
    if (visited.has(id)) continue;
    const node = byId.get(id);
    if (!node) continue;
    visited.add(id);
    slotByIdx.set(index, node);
    indexByNodeId[node.id] = index;

    if (node.leftId && byId.has(node.leftId) && !visited.has(node.leftId)) {
      queue.push({ id: node.leftId, index: heapLeftIndex(index) });
    }
    if (node.rightId && byId.has(node.rightId) && !visited.has(node.rightId)) {
      queue.push({ id: node.rightId, index: heapRightIndex(index) });
    }
  }

  const slots = [...slotByIdx.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([index, node]) => ({ index, node }));

  const maxAssignedIndex = slots.length > 0 ? slots[slots.length - 1].index : -1;
  let firstGapIndex: number | null = null;
  for (let i = 0; i <= maxAssignedIndex; i += 1) {
    if (!slotByIdx.has(i)) {
      firstGapIndex = i;
      break;
    }
  }

  const unreachableNodes = nodes.filter((n) => !visited.has(n.id));
  const isComplete = firstGapIndex === null && unreachableNodes.length === 0;

  return {
    slots,
    isComplete,
    firstGapIndex,
    maxAssignedIndex,
    indexByNodeId,
    unreachableNodes,
  };
}

/**
 * Converts a contiguous value array into connected `ManualHeapNode[]` + `rootId`.
 */
export function buildHeapNodesFromArray(
  values: number[],
  createId: () => string,
  canvasWidth = 680,
): { nodes: ManualHeapNode[]; rootId: string | null } {
  if (values.length === 0) {
    return { nodes: [], rootId: null };
  }
  const ids = values.map(() => createId());
  const raw: ManualHeapNode[] = values.map((val, idx) => {
    const l = heapLeftIndex(idx);
    const r = heapRightIndex(idx);
    return {
      id: ids[idx],
      x: 0,
      y: 0,
      value: val,
      leftId: l < values.length ? ids[l] : null,
      rightId: r < values.length ? ids[r] : null,
    };
  });
  const laidOut = layoutHeapNodes(raw, ids, canvasWidth);
  return { nodes: laidOut, rootId: ids[0] };
}

/**
 * Validates the learner's manually constructed Heap structure against
 * complete binary tree invariants, array mapping, and Max/Min Heap order.
 */
export function validateManualHeap(args: {
  mode: "max" | "min";
  nodes: ManualHeapNode[];
  rootId: string | null;
}): HeapValidationResult {
  const { mode, nodes, rootId } = args;
  const issues: HeapBuildIssue[] = [];

  if (nodes.length === 0) {
    issues.push({
      nodeId: "",
      target: "canvas",
      code: "empty",
      message:
        "Canvas is empty — create nodes from the palette or use Insert / Build Heap to construct a heap.",
    });
    return { valid: false, summary: "", issues };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const activeRoot = rootId && byId.has(rootId) ? rootId : nodes[0].id;

  // 1. Check multi-parent and incoming edge to root
  const parentsOf = new Map<string, { parentId: string; field: HeapSocketField }[]>();
  for (const n of nodes) {
    if (n.leftId && byId.has(n.leftId)) {
      const list = parentsOf.get(n.leftId) ?? [];
      list.push({ parentId: n.id, field: "left" });
      parentsOf.set(n.leftId, list);
    }
    if (n.rightId && byId.has(n.rightId)) {
      const list = parentsOf.get(n.rightId) ?? [];
      list.push({ parentId: n.id, field: "right" });
      parentsOf.set(n.rightId, list);
    }
  }

  for (const [cid, refs] of parentsOf.entries()) {
    if (refs.length > 1) {
      const child = byId.get(cid)!;
      for (const ref of refs) {
        issues.push({
          nodeId: ref.parentId,
          target: ref.field,
          code: "multi_parent",
          message: `Node ${child.value} has ${refs.length} parents — every non-root heap node can have at most one parent.`,
        });
      }
    }
  }

  if ((parentsOf.get(activeRoot)?.length ?? 0) > 0) {
    const ref = parentsOf.get(activeRoot)![0];
    issues.push({
      nodeId: ref.parentId,
      target: ref.field,
      code: "no_root",
      message: `Root node ${byId.get(activeRoot)!.value} cannot have an incoming parent edge.`,
    });
  }

  // 2. Check cycles from root
  const ancestors = new Set<string>();
  const visited = new Set<string>();
  const checkCycles = (id: string, parent: ManualHeapNode | null, side: HeapSocketField | null) => {
    const node = byId.get(id);
    if (!node) return;
    if (ancestors.has(id)) {
      if (parent && side) {
        issues.push({
          nodeId: parent.id,
          target: side,
          code: "cycle",
          message: `Cycle detected: ${parent.value}.${side} loops back to ancestor ${node.value}.`,
        });
      }
      return;
    }
    if (visited.has(id)) return;
    visited.add(id);
    ancestors.add(id);
    if (node.leftId && byId.has(node.leftId)) checkCycles(node.leftId, node, "left");
    if (node.rightId && byId.has(node.rightId)) checkCycles(node.rightId, node, "right");
    ancestors.delete(id);
  };
  checkCycles(activeRoot, null, null);

  // 3. Disconnected nodes
  for (const n of nodes) {
    if (!visited.has(n.id)) {
      issues.push({
        nodeId: n.id,
        target: "node",
        code: "disconnected",
        message: `Node ${n.value} is disconnected from the Heap root.`,
      });
    }
  }

  // 4. Complete binary tree shape (no index gaps before last node)
  const mapping = deriveHeapArrayFromTree(nodes, activeRoot);
  if (!mapping.isComplete && mapping.firstGapIndex !== null) {
    const later = mapping.slots.find((s) => s.index > mapping.firstGapIndex!);
    const gapParentIdx = heapParentIndex(mapping.firstGapIndex);
    const laterParentIdx = later ? heapParentIndex(later.index) : gapParentIdx;
    issues.push({
      nodeId: later?.node.id ?? activeRoot,
      target: "node",
      code: "incomplete",
      message:
        later && laterParentIdx !== gapParentIdx
          ? `Heap structure is incomplete: index ${laterParentIdx} has a child at index ${later.index} while index ${mapping.firstGapIndex} is empty.`
          : `Heap structure is incomplete: fill left child slot at index ${mapping.firstGapIndex} before index ${later?.index ?? mapping.maxAssignedIndex}.`,
    });
  }

  // 5. Max Heap / Min Heap parent-child ordering
  const orderBroken = new Set<string>();
  for (const slot of mapping.slots) {
    const parent = slot.node;
    const checks: { childId: string | null; field: HeapSocketField }[] = [
      { childId: parent.leftId, field: "left" },
      { childId: parent.rightId, field: "right" },
    ];
    for (const c of checks) {
      if (!c.childId) continue;
      const child = byId.get(c.childId);
      if (!child) continue;
      const violates = mode === "max" ? child.value > parent.value : child.value < parent.value;
      if (violates) {
        const key = `${parent.id}-${child.id}`;
        if (orderBroken.has(key)) continue;
        orderBroken.add(key);
        issues.push({
          nodeId: child.id,
          target: "node",
          code: "heap_order",
          message:
            mode === "max"
              ? `Max Heap violation: child ${child.value} is greater than parent ${parent.value} (Node ${child.value} violates Max Heap ordering because its parent is ${parent.value}).`
              : `Min Heap violation: child ${child.value} is smaller than parent ${parent.value} (Node ${child.value} violates Min Heap ordering because its parent is ${parent.value}).`,
        });
      }
    }
  }

  const deduped: HeapBuildIssue[] = [];
  const seenMsg = new Set<string>();
  for (const issue of issues) {
    if (!seenMsg.has(issue.message)) {
      seenMsg.add(issue.message);
      deduped.push(issue);
    }
  }

  if (deduped.length > 0) {
    const canRestoreHeap =
      deduped.every((i) => i.code === "heap_order") && mapping.isComplete;
    return {
      valid: false,
      summary: "",
      issues: deduped,
      correction: canRestoreHeap
        ? {
            type: "heapify_restore",
            buttonLabel: `Restore ${mode === "max" ? "Max" : "Min"} Heap`,
          }
        : undefined,
    };
  }

  const values = mapping.slots.map((s) => s.node.value);
  return {
    valid: true,
    summary: `${mode === "max" ? "Max" : "Min"} Heap Valid • Root: ${values[0]} • Array: [${values.join(", ")}]`,
    issues: [],
  };
}
