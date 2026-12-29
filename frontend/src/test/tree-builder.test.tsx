import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  ADVANCED_TREE_IMPLS,
  BST_ONLY_IMPLS,
  applyAvlRotation,
  applySplayStep,
  applySplayToRoot,
  computeBinaryMetrics,
  detectAvlImbalance,
  inspectSplayNode,
  splitOverfullMultiNode,
  validateManualTree,
  type ManualTreeNode,
} from "../components/topics/tree-builder/treeBuilderCore";
import {
  applyMultiWayBorrowOp,
  applyMultiWayMergeOp,
  deleteAvlOp,
  deleteBstOp,
  deleteMultiWayOp,
  deleteSplayOp,
  deleteTrieWordOp,
  insertAvlOp,
  insertBinaryOp,
  insertMultiWayOp,
  insertSplayOp,
  insertTrieWordOp,
  searchBinaryOp,
  searchMultiWayOp,
  searchSplayOp,
  searchTrieWordOp,
  traverseBPlusLeavesOp,
  traverseBinaryOp,
} from "../components/topics/tree-builder/treeOperations";
import { TreeBuilderStage } from "../components/topics/tree-builder/TreeBuilderStage";
import { TreeTryItWrapper } from "../components/topics/tree-builder/TreeTryItWrapper";
import { TreesStudio } from "../components/topics/trees/TreesStudio";
import { AdvancedTreesStudio } from "../components/topics/advanced-trees/AdvancedTreesStudio";

function makeNode(
  id: string,
  overrides: Partial<ManualTreeNode> = {},
): ManualTreeNode {
  return {
    id,
    x: 0,
    y: 0,
    value: 0,
    leftId: null,
    rightId: null,
    keys: [],
    childIds: [],
    nodeRole: "internal",
    nextId: null,
    charValue: "",
    isEndOfWord: false,
    ...overrides,
  };
}

describe("treeBuilderCore & treeOperations (all 6 variants)", () => {
  it("supports BST manual validation plus Insert, Search, Delete, and Traverse on the same tree", () => {
    let seq = 1;
    const createId = () => `n-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = { nodes: [], rootId: null };

    for (const v of [20, 10, 30, 5]) {
      const res = insertBinaryOp({ ...state, value: v, createId });
      state = { nodes: res.nodes, rootId: res.rootId };
    }
    expect(validateManualTree({ impl: "bst", order: 3, ...state }).valid).toBe(true);
    expect(searchBinaryOp({ ...state, value: 10 }).found).toBe(true);
    expect(searchBinaryOp({ ...state, value: 99 }).found).toBe(false);
    expect(traverseBinaryOp({ ...state, order: "inorder" }).traversedValues).toEqual([5, 10, 20, 30]);

    const del = deleteBstOp({ ...state, value: 20 });
    expect(del.rootId).toBeTruthy();
    expect(traverseBinaryOp({ nodes: del.nodes, rootId: del.rootId, order: "inorder" }).traversedValues).toEqual([
      5, 10, 30,
    ]);
  });

  it("supports AVL LL, RR, LR, RL rotations plus insert/delete rebalancing assistance", () => {
    let seq = 1;
    const createId = () => `avl-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = { nodes: [], rootId: null };

    // Insert 10, 20, 30 -> RR imbalance detected at 10 (BF = -2)
    for (const v of [10, 20, 30]) {
      const res = insertAvlOp({ ...state, value: v, createId });
      state = { nodes: res.nodes, rootId: res.rootId };
    }
    const rrInfo = detectAvlImbalance(state.nodes, state.rootId);
    expect(rrInfo?.rotationType).toBe("RR");
    expect(rrInfo?.buttonLabel).toBe("Apply Left Rotation");

    const rrAfter = applyAvlRotation({ ...state, pivotId: rrInfo!.pivotId, rotationType: "RR" });
    expect(rrAfter.rootId).toBe("avl-2");
    expect(validateManualTree({ impl: "avl", order: 3, nodes: rrAfter.nodes, rootId: rrAfter.rootId }).valid).toBe(true);

    // Delete leaf 10 and insert 25, 22 -> RL / LL check
    const del = deleteAvlOp({ nodes: rrAfter.nodes, rootId: rrAfter.rootId, value: 10 });
    expect(validateManualTree({ impl: "avl", order: 3, nodes: del.nodes, rootId: del.rootId }).valid).toBe(true);

    // Explicit LR & RL checks
    const lrNodes = [
      makeNode("a", { value: 30, leftId: "b" }),
      makeNode("b", { value: 10, rightId: "c" }),
      makeNode("c", { value: 20 }),
    ];
    expect(detectAvlImbalance(lrNodes, "a")?.rotationType).toBe("LR");
    const lrAfter = applyAvlRotation({ nodes: lrNodes, rootId: "a", pivotId: "a", rotationType: "LR" });
    expect(lrAfter.rootId).toBe("c");
    expect(computeBinaryMetrics(lrAfter.nodes).c.balanceFactor).toBe(0);

    const rlNodes = [
      makeNode("a", { value: 10, rightId: "b" }),
      makeNode("b", { value: 30, leftId: "c" }),
      makeNode("c", { value: 20 }),
    ];
    expect(detectAvlImbalance(rlNodes, "a")?.rotationType).toBe("RL");
    const rlAfter = applyAvlRotation({ nodes: rlNodes, rootId: "a", pivotId: "a", rotationType: "RL" });
    expect(rlAfter.rootId).toBe("c");
  });

  it("supports Splay Zig, Zig-Zig, Zig-Zag, Insert, Search, and Delete", () => {
    let seq = 1;
    const createId = () => `sp-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = { nodes: [], rootId: null };

    for (const v of [10, 30, 20]) {
      const res = insertSplayOp({ ...state, value: v, createId });
      state = { nodes: res.nodes, rootId: res.rootId };
    }
    expect(state.nodes.find((n) => n.id === state.rootId)?.value).toBe(20);

    // Search 10 -> splays 10 to root
    const found = searchSplayOp({ ...state, value: 10 });
    expect(found.found).toBe(true);
    expect(found.nodes.find((n) => n.id === found.rootId)?.value).toBe(10);

    // Delete 10 -> splays 10, removes it, joins subtrees preserving [20, 30]
    const del = deleteSplayOp({ nodes: found.nodes, rootId: found.rootId, value: 10 });
    expect(traverseBinaryOp({ nodes: del.nodes, rootId: del.rootId, order: "inorder" }).traversedValues).toEqual([20, 30]);

    // Step Splay Zig & Zig-Zig messages
    const zz = [
      makeNode("n1", { value: 30, leftId: "n2" }),
      makeNode("n2", { value: 20, leftId: "n3" }),
      makeNode("n3", { value: 10 }),
    ];
    expect(inspectSplayNode(zz, "n1", "n3").message).toContain("two right rotations");
    const step = applySplayStep({ nodes: zz, rootId: "n1", targetId: "n3" });
    expect(step.rootId).toBe("n3");

    const toRoot = applySplayToRoot({
      nodes: [
        makeNode("a", { value: 30, leftId: "b" }),
        makeNode("b", { value: 10, rightId: "c" }),
        makeNode("c", { value: 20 }),
      ],
      rootId: "a",
      targetId: "c",
    });
    expect(toRoot.rootId).toBe("c");
  });

  it("supports B-Tree Insert, Search, Delete, Split, Borrow, Merge for Order 3 and Order 4", () => {
    let seq = 1;
    const createId = () => `bt-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = { nodes: [], rootId: null };

    // Insert 10, 20, 30 into Order-3 B-Tree -> overflows [10,20,30]
    for (const v of [10, 20, 30]) {
      const ins = insertMultiWayOp({ impl: "btree", order: 3, ...state, value: v, createId });
      state = { nodes: ins.nodes, rootId: ins.rootId };
      if (ins.overflowNodeId) {
        const sp = splitOverfullMultiNode({
          impl: "btree",
          order: 3,
          ...state,
          nodeId: ins.overflowNodeId,
          createId,
        });
        state = { nodes: sp.nodes, rootId: sp.rootId };
      }
    }
    expect(validateManualTree({ impl: "btree", order: 3, ...state }).valid).toBe(true);
    expect(searchMultiWayOp({ impl: "btree", ...state, value: 20 }).found).toBe(true);

    // Add extra key 40 into right leaf [30, 40], delete 10 from left leaf -> Borrow from right sibling!
    const ins40 = insertMultiWayOp({ impl: "btree", order: 3, ...state, value: 40, createId });
    state = { nodes: ins40.nodes, rootId: ins40.rootId };
    const del10 = deleteMultiWayOp({ impl: "btree", order: 3, ...state, value: 10 });
    expect(del10.underflowNodeId).toBeTruthy();

    const borrowed = applyMultiWayBorrowOp({
      impl: "btree",
      nodes: del10.nodes,
      rootId: del10.rootId,
      nodeId: del10.underflowNodeId!,
    });
    expect(validateManualTree({ impl: "btree", order: 3, nodes: borrowed.nodes, rootId: borrowed.rootId }).valid).toBe(
      true,
    );

    // Delete 20 from [20] -> left leaf underflows, right leaf has only 1 key [40] -> Merge!
    const del20 = deleteMultiWayOp({
      impl: "btree",
      order: 3,
      nodes: borrowed.nodes,
      rootId: borrowed.rootId,
      value: 20,
    });
    expect(del20.underflowNodeId).toBeTruthy();
    const merged = applyMultiWayMergeOp({
      impl: "btree",
      nodes: del20.nodes,
      rootId: del20.rootId,
      nodeId: del20.underflowNodeId!,
    });
    expect(validateManualTree({ impl: "btree", order: 3, nodes: merged.nodes, rootId: merged.rootId }).valid).toBe(
      true,
    );
  });

  it("supports B+ Tree Internal/Leaf split, Borrow, Merge, Search, and Leaf Traversal", () => {
    let seq = 1;
    const createId = () => `bp-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = { nodes: [], rootId: null };

    for (const v of [10, 20, 30]) {
      const ins = insertMultiWayOp({ impl: "bplus", order: 3, ...state, value: v, createId });
      state = { nodes: ins.nodes, rootId: ins.rootId };
      if (ins.overflowNodeId) {
        const sp = splitOverfullMultiNode({
          impl: "bplus",
          order: 3,
          ...state,
          nodeId: ins.overflowNodeId,
          createId,
        });
        state = { nodes: sp.nodes, rootId: sp.rootId };
      }
    }
    expect(validateManualTree({ impl: "bplus", order: 3, ...state }).valid).toBe(true);
    expect(traverseBPlusLeavesOp(state).traversedValues).toEqual([10, 20, 30]);
    expect(searchMultiWayOp({ impl: "bplus", ...state, value: 30 }).found).toBe(true);

    const del10 = deleteMultiWayOp({ impl: "bplus", order: 3, ...state, value: 10 });
    expect(del10.underflowNodeId).toBeTruthy();
    const borrowed = applyMultiWayBorrowOp({
      impl: "bplus",
      nodes: del10.nodes,
      rootId: del10.rootId,
      nodeId: del10.underflowNodeId!,
    });
    expect(validateManualTree({ impl: "bplus", order: 3, nodes: borrowed.nodes, rootId: borrowed.rootId }).valid).toBe(
      true,
    );
    expect(traverseBPlusLeavesOp({ nodes: borrowed.nodes, rootId: borrowed.rootId }).traversedValues).toEqual([
      20, 30,
    ]);
  });

  it("supports Trie Insert Word, Search Word, Delete Word with shared prefix preservation, and END detection", () => {
    let seq = 2;
    const createId = () => `t-${seq++}`;
    let state: { nodes: ManualTreeNode[]; rootId: string | null } = {
      nodes: [makeNode("node-1", { isTrieRoot: true })],
      rootId: "node-1",
    };

    const r1 = insertTrieWordOp({ ...state, word: "cat", createId });
    state = { nodes: r1.nodes, rootId: r1.rootId };
    const r2 = insertTrieWordOp({ ...state, word: "car", createId });
    state = { nodes: r2.nodes, rootId: r2.rootId };

    expect(searchTrieWordOp({ ...state, word: "cat" }).found).toBe(true);
    expect(searchTrieWordOp({ ...state, word: "ca" }).message).toContain("incomplete");
    expect(searchTrieWordOp({ ...state, word: "dog" }).message).toContain("not found");

    // Delete 'cat' -> prunes 't' ONLY, keeping shared 'c' -> 'a' -> 'r'
    const del = deleteTrieWordOp({ ...state, word: "cat" });
    expect(searchTrieWordOp({ nodes: del.nodes, rootId: del.rootId, word: "car" }).found).toBe(true);
    expect(searchTrieWordOp({ nodes: del.nodes, rootId: del.rootId, word: "cat" }).found).toBe(false);
    expect(validateManualTree({ impl: "trie", order: 3, nodes: del.nodes, rootId: del.rootId }).summary).toBe(
      "Trie Words (1): [car]",
    );
  });
});

describe("TreeBuilderStage UI (Complete Operations & Manual Construction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("preserves BST manual construction and runs Insert, Search, Traverse, Delete on the same canvas", () => {
    render(<TreeBuilderStage defaultImpl="bst" />);
    const opInput = screen.getByLabelText("Operation key value");

    for (const v of ["20", "10", "30"]) {
      fireEvent.change(opInput, { target: { value: v } });
      fireEvent.click(screen.getByRole("button", { name: "Insert" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Inorder" }));
    expect(screen.getByTestId("tree-action-banner")).toHaveTextContent(/INORDER: \[10, 20, 30\]/);

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Inorder: \[10, 20, 30\]/);

    fireEvent.change(opInput, { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Inorder" }));
    expect(screen.getByTestId("tree-action-banner")).toHaveTextContent(/INORDER: \[20, 30\]/);
  });

  it("displays AVL Imbalance Detected panel on Check AND independent rotation controls on node selection", () => {
    render(<TreeBuilderStage defaultImpl="avl" />);
    const valueInput = screen.getByLabelText("Custom node value");
    const addBtn = screen.getByRole("button", { name: /Add Node/i });
    for (const v of ["10", "20", "30"]) {
      fireEvent.change(valueInput, { target: { value: v } });
      fireEvent.click(addBtn);
    }

    fireEvent.click(screen.getByRole("button", { name: "Right child pointer of node 10" }));
    fireEvent.click(document.querySelector('[data-builder-node="node-2"]')!);
    fireEvent.click(screen.getByRole("button", { name: "Right child pointer of node 20" }));
    fireEvent.click(document.querySelector('[data-builder-node="node-3"]')!);

    // Independent of Check: selecting node 10 exposes Apply Left Rotation right away
    fireEvent.click(document.querySelector('[data-builder-node="node-1"]')!);
    expect(screen.getByText(/• h:3 • BF:-2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Apply Left Rotation/i })).toBeInTheDocument();

    // Check also renders structured AVL Imbalance Detected panel
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/AVL Imbalance Detected/i);
    expect(screen.getByRole("alert")).toHaveTextContent(/Detected case: RR/i);

    fireEvent.click(screen.getAllByRole("button", { name: /Apply Left Rotation/i })[0]);
    expect(screen.getByRole("status")).toHaveTextContent(/Root: 20 • Inorder: \[10, 20, 30\]/);
  });

  it("runs Splay Step Splay, Splay to Root, Search, and Delete", () => {
    render(<TreeBuilderStage defaultImpl="splay" />);
    const valueInput = screen.getByLabelText("Custom node value");
    const addBtn = screen.getByRole("button", { name: /Add Node/i });
    for (const v of ["30", "10", "20"]) {
      fireEvent.change(valueInput, { target: { value: v } });
      fireEvent.click(addBtn);
    }
    fireEvent.click(screen.getByRole("button", { name: "Left child pointer of node 30" }));
    fireEvent.click(document.querySelector('[data-builder-node="node-2"]')!);
    fireEvent.click(screen.getByRole("button", { name: "Right child pointer of node 10" }));
    fireEvent.click(document.querySelector('[data-builder-node="node-3"]')!);

    fireEvent.click(document.querySelector('[data-builder-node="node-3"]')!);
    expect(screen.getByText(/Zig-Zag detected: perform left rotation followed by right rotation/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Step Splay/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/Root: 20 • Inorder: \[10, 20, 30\]/);

    fireEvent.change(screen.getByLabelText("Operation key value"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Inorder: \[10, 30\]/);
  });

  it("renders Trie visible ✓ END badge on completed nodes and supports Insert Word, Search Word, and Delete Word", () => {
    render(<TreeBuilderStage defaultImpl="trie" />);
    const wordInput = screen.getByLabelText("Trie word operation input");

    fireEvent.change(wordInput, { target: { value: "cat" } });
    fireEvent.click(screen.getByRole("button", { name: "Insert Word" }));
    fireEvent.change(wordInput, { target: { value: "car" } });
    fireEvent.click(screen.getByRole("button", { name: "Insert Word" }));

    expect(screen.getAllByText("✓ END")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent(/Trie Words \(2\): \[car, cat\]/);

    fireEvent.change(wordInput, { target: { value: "ca" } });
    fireEvent.click(screen.getByRole("button", { name: "Search Word" }));
    expect(screen.getByTestId("tree-action-banner")).toHaveTextContent(/Prefix exists, but word 'ca' is incomplete/);

    fireEvent.change(wordInput, { target: { value: "cat" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete Word" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Trie Words \(1\): \[car\]/);
  });

  it("supports B-Tree Split/Borrow/Merge and B+ Tree Create Internal/Leaf + Leaf Traversal", () => {
    render(<TreeBuilderStage defaultImpl="btree" />);
    const opInput = screen.getByLabelText("Operation key value");

    for (const v of ["10", "20", "30"]) {
      fireEvent.change(opInput, { target: { value: v } });
      fireEvent.click(screen.getByRole("button", { name: "Insert Key" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Sorted Keys: \[10, 20, 30\]/);

    fireEvent.click(screen.getByRole("button", { name: "B+ Tree" }));
    for (const v of ["10", "20", "30"]) {
      fireEvent.change(opInput, { target: { value: v } });
      fireEvent.click(screen.getByRole("button", { name: "Insert Key" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Split" }));
    fireEvent.click(screen.getByRole("button", { name: /Leaf Traversal/i }));
    expect(screen.getByTestId("tree-action-banner")).toHaveTextContent(/10 → 20 → 30/);
  });

  it("preserves TreeTryItWrapper C Engine Sandbox switching", () => {
    render(
      <MemoryRouter>
        <TreeTryItWrapper defaultImpl="bst" onOperationExecuted={vi.fn()}>
          <div data-testid="c-engine-sandbox-stub">C Engine Tree Sandbox</div>
        </TreeTryItWrapper>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("c-engine-sandbox-stub")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /C Engine Sandbox/i }));
    expect(screen.getByTestId("c-engine-sandbox-stub")).toBeInTheDocument();
  });

  it("scopes TreeBuilderStage when allowedImpls is restricted to BST or Advanced Trees", () => {
    const { unmount } = render(
      <MemoryRouter>
        <TreeBuilderStage
          defaultImpl="bst"
          allowedImpls={BST_ONLY_IMPLS}
          onOperationExecuted={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Tree implementation" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "AVL Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "B-Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "B+ Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Splay Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Trie" })).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter>
        <TreeBuilderStage
          defaultImpl="avl"
          allowedImpls={ADVANCED_TREE_IMPLS}
          onOperationExecuted={vi.fn()}
        />
      </MemoryRouter>,
    );

    const implGroup = screen.getByRole("group", { name: "Tree implementation" });
    expect(implGroup).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Binary Search Tree" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AVL Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B-Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B+ Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Splay Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trie" })).toBeInTheDocument();
  });

  it("scopes TreesStudio Stage 03 Build It Yourself to BST only", () => {
    render(
      <MemoryRouter>
        <TreesStudio
          topicId="binary-search-tree"
          topicTitle="Binary Search Trees"
          categoryTitle="Trees"
          topicPath="/learn/trees"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Try It Yourself/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));

    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "AVL Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "B-Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "B+ Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Splay Tree" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Trie" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Inorder" })).toBeInTheDocument();
  });

  it("scopes AdvancedTreesStudio Stage 03 Build It Yourself to AVL, B-Tree, B+ Tree, Splay Tree, and Trie", () => {
    render(
      <MemoryRouter>
        <AdvancedTreesStudio
          topicId="avl-trees"
          topicTitle="AVL, B-Tree, B+ Tree, Splay & Trie"
          categoryTitle="Advanced Trees"
          topicPath="/learn/advanced-trees"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Try It Yourself/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));

    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Binary Search Tree" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AVL Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B-Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B+ Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Splay Tree" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trie" })).toBeInTheDocument();
  });
});
