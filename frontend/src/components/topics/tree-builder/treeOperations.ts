import {
  applySplayToRoot,
  detectAvlImbalance,
  layoutBinaryHierarchy,
  splitOverfullMultiNode,
  type AvlImbalanceInfo,
  type ManualTreeNode,
} from "./treeBuilderCore";

export interface TreeOperationOutcome {
  nodes: ManualTreeNode[];
  rootId: string | null;
  highlightIds: string[];
  targetId?: string | null;
  overflowNodeId?: string | null;
  underflowNodeId?: string | null;
  avlImbalance?: AvlImbalanceInfo | null;
  traversedValues?: (number | string)[];
  found?: boolean;
  message: string;
  error?: string;
}

function clampVal(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), Math.max(min, max));
}

function makeBinaryNode(id: string, value: number, x = 280, y = 26): ManualTreeNode {
  return {
    id,
    x,
    y,
    value,
    leftId: null,
    rightId: null,
    keys: [],
    childIds: [],
    nodeRole: "internal",
    nextId: null,
    charValue: "",
    isEndOfWord: false,
  };
}

function makeMultiNode(
  id: string,
  keys: number[],
  nodeRole: "internal" | "leaf",
  childIds: string[] = [],
  nextId: string | null = null,
): ManualTreeNode {
  return {
    id,
    x: 240,
    y: 26,
    value: 0,
    leftId: null,
    rightId: null,
    keys,
    childIds,
    nodeRole,
    nextId,
    charValue: "",
    isEndOfWord: false,
  };
}

function makeTrieCharNode(id: string, charValue: string, isEndOfWord = false): ManualTreeNode {
  return {
    id,
    x: 240,
    y: 120,
    value: 0,
    leftId: null,
    rightId: null,
    keys: [],
    childIds: [],
    nodeRole: "internal",
    nextId: null,
    charValue,
    isEndOfWord,
  };
}

// ============================================================================
// LAYOUT HELPERS
// ============================================================================

export function layoutMultiWayHierarchy(
  nodes: ManualTreeNode[],
  rootId: string | null,
  canvasWidth = 700,
): ManualTreeNode[] {
  if (!rootId || nodes.length === 0) return nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  if (!byId.has(rootId)) return nodes;

  const levels: ManualTreeNode[][] = [];
  const seen = new Set<string>();
  const queue: { id: string; depth: number }[] = [{ id: rootId, depth: 0 }];

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (seen.has(id)) continue;
    const node = byId.get(id);
    if (!node) continue;
    seen.add(id);
    if (!levels[depth]) levels[depth] = [];
    levels[depth].push(node);
    for (const cid of node.childIds) {
      if (cid && byId.has(cid) && !seen.has(cid)) {
        queue.push({ id: cid, depth: depth + 1 });
      }
    }
  }

  const posMap = new Map<string, { x: number; y: number }>();
  const rowStep = 118;

  levels.forEach((levelNodes, depth) => {
    const widths = levelNodes.map((n) => Math.max(176, 86 + Math.max(1, n.keys.length) * 44));
    const gap = 22;
    const totalW = widths.reduce((acc, w) => acc + w, 0) + gap * Math.max(0, widths.length - 1);
    let cursorX = Math.max(12, Math.round((canvasWidth - totalW) / 2));
    const y = 26 + depth * rowStep;

    levelNodes.forEach((n, idx) => {
      const w = widths[idx];
      const maxX = Math.max(12, canvasWidth - w - 12);
      posMap.set(n.id, { x: clampVal(cursorX, 12, maxX), y });
      cursorX += w + gap;
    });
  });

  return nodes.map((n) => {
    const pos = posMap.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}

export function layoutTrieHierarchy(
  nodes: ManualTreeNode[],
  rootId: string | null,
  canvasWidth = 680,
): ManualTreeNode[] {
  if (!rootId || nodes.length === 0) return nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  if (!byId.has(rootId)) return nodes;

  const levels: string[][] = [];
  const seen = new Set<string>();
  const queue: { id: string; depth: number }[] = [{ id: rootId, depth: 0 }];

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (seen.has(id)) continue;
    const node = byId.get(id);
    if (!node) continue;
    seen.add(id);
    if (!levels[depth]) levels[depth] = [];
    levels[depth].push(id);
    for (const cid of node.childIds) {
      if (cid && byId.has(cid) && !seen.has(cid)) {
        queue.push({ id: cid, depth: depth + 1 });
      }
    }
  }

  const posMap = new Map<string, { x: number; y: number }>();
  const nodeSize = 56;
  const rowStep = 94;

  levels.forEach((ids, depth) => {
    const count = ids.length;
    const gap = Math.min(82, Math.max(32, Math.floor((canvasWidth - 64 - count * nodeSize) / Math.max(1, count))));
    const totalW = count * nodeSize + Math.max(0, count - 1) * gap;
    let cursorX = Math.max(20, Math.round((canvasWidth - totalW) / 2));
    const y = 26 + depth * rowStep;

    for (const id of ids) {
      posMap.set(id, {
        x: clampVal(cursorX, 16, Math.max(16, canvasWidth - nodeSize - 16)),
        y,
      });
      cursorX += nodeSize + gap;
    }
  });

  return nodes.map((n) => {
    const pos = posMap.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}

// ============================================================================
// BINARY TREE OPERATIONS (BST / AVL / SPLAY)
// ============================================================================

export function insertBinaryOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { nodes, rootId, value, createId, canvasWidth = 680 } = args;
  if (nodes.length === 0 || !rootId) {
    const id = createId();
    const created = makeBinaryNode(id, value, Math.round((canvasWidth - 58) / 2), 26);
    return {
      nodes: [created],
      rootId: id,
      highlightIds: [id],
      targetId: id,
      message: `Inserted ${value} as root node.`,
    };
  }

  const map = new Map(nodes.map((n) => [n.id, { ...n }]));
  let currId: string | null = rootId;
  const pathIds: string[] = [];
  const visited = new Set<string>();

  while (currId) {
    if (visited.has(currId)) {
      return {
        nodes,
        rootId,
        highlightIds: [],
        error: "Cycle detected — fix connections before inserting.",
        message: "Cycle detected — fix connections before inserting.",
      };
    }
    visited.add(currId);
    const curr = map.get(currId);
    if (!curr) break;
    pathIds.push(curr.id);

    if (value === curr.value) {
      return {
        nodes,
        rootId,
        highlightIds: pathIds,
        targetId: curr.id,
        error: `Duplicate key ${value} already exists in the tree.`,
        message: `Duplicate key ${value} already exists in the tree.`,
      };
    }

    if (value < curr.value) {
      if (!curr.leftId || !map.has(curr.leftId)) {
        const newId = createId();
        const inserted = makeBinaryNode(newId, value);
        map.set(curr.id, { ...curr, leftId: newId });
        const nextNodes = layoutBinaryHierarchy([...map.values(), inserted], rootId, canvasWidth);
        return {
          nodes: nextNodes,
          rootId,
          highlightIds: [...pathIds, newId],
          targetId: newId,
          message: `Inserted ${value} as left child of ${curr.value}.`,
        };
      }
      currId = curr.leftId;
    } else {
      if (!curr.rightId || !map.has(curr.rightId)) {
        const newId = createId();
        const inserted = makeBinaryNode(newId, value);
        map.set(curr.id, { ...curr, rightId: newId });
        const nextNodes = layoutBinaryHierarchy([...map.values(), inserted], rootId, canvasWidth);
        return {
          nodes: nextNodes,
          rootId,
          highlightIds: [...pathIds, newId],
          targetId: newId,
          message: `Inserted ${value} as right child of ${curr.value}.`,
        };
      }
      currId = curr.rightId;
    }
  }

  return {
    nodes,
    rootId,
    highlightIds: [],
    error: "Unable to insert into current graph.",
    message: "Unable to insert into current graph.",
  };
}

export function searchBinaryOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
}): TreeOperationOutcome {
  const { nodes, rootId, value } = args;
  if (nodes.length === 0 || !rootId) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      found: false,
      message: `Tree is empty — ${value} not found.`,
    };
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let currId: string | null = rootId;
  const pathIds: string[] = [];
  const seen = new Set<string>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const curr = byId.get(currId);
    if (!curr) break;
    pathIds.push(curr.id);
    if (curr.value === value) {
      return {
        nodes,
        rootId,
        highlightIds: pathIds,
        targetId: curr.id,
        found: true,
        message: `Found ${value} along path [${pathIds.map((id) => byId.get(id)?.value).join(" → ")}].`,
      };
    }
    currId = value < curr.value ? curr.leftId : curr.rightId;
  }

  return {
    nodes,
    rootId,
    highlightIds: pathIds,
    targetId: null,
    found: false,
    message: `Value ${value} not found (visited ${pathIds.map((id) => byId.get(id)?.value).join(" → ")}).`,
  };
}

export function deleteBstOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { nodes, rootId, value, canvasWidth = 680 } = args;
  if (nodes.length === 0 || !rootId) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      error: "Cannot delete from an empty tree.",
      message: "Cannot delete from an empty tree.",
    };
  }

  const map = new Map(nodes.map((n) => [n.id, { ...n }]));

  const deleteRec = (
    nodeId: string | null,
    key: number,
  ): { nextId: string | null; deleted: boolean; removedIds: string[] } => {
    if (!nodeId) return { nextId: null, deleted: false, removedIds: [] };
    const node = map.get(nodeId);
    if (!node) return { nextId: null, deleted: false, removedIds: [] };

    if (key < node.value) {
      const res = deleteRec(node.leftId, key);
      if (!res.deleted) return { nextId: nodeId, deleted: false, removedIds: [] };
      map.set(nodeId, { ...node, leftId: res.nextId });
      return { nextId: nodeId, deleted: true, removedIds: res.removedIds };
    }
    if (key > node.value) {
      const res = deleteRec(node.rightId, key);
      if (!res.deleted) return { nextId: nodeId, deleted: false, removedIds: [] };
      map.set(nodeId, { ...node, rightId: res.nextId });
      return { nextId: nodeId, deleted: true, removedIds: res.removedIds };
    }

    // Found node to delete
    if (!node.leftId || !map.has(node.leftId)) {
      const right = node.rightId && map.has(node.rightId) ? node.rightId : null;
      map.delete(nodeId);
      return { nextId: right, deleted: true, removedIds: [nodeId] };
    }
    if (!node.rightId || !map.has(node.rightId)) {
      const left = node.leftId && map.has(node.leftId) ? node.leftId : null;
      map.delete(nodeId);
      return { nextId: left, deleted: true, removedIds: [nodeId] };
    }

    // Two children: replace with inorder successor from right subtree
    let succ = map.get(node.rightId)!;
    while (succ.leftId && map.has(succ.leftId)) {
      succ = map.get(succ.leftId)!;
    }
    const succVal = succ.value;
    const subRes = deleteRec(node.rightId, succVal);
    const updated = map.get(nodeId)!;
    map.set(nodeId, { ...updated, value: succVal, rightId: subRes.nextId });
    return { nextId: nodeId, deleted: true, removedIds: subRes.removedIds };
  };

  const res = deleteRec(rootId, value);
  if (!res.deleted) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      error: `Value ${value} not found for deletion.`,
      message: `Value ${value} not found for deletion.`,
    };
  }

  const remaining = layoutBinaryHierarchy([...map.values()], res.nextId, canvasWidth);
  return {
    nodes: remaining,
    rootId: res.nextId,
    highlightIds: [],
    message: `Deleted ${value}${res.nextId ? "" : " (tree is now empty)"}.`,
  };
}

export function traverseBinaryOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  order: "inorder" | "preorder" | "postorder" | "levelorder";
}): TreeOperationOutcome {
  const { nodes, rootId, order } = args;
  if (nodes.length === 0 || !rootId) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      traversedValues: [],
      message: "Tree is empty — nothing to traverse.",
    };
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const values: number[] = [];
  const pathIds: string[] = [];
  const seen = new Set<string>();

  if (order === "levelorder") {
    const q: string[] = [rootId];
    while (q.length > 0) {
      const id = q.shift()!;
      if (seen.has(id)) continue;
      const n = byId.get(id);
      if (!n) continue;
      seen.add(id);
      pathIds.push(id);
      values.push(n.value);
      if (n.leftId) q.push(n.leftId);
      if (n.rightId) q.push(n.rightId);
    }
  } else {
    const walk = (id: string | null) => {
      if (!id || seen.has(id)) return;
      const n = byId.get(id);
      if (!n) return;
      seen.add(id);
      if (order === "preorder") {
        pathIds.push(id);
        values.push(n.value);
      }
      walk(n.leftId);
      if (order === "inorder") {
        pathIds.push(id);
        values.push(n.value);
      }
      walk(n.rightId);
      if (order === "postorder") {
        pathIds.push(id);
        values.push(n.value);
      }
    };
    walk(rootId);
  }

  return {
    nodes,
    rootId,
    highlightIds: pathIds,
    traversedValues: values,
    message: `${order.toUpperCase()}: [${values.join(", ")}]`,
  };
}

// ============================================================================
// AVL INSERT & DELETE WITH REBALANCING ASSISTANCE
// ============================================================================

export function insertAvlOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const inserted = insertBinaryOp(args);
  if (inserted.error) return inserted;
  const imbalance = detectAvlImbalance(inserted.nodes, inserted.rootId);
  return {
    ...inserted,
    avlImbalance: imbalance,
    message: imbalance
      ? `Inserted ${args.value}. ${imbalance.message}`
      : `${inserted.message} AVL balance factors are valid.`,
  };
}

export function deleteAvlOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const deleted = deleteBstOp(args);
  if (deleted.error) return deleted;
  const imbalance = detectAvlImbalance(deleted.nodes, deleted.rootId);
  return {
    ...deleted,
    avlImbalance: imbalance,
    message: imbalance
      ? `Deleted ${args.value}. ${imbalance.message}`
      : `${deleted.message} AVL balance factors are valid.`,
  };
}

// ============================================================================
// SPLAY INSERT / SEARCH / DELETE (REAL TREE TRANSFORMATIONS)
// ============================================================================

export function insertSplayOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const inserted = insertBinaryOp(args);
  if (inserted.error) return inserted;
  if (!inserted.targetId || inserted.nodes.length === 1) {
    return inserted;
  }
  const splayed = applySplayToRoot({
    nodes: inserted.nodes,
    rootId: inserted.rootId,
    targetId: inserted.targetId,
    canvasWidth: args.canvasWidth,
  });
  return {
    nodes: splayed.nodes,
    rootId: splayed.rootId,
    targetId: inserted.targetId,
    highlightIds: splayed.rootId ? [splayed.rootId] : [],
    message: `Inserted ${args.value} and splayed it to root via: ${splayed.steps.join(" → ")}.`,
  };
}

export function searchSplayOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const search = searchBinaryOp(args);
  if (!search.found || !search.targetId) {
    return search;
  }
  if (search.targetId === args.rootId) {
    return {
      ...search,
      message: `Found ${args.value} — already at the root.`,
    };
  }
  const splayed = applySplayToRoot({
    nodes: args.nodes,
    rootId: args.rootId,
    targetId: search.targetId,
    canvasWidth: args.canvasWidth,
  });
  return {
    nodes: splayed.nodes,
    rootId: splayed.rootId,
    targetId: search.targetId,
    highlightIds: splayed.rootId ? [splayed.rootId] : [],
    found: true,
    message: `Found ${args.value} and splayed to root via: ${splayed.steps.join(" → ")}.`,
  };
}

export function deleteSplayOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { nodes, rootId, value, canvasWidth = 680 } = args;
  const foundRes = searchBinaryOp({ nodes, rootId, value });
  if (!foundRes.found || !foundRes.targetId || !rootId) {
    return {
      nodes,
      rootId,
      highlightIds: foundRes.highlightIds,
      error: `Value ${value} not found in the Splay Tree.`,
      message: `Value ${value} not found in the Splay Tree.`,
    };
  }

  // Step 1: Splay target to root
  const toRoot = applySplayToRoot({
    nodes,
    rootId,
    targetId: foundRes.targetId,
    canvasWidth,
  });
  const targetRoot = toRoot.nodes.find((n) => n.id === foundRes.targetId);
  if (!targetRoot) {
    return { nodes, rootId, highlightIds: [], error: "Target node missing.", message: "Target node missing." };
  }

  const leftId = targetRoot.leftId;
  const rightId = targetRoot.rightId;
  const remainingNodes = toRoot.nodes.filter((n) => n.id !== targetRoot.id);

  if (!leftId) {
    const laidOut = layoutBinaryHierarchy(remainingNodes, rightId, canvasWidth);
    return {
      nodes: laidOut,
      rootId: rightId,
      highlightIds: rightId ? [rightId] : [],
      message: `Splayed ${value} to root, removed it, promoted right subtree.`,
    };
  }

  // Step 2: Find max node in left subtree, splay it to top of left subtree, attach right subtree
  const leftMap = new Map(remainingNodes.map((n) => [n.id, n]));
  let maxLeft = leftMap.get(leftId)!;
  while (maxLeft.rightId && leftMap.has(maxLeft.rightId)) {
    maxLeft = leftMap.get(maxLeft.rightId)!;
  }

  const splayedLeft = applySplayToRoot({
    nodes: remainingNodes,
    rootId: leftId,
    targetId: maxLeft.id,
    canvasWidth,
  });

  const joined = splayedLeft.nodes.map((n) =>
    n.id === maxLeft.id ? { ...n, rightId } : n,
  );
  const laidOut = layoutBinaryHierarchy(joined, maxLeft.id, canvasWidth);

  return {
    nodes: laidOut,
    rootId: maxLeft.id,
    highlightIds: [maxLeft.id],
    message: `Splayed ${value} to root, deleted it, and joined subtrees at new root ${maxLeft.value}.`,
  };
}

// ============================================================================
// MULTI-WAY TREE OPERATIONS (B-TREE & B+ TREE)
// ============================================================================

export function searchMultiWayOp(args: {
  impl: "btree" | "bplus";
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
}): TreeOperationOutcome {
  const { impl, nodes, rootId, value } = args;
  if (!rootId || nodes.length === 0) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      found: false,
      message: `Tree is empty — ${value} not found.`,
    };
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let curr: ManualTreeNode | undefined = byId.get(rootId);
  const pathIds: string[] = [];
  const seen = new Set<string>();

  while (curr && !seen.has(curr.id)) {
    seen.add(curr.id);
    pathIds.push(curr.id);

    if (impl === "btree") {
      if (curr.keys.includes(value)) {
        return {
          nodes,
          rootId,
          highlightIds: pathIds,
          targetId: curr.id,
          found: true,
          message: `Found ${value} in B-Tree node [${curr.keys.join(" | ")}].`,
        };
      }
      if (curr.childIds.filter(Boolean).length === 0) break;
      let idx = 0;
      while (idx < curr.keys.length && value > curr.keys[idx]) idx += 1;
      const cid = curr.childIds[idx];
      curr = cid ? byId.get(cid) : undefined;
    } else {
      if (curr.nodeRole === "leaf" || curr.childIds.filter(Boolean).length === 0) {
        const hit = curr.keys.includes(value);
        return {
          nodes,
          rootId,
          highlightIds: pathIds,
          targetId: hit ? curr.id : null,
          found: hit,
          message: hit
            ? `Found ${value} in B+ Tree leaf [${curr.keys.join(" | ")}].`
            : `Key ${value} not found in leaf [${curr.keys.join(" | ")}].`,
        };
      }
      let idx = 0;
      while (idx < curr.keys.length && value >= curr.keys[idx]) idx += 1;
      const cid = curr.childIds[idx];
      curr = cid ? byId.get(cid) : undefined;
    }
  }

  return {
    nodes,
    rootId,
    highlightIds: pathIds,
    targetId: null,
    found: false,
    message: `Key ${value} not found.`,
  };
}

export function insertMultiWayOp(args: {
  impl: "btree" | "bplus";
  order: number;
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { impl, order, nodes, rootId, value, createId, canvasWidth = 700 } = args;
  const maxKeys = order - 1;

  if (!rootId || nodes.length === 0) {
    const id = createId();
    const created = makeMultiNode(id, [value], impl === "bplus" ? "leaf" : "internal");
    const laidOut = layoutMultiWayHierarchy([created], id, canvasWidth);
    return {
      nodes: laidOut,
      rootId: id,
      highlightIds: [id],
      targetId: id,
      message: `Inserted ${value} into new root node.`,
    };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  let curr = byId.get(rootId);
  const pathIds: string[] = [];
  const seen = new Set<string>();

  while (curr && !seen.has(curr.id)) {
    seen.add(curr.id);
    pathIds.push(curr.id);

    if (impl === "btree" && curr.keys.includes(value)) {
      return {
        nodes,
        rootId,
        highlightIds: pathIds,
        error: `Duplicate key ${value} already exists in [${curr.keys.join(" | ")}].`,
        message: `Duplicate key ${value} already exists.`,
      };
    }

    const activeChildren = curr.childIds.filter((cid) => Boolean(cid) && byId.has(cid));
    const isLeaf = impl === "bplus" ? curr.nodeRole === "leaf" || activeChildren.length === 0 : activeChildren.length === 0;
    if (isLeaf) break;

    let idx = 0;
    if (impl === "bplus") {
      while (idx < curr.keys.length && value >= curr.keys[idx]) idx += 1;
    } else {
      while (idx < curr.keys.length && value > curr.keys[idx]) idx += 1;
    }
    const nextId = curr.childIds[idx];
    if (!nextId || !byId.has(nextId)) {
      return {
        nodes,
        rootId,
        highlightIds: pathIds,
        error: `Child slot C${idx} is missing — connect all required children before inserting.`,
        message: `Child slot C${idx} is missing — connect all required children before inserting.`,
      };
    }
    curr = byId.get(nextId);
  }

  if (!curr) {
    return { nodes, rootId, highlightIds: [], error: "Could not locate insertion leaf.", message: "Could not locate insertion leaf." };
  }

  if (curr.keys.includes(value)) {
    return {
      nodes,
      rootId,
      highlightIds: pathIds,
      error: `Duplicate key ${value} already exists in [${curr.keys.join(" | ")}].`,
      message: `Duplicate key ${value} already exists.`,
    };
  }

  const nextKeys = [...curr.keys, value].sort((a, b) => a - b);
  const updated = layoutMultiWayHierarchy(
    nodes.map((n) => (n.id === curr!.id ? { ...n, keys: nextKeys } : n)),
    rootId,
    canvasWidth,
  );

  if (nextKeys.length > maxKeys) {
    const midKey = nextKeys[Math.floor(nextKeys.length / 2)];
    return {
      nodes: updated,
      rootId,
      highlightIds: [curr.id],
      targetId: curr.id,
      overflowNodeId: curr.id,
      message: `Inserted ${value} into [${nextKeys.join(" | ")}]. Node overflows Order-${order} max (${maxKeys} keys) — ${
        impl === "bplus" && curr.nodeRole === "leaf"
          ? `split leaf and copy up ${midKey}`
          : `split node and promote ${midKey}`
      }.`,
    };
  }

  return {
    nodes: updated,
    rootId,
    highlightIds: pathIds,
    targetId: curr.id,
    message: `Inserted ${value} into node [${nextKeys.join(" | ")}].`,
  };
}

export function deleteMultiWayOp(args: {
  impl: "btree" | "bplus";
  order: number;
  nodes: ManualTreeNode[];
  rootId: string | null;
  value: number;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { impl, nodes, rootId, value, canvasWidth = 700 } = args;
  if (!rootId || nodes.length === 0) {
    return { nodes, rootId, highlightIds: [], error: "Tree is empty.", message: "Tree is empty." };
  }

  const byId = new Map(nodes.map((n) => [n.id, { ...n, keys: [...n.keys], childIds: [...n.childIds] }]));
  let targetLeaf: ManualTreeNode | null = null;
  let internalHit: ManualTreeNode | null = null;

  // Locate node containing key along valid tree search
  let curr: ManualTreeNode | undefined = byId.get(rootId);
  const pathIds: string[] = [];
  const seen = new Set<string>();

  while (curr && !seen.has(curr.id)) {
    seen.add(curr.id);
    pathIds.push(curr.id);
    const activeChildren = curr.childIds.filter((cid) => Boolean(cid) && byId.has(cid));
    const isLeaf = impl === "bplus" ? curr.nodeRole === "leaf" || activeChildren.length === 0 : activeChildren.length === 0;

    if (isLeaf) {
      if (curr.keys.includes(value)) targetLeaf = curr;
      break;
    }

    if (impl === "btree" && curr.keys.includes(value)) {
      internalHit = curr;
      break;
    }

    let idx = 0;
    if (impl === "bplus") {
      while (idx < curr.keys.length && value >= curr.keys[idx]) idx += 1;
    } else {
      while (idx < curr.keys.length && value > curr.keys[idx]) idx += 1;
    }
    const nextCid = curr.childIds[idx];
    curr = nextCid ? byId.get(nextCid) : undefined;
  }

  let affectedNode: ManualTreeNode | null = null;

  if (internalHit) {
    // B-Tree internal key deletion: replace with predecessor leaf key and delete from predecessor leaf
    const kIdx = internalHit.keys.indexOf(value);
    const leftCid = internalHit.childIds[kIdx];
    let pred = leftCid ? byId.get(leftCid) : undefined;
    while (pred && pred.childIds.filter((c) => Boolean(c) && byId.has(c)).length > 0) {
      const lastC = pred.childIds[pred.childIds.length - 1];
      pred = lastC ? byId.get(lastC) : undefined;
    }
    if (!pred || pred.keys.length === 0) {
      return {
        nodes,
        rootId,
        highlightIds: [internalHit.id],
        error: "Cannot find predecessor leaf — ensure internal child pointers are connected.",
        message: "Cannot find predecessor leaf.",
      };
    }
    const predKey = pred.keys[pred.keys.length - 1];
    internalHit.keys[kIdx] = predKey;
    pred.keys.pop();
    affectedNode = pred;
  } else if (targetLeaf) {
    targetLeaf.keys = targetLeaf.keys.filter((k) => k !== value);
    affectedNode = targetLeaf;
  } else {
    return {
      nodes,
      rootId,
      highlightIds: pathIds,
      error: `Key ${value} not found.`,
      message: `Key ${value} not found.`,
    };
  }

  // If root itself is leaf and now empty, clear root cleanly
  if (affectedNode.id === rootId && affectedNode.keys.length === 0 && affectedNode.childIds.filter(Boolean).length === 0) {
    return {
      nodes: [],
      rootId: null,
      highlightIds: [],
      message: `Deleted ${value} — tree is now empty.`,
    };
  }

  const nextNodes = layoutMultiWayHierarchy([...byId.values()], rootId, canvasWidth);
  const underflow = affectedNode.id !== rootId && affectedNode.keys.length < 1;

  return {
    nodes: nextNodes,
    rootId,
    highlightIds: [affectedNode.id],
    underflowNodeId: underflow ? affectedNode.id : null,
    message: underflow
      ? `Deleted ${value}. Node underflows (< 1 key) — apply Borrow or Merge from a sibling.`
      : `Deleted ${value} cleanly.`,
  };
}

export function applyMultiWayBorrowOp(args: {
  impl: "btree" | "bplus";
  nodes: ManualTreeNode[];
  rootId: string | null;
  nodeId: string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { impl, nodes, rootId, nodeId, canvasWidth = 700 } = args;
  const byId = new Map(nodes.map((n) => [n.id, { ...n, keys: [...n.keys], childIds: [...n.childIds] }]));
  const child = byId.get(nodeId);
  const parent = [...byId.values()].find((p) => p.childIds.includes(nodeId));
  if (!child || !parent || !rootId) {
    return { nodes, rootId, highlightIds: [], error: "No eligible parent/sibling for borrow.", message: "No eligible parent/sibling for borrow." };
  }

  const idx = parent.childIds.indexOf(nodeId);
  const leftSib = idx > 0 ? byId.get(parent.childIds[idx - 1]) : undefined;
  const rightSib = idx < parent.childIds.length - 1 ? byId.get(parent.childIds[idx + 1]) : undefined;

  if (leftSib && leftSib.keys.length > 1) {
    if (impl === "bplus" && child.nodeRole === "leaf") {
      const borrowed = leftSib.keys.pop()!;
      child.keys.unshift(borrowed);
      parent.keys[idx - 1] = child.keys[0];
    } else {
      const sep = parent.keys[idx - 1];
      child.keys.unshift(sep);
      parent.keys[idx - 1] = leftSib.keys.pop()!;
      if (leftSib.childIds.length > leftSib.keys.length + 1) {
        const movedChild = leftSib.childIds.pop();
        if (movedChild) child.childIds.unshift(movedChild);
      }
    }
    const laidOut = layoutMultiWayHierarchy([...byId.values()], rootId, canvasWidth);
    return {
      nodes: laidOut,
      rootId,
      highlightIds: [child.id, parent.id, leftSib.id],
      message: `Borrowed key from left sibling and updated parent separator ${parent.keys[idx - 1]}.`,
    };
  }

  if (rightSib && rightSib.keys.length > 1) {
    if (impl === "bplus" && child.nodeRole === "leaf") {
      const borrowed = rightSib.keys.shift()!;
      child.keys.push(borrowed);
      parent.keys[idx] = rightSib.keys[0];
    } else {
      const sep = parent.keys[idx];
      child.keys.push(sep);
      parent.keys[idx] = rightSib.keys.shift()!;
      if (rightSib.childIds.length > rightSib.keys.length + 1) {
        const movedChild = rightSib.childIds.shift();
        if (movedChild) child.childIds.push(movedChild);
      }
    }
    const laidOut = layoutMultiWayHierarchy([...byId.values()], rootId, canvasWidth);
    return {
      nodes: laidOut,
      rootId,
      highlightIds: [child.id, parent.id, rightSib.id],
      message: `Borrowed key from right sibling and updated parent separator ${parent.keys[idx]}.`,
    };
  }

  return {
    nodes,
    rootId,
    highlightIds: [child.id],
    error: "Adjacent siblings have only 1 key — use Merge instead.",
    message: "Adjacent siblings have only 1 key — use Merge instead.",
  };
}

export function applyMultiWayMergeOp(args: {
  impl: "btree" | "bplus";
  nodes: ManualTreeNode[];
  rootId: string | null;
  nodeId: string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const { impl, nodes, rootId, nodeId, canvasWidth = 700 } = args;
  const byId = new Map(nodes.map((n) => [n.id, { ...n, keys: [...n.keys], childIds: [...n.childIds] }]));
  const parent = [...byId.values()].find((p) => p.childIds.includes(nodeId));
  if (!parent || !rootId) {
    return { nodes, rootId, highlightIds: [], error: "No parent/sibling available to merge.", message: "No parent/sibling available to merge." };
  }

  const idx = parent.childIds.indexOf(nodeId);
  const mergeLeftIdx = idx > 0 ? idx - 1 : idx;
  const left = byId.get(parent.childIds[mergeLeftIdx]);
  const right = byId.get(parent.childIds[mergeLeftIdx + 1]);
  if (!left || !right) {
    return { nodes, rootId, highlightIds: [], error: "Need an adjacent sibling to merge.", message: "Need an adjacent sibling to merge." };
  }

  const sep = parent.keys[mergeLeftIdx];
  if (impl === "bplus" && left.nodeRole === "leaf") {
    left.keys.push(...right.keys);
    left.nextId = right.nextId;
  } else {
    left.keys.push(sep, ...right.keys);
    left.childIds.push(...right.childIds.filter(Boolean));
  }

  parent.keys.splice(mergeLeftIdx, 1);
  parent.childIds.splice(mergeLeftIdx + 1, 1);
  byId.delete(right.id);

  let nextRootId: string | null = rootId;
  if (parent.id === rootId && parent.keys.length === 0) {
    nextRootId = left.id;
    byId.delete(parent.id);
  }

  const laidOut = layoutMultiWayHierarchy([...byId.values()], nextRootId, canvasWidth);
  return {
    nodes: laidOut,
    rootId: nextRootId,
    highlightIds: [left.id],
    message:
      impl === "bplus" && left.nodeRole === "leaf"
        ? `Merged leaf into [${left.keys.join(" | ")}] and preserved NEXT pointer.`
        : `Merged nodes using parent separator ${sep} into [${left.keys.join(" | ")}].`,
  };
}

export function applySplitMultiWayOp(args: {
  impl: "btree" | "bplus";
  order: number;
  nodes: ManualTreeNode[];
  rootId: string | null;
  nodeId: string;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const res = splitOverfullMultiNode(args);
  const laidOut = layoutMultiWayHierarchy(res.nodes, res.rootId, args.canvasWidth ?? 700);
  return {
    nodes: laidOut,
    rootId: res.rootId,
    highlightIds: res.rootId ? [res.rootId] : [],
    message: res.description,
  };
}

export function traverseBPlusLeavesOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
}): TreeOperationOutcome {
  const { nodes, rootId } = args;
  if (!rootId || nodes.length === 0) {
    return {
      nodes,
      rootId,
      highlightIds: [],
      traversedValues: [],
      message: "B+ Tree is empty.",
    };
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cur: ManualTreeNode | undefined = byId.get(rootId);
  const seen = new Set<string>();
  while (cur && cur.nodeRole !== "leaf" && cur.childIds.some(Boolean)) {
    if (seen.has(cur.id)) break;
    seen.add(cur.id);
    const first = cur.childIds.find((c) => Boolean(c) && byId.has(c));
    cur = first ? byId.get(first) : undefined;
  }

  const leafValues: number[] = [];
  const leafIds: string[] = [];
  const leafSeen = new Set<string>();
  while (cur && !leafSeen.has(cur.id)) {
    leafSeen.add(cur.id);
    leafIds.push(cur.id);
    leafValues.push(...cur.keys);
    cur = cur.nextId ? byId.get(cur.nextId) : undefined;
  }

  return {
    nodes,
    rootId,
    highlightIds: leafIds,
    traversedValues: leafValues,
    message: `Leaf Traversal (NEXT chain): [${leafValues.join(" → ")}]`,
  };
}

// ============================================================================
// TRIE WORD OPERATIONS (INSERT WORD / SEARCH WORD / DELETE WORD)
// ============================================================================

export function insertTrieWordOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  word: string;
  createId: () => string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const clean = args.word.trim().toLowerCase();
  if (!/^[a-z]+$/.test(clean)) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      highlightIds: [],
      error: "Enter a word using lowercase letters a–z.",
      message: "Enter a word using lowercase letters a–z.",
    };
  }

  const rootId = args.rootId ?? "node-1";
  const byId = new Map(args.nodes.map((n) => [n.id, { ...n, childIds: [...n.childIds] }]));
  const root = byId.get(rootId);
  if (!root) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      highlightIds: [],
      error: "Trie ROOT is missing.",
      message: "Trie ROOT is missing.",
    };
  }

  let curr = root;
  const pathIds: string[] = [root.id];

  for (const ch of clean) {
    let nextNode = curr.childIds
      .map((cid) => byId.get(cid))
      .find((child) => child && child.charValue === ch);

    if (!nextNode) {
      const newId = args.createId();
      nextNode = makeTrieCharNode(newId, ch, false);
      byId.set(newId, nextNode);
      curr.childIds.push(newId);
    }
    pathIds.push(nextNode.id);
    curr = nextNode;
  }

  curr.isEndOfWord = true;
  const laidOut = layoutTrieHierarchy([...byId.values()], rootId, args.canvasWidth ?? 680);

  return {
    nodes: laidOut,
    rootId,
    targetId: curr.id,
    highlightIds: pathIds,
    message: `Inserted word '${clean}' and marked '${curr.charValue}' as END.`,
  };
}

export function searchTrieWordOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  word: string;
}): TreeOperationOutcome {
  const clean = args.word.trim().toLowerCase();
  if (!/^[a-z]+$/.test(clean) || !args.rootId) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      highlightIds: [],
      found: false,
      error: "Enter a valid word (a–z).",
      message: "Enter a valid word (a–z).",
    };
  }

  const byId = new Map(args.nodes.map((n) => [n.id, n]));
  let curr = byId.get(args.rootId);
  const pathIds: string[] = curr ? [curr.id] : [];

  for (const ch of clean) {
    if (!curr) break;
    const nextNode = curr.childIds
      .map((cid) => byId.get(cid))
      .find((c) => c && c.charValue === ch);
    if (!nextNode) {
      return {
        nodes: args.nodes,
        rootId: args.rootId,
        highlightIds: pathIds,
        found: false,
        message: `Word not found: '${clean}' breaks at '${ch}'.`,
      };
    }
    pathIds.push(nextNode.id);
    curr = nextNode;
  }

  if (curr?.isEndOfWord) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      targetId: curr.id,
      highlightIds: pathIds,
      found: true,
      message: `Word found: '${clean}' (END marker active).`,
    };
  }

  return {
    nodes: args.nodes,
    rootId: args.rootId,
    targetId: curr?.id ?? null,
    highlightIds: pathIds,
    found: false,
    message: `Prefix exists, but word '${clean}' is incomplete (no END marker).`,
  };
}

export function deleteTrieWordOp(args: {
  nodes: ManualTreeNode[];
  rootId: string | null;
  word: string;
  canvasWidth?: number;
}): TreeOperationOutcome {
  const clean = args.word.trim().toLowerCase();
  if (!/^[a-z]+$/.test(clean) || !args.rootId) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      highlightIds: [],
      error: "Enter a valid word (a–z) to delete.",
      message: "Enter a valid word (a–z) to delete.",
    };
  }

  const byId = new Map(args.nodes.map((n) => [n.id, { ...n, childIds: [...n.childIds] }]));
  let curr = byId.get(args.rootId);
  const trail: { parent: ManualTreeNode; child: ManualTreeNode }[] = [];

  for (const ch of clean) {
    if (!curr) break;
    const nextNode = curr.childIds
      .map((cid) => byId.get(cid))
      .find((c) => c && c.charValue === ch);
    if (!nextNode) {
      return {
        nodes: args.nodes,
        rootId: args.rootId,
        highlightIds: [],
        error: `Word '${clean}' not found in Trie.`,
        message: `Word '${clean}' not found in Trie.`,
      };
    }
    trail.push({ parent: curr, child: nextNode });
    curr = nextNode;
  }

  const last = trail[trail.length - 1]?.child;
  if (!last || !last.isEndOfWord) {
    return {
      nodes: args.nodes,
      rootId: args.rootId,
      highlightIds: trail.map((t) => t.child.id),
      error: `'${clean}' is only a prefix (not marked END) — nothing to delete.`,
      message: `'${clean}' is only a prefix (not marked END).`,
    };
  }

  last.isEndOfWord = false;
  let pruned = 0;

  for (let i = trail.length - 1; i >= 0; i -= 1) {
    const { parent, child } = trail[i];
    const hasChildren = child.childIds.some((cid) => byId.has(cid));
    if (!hasChildren && !child.isEndOfWord && !child.isTrieRoot) {
      parent.childIds = parent.childIds.filter((cid) => cid !== child.id);
      byId.delete(child.id);
      pruned += 1;
    } else {
      break;
    }
  }

  const laidOut = layoutTrieHierarchy([...byId.values()], args.rootId, args.canvasWidth ?? 680);
  return {
    nodes: laidOut,
    rootId: args.rootId,
    highlightIds: [],
    message:
      pruned > 0
        ? `Deleted word '${clean}' and pruned ${pruned} unshared character node(s).`
        : `Unmarked END on '${clean}' while preserving shared prefix nodes.`,
  };
}
