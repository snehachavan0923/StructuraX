export interface TreeConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const TREE_CONCEPT_LESSONS: TreeConceptLesson[] = [
  {
    id: "terminology-properties",
    title: "1. Tree Terminology & Hierarchy",
    badge: "Hierarchy",
    summary:
      "A Tree is a non-linear hierarchical structure of nodes connected by directed edges without cycles. Every non-empty tree starts at a single Root (depth 0), branches into Parents, Children, Siblings, and Subtrees, and ends at Leaves (degree 0).",
    analogy:
      "Think of a folder directory or family tree: one top folder (`root`) contains subfolders (`children`) sharing the same parent (`siblings`), while empty folders at the bottom are `leaves`.",
    keyTakeaways: [
      "Root: top node with no parent (depth = 0). Leaf: node with degree 0 (no children).",
      "Degree of a node = number of children; Degree of a tree = maximum node degree.",
      "Depth = edges from Root down to a node; Height = longest edge path from node down to a leaf.",
      "Level = generation index (Root at level 0 or depth + 1 depending on convention); Subtree = any node plus all its descendants.",
    ],
    codeHighlight: "height(tree) = max(height(root->left), height(root->right)) + 1;",
  },
  {
    id: "binary-tree-representations",
    title: "2. Binary Trees: Array & Linked Representations",
    badge: "Max Degree 2",
    summary:
      "A Binary Tree restricts every node to at most 2 children (`left` and `right`). It can be stored dynamically via Linked Nodes (`data, left*, right*`) or implicitly inside a 0-indexed Array (`left = 2*i + 1`, `right = 2*i + 2`).",
    analogy:
      "Linked Nodes work like signpost pointers connecting any rooms anywhere in memory, while Array representation packs a balanced tree into numbered apartment mailboxes without pointer overhead.",
    keyTakeaways: [
      "Max nodes at depth d = 2^d; max nodes in binary tree of edge-height h = 2^(h+1) - 1.",
      "Linked representation (`struct Node { int data; Node *left, *right; }`) avoids wasting memory on skewed trees.",
      "Array representation (0-indexed): parent(i) = (i - 1)/2, left(i) = 2i + 1, right(i) = 2i + 2.",
      "Full/Strict Binary Tree: every node has 0 or 2 children. Complete Binary Tree: all levels full except possibly last, filled left-to-right.",
    ],
    codeHighlight: "typedef struct TreeNode { int data; struct TreeNode *left, *right; } TreeNode;",
  },
  {
    id: "bst-search-insert",
    title: "3. Binary Search Tree (BST) Search & Insertion",
    badge: "Ordered • O(h)",
    summary:
      "A Binary Search Tree maintains the ordering invariant at every node: ALL keys in `left` subtree are strictly smaller (`<`), and ALL keys in `right` subtree are strictly larger (`>`).",
    analogy:
      "Like looking up a word in a dictionary split at the middle page: one comparison tells you whether to go left or right, discarding half of a balanced tree immediately.",
    keyTakeaways: [
      "Search starts at root: go left if target < node->data, go right if target > node->data.",
      "Insertion always attaches the new leaf at the first NULL branch reached along the search path.",
      "Standard BST keys are unique: duplicate insertion is rejected cleanly.",
      "Time complexity is O(h): O(log n) for balanced BSTs, degrading to O(n) for skewed chains.",
    ],
    codeHighlight: "curr = (target < curr->data) ? curr->left : curr->right;",
  },
  {
    id: "bst-deletion-cases",
    title: "4. BST Deletion (Leaf, 1-Child & 2-Children)",
    badge: "3 Rewiring Cases",
    summary:
      "Deleting from a BST must remove the node and free its memory WITHOUT breaking the BST ordering invariant. There are three distinct structural cases depending on how many children the deleted node has.",
    analogy:
      "Removing an employee with 0 reports just closes the slot; 1 report promotes that direct report up; 2 reports promotes the next closest person in sorted rank (the inorder successor) so hierarchy stays ordered.",
    keyTakeaways: [
      "Case 1 (Leaf, 0 children): free(node) and return NULL directly to parent.",
      "Case 2 (1 child): save child pointer, free(node), and return single child upward.",
      "Case 3 (2 children): find inorder successor (`minNode(node->right)`), copy `succ->data` into `node`, then delete `succ` from `node->right`.",
      "Inorder successor always has at most 1 child (`left == NULL`), guaranteeing Case 3 reduces to Case 1 or 2.",
    ],
    codeHighlight: "succ = minNode(node->right); node->data = succ->data; delete(node->right, succ->data);",
  },
  {
    id: "traversals-and-special-trees",
    title: "5. Tree Traversals, N-ary, Forest & Expression Trees",
    badge: "Traversals + Concepts",
    summary:
      "Unlike linear lists, trees can be visited in Depth-First orders (Preorder, Inorder, Postorder) or Breadth-First Level-Order. Special syllabus trees include Expression Trees and N-ary / Forest-to-Binary conversions.",
    analogy:
      "Preorder outlines chapter titles top-down; Inorder reads a BST in sorted order; Postorder computes bottom-up (child values before parent operator); Level-order sweeps floor by floor.",
    keyTakeaways: [
      "Preorder (Root-L-R): clones BST topology. Inorder (L-Root-R): outputs sorted BST keys.",
      "Postorder (L-R-Root): evaluates Expression Trees (`+`, `*`) & safely `free()`s subtrees.",
      "Level-Order (BFS Queue): visits depth 0, depth 1, depth 2 from left to right.",
      "N-ary / Forest -> Binary conversion uses Left-Child Right-Sibling (LCRS) links: `node->left = firstChild`, `node->right = nextSibling`.",
    ],
    codeHighlight: "Inorder(node): Inorder(node->left); visit(node); Inorder(node->right);",
  },
];

export interface TreeAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  operation: number;
  initialValues: number[];
  value?: number;
}

export const TREE_ANIMATION_PRESETS: TreeAnimationPreset[] = [
  {
    id: "bst-create-empty",
    label: "1. Create Empty BST",
    shortDesc: "Initializes an empty BST with root = NULL (size = 0, height = -1)",
    operation: 0,
    initialValues: [],
  },
  {
    id: "bst-insert-node",
    label: "2. BST Insert (45)",
    shortDesc: "Compares 45 < 50 -> 45 > 30 -> 45 > 40 and attaches 45 as right child of 40",
    operation: 1,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
    value: 45,
  },
  {
    id: "bst-search-found",
    label: "3. BST Search (60)",
    shortDesc: "Navigates 50 -> 70 -> 60 in 3 comparisons instead of scanning all 7 nodes",
    operation: 2,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
    value: 60,
  },
  {
    id: "bst-delete-leaf",
    label: "4. Delete Leaf (20)",
    shortDesc: "Case 1 (0 children): frees leaf node 20 directly",
    operation: 3,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
    value: 20,
  },
  {
    id: "bst-delete-one-child",
    label: "5. Delete 1-Child (30)",
    shortDesc: "Case 2 (1 child): removes 30 and promotes its sole left child 20 upward",
    operation: 3,
    initialValues: [50, 30, 70, 20],
    value: 30,
  },
  {
    id: "bst-delete-two-children",
    label: "6. Delete 2-Children (50)",
    shortDesc: "Case 3 (2 children): replaces root 50 with inorder successor 60, then removes 60",
    operation: 3,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
    value: 50,
  },
  {
    id: "tree-preorder",
    label: "7. Preorder (Root-L-R)",
    shortDesc: "Visits Root before Left and Right subtrees: [50, 30, 20, 40, 70, 60, 80]",
    operation: 4,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
  },
  {
    id: "tree-inorder",
    label: "8. Inorder (Sorted L-R-R)",
    shortDesc: "Visits Left -> Root -> Right, emitting sorted order [20, 30, 40, 50, 60, 70, 80]",
    operation: 5,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
  },
  {
    id: "tree-postorder",
    label: "9. Postorder (L-R-Root)",
    shortDesc: "Visits both subtrees before parent: [20, 40, 30, 60, 80, 70, 50]",
    operation: 6,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
  },
  {
    id: "tree-levelorder",
    label: "10. Level-Order (BFS)",
    shortDesc: "Uses a FIFO queue to sweep level by level: [50, 30, 70, 20, 40, 60, 80]",
    operation: 7,
    initialValues: [50, 30, 70, 20, 40, 60, 80],
  },
];

export interface TreePredictScenario {
  id: string;
  title: string;
  category: string;
  prompt: string;
  treeSummary: string;
  options: { id: string; label: string }[];
}

export const TREE_PREDICT_SCENARIOS: TreePredictScenario[] = [
  {
    id: "pred_tree_bst_search_path",
    title: "Predict BST Search Path",
    category: "BST Search",
    prompt: "Root is 50 (left=30 -> [20, 40], right=70 -> [60, 80]). Which exact node sequence does Search(40) inspect?",
    treeSummary: "BST: 50 -> L:30(20,40), R:70(60,80)",
    options: [
      { id: "opt_bst_left_then_right", label: "50 -> 30 -> 40 (goes left since 40 < 50, then right since 40 > 30)" },
      { id: "opt_bst_preorder", label: "50 -> 30 -> 20 -> 40 (must visit 20 before 40)" },
      { id: "opt_bst_right", label: "50 -> 70 -> 40" },
    ],
  },
  {
    id: "pred_tree_bst_delete_two_children",
    title: "Delete Root With Two Children",
    category: "BST Delete Case 3",
    prompt: "Deleting root 50 from BST [50, 30, 70, 20, 40, 60, 80]. Which node becomes the new root using Inorder Successor?",
    treeSummary: "Left subtree: {20, 30, 40} | Right subtree: {60, 70, 80}",
    options: [
      { id: "opt_promote_70", label: "70 (right child directly replaces root)" },
      { id: "opt_inorder_successor_60", label: "60 (smallest node in the right subtree — preserves BST sorted order)" },
      { id: "opt_promote_20", label: "20 (smallest node in the whole tree)" },
    ],
  },
  {
    id: "pred_tree_inorder_sorted",
    title: "Predict Inorder Traversal Output",
    category: "Traversals",
    prompt: "BST contains keys {50, 30, 70, 20, 40}. What sequence does Inorder(root) output?",
    treeSummary: "50 -> L:30(L:20, R:40), R:70",
    options: [
      { id: "opt_inorder_50_30", label: "[50, 30, 20, 40, 70]" },
      { id: "opt_inorder_20_30_40_50_70", label: "[20, 30, 40, 50, 70] (always sorted ascending)" },
      { id: "opt_inorder_20_40_30_70_50", label: "[20, 40, 30, 70, 50]" },
    ],
  },
  {
    id: "pred_tree_postorder_root_last",
    title: "Identify Root Position in Postorder",
    category: "Traversals & Memory Safety",
    prompt: "Why does Postorder(root) emit the root key (50) at the very end of traversal?",
    treeSummary: "Postorder order: Left -> Right -> Root",
    options: [
      { id: "opt_postorder_root_last", label: "Because both Left and Right subtrees finish completely before visiting Root — essential for freeTree()" },
      { id: "opt_postorder_root_first", label: "Root is emitted first just like Preorder" },
      { id: "opt_postorder_sorted", label: "Postorder always outputs keys in descending numerical order" },
    ],
  },
  {
    id: "pred_tree_array_children",
    title: "0-Indexed Binary Tree Array Mapping",
    category: "Array Representation",
    prompt: "In a 0-indexed binary tree array `arr[]`, node 30 sits at index `i = 1`. Which indices hold its Left and Right children?",
    treeSummary: "arr[0] = 50, arr[1] = 30, arr[2] = 70",
    options: [
      { id: "opt_array_plus1_2", label: "Left = index 2, Right = index 3" },
      { id: "opt_array_2i_plus_1_2", label: "Left = 2*1 + 1 = index 3, Right = 2*1 + 2 = index 4" },
      { id: "opt_array_2i", label: "Left = index 2, Right = index 4" },
    ],
  },
];

export interface TreeDebugChallenge {
  id: string;
  title: string;
  buggyCode: string;
  symptom: string;
  options: { action: string; label: string }[];
}

export const TREE_DEBUG_CHALLENGES: TreeDebugChallenge[] = [
  {
    id: "debug_tree_bst_wrong_branch",
    title: "Bug 1: Inverted BST Branch Direction",
    buggyCode: `TreeNode* insertBST(TreeNode* root, int val) {\n  if (!root) return createNode(val);\n  if (val < root->data) root->right = insertBST(root->right, val);\n  else root->left = insertBST(root->left, val);\n  return root;\n}`,
    symptom: "Smaller keys land on the right and Inorder traversal prints descending numbers instead of ascending.",
    options: [
      { action: "go_left_when_smaller", label: "Send smaller keys (val < root->data) to root->left and larger keys to root->right" },
      { action: "always_left", label: "Always insert every node into root->left" },
      { action: "ignore_compare", label: "Overwrite root->data without recursing" },
    ],
  },
  {
    id: "debug_tree_delete_drops_subtree",
    title: "Bug 2: One-Child Delete Drops Child Subtree",
    buggyCode: `if (node->left == NULL) {\n  free(node);\n  return NULL; // Bug: ignores node->right subtree!\n}`,
    symptom: "Deleting a node with 1 right child accidentally erases all descendants under that right child.",
    options: [
      { action: "promote_existing_child", label: "Save TreeNode* child = node->left ? node->left : node->right; free(node); return child;" },
      { action: "never_free", label: "Skip free(node) and return node directly" },
      { action: "return_root", label: "Return root regardless of position" },
    ],
  },
  {
    id: "debug_tree_two_child_successor_bug",
    title: "Bug 3: Wrong Successor in Two-Child Delete",
    buggyCode: `// Two-child case:\nTreeNode* succ = root->right; // Missing while (succ->left != NULL)!\nroot->data = succ->data;`,
    symptom: "Promoting root->right directly when root->right has a left child leaves values smaller than succ on the wrong side.",
    options: [
      { action: "pick_right_subtree_min", label: "Loop while (succ->left != NULL) succ = succ->left; to pick the true smallest node in right subtree" },
      { action: "pick_right_max", label: "Loop succ = succ->right to pick the largest node in right subtree" },
      { action: "swap_left_right", label: "Swap root->left and root->right pointers instead" },
    ],
  },
  {
    id: "debug_tree_traversal_wrong_order",
    title: "Bug 4: Unsorted Inorder Traversal",
    buggyCode: `void inorder(TreeNode* node) {\n  if (!node) return;\n  print(node->data);\n  inorder(node->left);\n  inorder(node->right);\n}`,
    symptom: "Function named `inorder` outputs [50, 30, 20, 40, 70] (Preorder) instead of sorted BST order.",
    options: [
      { action: "recurse_left_print_right", label: "Recurse inorder(node->left) FIRST, then print(node->data), then inorder(node->right)" },
      { action: "print_last", label: "Move print(node->data) to the very end (Postorder)" },
      { action: "skip_left", label: "Remove inorder(node->left)" },
    ],
  },
  {
    id: "debug_tree_free_parent_first",
    title: "Bug 5: Use-After-Free While Destroying Tree",
    buggyCode: `void destroyTree(TreeNode* node) {\n  if (!node) return;\n  free(node); // Freed BEFORE reading child pointers!\n  destroyTree(node->left);\n  destroyTree(node->right);\n}`,
    symptom: "Reading node->left after free(node) causes undefined memory corruption / use-after-free.",
    options: [
      { action: "use_postorder_free", label: "Use Postorder: destroyTree(node->left); destroyTree(node->right); free(node);" },
      { action: "free_root_only", label: "Free only root->left and leak the rest" },
      { action: "double_free", label: "Call free(node) twice before checking NULL" },
    ],
  },
];

export interface TreeQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const TREE_QUIZ_QUESTIONS: TreeQuizQuestion[] = [
  {
    id: "q1",
    question: "Which property defines a leaf node in a tree?",
    options: [
      { id: "q1_opt_a", label: "It sits at depth 0 with no parent" },
      { id: "q1_opt_b", label: "It has degree 2" },
      { id: "q1_opt_c", label: "It has degree 0 (zero children)" },
    ],
  },
  {
    id: "q2",
    question: "Which Binary Tree traversal always visits keys in a Binary Search Tree in ascending sorted order?",
    options: [
      { id: "q2_opt_a", label: "Inorder (Left -> Root -> Right)" },
      { id: "q2_opt_b", label: "Preorder (Root -> Left -> Right)" },
      { id: "q2_opt_c", label: "Postorder (Left -> Right -> Root)" },
    ],
  },
  {
    id: "q3",
    question: "When deleting a BST node that has TWO non-NULL children, how do we preserve the BST invariant?",
    options: [
      { id: "q3_opt_a", label: "Delete its entire right subtree immediately" },
      { id: "q3_opt_b", label: "Replace its value with its Inorder Successor (smallest key in right subtree) or Predecessor, then delete that successor node" },
      { id: "q3_opt_c", label: "Set the node pointer to NULL without rewiring" },
    ],
  },
  {
    id: "q4",
    question: "In a 0-indexed Binary Tree array representation, if a parent sits at index `i`, where are its left and right children stored?",
    options: [
      { id: "q4_opt_a", label: "Left at i + 1, Right at i + 2" },
      { id: "q4_opt_b", label: "Left at 2i + 1, Right at 2i + 2" },
      { id: "q4_opt_c", label: "Left at i / 2, Right at i * 2" },
    ],
  },
  {
    id: "q5",
    question: "Which auxiliary data structure powers Level-Order (Breadth-First) tree traversal?",
    options: [
      { id: "q5_opt_a", label: "A LIFO Stack" },
      { id: "q5_opt_b", label: "A Priority Queue only" },
      { id: "q5_opt_c", label: "A FIFO Queue" },
    ],
  },
  {
    id: "q6",
    question: "Why is Postorder traversal used when freeing (`free()`) all nodes of a linked binary tree?",
    options: [
      { id: "q6_opt_a", label: "Children are freed first before their parent so parent->left and parent->right are never read after free" },
      { id: "q6_opt_b", label: "Root is freed first to reclaim memory faster" },
      { id: "q6_opt_c", label: "Postorder sorts pointers by heap address" },
    ],
  },
];

export interface TreeTutorReply {
  answer: string;
  keyRule: string;
}

export function getCuratedTreeTutorReply(question: string): TreeTutorReply {
  const q = question.toLowerCase();
  if (q.includes("delete") || q.includes("two child") || q.includes("successor")) {
    return {
      answer:
        "BST deletion splits into 3 clean cases: (1) Leaf -> free and return NULL; (2) One child -> promote the single non-NULL child before freeing; (3) Two children -> locate the Inorder Successor (leftmost node in `node->right`), copy its key into `node`, and recursively delete that successor.",
      keyRule: "Inorder Successor = minimum key in right subtree (guaranteed left == NULL).",
    };
  }
  if (q.includes("inorder") || q.includes("preorder") || q.includes("postorder") || q.includes("level") || q.includes("travers")) {
    return {
      answer:
        "Preorder (Root-L-R) records tree structure top-down; Inorder (L-Root-R) emits BST keys in ascending sorted order; Postorder (L-R-Root) finishes children first (great for expression trees and `freeTree()`); Level-Order uses a FIFO queue to sweep level by level.",
      keyRule: "DFS (Pre/In/Post) uses recursion/stack; BFS (Level-Order) uses a FIFO Queue.",
    };
  }
  if (q.includes("array") || q.includes("linked") || q.includes("represent")) {
    return {
      answer:
        "Linked nodes (`data, left*, right*`) handle skewed or sparse trees with no wasted slots. A 0-indexed Array (`left = 2i + 1`, `right = 2i + 2`) works best for dense/complete trees and eliminates pointer memory.",
      keyRule: "Array indices: parent = (i - 1) / 2, left = 2i + 1, right = 2i + 2.",
    };
  }
  if (q.includes("height") || q.includes("depth") || q.includes("leaf") || q.includes("degree")) {
    return {
      answer:
        "Depth counts edges down from the Root (`root.depth = 0`). Height counts edges down to the deepest Leaf (`leaf.height = 0`, `empty.height = -1`). Node Degree is the count of direct children (0 for leaves, max 2 in binary trees).",
      keyRule: "Root has depth 0; Leaves have degree 0 and subtree height 0.",
    };
  }
  if (q.includes("forest") || q.includes("n-ary") || q.includes("expression")) {
    return {
      answer:
        "An N-ary tree allows >2 children per node, and a Forest is a collection of disjoint trees. Both convert to a Binary Tree using Left-Child Right-Sibling (LCRS): `left` points to the first child and `right` links across siblings. Expression trees store operators as internal nodes and operands as leaves.",
      keyRule: "LCRS maps N-ary / Forest -> Binary; Postorder evaluates Expression Trees.",
    };
  }
  return {
    answer:
      "A Binary Search Tree stores ordered hierarchical data so every left descendant is smaller and every right descendant is larger than its parent. Search, Insertion, and Deletion run in O(h) time, while Inorder traversal produces sorted output.",
    keyRule: "BST Invariant: left subtree < node->data < right subtree.",
  };
}
