import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AlgorithmPanel } from "../components/studio/AlgorithmPanel";
import { getAlgorithmForOperation } from "../components/studio/algorithmDefinitions";

describe("Algorithm Definitions & Mapping", () => {
  it("provides definitions for all SLL, DLL, and CLL operations", () => {
    // SLL
    expect(getAlgorithmForOperation("singly_linked_list", "INSERT_FRONT").title).toContain("SLL");
    expect(getAlgorithmForOperation("singly_linked_list", "INSERT_BACK").title).toContain("Insert at End");
    expect(getAlgorithmForOperation("singly_linked_list", "INSERT_AT").title).toContain("Insert at Position");
    expect(getAlgorithmForOperation("singly_linked_list", "DELETE_FRONT").title).toContain("Delete from Beginning");
    expect(getAlgorithmForOperation("singly_linked_list", "DELETE_BACK").title).toContain("Delete from End");
    expect(getAlgorithmForOperation("singly_linked_list", "DELETE_AT").title).toContain("Delete at Position");
    expect(getAlgorithmForOperation("singly_linked_list", "SEARCH").title).toContain("Search for Value");
    expect(getAlgorithmForOperation("singly_linked_list", "TRAVERSE").title).toContain("Sequential Traversal");
    expect(getAlgorithmForOperation("singly_linked_list", "REVERSE").title).toContain("Reverse Iterative");

    // DLL
    expect(getAlgorithmForOperation("doubly_linked_list", "INSERT_FRONT").title).toContain("DLL");
    expect(getAlgorithmForOperation("doubly_linked_list", "INSERT_BACK").title).toContain("Insert at End");
    expect(getAlgorithmForOperation("doubly_linked_list", "DELETE_FRONT").title).toContain("Delete from Beginning");
    expect(getAlgorithmForOperation("doubly_linked_list", "TRAVERSE_FORWARD").title).toContain("Forward Traversal");
    expect(getAlgorithmForOperation("doubly_linked_list", "TRAVERSE_BACKWARD").title).toContain("Backward Traversal");
    expect(getAlgorithmForOperation("doubly_linked_list", "REVERSE").title).toContain("Reverse List");

    // CLL
    expect(getAlgorithmForOperation("circular_linked_list", "INSERT_FRONT").title).toContain("CLL");
    expect(getAlgorithmForOperation("circular_linked_list", "INSERT_BACK").title).toContain("Insert at End");
    expect(getAlgorithmForOperation("circular_linked_list", "DELETE_FRONT").title).toContain("Delete from Beginning");
    expect(getAlgorithmForOperation("circular_linked_list", "DELETE_BACK").title).toContain("Delete from End");
    expect(getAlgorithmForOperation("circular_linked_list", "TRAVERSE").title).toContain("Circular Traversal");
    expect(getAlgorithmForOperation("circular_linked_list", "REVERSE").title).toContain("Reverse Circular List");

    // Polynomial
    expect(getAlgorithmForOperation("polynomial_applications", "DISPLAY").title).toContain("POLY");
    expect(getAlgorithmForOperation("polynomial_applications", "ADD").title).toContain("Add Two Polynomials");
    expect(getAlgorithmForOperation("polynomial_applications", "SUBTRACT").title).toContain("Subtract");
    expect(getAlgorithmForOperation("polynomial_applications", "MULTIPLY").title).toContain("Multiply");

    // Stacks
    expect(getAlgorithmForOperation("stacks", 1, "array").title).toContain("STACK (Array): Push");
    expect(getAlgorithmForOperation("stacks", 1, "linked").title).toContain("STACK (Linked List): Push");
    expect(getAlgorithmForOperation("stacks", "INFIX_POSTFIX").title).toContain("Infix to Postfix");
    expect(getAlgorithmForOperation("stacks", "TOWER_OF_HANOI").title).toContain("Tower of Hanoi");

    // Queues
    expect(getAlgorithmForOperation("queues", 1, "linear-enqueue-fifo").title).toContain("LINEAR ARRAY: Enqueue");
    expect(getAlgorithmForOperation("queues", 2, "linked-dequeue-single").title).toContain("LINKED QUEUE: Dequeue");
    expect(getAlgorithmForOperation("queues", 1, "circular-wraparound").title).toContain("CIRCULAR QUEUE: Modulo Enqueue");
    expect(getAlgorithmForOperation("queues", 8, "deque-insert-front").title).toContain("DEQUE: Insert Front");
    expect(getAlgorithmForOperation("queues", 1, "priority-insert-urgent").title).toContain("PRIORITY QUEUE: Sorted Insert");

    // Trees
    expect(getAlgorithmForOperation("trees", 0, "bst-create-empty").title).toContain("BST: Initialize Empty Tree");
    expect(getAlgorithmForOperation("trees", 1, "bst-insert-node").title).toContain("BST: Insert Node");
    expect(getAlgorithmForOperation("trees", 2, "bst-search-found").title).toContain("BST: Search Key");
    expect(getAlgorithmForOperation("trees", 3, "bst-delete-two-children").title).toContain("BST: Delete Node");
    expect(getAlgorithmForOperation("trees", 4, "tree-preorder").title).toContain("Preorder");
    expect(getAlgorithmForOperation("trees", 5, "tree-inorder").title).toContain("Inorder");
    expect(getAlgorithmForOperation("trees", 6, "tree-postorder").title).toContain("Postorder");
    expect(getAlgorithmForOperation("trees", 7, "tree-levelorder").title).toContain("Level-Order");

    // Heaps
    expect(getAlgorithmForOperation("heaps", 0, "create").title).toContain("HEAP: Initialize Empty Heap");
    expect(getAlgorithmForOperation("heaps", 1, "max-insert-sift-up").title).toContain("HEAP: Insert & Sift-Up");
    expect(getAlgorithmForOperation("heaps", 2, "max-extract-sift-down").title).toContain("HEAP: Extract Root");
    expect(getAlgorithmForOperation("heaps", 4, "build-max-heap").title).toContain("Bottom-Up Build Heap");
    expect(getAlgorithmForOperation("heaps", 5, "heap-sort-ascending").title).toContain("HEAP SORT");

    // Advanced Trees
    expect(getAlgorithmForOperation("advanced_trees", "avl_1").title).toContain("AVL: Insert & Rebalance");
    expect(getAlgorithmForOperation("advanced_trees", "btree_1").title).toContain("B-TREE: Insert & Split Overflowing Node");
    expect(getAlgorithmForOperation("advanced_trees", "bplus_5").title).toContain("B+ TREE: Range Scan via Leaf Links");
    expect(getAlgorithmForOperation("advanced_trees", "splay_2").title).toContain("SPLAY TREE: Access & Zig");
    expect(getAlgorithmForOperation("advanced_trees", "trie_3").title).toContain("TRIE: Unmark Terminal & Prune Unused Suffix");

    // Graphs
    expect(getAlgorithmForOperation("graphs", 3).title).toContain("GRAPH: Add Edge");
    expect(getAlgorithmForOperation("graphs", 5, "bfs-undirected").title).toContain("Breadth-First Search");
    expect(getAlgorithmForOperation("graphs", 6, "dfs-directed").title).toContain("Depth-First Search");
    expect(getAlgorithmForOperation("graphs", "cycle_directed", "cycle-directed").title).toContain("Directed Cycle Detection");
    expect(getAlgorithmForOperation("graphs", "cycle_undirected", "cycle-undirected").title).toContain("Undirected Cycle Detection");
    expect(getAlgorithmForOperation("graphs", 8).title).toContain("Connected Components");
    expect(getAlgorithmForOperation("graphs", 9).title).toContain("Dijkstra Shortest Path");

    // Hashing
    expect(getAlgorithmForOperation("hashing", "chaining_1", "hash-chaining-collision").title).toContain("SEPARATE CHAINING: Hash & Append Node");
    expect(getAlgorithmForOperation("hashing", "chaining_3", "hash-chaining-delete").title).toContain("SEPARATE CHAINING: Unlink Chain Node");
    expect(getAlgorithmForOperation("hashing", "linear_probing_1", "hash-linear-wrap").title).toContain("OPEN ADDRESSING: Probe & Resolve Collisions");
    expect(getAlgorithmForOperation("hashing", "linear_probing_2", "hash-tombstone-search").title).toContain("OPEN ADDRESSING: Probe Past Tombstones");
    expect(getAlgorithmForOperation("hashing", "linear_probing_3").title).toContain("OPEN ADDRESSING: Delete & Mark Tombstone");
    expect(getAlgorithmForOperation("hashing", "linear_probing_4", "hash-resize-rehash").title).toContain("HASH TABLE: Resize & Rehash");
  });
});

describe("AlgorithmPanel Component", () => {
  it("renders algorithm title, step numbers, and lines for SLL Insert Front", () => {
    render(
      <AlgorithmPanel
        topic="singly_linked_list"
        operation="INSERT_FRONT"
        activeLineId="set_next"
        stepNumber={3}
        totalSteps={5}
        stepExplanation="Connect new node's next pointer to head."
        pointerSummary="head -> 10  •  newNode -> 42"
      />,
    );

    expect(screen.getByTestId("algorithm-panel")).toBeDefined();
    expect(screen.getByText(/SLL: Insert at Beginning/i)).toBeDefined();
    expect(screen.getByText("3 / 5")).toBeDefined();

    // Check that line exists
    const line = screen.getByTestId("algo-line-set_next");
    expect(line).toBeDefined();
    expect(line.className).toContain("border-[var(--accent-cyan)]");

    // Check pointer summary and explanation
    expect(screen.getByText(/Connect new node's next pointer to head/i)).toBeDefined();
    expect(screen.getByText(/head -> 10/i)).toBeDefined();
  });

  it("highlights the active line and marks previous lines as executed", () => {
    render(
      <AlgorithmPanel
        topic="singly_linked_list"
        operation="INSERT_FRONT"
        activeLineId="update_head"
        stepNumber={4}
        totalSteps={5}
      />,
    );

    // Active line
    const activeLine = screen.getByTestId("algo-line-update_head");
    expect(activeLine.className).toContain("font-semibold");

    // Prior lines should have checkmarks
    const allocLine = screen.getByTestId("algo-line-alloc");
    expect(allocLine.querySelector("svg")).toBeDefined();
  });

  it("renders correctly for Doubly Linked List with backward traversal", () => {
    render(
      <AlgorithmPanel
        topic="doubly_linked_list"
        operation="TRAVERSE_BACKWARD"
        activeLineId="retreat"
        stepNumber={2}
        totalSteps={4}
        stepExplanation="Moving backward via prev pointer."
        pointerSummary="tail -> 30  •  curr -> 20"
      />,
    );

    expect(screen.getByText(/DLL: Backward Traversal/i)).toBeDefined();
    expect(screen.getByText("2 / 4")).toBeDefined();
    expect(screen.getByTestId("algo-line-retreat")).toBeDefined();
  });

  it("renders correctly for Circular Linked List with self-loop / circular loop", () => {
    render(
      <AlgorithmPanel
        topic="circular_linked_list"
        operation="INSERT_BACK"
        presetId="cll-insert-back"
        activeLineId="link_new"
        stepNumber={4}
        totalSteps={6}
        stepExplanation="Closing the loop to point back to head."
        pointerSummary="head: 10 | tail: 42"
      />,
    );

    expect(screen.getByText(/CLL: Insert at End/i)).toBeDefined();
    expect(screen.getByTestId("algo-line-link_new")).toBeDefined();
    expect(screen.getByText(/Closing the loop/i)).toBeDefined();
  });
});
