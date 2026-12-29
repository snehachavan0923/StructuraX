export type TreeImplKind = "bst" | "avl" | "btree" | "bplus" | "splay" | "trie";

export type TreeSocketField = "left" | "right" | "child" | "next";

export type AvlRotationKind = "LL" | "RR" | "LR" | "RL";
export type SplayStepKind = "ROOT" | "ZIG" | "ZIG_ZIG" | "ZIG_ZAG";

export const ALL_TREE_IMPLS: TreeImplKind[] = [
  "bst",
  "avl",
  "btree",
  "bplus",
  "splay",
  "trie",
];

export const BST_ONLY_IMPLS: TreeImplKind[] = ["bst"];

export const ADVANCED_TREE_IMPLS: TreeImplKind[] = [
  "avl",
  "btree",
  "bplus",
  "splay",
  "trie",
];

export const MULTI_WAY_ORDERS = [3, 4] as const;

export function isBinaryTreeImpl(impl: TreeImplKind): boolean {
  return impl === "bst" || impl === "avl" || impl === "splay";
}

export function isMultiWayImpl(impl: TreeImplKind): boolean {
  return impl === "btree" || impl === "bplus";
}

export function treeImplLabel(impl: TreeImplKind): string {
  switch (impl) {
    case "bst":
      return "BST";
    case "avl":
      return "AVL Tree";
    case "btree":
      return "B-Tree";
    case "bplus":
      return "B+ Tree";
    case "splay":
      return "Splay Tree";
    case "trie":
      return "Trie";
  }
}

export function treeImplShort(impl: TreeImplKind): string {
  switch (impl) {
    case "bst":
      return "BST";
    case "avl":
      return "AVL";
    case "btree":
      return "BT";
    case "bplus":
      return "B+";
    case "splay":
      return "SPLAY";
    case "trie":
      return "TRIE";
  }
}

export interface ManualTreeNode {
  id: string;
  x: number;
  y: number;
  /** Numeric key for binary nodes (bst, avl, splay). */
  value: number;
  leftId: string | null;
  rightId: string | null;
  /** Multi-key list for btree / bplus nodes. */
  keys: number[];
  /** Ordered child node IDs for btree, bplus (slots may hold "" if sparse), and trie. */
  childIds: string[];
  /** Explicit internal vs leaf role for B+ Tree nodes. */
  nodeRole: "internal" | "leaf";
  /** Linked leaf next pointer for B+ Tree leaf nodes. */
  nextId: string | null;
  /** Character value for Trie nodes ("" for ROOT). */
  charValue: string;
  /** Whether this Trie node marks the end of a word. */
  isEndOfWord: boolean;
  /** True only for the fixed Trie ROOT node. */
  isTrieRoot?: boolean;
}

export interface TreeBuildIssue {
  nodeId: string;
  target: TreeSocketField | "node" | "canvas";
  code:
    | "empty"
    | "no_root"
    | "multiple_roots"
    | "multi_parent"
    | "cycle"
    | "disconnected"
    | "duplicate_value"
    | "bst_order"
    | "avl_balance"
    | "multiway_keys"
    | "multiway_children"
    | "multiway_depth"
    | "multiway_range"
    | "bplus_leaf_link"
    | "bplus_internal_leaf_mix"
    | "trie_invalid"
    | "trie_incomplete";
  message: string;
}

export type TreeCorrectionAction =
  | {
      type: "avl_rotate";
      pivotId: string;
      pivotValue: number;
      rotationType: AvlRotationKind;
      buttonLabel: string;
    }
  | {
      type: "multiway_sort_keys";
      nodeId: string;
      buttonLabel: string;
    }
  | {
      type: "multiway_split";
      nodeId: string;
      buttonLabel: string;
    }
  | {
      type: "multiway_borrow";
      nodeId: string;
      buttonLabel: string;
    }
  | {
      type: "multiway_merge";
      nodeId: string;
      buttonLabel: string;
    }
  | {
      type: "bplus_link_leaves";
      buttonLabel: string;
    }
  | {
      type: "trie_mark_end";
      nodeId: string;
      word: string;
      buttonLabel: string;
    };

export interface TreeValidationResult {
  valid: boolean;
  status: "valid" | "incomplete" | "invalid";
  summary: string;
  issues: TreeBuildIssue[];
  correction?: TreeCorrectionAction;
}

export interface ValidateManualTreeArgs {
  impl: TreeImplKind;
  order: number;
  nodes: ManualTreeNode[];
  rootId: string | null;
}

export interface AvlImbalanceInfo {
  pivotId: string;
  pivotValue: number;
  bf: number;
  rotationType: AvlRotationKind;
  requiredOperation: string;
  sequenceText: string;
  message: string;
  buttonLabel: string;
}

export interface SplayInspection {
  valid: boolean;
  splayCase: SplayStepKind;
  directionLabel: string;
  message: string;
  parentId: string | null;
  grandparentId: string | null;
  errorMessage?: string;
}

function formatBf(bf: number): string {
  return bf > 0 ? `+${bf}` : `${bf}`;
}

function clampVal(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), Math.max(min, max));
}

export function multiChildRangeLabel(
  keys: number[],
  slotIndex: number,
  isBPlus: boolean,
): string {
  if (keys.length === 0) return `C${slotIndex}`;
  if (slotIndex === 0) return `< ${keys[0]}`;
  if (slotIndex >= keys.length) {
    return `${isBPlus ? "≥" : ">"} ${keys[keys.length - 1]}`;
  }
  return `${isBPlus ? `[${keys[slotIndex - 1]}, ${keys[slotIndex]})` : `${keys[slotIndex - 1]}–${keys[slotIndex]}`}`;
}

/**
 * Computes heights and signed balance factors (height(left) - height(right))
 * for each node in a binary graph without mutating structure.
 */
export function computeBinaryMetrics(
  nodes: ManualTreeNode[],
): Record<string, { height: number; balanceFactor: number; cyclic?: boolean }> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const memo: Record<string, { height: number; balanceFactor: number; cyclic?: boolean }> = {};
  const visiting = new Set<string>();

  const measure = (id: string | null): number => {
    if (!id) return 0;
    const node = byId.get(id);
    if (!node) return 0;
    if (memo[id]) return memo[id].height;
    if (visiting.has(id)) {
      memo[id] = { height: 0, balanceFactor: 0, cyclic: true };
      return 0;
    }
    visiting.add(id);
    const lh = measure(node.leftId);
    const rh = measure(node.rightId);
    visiting.delete(id);
    const h = 1 + Math.max(lh, rh);
    memo[id] = { height: h, balanceFactor: lh - rh };
    return h;
  };

  for (const n of nodes) {
    measure(n.id);
  }
  return memo;
}

/**
 * Inspects a valid, acyclic binary tree for the deepest AVL imbalance
 * and determines the exact rotation case (LL, RR, LR, RL) and button label.
 */
export function detectAvlImbalance(
  nodes: ManualTreeNode[],
  rootId: string | null,
): AvlImbalanceInfo | null {
  if (nodes.length === 0) return null;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const activeRoot = rootId && byId.has(rootId) ? rootId : nodes[0].id;
  const metrics = computeBinaryMetrics(nodes);

  // Pick deepest unbalanced node (closest to the newly unbalanced subtree)
  let deepest: { node: ManualTreeNode; depth: number; bf: number } | null = null;
  const seen = new Set<string>();

  const visit = (id: string | null, depth: number) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const node = byId.get(id);
    if (!node) return;
    const m = metrics[id];
    if (m && !m.cyclic && Math.abs(m.balanceFactor) > 1) {
      if (!deepest || depth >= deepest.depth) {
        deepest = { node, depth, bf: m.balanceFactor };
      }
    }
    visit(node.leftId, depth + 1);
    visit(node.rightId, depth + 1);
  };

  visit(activeRoot, 0);
  if (!deepest) return null;

  const { node: pivot, bf } = deepest as {
    node: ManualTreeNode;
    depth: number;
    bf: number;
  };

  if (bf > 1) {
    const leftChild = pivot.leftId ? byId.get(pivot.leftId) : undefined;
    const leftBf = leftChild ? (metrics[leftChild.id]?.balanceFactor ?? 0) : 0;
    if (leftBf >= 0) {
      return {
        pivotId: pivot.id,
        pivotValue: pivot.value,
        bf,
        rotationType: "LL",
        requiredOperation: "Right Rotation",
        sequenceText: `Single Right Rotation at node ${pivot.value}`,
        message: `AVL imbalance detected at node ${pivot.value} (BF = ${formatBf(bf)}). Required rotation: LL (Right Rotation).`,
        buttonLabel: "Apply Right Rotation",
      };
    }
    return {
      pivotId: pivot.id,
      pivotValue: pivot.value,
      bf,
      rotationType: "LR",
      requiredOperation: `Left Rotation on ${leftChild?.value ?? "left child"}, then Right Rotation on ${pivot.value}`,
      sequenceText: `Step 1: Left Rotation on ${leftChild?.value ?? "left child"} → Step 2: Right Rotation on ${pivot.value}`,
      message: `AVL imbalance detected at node ${pivot.value} (BF = ${formatBf(bf)}). Required rotation: LR (Left Rotation on ${leftChild?.value ?? "left child"}, then Right Rotation on ${pivot.value}).`,
      buttonLabel: "Apply LR Rotation",
    };
  }

  const rightChild = pivot.rightId ? byId.get(pivot.rightId) : undefined;
  const rightBf = rightChild ? (metrics[rightChild.id]?.balanceFactor ?? 0) : 0;
  if (rightBf <= 0) {
    return {
      pivotId: pivot.id,
      pivotValue: pivot.value,
      bf,
      rotationType: "RR",
      requiredOperation: "Left Rotation",
      sequenceText: `Single Left Rotation at node ${pivot.value}`,
      message: `AVL imbalance detected at node ${pivot.value} (BF = ${formatBf(bf)}). Required rotation: RR (Left Rotation).`,
      buttonLabel: "Apply Left Rotation",
    };
  }
  return {
    pivotId: pivot.id,
    pivotValue: pivot.value,
    bf,
    rotationType: "RL",
    requiredOperation: `Right Rotation on ${rightChild?.value ?? "right child"}, then Left Rotation on ${pivot.value}`,
    sequenceText: `Step 1: Right Rotation on ${rightChild?.value ?? "right child"} → Step 2: Left Rotation on ${pivot.value}`,
    message: `AVL imbalance detected at node ${pivot.value} (BF = ${formatBf(bf)}). Required rotation: RL (Right Rotation on ${rightChild?.value ?? "right child"}, then Left Rotation on ${pivot.value}).`,
    buttonLabel: "Apply RL Rotation",
  };
}

/**
 * Pure binary subtree rotation helpers preserving BST ordering.
 */
function rotateBinaryRight(
  map: Map<string, ManualTreeNode>,
  pivotId: string,
): string {
  const y = map.get(pivotId);
  if (!y || !y.leftId) return pivotId;
  const x = map.get(y.leftId);
  if (!x) return pivotId;
  const t2 = x.rightId;
  map.set(y.id, { ...y, leftId: t2 });
  map.set(x.id, { ...x, rightId: y.id });
  return x.id;
}

function rotateBinaryLeft(
  map: Map<string, ManualTreeNode>,
  pivotId: string,
): string {
  const x = map.get(pivotId);
  if (!x || !x.rightId) return pivotId;
  const y = map.get(x.rightId);
  if (!y) return pivotId;
  const t2 = y.leftId;
  map.set(x.id, { ...x, rightId: t2 });
  map.set(y.id, { ...y, leftId: x.id });
  return y.id;
}

function setSubtreeTop(
  map: Map<string, ManualTreeNode>,
  rootId: string,
  parentRef: { parentId: string; side: "left" | "right" } | undefined,
  newTopId: string,
): string {
  if (!parentRef) return newTopId;
  const parent = map.get(parentRef.parentId);
  if (!parent) return rootId;
  map.set(parentRef.parentId, {
    ...parent,
    leftId: parentRef.side === "left" ? newTopId : parent.leftId,
    rightId: parentRef.side === "right" ? newTopId : parent.rightId,
  });
  return rootId;
}

/**
 * Re-computes clean hierarchical canvas coordinates for reachable binary nodes
 * after a rotation or splay so animations look crisp and readable without overlap.
 */
export function layoutBinaryHierarchy(
  nodes: ManualTreeNode[],
  rootId: string | null,
  canvasWidth = 680,
  nodeSizePx = 58,
): ManualTreeNode[] {
  if (nodes.length === 0 || !rootId) return nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  if (!byId.has(rootId)) return nodes;

  const depths = new Map<string, number>();
  const inorderIds: string[] = [];
  const seen = new Set<string>();

  const collect = (id: string | null, depth: number) => {
    if (!id || seen.has(id)) return;
    const node = byId.get(id);
    if (!node) return;
    seen.add(id);
    depths.set(id, depth);
    collect(node.leftId, depth + 1);
    inorderIds.push(id);
    collect(node.rightId, depth + 1);
  };

  collect(rootId, 0);

  // Assign X proportionally from symmetric inorder rank with comfortable margins
  const totalCols = Math.max(1, inorderIds.length);
  const usableWidth = Math.max(260, canvasWidth - 64 - nodeSizePx);
  const rankX = new Map<string, number>();

  if (totalCols === 1) {
    rankX.set(inorderIds[0], Math.max(24, Math.round((canvasWidth - nodeSizePx) / 2)));
  } else {
    inorderIds.forEach((id, idx) => {
      const ratio = idx / (totalCols - 1);
      rankX.set(id, Math.round(32 + ratio * usableWidth));
    });
  }

  // Keep root visually centered above single-sided skews when helpful
  const positions = new Map<string, { x: number; y: number }>();
  const rowStep = 94;
  for (const id of inorderIds) {
    const depth = depths.get(id) ?? 0;
    const x = clampVal(rankX.get(id) ?? 32, 16, Math.max(16, canvasWidth - nodeSizePx - 16));
    const y = 26 + depth * rowStep;
    positions.set(id, { x, y });
  }

  return nodes.map((n) => {
    const pos = positions.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}

/**
 * Applies an LL, RR, LR, or RL AVL rotation around `pivotId`, updating
 * pointers, rootId, and hierarchical positions for smooth animation.
 */
export function applyAvlRotation(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  pivotId: string;
  rotationType: AvlRotationKind;
  canvasWidth?: number;
}): { nodes: ManualTreeNode[]; rootId: string | null; description: string } {
  const { nodes, rootId, pivotId, rotationType, canvasWidth = 680 } = args;
  if (!rootId || nodes.length === 0) {
    return { nodes, rootId, description: "No nodes to rotate." };
  }
  const map = new Map(nodes.map((n) => [n.id, { ...n }]));
  const pivot = map.get(pivotId);
  if (!pivot) {
    return { nodes, rootId, description: "Pivot node not found." };
  }

  const { parentOf } = findBinaryParents(nodes, rootId);
  const pivotParent = pivotId === rootId ? undefined : parentOf.get(pivotId);

  let newSubRoot = pivotId;
  let description = "";

  if (rotationType === "LL") {
    newSubRoot = rotateBinaryRight(map, pivotId);
    description = `Applied Right Rotation (LL) at node ${pivot.value}.`;
  } else if (rotationType === "RR") {
    newSubRoot = rotateBinaryLeft(map, pivotId);
    description = `Applied Left Rotation (RR) at node ${pivot.value}.`;
  } else if (rotationType === "LR") {
    if (pivot.leftId) {
      const updatedLeft = rotateBinaryLeft(map, pivot.leftId);
      const latestPivot = map.get(pivotId)!;
      map.set(pivotId, { ...latestPivot, leftId: updatedLeft });
    }
    newSubRoot = rotateBinaryRight(map, pivotId);
    description = `Applied Left-Right (LR) double rotation at node ${pivot.value}.`;
  } else {
    if (pivot.rightId) {
      const updatedRight = rotateBinaryRight(map, pivot.rightId);
      const latestPivot = map.get(pivotId)!;
      map.set(pivotId, { ...latestPivot, rightId: updatedRight });
    }
    newSubRoot = rotateBinaryLeft(map, pivotId);
    description = `Applied Right-Left (RL) double rotation at node ${pivot.value}.`;
  }

  const nextRootId = setSubtreeTop(map, rootId, pivotParent, newSubRoot);
  const rotatedList = nodes.map((n) => map.get(n.id)!);
  const laidOut = layoutBinaryHierarchy(rotatedList, nextRootId, canvasWidth);

  return { nodes: laidOut, rootId: nextRootId, description };
}

function findBinaryParents(
  nodes: ManualTreeNode[],
  rootId: string,
): {
  parentOf: Map<string, { parentId: string; side: "left" | "right" }>;
  reachable: Set<string>;
} {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const parentOf = new Map<string, { parentId: string; side: "left" | "right" }>();
  const reachable = new Set<string>();

  const walk = (id: string | null) => {
    if (!id || reachable.has(id)) return;
    const node = byId.get(id);
    if (!node) return;
    reachable.add(id);
    if (node.leftId && byId.has(node.leftId) && !reachable.has(node.leftId)) {
      parentOf.set(node.leftId, { parentId: id, side: "left" });
      walk(node.leftId);
    }
    if (node.rightId && byId.has(node.rightId) && !reachable.has(node.rightId)) {
      parentOf.set(node.rightId, { parentId: id, side: "right" });
      walk(node.rightId);
    }
  };
  walk(rootId);
  return { parentOf, reachable };
}

/**
 * Inspects a selected Splay node's relationship with its parent and grandparent
 * without mutating the tree.
 */
export function inspectSplayNode(
  nodes: ManualTreeNode[],
  rootId: string | null,
  targetId: string | null,
): SplayInspection {
  if (!rootId || !targetId) {
    return {
      valid: false,
      splayCase: "ROOT",
      directionLabel: "",
      message: "Select a node to inspect or splay it.",
      parentId: null,
      grandparentId: null,
      errorMessage: "No node selected.",
    };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const target = byId.get(targetId);
  if (!target) {
    return {
      valid: false,
      splayCase: "ROOT",
      directionLabel: "",
      message: "Selected node not found.",
      parentId: null,
      grandparentId: null,
      errorMessage: "Selected node not found.",
    };
  }

  const bstCheck = validateManualTree({ impl: "bst", order: 3, nodes, rootId });
  if (!bstCheck.valid) {
    return {
      valid: false,
      splayCase: "ROOT",
      directionLabel: "",
      message: bstCheck.issues[0]?.message ?? "Fix BST structure before splaying.",
      parentId: null,
      grandparentId: null,
      errorMessage: bstCheck.issues[0]?.message ?? "Invalid BST structure.",
    };
  }

  if (targetId === rootId) {
    return {
      valid: true,
      splayCase: "ROOT",
      directionLabel: "Already Root",
      message: `Node ${target.value} is already at the root.`,
      parentId: null,
      grandparentId: null,
    };
  }

  const { parentOf } = findBinaryParents(nodes, rootId);
  const pRef = parentOf.get(targetId);
  if (!pRef) {
    return {
      valid: false,
      splayCase: "ROOT",
      directionLabel: "",
      message: `Node ${target.value} is disconnected from root.`,
      parentId: null,
      grandparentId: null,
      errorMessage: `Node ${target.value} is disconnected from root.`,
    };
  }

  const pNode = byId.get(pRef.parentId)!;
  const gRef = parentOf.get(pRef.parentId);

  if (!gRef) {
    const isLeft = pRef.side === "left";
    const dir = isLeft ? "Zig (Right Rotation)" : "Zig (Left Rotation)";
    return {
      valid: true,
      splayCase: "ZIG",
      directionLabel: dir,
      message: isLeft
        ? `Zig detected: perform a single right rotation at root ${pNode.value}.`
        : `Zig detected: perform a single left rotation at root ${pNode.value}.`,
      parentId: pNode.id,
      grandparentId: null,
    };
  }

  const gNode = byId.get(gRef.parentId)!;
  if (pRef.side === gRef.side) {
    const isLL = pRef.side === "left";
    const dir = isLL ? "Zig-Zig (Left-Left)" : "Zig-Zig (Right-Right)";
    return {
      valid: true,
      splayCase: "ZIG_ZIG",
      directionLabel: dir,
      message: isLL
        ? `Zig-Zig detected: perform two right rotations (${gNode.value} then ${pNode.value}).`
        : `Zig-Zig detected: perform two left rotations (${gNode.value} then ${pNode.value}).`,
      parentId: pNode.id,
      grandparentId: gNode.id,
    };
  }

  const isLR = pRef.side === "right" && gRef.side === "left";
  const dir = isLR ? "Zig-Zag (Left-Right)" : "Zig-Zag (Right-Left)";
  return {
    valid: true,
    splayCase: "ZIG_ZAG",
    directionLabel: dir,
    message: isLR
      ? `Zig-Zag detected: perform left rotation followed by right rotation (requires ${dir}).`
      : `Zig-Zag detected: perform right rotation followed by left rotation (requires ${dir}).`,
    parentId: pNode.id,
    grandparentId: gNode.id,
  };
}

/**
 * Executes a single Splay step (Zig, Zig-Zig, or Zig-Zag) toward the root.
 */
export function applySplayStep(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  targetId: string;
  canvasWidth?: number;
}): {
  nodes: ManualTreeNode[];
  rootId: string | null;
  stepLabel: string | null;
  error?: string;
} {
  const { nodes, rootId, targetId, canvasWidth = 680 } = args;
  const inspection = inspectSplayNode(nodes, rootId, targetId);
  if (!inspection.valid || !rootId) {
    return {
      nodes,
      rootId,
      stepLabel: null,
      error: inspection.errorMessage ?? inspection.message,
    };
  }
  if (inspection.splayCase === "ROOT") {
    return { nodes, rootId, stepLabel: "Already Root" };
  }

  const map = new Map(nodes.map((n) => [n.id, { ...n }]));
  const { parentOf } = findBinaryParents(nodes, rootId);
  const pRef = parentOf.get(targetId)!;
  const gRef = parentOf.get(pRef.parentId);
  const ggRef = gRef ? parentOf.get(gRef.parentId) : parentOf.get(pRef.parentId);

  let nextRootId = rootId;

  if (!gRef) {
    // Zig
    const newTop =
      pRef.side === "left"
        ? rotateBinaryRight(map, pRef.parentId)
        : rotateBinaryLeft(map, pRef.parentId);
    nextRootId = setSubtreeTop(map, nextRootId, ggRef, newTop);
  } else if (pRef.side === gRef.side) {
    // Zig-Zig: rotate grandparent first, then parent
    const gTop =
      gRef.side === "left"
        ? rotateBinaryRight(map, gRef.parentId)
        : rotateBinaryLeft(map, gRef.parentId);
    nextRootId = setSubtreeTop(map, nextRootId, ggRef, gTop);
    const pTop =
      pRef.side === "left"
        ? rotateBinaryRight(map, pRef.parentId)
        : rotateBinaryLeft(map, pRef.parentId);
    nextRootId = setSubtreeTop(map, nextRootId, ggRef, pTop);
  } else {
    // Zig-Zag: rotate parent first (under grandparent), then grandparent (under ggRef)
    const pTop =
      pRef.side === "left"
        ? rotateBinaryRight(map, pRef.parentId)
        : rotateBinaryLeft(map, pRef.parentId);
    setSubtreeTop(map, nextRootId, gRef, pTop);
    const gTop =
      gRef.side === "left"
        ? rotateBinaryRight(map, gRef.parentId)
        : rotateBinaryLeft(map, gRef.parentId);
    nextRootId = setSubtreeTop(map, nextRootId, ggRef, gTop);
  }

  const nextList = nodes.map((n) => map.get(n.id)!);
  return {
    nodes: layoutBinaryHierarchy(nextList, nextRootId, canvasWidth),
    rootId: nextRootId,
    stepLabel: inspection.directionLabel,
  };
}

/**
 * Splays `targetId` all the way to the root using Zig-Zig, Zig-Zag, and Zig steps.
 */
export function applySplayToRoot(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  targetId: string;
  canvasWidth?: number;
}): {
  nodes: ManualTreeNode[];
  rootId: string | null;
  steps: string[];
  error?: string;
} {
  let currNodes = args.nodes;
  let currRoot = args.rootId;
  const steps: string[] = [];

  const firstCheck = inspectSplayNode(currNodes, currRoot, args.targetId);
  if (!firstCheck.valid) {
    return {
      nodes: currNodes,
      rootId: currRoot,
      steps: [],
      error: firstCheck.errorMessage ?? firstCheck.message,
    };
  }

  let guard = 0;
  while (currRoot !== args.targetId && guard < 64) {
    guard += 1;
    const step = applySplayStep({
      nodes: currNodes,
      rootId: currRoot,
      targetId: args.targetId,
      canvasWidth: args.canvasWidth,
    });
    if (step.error || !step.stepLabel) {
      return { nodes: currNodes, rootId: currRoot, steps, error: step.error };
    }
    currNodes = step.nodes;
    currRoot = step.rootId;
    steps.push(step.stepLabel);
  }

  return { nodes: currNodes, rootId: currRoot, steps };
}

export function findBinaryNodeByValue(
  nodes: ManualTreeNode[],
  rootId: string | null,
  value: number,
): ManualTreeNode | null {
  if (!rootId) return null;
  const { reachable } = findBinaryParents(nodes, rootId);
  return nodes.find((n) => reachable.has(n.id) && n.value === value) ?? null;
}

/**
 * Sorts keys inside a single multi-way node without altering its connections.
 */
export function sortMultiNodeKeys(
  nodes: ManualTreeNode[],
  nodeId: string,
): ManualTreeNode[] {
  return nodes.map((n) =>
    n.id === nodeId ? { ...n, keys: [...n.keys].sort((a, b) => a - b) } : n,
  );
}

/**
 * Performs a clean B-Tree or B+ Tree node split on an overfull node (`keys.length > order - 1`)
 * as a user-initiated guided correction after Check reports an overfull node.
 */
export function splitOverfullMultiNode(args: {
  impl: "btree" | "bplus";
  order: number;
  nodes: ManualTreeNode[];
  rootId: string | null;
  nodeId: string;
  createId: () => string;
  canvasWidth?: number;
}): { nodes: ManualTreeNode[]; rootId: string | null; description: string } {
  const { impl, order, nodes, rootId, nodeId, createId, canvasWidth = 700 } = args;
  const target = nodes.find((n) => n.id === nodeId);
  if (!target || target.keys.length <= order - 1) {
    return { nodes, rootId, description: "Node is not overfull." };
  }

  const sortedKeys = [...target.keys].sort((a, b) => a - b);
  const midIdx = Math.floor(sortedKeys.length / 2);
  const isBPlusLeaf = impl === "bplus" && target.nodeRole === "leaf";
  const rightId = createId();

  const leftKeys = sortedKeys.slice(0, midIdx);
  const rightKeys = isBPlusLeaf
    ? sortedKeys.slice(midIdx)
    : sortedKeys.slice(midIdx + 1);
  const promotedKey = sortedKeys[midIdx];

  const existingChildren = target.childIds;
  const leftChildren = isBPlusLeaf ? [] : existingChildren.slice(0, leftKeys.length + 1);
  const rightChildren = isBPlusLeaf ? [] : existingChildren.slice(leftKeys.length + 1);

  const rightNode: ManualTreeNode = {
    id: rightId,
    x: clampVal(target.x + 170, 12, canvasWidth - 180),
    y: target.y,
    value: 0,
    leftId: null,
    rightId: null,
    keys: rightKeys,
    childIds: rightChildren,
    nodeRole: isBPlusLeaf ? "leaf" : "internal",
    nextId: isBPlusLeaf ? target.nextId : null,
    charValue: "",
    isEndOfWord: false,
  };

  // Find parent referencing nodeId
  const parent = nodes.find((n) => n.childIds.includes(nodeId));
  let nextNodes = nodes.map((n) =>
    n.id === nodeId
      ? {
          ...n,
          keys: leftKeys,
          childIds: leftChildren,
          nextId: isBPlusLeaf ? rightId : n.nextId,
        }
      : n,
  );
  nextNodes = [...nextNodes, rightNode];

  let nextRootId = rootId;
  if (parent) {
    const idx = parent.childIds.indexOf(nodeId);
    const updatedKeys = [...parent.keys];
    updatedKeys.splice(idx, 0, promotedKey);
    const updatedChildren = [...parent.childIds];
    updatedChildren.splice(idx + 1, 0, rightId);
    nextNodes = nextNodes.map((n) =>
      n.id === parent.id
        ? { ...n, keys: updatedKeys, childIds: updatedChildren }
        : n,
    );
  } else {
    const newRootId = createId();
    const newRoot: ManualTreeNode = {
      id: newRootId,
      x: Math.max(24, Math.round((canvasWidth - 160) / 2)),
      y: 26,
      value: 0,
      leftId: null,
      rightId: null,
      keys: [promotedKey],
      childIds: [nodeId, rightId],
      nodeRole: "internal",
      nextId: null,
      charValue: "",
      isEndOfWord: false,
    };
    nextNodes = [newRoot, ...nextNodes].map((n) =>
      n.id === nodeId || n.id === rightId
        ? { ...n, y: Math.min(340, n.y + 115) }
        : n,
    );
    nextRootId = newRootId;
  }

  return {
    nodes: nextNodes,
    rootId: nextRootId,
    description: isBPlusLeaf
      ? `Split leaf and copied up separator ${promotedKey} with NEXT pointer preserved.`
      : `Split node and promoted median key ${promotedKey}.`,
  };
}

/**
 * Connects B+ leaf nodes left-to-right along their sorted tree order via `nextId`.
 */
export function linkBPlusLeavesInOrder(
  nodes: ManualTreeNode[],
  rootId: string | null,
): ManualTreeNode[] {
  if (!rootId || nodes.length === 0) return nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const leaves: ManualTreeNode[] = [];
  const seen = new Set<string>();

  const walk = (id: string | undefined) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const n = byId.get(id);
    if (!n) return;
    const validChildren = n.childIds.filter((cid) => Boolean(cid) && byId.has(cid));
    if (n.nodeRole === "leaf" || validChildren.length === 0) {
      leaves.push(n);
      return;
    }
    for (const cid of validChildren) walk(cid);
  };
  walk(rootId);

  const nextById = new Map<string, string | null>();
  leaves.forEach((leaf, idx) => {
    nextById.set(leaf.id, leaves[idx + 1]?.id ?? null);
  });

  return nodes.map((n) =>
    nextById.has(n.id) ? { ...n, nextId: nextById.get(n.id)! } : n,
  );
}

/**
 * Resolves the character sequence from Trie ROOT down to `targetId`, if reachable.
 */
export function getTriePathWord(
  nodes: ManualTreeNode[],
  rootId: string | null,
  targetId: string | null,
): string | null {
  if (!rootId || !targetId) return null;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const visited = new Set<string>();

  const dfs = (id: string, acc: string): string | null => {
    if (visited.has(id)) return null;
    visited.add(id);
    const node = byId.get(id);
    if (!node) return null;
    const nextAcc = node.isTrieRoot ? "" : acc + node.charValue;
    if (id === targetId) return nextAcc;
    for (const cid of node.childIds) {
      const found = dfs(cid, nextAcc);
      if (found !== null) return found;
    }
    return null;
  };
  return dfs(rootId, "");
}

/**
 * Validates the user's manually constructed tree graph according to the
 * selected Tree variant's mathematical invariants and computes actionable guidance.
 */
export function validateManualTree({
  impl,
  order,
  nodes,
  rootId,
}: ValidateManualTreeArgs): TreeValidationResult {
  const issues: TreeBuildIssue[] = [];
  let correction: TreeCorrectionAction | undefined;

  if (nodes.length === 0) {
    issues.push({
      nodeId: "",
      target: "canvas",
      code: "empty",
      message:
        "Canvas is empty — create a node from the palette and drag or click to place it on the canvas.",
    });
    return { valid: false, status: "invalid", summary: "", issues };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const activeRootId = rootId && byId.has(rootId) ? rootId : nodes[0].id;

  if (isBinaryTreeImpl(impl)) {
    validateBinaryGraph(impl, nodes, byId, activeRootId, issues);
    if (impl === "avl" && issues.some((i) => i.code === "avl_balance")) {
      const imbalance = detectAvlImbalance(nodes, activeRootId);
      if (imbalance) {
        correction = {
          type: "avl_rotate",
          pivotId: imbalance.pivotId,
          pivotValue: imbalance.pivotValue,
          rotationType: imbalance.rotationType,
          buttonLabel: imbalance.buttonLabel,
        };
      }
    }
  } else if (isMultiWayImpl(impl)) {
    correction = validateMultiWayGraph(impl, order, nodes, byId, activeRootId, issues);
  } else {
    correction = validateTrieGraph(nodes, byId, activeRootId, issues);
  }

  const seenIssue = new Set<string>();
  const deduped = issues.filter((issue) => {
    const key = `${issue.code}|${issue.nodeId}|${issue.target}|${issue.message}`;
    if (seenIssue.has(key)) return false;
    seenIssue.add(key);
    return true;
  });

  if (deduped.length > 0) {
    const onlyIncomplete = deduped.every((i) => i.code === "trie_incomplete");
    return {
      valid: false,
      status: onlyIncomplete ? "incomplete" : "invalid",
      summary: "",
      issues: deduped,
      correction,
    };
  }

  return {
    valid: true,
    status: "valid",
    summary: buildValidSummary(impl, order, byId, activeRootId),
    issues: [],
  };
}

function buildValidSummary(
  impl: TreeImplKind,
  order: number,
  byId: Map<string, ManualTreeNode>,
  rootId: string,
): string {
  const root = byId.get(rootId)!;
  if (isBinaryTreeImpl(impl)) {
    const inorder: number[] = [];
    const walk = (n: ManualTreeNode | undefined) => {
      if (!n) return;
      walk(n.leftId ? byId.get(n.leftId) : undefined);
      inorder.push(n.value);
      walk(n.rightId ? byId.get(n.rightId) : undefined);
    };
    walk(root);
    return `Root: ${root.value} • Inorder: [${inorder.join(", ")}]`;
  }
  if (isMultiWayImpl(impl)) {
    if (impl === "bplus") {
      let cur: ManualTreeNode | undefined = root;
      while (cur && cur.nodeRole !== "leaf" && cur.childIds.length > 0) {
        const firstChild: string | undefined = cur.childIds.find(
          (cid) => Boolean(cid) && byId.has(cid),
        );
        cur = firstChild ? byId.get(firstChild) : undefined;
      }
      const leafValues: number[] = [];
      const seen = new Set<string>();
      while (cur && !seen.has(cur.id)) {
        seen.add(cur.id);
        leafValues.push(...cur.keys);
        cur = cur.nextId ? byId.get(cur.nextId) : undefined;
      }
      return `Order-${order} B+ Tree • Linked Leaves: [${leafValues.join(", ")}]`;
    }
    const keys: number[] = [];
    const walk = (n: ManualTreeNode | undefined) => {
      if (!n) return;
      for (let i = 0; i < n.keys.length; i += 1) {
        if (n.childIds[i]) walk(byId.get(n.childIds[i]));
        keys.push(n.keys[i]);
      }
      if (n.childIds[n.keys.length]) walk(byId.get(n.childIds[n.keys.length]));
    };
    walk(root);
    return `Order-${order} B-Tree • Sorted Keys: [${keys.join(", ")}]`;
  }
  const words: string[] = [];
  const collect = (n: ManualTreeNode, prefix: string) => {
    if (n.isEndOfWord && prefix.length > 0) words.push(prefix);
    const children = n.childIds
      .map((cid) => byId.get(cid))
      .filter((c): c is ManualTreeNode => Boolean(c))
      .sort((a, b) => a.charValue.localeCompare(b.charValue));
    for (const c of children) collect(c, prefix + c.charValue);
  };
  collect(root, "");
  return `Trie Words (${words.length}): [${words.join(", ")}]`;
}

function validateBinaryGraph(
  impl: TreeImplKind,
  nodes: ManualTreeNode[],
  byId: Map<string, ManualTreeNode>,
  rootId: string,
  issues: TreeBuildIssue[],
): void {
  const seenValues = new Map<number, string>();
  for (const n of nodes) {
    const firstId = seenValues.get(n.value);
    if (firstId) {
      issues.push({
        nodeId: n.id,
        target: "node",
        code: "duplicate_value",
        message: `Duplicate value ${n.value} found — binary search trees store unique keys.`,
      });
    } else {
      seenValues.set(n.value, n.id);
    }
  }

  const parentsOf = new Map<string, { parentId: string; field: "left" | "right" }[]>();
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

  for (const [childId, parentRefs] of parentsOf.entries()) {
    const child = byId.get(childId)!;
    if (parentRefs.length > 1) {
      for (const ref of parentRefs) {
        issues.push({
          nodeId: ref.parentId,
          target: ref.field,
          code: "multi_parent",
          message: `Node ${child.value} has ${parentRefs.length} parents — every non-root node can have at most one parent.`,
        });
      }
    }
  }

  if ((parentsOf.get(rootId)?.length ?? 0) > 0) {
    const rootNode = byId.get(rootId)!;
    const ref = parentsOf.get(rootId)![0];
    issues.push({
      nodeId: ref.parentId,
      target: ref.field,
      code: "no_root",
      message: `Root node ${rootNode.value} cannot have an incoming parent edge.`,
    });
  }

  const visited = new Set<string>();
  const ancestors = new Set<string>();

  const walk = (
    nodeId: string,
    min: number,
    max: number,
    parentNode: ManualTreeNode | null,
    side: "left" | "right" | null,
  ) => {
    const node = byId.get(nodeId);
    if (!node) return;
    if (ancestors.has(nodeId)) {
      if (parentNode && side) {
        issues.push({
          nodeId: parentNode.id,
          target: side,
          code: "cycle",
          message: `Cycle detected: ${parentNode.value}.${side} loops back to ancestor ${node.value}.`,
        });
      }
      return;
    }
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    ancestors.add(nodeId);

    if (node.value <= min || node.value >= max) {
      if (parentNode && side) {
        const directWrong =
          (side === "left" && node.value >= parentNode.value) ||
          (side === "right" && node.value <= parentNode.value);
        issues.push({
          nodeId: parentNode.id,
          target: side,
          code: "bst_order",
          message: directWrong
            ? `Node ${node.value} is connected to the wrong side of node ${parentNode.value}.`
            : `Node ${node.value} is incorrectly placed in the ${
                node.value <= min ? "right" : "left"
              } subtree (must stay strictly between ${
                min === -Infinity ? "-∞" : min
              } and ${max === Infinity ? "+∞" : max}).`,
        });
      }
    }

    if (node.leftId) {
      walk(node.leftId, min, Math.min(max, node.value), node, "left");
    }
    if (node.rightId) {
      walk(node.rightId, Math.max(min, node.value), max, node, "right");
    }
    ancestors.delete(nodeId);
  };

  walk(rootId, -Infinity, Infinity, null, null);

  for (const n of nodes) {
    if (!visited.has(n.id)) {
      const hasNoParent = (parentsOf.get(n.id)?.length ?? 0) === 0;
      issues.push({
        nodeId: n.id,
        target: "node",
        code: "disconnected",
        message: hasNoParent
          ? `Node ${n.value} is disconnected (multiple roots or unlinked node) — connect it under root ${byId.get(rootId)!.value}.`
          : `Node ${n.value} is disconnected from root ${byId.get(rootId)!.value}.`,
      });
    }
  }

  if (impl === "avl" && issues.length === 0) {
    const imbalance = detectAvlImbalance(nodes, rootId);
    if (imbalance) {
      issues.push({
        nodeId: imbalance.pivotId,
        target: "node",
        code: "avl_balance",
        message: imbalance.message,
      });
    }
  }
}

function validateMultiWayGraph(
  impl: TreeImplKind,
  order: number,
  nodes: ManualTreeNode[],
  byId: Map<string, ManualTreeNode>,
  rootId: string,
  issues: TreeBuildIssue[],
): TreeCorrectionAction | undefined {
  const maxKeys = order - 1;
  const minKeys = 1;
  const isBPlus = impl === "bplus";
  let correction: TreeCorrectionAction | undefined;

  const parentsOf = new Map<string, string[]>();
  for (const n of nodes) {
    for (const cid of n.childIds) {
      if (!cid || !byId.has(cid)) continue;
      const list = parentsOf.get(cid) ?? [];
      list.push(n.id);
      parentsOf.set(cid, list);
    }
  }
  for (const [cid, pIds] of parentsOf.entries()) {
    if (pIds.length > 1) {
      const child = byId.get(cid)!;
      issues.push({
        nodeId: pIds[1],
        target: "child",
        code: "multi_parent",
        message: `Node [${child.keys.join(", ")}] has ${pIds.length} parents.`,
      });
    }
  }
  if ((parentsOf.get(rootId)?.length ?? 0) > 0) {
    issues.push({
      nodeId: rootId,
      target: "node",
      code: "no_root",
      message: `Root node cannot have an incoming parent connection.`,
    });
  }

  const visited = new Set<string>();
  const ancestors = new Set<string>();
  const leafDepths = new Set<number>();
  const leavesInOrder: ManualTreeNode[] = [];

  const walk = (
    nodeId: string,
    depth: number,
    isRoot: boolean,
    minBound: number,
    maxBound: number,
    parentId: string | null,
  ) => {
    const node = byId.get(nodeId);
    if (!node) return;
    if (ancestors.has(nodeId)) {
      issues.push({
        nodeId: parentId ?? nodeId,
        target: "child",
        code: "cycle",
        message: `Cycle detected back to node [${node.keys.join(", ")}].`,
      });
      return;
    }
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    ancestors.add(nodeId);

    const nodeLabel = node.keys.length > 0 ? `[${node.keys.join(" | ")}]` : "(empty)";

    if (node.keys.length === 0) {
      const parent = parentId ? byId.get(parentId) : undefined;
      const pIdx = parent ? parent.childIds.indexOf(node.id) : -1;
      const leftSib =
        parent && pIdx > 0 ? byId.get(parent.childIds[pIdx - 1]) : undefined;
      const rightSib =
        parent && pIdx >= 0 && pIdx < parent.childIds.length - 1
          ? byId.get(parent.childIds[pIdx + 1])
          : undefined;

      if (parent && ((leftSib && leftSib.keys.length > minKeys) || (rightSib && rightSib.keys.length > minKeys))) {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "multiway_keys",
          message: `Underflow at node ${nodeLabel}: borrow a key from an adjacent sibling (redistribute via parent separator).`,
        });
        if (!correction) {
          correction = {
            type: "multiway_borrow",
            nodeId: node.id,
            buttonLabel: "Apply Borrow",
          };
        }
      } else if (parent && (leftSib || rightSib)) {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "multiway_keys",
          message: `Underflow at node ${nodeLabel}: adjacent sibling has minimum keys — merge with sibling.`,
        });
        if (!correction) {
          correction = {
            type: "multiway_merge",
            nodeId: node.id,
            buttonLabel: "Apply Merge",
          };
        }
      } else {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "multiway_keys",
          message: `Node ${nodeLabel} has 0 keys — every ${treeImplLabel(impl)} node must hold at least 1 key.`,
        });
      }
    }
    if (node.keys.length > maxKeys) {
      issues.push({
        nodeId: node.id,
        target: "node",
        code: "multiway_keys",
        message: `Node ${nodeLabel} exceeds the maximum key capacity (${maxKeys}) for Order ${order}.`,
      });
      if (!correction && issues.every((i) => i.code !== "cycle")) {
        correction = {
          type: "multiway_split",
          nodeId: node.id,
          buttonLabel: "Split Overfull Node",
        };
      }
    }
    if (!isRoot && node.keys.length > 0 && node.keys.length < minKeys) {
      issues.push({
        nodeId: node.id,
        target: "node",
        code: "multiway_keys",
        message: `Non-root node ${nodeLabel} needs at least ${minKeys} key(s).`,
      });
    }
    for (let i = 1; i < node.keys.length; i += 1) {
      if (node.keys[i] <= node.keys[i - 1]) {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "multiway_keys",
          message: `Keys inside node ${nodeLabel} are not in strictly ascending order.`,
        });
        if (!correction) {
          correction = {
            type: "multiway_sort_keys",
            nodeId: node.id,
            buttonLabel: "Sort Node Keys",
          };
        }
        break;
      }
    }
    for (const k of node.keys) {
      const violates = isBPlus
        ? k < minBound || k >= maxBound
        : k <= minBound || k >= maxBound;
      if (violates) {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "multiway_range",
          message: `Key ${k} in node ${nodeLabel} violates parent separator range ${
            isBPlus ? "[" : "("
          }${minBound === -Infinity ? "-∞" : minBound}, ${
            maxBound === Infinity ? "+∞" : maxBound
          }).`,
        });
        break;
      }
    }

    const expectedChildren = node.keys.length + 1;
    const populatedChildren = node.childIds.filter((cid) => Boolean(cid) && byId.has(cid));

    if (isBPlus) {
      if (node.nodeRole === "leaf" && populatedChildren.length > 0) {
        issues.push({
          nodeId: node.id,
          target: "child",
          code: "bplus_internal_leaf_mix",
          message: `B+ Tree leaf node ${nodeLabel} cannot have child nodes (switch it to Internal if routing).`,
        });
      }
      if (node.nodeRole === "internal" && populatedChildren.length === 0) {
        issues.push({
          nodeId: node.id,
          target: "child",
          code: "bplus_internal_leaf_mix",
          message: `B+ Tree internal node ${nodeLabel} must connect to ${expectedChildren} child node(s).`,
        });
      }
      if (node.nodeRole === "internal" && node.nextId) {
        issues.push({
          nodeId: node.id,
          target: "next",
          code: "bplus_leaf_link",
          message: `Only B+ leaf nodes participate in the leaf linked list — remove NEXT pointer on internal node ${nodeLabel}.`,
        });
      }
    }

    const isLeafNode = isBPlus
      ? node.nodeRole === "leaf" && populatedChildren.length === 0
      : populatedChildren.length === 0;

    if (isLeafNode) {
      leafDepths.add(depth);
      leavesInOrder.push(node);
    } else if (populatedChildren.length > 0) {
      const hasAllSlots =
        node.childIds.length === expectedChildren &&
        node.childIds.every((cid) => Boolean(cid) && byId.has(cid));

      if (!hasAllSlots && populatedChildren.length !== expectedChildren) {
        issues.push({
          nodeId: node.id,
          target: "child",
          code: "multiway_children",
          message: `Node ${nodeLabel} has ${node.keys.length} key(s) so it needs ${expectedChildren} child(ren), but has ${populatedChildren.length}.`,
        });
      } else {
        for (let c = 0; c < expectedChildren; c += 1) {
          const cid = node.childIds[c];
          if (!cid || !byId.has(cid)) {
            issues.push({
              nodeId: node.id,
              target: "child",
              code: "multiway_children",
              message: `Child slot C${c} (${multiChildRangeLabel(node.keys, c, isBPlus)}) of node ${nodeLabel} is empty.`,
            });
            continue;
          }
          const cMin = c === 0 ? minBound : node.keys[c - 1] ?? minBound;
          const cMax = c >= node.keys.length ? maxBound : node.keys[c];
          walk(cid, depth + 1, false, cMin, cMax, node.id);
        }
        // Check extra child slots beyond expected
        for (let extra = expectedChildren; extra < node.childIds.length; extra += 1) {
          if (node.childIds[extra]) {
            issues.push({
              nodeId: node.id,
              target: "child",
              code: "multiway_children",
              message: `Node ${nodeLabel} has extra child connection beyond slot C${expectedChildren - 1}.`,
            });
          }
        }
      }
    }

    ancestors.delete(nodeId);
  };

  walk(rootId, 0, true, -Infinity, Infinity, null);

  for (const n of nodes) {
    if (!visited.has(n.id)) {
      const lbl = n.keys.length > 0 ? `[${n.keys.join(" | ")}]` : n.id;
      issues.push({
        nodeId: n.id,
        target: "node",
        code: "disconnected",
        message: `Node ${lbl} is disconnected from the ${treeImplLabel(impl)} root.`,
      });
    }
  }

  if (leafDepths.size > 1) {
    issues.push({
      nodeId: rootId,
      target: "node",
      code: "multiway_depth",
      message: `All ${treeImplLabel(impl)} leaf nodes must be at the same depth (found depths ${[
        ...leafDepths,
      ].join(", ")}).`,
    });
  }

  if (isBPlus && leavesInOrder.length > 0) {
    let needsLeafLink = false;
    for (let i = 0; i < leavesInOrder.length; i += 1) {
      const leaf = leavesInOrder[i];
      const nextLeaf = leavesInOrder[i + 1] ?? null;
      const expectedNextId = nextLeaf?.id ?? null;

      if (nextLeaf && leaf.keys.length > 0 && nextLeaf.keys.length > 0) {
        if (leaf.keys[leaf.keys.length - 1] >= nextLeaf.keys[0]) {
          issues.push({
            nodeId: leaf.id,
            target: "next",
            code: "bplus_leaf_link",
            message: `Leaf [${leaf.keys.join(" | ")}] must precede [${nextLeaf.keys.join(" | ")}] in ascending sorted order.`,
          });
        }
      }

      if (leaf.nextId !== expectedNextId) {
        needsLeafLink = true;
        issues.push({
          nodeId: leaf.id,
          target: "next",
          code: "bplus_leaf_link",
          message: expectedNextId
            ? `Leaf node [${leaf.keys.join(" | ")}] is missing its NEXT link to [${nextLeaf!.keys.join(" | ")}].`
            : `Last leaf [${leaf.keys.join(" | ")}].NEXT must end at NULL instead of looping.`,
        });
      }
    }
    if (needsLeafLink && !correction && issues.every((i) => i.code === "bplus_leaf_link")) {
      correction = {
        type: "bplus_link_leaves",
        buttonLabel: "Auto-Link Leaf NEXT Pointers",
      };
    }
  }

  return correction;
}

function validateTrieGraph(
  nodes: ManualTreeNode[],
  byId: Map<string, ManualTreeNode>,
  rootId: string,
  issues: TreeBuildIssue[],
): TreeCorrectionAction | undefined {
  const root = byId.get(rootId);
  if (!root || !root.isTrieRoot) {
    issues.push({
      nodeId: rootId,
      target: "node",
      code: "trie_invalid",
      message: "Trie must start at the ROOT node.",
    });
    return undefined;
  }

  const parentsOf = new Map<string, string[]>();
  for (const n of nodes) {
    for (const cid of n.childIds) {
      if (!cid || !byId.has(cid)) continue;
      const list = parentsOf.get(cid) ?? [];
      list.push(n.id);
      parentsOf.set(cid, list);
    }
  }

  for (const [cid, pIds] of parentsOf.entries()) {
    const c = byId.get(cid)!;
    if (pIds.length > 1) {
      issues.push({
        nodeId: pIds[1],
        target: "child",
        code: "multi_parent",
        message: `Trie node '${c.charValue || "ROOT"}' has ${pIds.length} parents — each character node can have only one parent.`,
      });
    }
  }

  if ((parentsOf.get(root.id)?.length ?? 0) > 0) {
    issues.push({
      nodeId: parentsOf.get(root.id)![0],
      target: "child",
      code: "trie_invalid",
      message: "Trie ROOT cannot be a child of another node.",
    });
  }

  const visited = new Set<string>();
  const ancestors = new Set<string>();
  let wordCount = 0;
  let firstIncomplete: { node: ManualTreeNode; word: string } | null = null;

  const walk = (nodeId: string, parentId: string | null, prefix: string) => {
    const node = byId.get(nodeId);
    if (!node) return;
    if (ancestors.has(nodeId)) {
      issues.push({
        nodeId: parentId ?? nodeId,
        target: "child",
        code: "cycle",
        message: `Cycle detected at Trie node '${node.charValue || "ROOT"}'.`,
      });
      return;
    }
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    ancestors.add(nodeId);

    const wordSoFar = node.isTrieRoot ? "" : prefix + node.charValue;

    if (!node.isTrieRoot) {
      if (!/^[a-z]$/.test(node.charValue)) {
        issues.push({
          nodeId: node.id,
          target: "node",
          code: "trie_invalid",
          message: `Trie node '${node.charValue || "?"}' must hold a single lowercase letter (a–z).`,
        });
      }
      if (node.isEndOfWord) wordCount += 1;
    }

    const validChildren = node.childIds.filter((cid) => Boolean(cid) && byId.has(cid));
    if (!node.isTrieRoot && validChildren.length === 0 && !node.isEndOfWord) {
      if (!firstIncomplete) {
        firstIncomplete = { node, word: wordSoFar };
      }
      issues.push({
        nodeId: node.id,
        target: "node",
        code: "trie_incomplete",
        message: `Node '${node.charValue}' is not marked as End of Word. The word '${wordSoFar}' is currently incomplete.`,
      });
    }

    const childChars = new Map<string, string>();
    for (const cid of validChildren) {
      const child = byId.get(cid)!;
      if (child.isTrieRoot) {
        issues.push({
          nodeId: node.id,
          target: "child",
          code: "trie_invalid",
          message: "Trie ROOT cannot be connected as a child node.",
        });
        continue;
      }
      const existing = childChars.get(child.charValue);
      if (existing) {
        issues.push({
          nodeId: node.id,
          target: "child",
          code: "trie_invalid",
          message: `Trie node '${node.charValue || "ROOT"}' has duplicate child character '${child.charValue}' (shared prefixes must merge).`,
        });
      } else {
        childChars.set(child.charValue, cid);
      }
      walk(cid, node.id, wordSoFar);
    }

    ancestors.delete(nodeId);
  };

  walk(root.id, null, "");

  for (const n of nodes) {
    if (!visited.has(n.id)) {
      issues.push({
        nodeId: n.id,
        target: "node",
        code: "disconnected",
        message: `Trie node '${n.charValue}' has an invalid parent relationship (disconnected from ROOT).`,
      });
    }
  }

  if (nodes.length === 1 && wordCount === 0) {
    issues.push({
      nodeId: root.id,
      target: "node",
      code: "empty",
      message:
        "Trie only has ROOT — create character nodes, connect them from ROOT, and mark End of Word (END).",
    });
    return undefined;
  }

  if (firstIncomplete && issues.every((i) => i.code === "trie_incomplete")) {
    const inc = firstIncomplete as { node: ManualTreeNode; word: string };
    return {
      type: "trie_mark_end",
      nodeId: inc.node.id,
      word: inc.word,
      buttonLabel: `Mark '${inc.node.charValue}' as END`,
    };
  }

  if (nodes.length > 1 && wordCount === 0 && issues.length === 0) {
    issues.push({
      nodeId: root.id,
      target: "node",
      code: "trie_invalid",
      message: "No End of Word (END) marker is set — mark at least one word-ending node.",
    });
  }

  return undefined;
}
