import { AdvancedTreeOperationType } from "../../../lib/api";

export type AdvancedTreeImplMode = "avl" | "btree" | "bplus" | "splay" | "trie";

export interface AdvancedTreeConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const ADV_TREE_CONCEPT_LESSONS: AdvancedTreeConceptLesson[] = [
  {
    id: "avl-rotations-bf",
    title: "1. AVL Tree: Balance Factor & LL / RR / LR / RL Rotations",
    badge: "AVL • O(log n)",
    summary:
      "An AVL Tree is a self-balancing Binary Search Tree where every node keeps `BF = height(left) - height(right)` inside `{-1, 0, +1}`. Whenever an insert or delete pushes `|BF| == 2`, O(1) pointer rotations (`LL`, `RR`, `LR`, `RL`) restore O(log n) height.",
    analogy:
      "Imagine a hanging mobile sculpture: whenever adding a weight tips one arm down by two levels (`BF = +2` or `-2`), you shift the pivot one notch so left and right arms hang evenly again while preserving left-to-right BST order.",
    keyTakeaways: [
      "Balance Factor formula: `BF = height(left) - height(right)` (Leaf has height 1, NULL has height 0).",
      "LL (`BF > +1` & key < left->key) -> Single Right Rotation; RR (`BF < -1` & key > right->key) -> Single Left Rotation.",
      "LR (`BF > +1` & left child `BF < 0`) -> Left-Rotate child, then Right-Rotate parent.",
      "RL (`BF < -1` & right child `BF > 0`) -> Right-Rotate child, then Left-Rotate parent.",
    ],
    codeHighlight: "int bf = height(n->left) - height(n->right); // Valid iff bf in {-1, 0, +1}",
  },
  {
    id: "btree-multiway",
    title: "2. B-Tree: Multi-Way Nodes, Splitting, Borrow & Merge",
    badge: "B-Tree • Order 3 / 4",
    summary:
      "Designed for disks and caches, a B-Tree of Knuth Order `M` packs up to `M - 1` sorted keys and `M` children into each node, keeping every leaf at the exact same depth via bottom-up splits on overflow and borrow/merge on underflow.",
    analogy:
      "Think of a multi-drawer filing cabinet: instead of opening one folder per key like a binary tree, each drawer holds multiple sorted dividers `[10 | 20]`; when a drawer overflows, the middle divider moves up to create two neat half-drawers.",
    keyTakeaways: [
      "Knuth Order `M` (3 or 4 here): node holds at most `M - 1` keys and `M` child pointers.",
      "Insert overflow: split node around median key, promoting ONLY the median up to parent (creating a new root if needed).",
      "All B-Tree leaves live at the exact same depth -> worst-case height stays `O(log_M n)`.",
      "Deletion from internal node swaps predecessor; underflow triggers Borrow (redistribution) from a rich sibling or Merge down with parent separator.",
    ],
    codeHighlight: "Order M: max_keys = M - 1 | Split promotes median = keys[M / 2] to parent",
  },
  {
    id: "bplus-leaf-chain",
    title: "3. B+ Tree: Separator Routing & Linked Leaf Chain",
    badge: "B+ Tree • Range Scans",
    summary:
      "Database B+ Trees store ALL record keys strictly inside leaves linked together by `next` pointers. Internal nodes act purely as sorted routing directories, and leaf splits COPY the separator key upward so leaves never lose a key.",
    analogy:
      "Picture a textbook index: the index headings at the top only tell you which page to jump to, while the actual entries sit in order along the bottom pages connected left-to-right so you can scan `[20..50]` without walking back up.",
    keyTakeaways: [
      "Internal nodes hold routing separator copies (`>= right`, `< left`), NEVER exclusive data keys.",
      "Leaf split COPIES the first key of the new right leaf up to parent AND links `left->next = right` -> `old_next`.",
      "Range queries binary-search once to the starting leaf, then walk `leaf = leaf->next` in linear memory order!",
      "Underflow on delete redistributes leaf keys or merges sibling leaves while fixing `leaf->next` and parent separators.",
    ],
    codeHighlight: "while (leaf != NULL) { emit_in_range(leaf->keys, low, high); leaf = leaf->next; }",
  },
  {
    id: "splay-tree",
    title: "4. Splay Tree: Zig, Zig-Zig & Zig-Zag Self-Adjustment",
    badge: "Splay • Amortized O(log n)",
    summary:
      "A Splay Tree stores ZERO balance metadata! Instead, every Search, Insert, or Delete splays the accessed key (or last visited node on a miss) all the way to the root via Zig, Zig-Zig, and Zig-Zag rotations.",
    analogy:
      "Like a self-organizing bookshelf: every time you pull a book off the shelf, you put it back at the front slot so recently and frequently requested keys take `O(1)` next time.",
    keyTakeaways: [
      "Zig (node's parent is root): single Left or Right rotation moves node to root.",
      "Zig-Zig (Left-Left or Right-Right): rotate GRANDPARENT first, then PARENT — flattening deep paths!",
      "Zig-Zag (Left-Right or Right-Left): double rotation lifts node straight above parent and grandparent.",
      "Amortized `O(log n)` per operation without tracking `height`, `BF`, or colors.",
    ],
    codeHighlight: "while (root != target) { /* Apply Zig / Zig-Zig / Zig-Zag until target is root */ }",
  },
  {
    id: "trie-prefix-tree",
    title: "5. Trie (Prefix Tree): Shared Prefixes, Search & Pruning",
    badge: "Trie • O(L) String Ops",
    summary:
      "A Trie indexes strings (`a-z`) character by character along root-to-node edges rather than hashing or comparing whole words. Shared prefixes reuse existing nodes, while each word marks its final node with `is_end = true`.",
    analogy:
      "Like autocomplete on a phone keyboard: typing `'c' -> 'a'` arrives at one shared node that branches out to `'r'` (car) and `'t'` (cat), so checking a prefix takes steps equal ONLY to word length `L`.",
    keyTakeaways: [
      "Time complexity depends on word length `L` (`O(L)`), independent of how many dictionary words exist.",
      "Exact `Search` requires traversing all characters AND finding `node->is_end == true`.",
      "`Prefix Search` (`startsWith`) returns true whenever the character path exists, even if `is_end == false`.",
      "Deleting a word first sets `is_end = false` (keeping sibling suffixes like `'cat'` intact), then prunes bottom-up only if `!is_end` and all 26 child slots are NULL.",
    ],
    codeHighlight: "if (c->is_end) -> Exact Word | delete: c->is_end = false; prune_if_childless_and_not_end(c);",
  },
];

export interface AdvancedTreeAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  implMode: AdvancedTreeImplMode;
  order?: number;
  operation: number;
  initialValues: number[];
  initialWords?: string;
  value?: number;
  position?: number;
  word?: string;
}

export const ADV_TREE_ANIMATION_PRESETS: AdvancedTreeAnimationPreset[] = [
  {
    id: "avl-insert-ll",
    label: "AVL: Insert 10 (LL Rotation)",
    shortDesc: "Insert 10 into [30, 20] triggers BF=+2 Left-Left imbalance -> single Right Rotation to root 20.",
    implMode: "avl",
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [30, 20],
    value: 10,
  },
  {
    id: "avl-insert-rr",
    label: "AVL: Insert 30 (RR Rotation)",
    shortDesc: "Insert 30 into [10, 20] triggers BF=-2 Right-Right imbalance -> single Left Rotation to root 20.",
    implMode: "avl",
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [10, 20],
    value: 30,
  },
  {
    id: "avl-insert-lr",
    label: "AVL: Insert 20 (LR Double)",
    shortDesc: "Insert 20 into [30, 10] triggers Left-Right double rotation (left on 10, then right on 30).",
    implMode: "avl",
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [30, 10],
    value: 20,
  },
  {
    id: "avl-insert-rl",
    label: "AVL: Insert 20 (RL Double)",
    shortDesc: "Insert 20 into [10, 30] triggers Right-Left double rotation (right on 30, then left on 10).",
    implMode: "avl",
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [10, 30],
    value: 20,
  },
  {
    id: "avl-delete-rebalance",
    label: "AVL: Delete 10 (Rebalance)",
    shortDesc: "Deleting leaf 10 unbalances root 20 (BF=-2) -> triggers Left Rotation around 20.",
    implMode: "avl",
    operation: AdvancedTreeOperationType.DELETE,
    initialValues: [20, 10, 30, 40],
    value: 10,
  },
  {
    id: "btree-split-order3",
    label: "B-Tree (O3): Split on Insert 30",
    shortDesc: "Order-3 B-Tree holds max 2 keys. Inserting 30 overflows [10, 20], promoting median 20.",
    implMode: "btree",
    order: 3,
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [10, 20],
    value: 30,
  },
  {
    id: "btree-delete-merge",
    label: "B-Tree (O3): Delete & Merge",
    shortDesc: "Removing key 30 causes right-leaf underflow -> merges sibling [10] and parent separator [20].",
    implMode: "btree",
    order: 3,
    operation: AdvancedTreeOperationType.DELETE,
    initialValues: [10, 20, 30],
    value: 30,
  },
  {
    id: "bplus-leaf-split",
    label: "B+ Tree (O3): Leaf Split & Link",
    shortDesc: "Overflow leaf copies separator key 20 up to routing root while linking leaf->next.",
    implMode: "bplus",
    order: 3,
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [10, 20],
    value: 30,
  },
  {
    id: "bplus-range-scan",
    label: "B+ Tree (O3): Range Scan (>= 20)",
    shortDesc: "Finds starting leaf for 20, then walks linked leaf->next pointers collecting [20, 30, 40, 50].",
    implMode: "bplus",
    order: 3,
    operation: AdvancedTreeOperationType.RANGE_SCAN,
    initialValues: [10, 20, 30, 40, 50],
    value: 20,
  },
  {
    id: "splay-search-zigzag",
    label: "Splay: Search 20 (Zig-Zag)",
    shortDesc: "Searching 20 in [30 -> left 10 -> right 20] performs Zig-Zag rotations bringing 20 to root.",
    implMode: "splay",
    operation: AdvancedTreeOperationType.SEARCH,
    initialValues: [30, 10, 20],
    value: 20,
  },
  {
    id: "trie-insert-shared",
    label: "Trie: Insert 'cart' (Shared Prefix)",
    shortDesc: "Reuses existing prefix 'c'->'a'->'r', allocates 't', and sets is_end = true.",
    implMode: "trie",
    operation: AdvancedTreeOperationType.INSERT,
    initialValues: [],
    initialWords: "car,cat",
    word: "cart",
  },
  {
    id: "trie-prefix-search",
    label: "Trie: Prefix Search 'ca'",
    shortDesc: "Verifies character path 'c'->'a' exists (prefix_match = true) even though 'ca' is not a full word.",
    implMode: "trie",
    operation: AdvancedTreeOperationType.PREFIX_SEARCH,
    initialValues: [],
    initialWords: "car,cat",
    word: "ca",
  },
  {
    id: "trie-delete-prune",
    label: "Trie: Delete 'car' (Safe Prune)",
    shortDesc: "Unmarks 'r' and prunes only 'r', leaving shared prefix 'c'->'a' and sibling 'cat' intact.",
    implMode: "trie",
    operation: AdvancedTreeOperationType.DELETE,
    initialValues: [],
    initialWords: "car,cat",
    word: "car",
  },
];

export interface AdvancedTreePredictScenario {
  id: string;
  title: string;
  structureLabel: string;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
}

export const ADV_TREE_PREDICT_SCENARIOS: AdvancedTreePredictScenario[] = [
  {
    id: "pred_adv_avl_lr_rotation",
    title: "Scenario 1: AVL Insert Triggers Imbalance",
    structureLabel: "AVL Tree",
    setup: "Current AVL nodes inserted in order: [30, 10]. Next operation: INSERT 20.",
    question: "Which rotation restores BF in {-1, 0, +1} and makes 20 the new root?",
    options: [
      { id: "opt_avl_ll_only", label: "Single LL Right Rotation around 30 only" },
      {
        id: "opt_avl_lr_double",
        label: "LR Double Rotation (left-rotate child 10, then right-rotate parent 30)",
      },
      { id: "opt_avl_rr_only", label: "Single RR Left Rotation around 10" },
    ],
  },
  {
    id: "pred_adv_btree_split",
    title: "Scenario 2: Order-3 B-Tree Overflow",
    structureLabel: "B-Tree (Order 3)",
    setup: "Root leaf holds maximum keys [10 | 20]. Next operation: INSERT 30.",
    question: "What happens when inserting a 3rd key into a full Order-3 node?",
    options: [
      {
        id: "opt_btree_promote_median",
        label: "Promote median key 20 to new root and split [10] and [30] into 2 children",
      },
      { id: "opt_btree_append_third", label: "Append 30 inside root as [10 | 20 | 30]" },
      { id: "opt_btree_evict_10", label: "Evict smallest key 10 to keep [20 | 30]" },
    ],
  },
  {
    id: "pred_adv_bplus_leaf_link",
    title: "Scenario 3: B+ Tree Leaf Split Difference",
    structureLabel: "B+ Tree (Order 3)",
    setup: "Leaf [10, 20] overflows when 30 is inserted and splits into [10] and [20, 30].",
    question: "How is separator key 20 handled in a B+ Tree compared to a standard B-Tree?",
    options: [
      { id: "opt_bplus_remove_from_leaf", label: "Move 20 up to parent and remove it from leaves" },
      {
        id: "opt_bplus_copy_up_link",
        label: "Copy 20 up to internal parent while keeping 20 in right leaf and chaining leaf->next",
      },
      { id: "opt_bplus_reverse_chain", label: "Disconnect leaf->next so range scans restart at root" },
    ],
  },
  {
    id: "pred_adv_splay_zigzag",
    title: "Scenario 4: Splay Tree Access Reorganization",
    structureLabel: "Splay Tree",
    setup: "Tree shape is root 30 -> left child 10 -> right child 20. Next operation: SEARCH 20.",
    question: "How does the Splay Tree restructure after finding 20?",
    options: [
      { id: "opt_splay_keep_unchanged", label: "Search leaves tree unchanged because 20 was found" },
      {
        id: "opt_splay_zigzag_root",
        label: "Apply Zig-Zag double rotation lifting 20 directly to root",
      },
      { id: "opt_splay_one_step_only", label: "Rotate 20 up one level only to become child of 30" },
    ],
  },
  {
    id: "pred_adv_trie_delete_prefix",
    title: "Scenario 5: Trie Safe Word Deletion",
    structureLabel: "Trie (Prefix Tree)",
    setup: "Trie contains ['car', 'cat'] sharing root->'c'->'a'. Next operation: DELETE 'car'.",
    question: "Which nodes get removed after unmarking 'r'->is_end = false?",
    options: [
      { id: "opt_trie_delete_all", label: "Delete 'c', 'a', and 'r' freeing the whole branch" },
      { id: "opt_trie_unmark_no_prune", label: "Keep 'r' allocated as a dangling empty leaf" },
      {
        id: "opt_trie_prune_r_only",
        label: "Prune only 'r', preserving shared prefix 'c'->'a' and sibling 'cat'",
      },
    ],
  },
];

export interface AdvancedTreeDebugChallenge {
  id: string;
  title: string;
  structureLabel: string;
  bugSummary: string;
  buggyCode: string;
  fixes: { id: string; label: string }[];
}

export const ADV_TREE_DEBUG_CHALLENGES: AdvancedTreeDebugChallenge[] = [
  {
    id: "debug_adv_avl_wrong_bf_sign",
    title: "Bug 1: Reversed AVL Balance Factor Sign",
    structureLabel: "AVL Tree",
    bugSummary:
      "Left-heavy chain [30 -> 20 -> 10] computed BF as right - left = -2 and triggered RR Left Rotation instead of LL Right Rotation!",
    buggyCode: `int balance_factor(avl_node_t *n) {
  // BUG: sign inverted causes LL vs RR rotation swap
  return height(n->right) - height(n->left);
}`,
    fixes: [
      {
        id: "height_left_minus_right",
        label: "Compute height(n->left) - height(n->right) so left-heavy gives +2",
      },
      { id: "abs_bf_diff", label: "Return abs(height(left) - height(right)) to lose sign" },
    ],
  },
  {
    id: "debug_adv_btree_unsorted_keys",
    title: "Bug 2: Appending Keys Unsorted in B-Tree Node",
    structureLabel: "B-Tree",
    bugSummary:
      "Inserting 15 into B-Tree leaf [10 | 20] appended at the end [10 | 20 | 15], breaking median promotion and binary child search.",
    buggyCode: `void insert_non_full(mw_node_t *n, int key) {
  if (n->is_leaf) {
    // BUG: appended without shifting keys right
    n->keys[n->num_keys++] = key;
  }
}`,
    fixes: [
      {
        id: "insert_sorted_and_check_order",
        label: "Shift keys > key right first to insert in sorted order before checking overflow",
      },
      { id: "always_split_first_key", label: "Always promote keys[0] without sorting" },
    ],
  },
  {
    id: "debug_adv_bplus_broken_leaf_link",
    title: "Bug 3: Missing leaf->next Update on B+ Leaf Split",
    structureLabel: "B+ Tree",
    bugSummary:
      "Splitting leaf L into L and new_leaf updated the parent separator, but left new_leaf->next = NULL so Range Scan missed keys in L's old right neighbor!",
    buggyCode: `void split_bplus_leaf(mw_node_t *leaf, mw_node_t *new_leaf) {
  move_upper_half_keys(leaf, new_leaf);
  // BUG: right sibling chain broken!
  leaf->next = new_leaf;
}`,
    fixes: [
      {
        id: "chain_right_next_left_next",
        label: "Save old chain: new_leaf->next = leaf->next; leaf->next = new_leaf;",
      },
      { id: "set_leaf_next_null", label: "Set leaf->next = NULL on every leaf split" },
    ],
  },
  {
    id: "debug_adv_splay_stops_early",
    title: "Bug 4: Splay Loop Stops After One Rotation",
    structureLabel: "Splay Tree",
    bugSummary:
      "Accessing a depth-4 node rotated it up once to depth 3 instead of splaying all the way to the root.",
    buggyCode: `sp_node_t *splay(sp_node_t *root, int key) {
  if (!root || root->key == key) return root;
  // BUG: single rotation only moves 1-2 levels instead of reaching root!
  return zig_step_once(root, key);
}`,
    fixes: [
      {
        id: "splay_until_root",
        label: "Repeat Zig / Zig-Zig / Zig-Zag rotations recursively/iteratively until key reaches root",
      },
      { id: "skip_zigzag", label: "Disable Zig-Zag rotations during Search" },
    ],
  },
  {
    id: "debug_adv_trie_deletes_shared_prefix",
    title: "Bug 5: Trie Delete Destroys Sibling Word Prefix",
    structureLabel: "Trie",
    bugSummary:
      "Deleting 'car' unconditionally freed nodes back to root, wiping out sibling word 'cat' that shares 'c'->'a'!",
    buggyCode: `void trie_delete_path(trie_node_t *c) {
  // BUG: frees nodes even when sibling branches or is_end still exist
  free_entire_branch(c);
}`,
    fixes: [
      {
        id: "unmark_and_prune_if_leaf",
        label: "Set is_end = false first, then prune bottom-up ONLY while !is_end and 0 children",
      },
      { id: "never_delete_nodes", label: "Refuse to delete any word in a Trie" },
    ],
  },
];

export interface AdvancedTreeQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const ADV_TREE_QUIZ_QUESTIONS: AdvancedTreeQuizQuestion[] = [
  {
    id: "q1",
    question: "Which Balance Factor range defines a valid height-balanced AVL node?",
    options: [
      { id: "q1_opt_a", label: "BF strictly equals 0 at every internal node" },
      { id: "q1_opt_b", label: "BF = height(left) - height(right) belongs to {-1, 0, +1}" },
      { id: "q1_opt_c", label: "BF stays between -2 and +2 inclusive" },
    ],
  },
  {
    id: "q2",
    question: "How does an AVL Tree fix an LR imbalance (parent BF = +2, left child BF = -1)?",
    options: [
      { id: "q2_opt_a", label: "Left-rotate the left child first, then right-rotate the parent" },
      { id: "q2_opt_b", label: "Right-rotate the left child, then left-rotate the parent" },
      { id: "q2_opt_c", label: "Single right-rotate the parent only" },
    ],
  },
  {
    id: "q3",
    question: "In an Order-3 B-Tree (Knuth definition), how many keys and children can one node hold?",
    options: [
      { id: "q3_opt_a", label: "Max 3 keys and 3 children" },
      { id: "q3_opt_b", label: "Max 1 key and 2 children" },
      { id: "q3_opt_c", label: "Max 2 keys and 3 children (splits when inserting a 3rd key)" },
    ],
  },
  {
    id: "q4",
    question: "Why are B+ Trees preferred over standard B-Trees for database range queries?",
    options: [
      { id: "q4_opt_a", label: "B+ Trees allow cycles between internal and leaf layers" },
      {
        id: "q4_opt_b",
        label: "B+ Trees store all keys in leaf nodes linked via next pointers for sequential leaf scans",
      },
      { id: "q4_opt_c", label: "B+ Trees never split leaf nodes on overflow" },
    ],
  },
  {
    id: "q5",
    question: "What happens whenever an existing or missing node is accessed in a Splay Tree?",
    options: [
      {
        id: "q5_opt_a",
        label: "Zig, Zig-Zig, or Zig-Zag rotations move the accessed (or last visited) node to the root",
      },
      { id: "q5_opt_b", label: "Every node recomputes height and BF metadata" },
      { id: "q5_opt_c", label: "Accessed nodes are pushed down into leaves" },
    ],
  },
  {
    id: "q6",
    question: "How does Trie Exact Search differ from Trie Prefix Search (startsWith)?",
    options: [
      { id: "q6_opt_a", label: "Prefix Search hashes the whole string while Exact Search iterates chars" },
      { id: "q6_opt_b", label: "Exact Search stops if any child pointer exists" },
      {
        id: "q6_opt_c",
        label: "Exact Search checks the character path AND is_end == true; Prefix Search only needs the character path",
      },
    ],
  },
];

export function getCuratedAdvancedTreeTutorReply(prompt: string): {
  answer: string;
  keyRule: string;
} {
  const q = prompt.toLowerCase();
  if (q.includes("avl") || q.includes("balance") || q.includes("rotation") || q.includes("lr") || q.includes("rl")) {
    return {
      answer:
        "An AVL Tree enforces `BF = height(left) - height(right) in {-1, 0, +1}` at every node. Single rotations (LL right-turn, RR left-turn) handle straight zig-zag-free lines, while double rotations (LR, RL) align the child subtree before turning the imbalanced ancestor so O(log n) height holds worst-case.",
      keyRule: "BF = height(left) - height(right); |BF| == 2 triggers LL, RR, LR, or RL.",
    };
  }
  if (q.includes("b+") || q.includes("bplus") || q.includes("range") || q.includes("leaf chain")) {
    return {
      answer:
        "In a B+ Tree, internal nodes act purely as sorted routing separators, while ALL keys live inside leaf blocks linked sequentially via `leaf->next`. When a leaf splits, the separator is COPIED upward (not removed from leaves), so a range scan locates the lower bound once and walks `leaf->next` straight across.",
      keyRule: "B+ Leaf Split: copy right->keys[0] up + set new_leaf->next = old_next; leaf->next = new_leaf.",
    };
  }
  if (q.includes("b-tree") || q.includes("btree") || q.includes("split") || q.includes("merge") || q.includes("borrow")) {
    return {
      answer:
        "In a Knuth Order-M B-Tree (M=3 -> max 2 keys, M=4 -> max 3 keys), inserting into a full node promotes ONLY the median key up to the parent and creates two child blocks. Deletion replaces internal keys with predecessor/successor, and resolves underflow by borrowing via parent from a rich sibling or merging two siblings with the parent separator.",
      keyRule: "Order M: max keys = M - 1; split promotes median; underflow borrows or merges.",
    };
  }
  if (q.includes("splay") || q.includes("zig")) {
    return {
      answer:
        "A Splay Tree avoids storing heights or colors by rotating every accessed key (and last visited key on a miss) all the way to the root. Using Zig-Zig (parent & grandparent rotations top-down) and Zig-Zag (double rotation) prevents adversarial linear chains and delivers amortized O(log n) search, insert, and delete.",
      keyRule: "Splay invariant: accessed key (or last reached node) becomes the new root.",
    };
  }
  if (q.includes("trie") || q.includes("prefix") || q.includes("prune") || q.includes("word")) {
    return {
      answer:
        "A Trie branches by characters `a-z` rather than full-key comparisons, giving O(L) lookup where L is word length. Exact Search requires `c->is_end == true` on the final node, while Prefix Search returns true for any valid path. Deletion clears `c->is_end = false` first, pruning bottom-up only nodes with `!is_end` and 0 children so shared prefixes stay safe.",
      keyRule: "Delete Trie word: unmark is_end first; prune node iff !is_end && children == 0.",
    };
  }
  return {
    answer:
      "Topic 10 covers five balanced/specialized trees: AVL (strict height balance via LL/RR/LR/RL rotations), B-Tree (multi-way disk nodes with splits/borrow/merge), B+ Tree (leaf-stored keys + `next` leaf links for range scans), Splay Tree (amortized Zig/Zig-Zig/Zig-Zag self-adjusting root lifting), and Trie (O(L) character prefix paths with `is_end` markers and safe pruning).",
    keyRule: "Choose AVL for worst-case BST lookup, B/B+ for block I/O & ranges, Splay for locality, Trie for strings.",
  };
}
