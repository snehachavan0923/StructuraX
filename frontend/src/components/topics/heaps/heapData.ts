export interface HeapConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const HEAP_CONCEPT_LESSONS: HeapConceptLesson[] = [
  {
    id: "heap-properties",
    title: "1. Heap Properties: Max Heap & Min Heap",
    badge: "Complete Tree",
    summary:
      "A Binary Heap is a Complete Binary Tree that satisfies the Heap Order Property: every Max Heap parent is >= its children (`arr[p] >= arr[c]`), and every Min Heap parent is <= its children (`arr[p] <= arr[c]`).",
    analogy:
      "Think of a corporate org chart ordered only by seniority vertically: the CEO (root) holds the highest rank, and every manager outranks their direct reports — even if two cousins in different departments are unordered relative to each other.",
    keyTakeaways: [
      "Structural invariant: ALWAYS a Complete Binary Tree (all levels full except possibly the bottom, filled left-to-right).",
      "Max Heap puts the largest item at root `arr[0]`; Min Heap puts the smallest item at root `arr[0]`.",
      "Duplicates are fully allowed (`>=` or `<=` holds cleanly).",
      "Unlike a BST, siblings and left vs right subtrees have NO left-smaller-than-right rule.",
    ],
    codeHighlight: "MaxHeap: arr[(i - 1) / 2] >= arr[i]  |  MinHeap: arr[(i - 1) / 2] <= arr[i]",
  },
  {
    id: "array-tree-mapping",
    title: "2. Array & Tree Mapping (Zero Pointers)",
    badge: "Index Math • O(1)",
    summary:
      "Because a heap is always a Complete Binary Tree with zero gaps, it maps seamlessly into a contiguous 0-indexed array without `left*` or `right*` pointers.",
    analogy:
      "Every slot number acts like an implicit GPS coordinate: dividing `(i - 1) / 2` climbs one floor up to your parent, while `2*i + 1` and `2*i + 2` step down to left and right children.",
    keyTakeaways: [
      "Root sits at index `0` -> Peek root is always O(1).",
      "Parent of index `i` (`i > 0`): `(i - 1) / 2` (integer division).",
      "Left child of index `i`: `2 * i + 1`; Right child of index `i`: `2 * i + 2`.",
      "Internal nodes occupy indices `0 .. (n / 2) - 1`; leaves sit at `(n / 2) .. (n - 1)`.",
    ],
    codeHighlight: "int parent = (i - 1) / 2; int left = 2 * i + 1; int right = 2 * i + 2;",
  },
  {
    id: "insert-sift-up",
    title: "3. Insertion & Heapify-Up (Sift-Up)",
    badge: "Insert • O(log n)",
    summary:
      "To insert a key, first preserve completeness by appending to `heap[size]`, then restore heap order by repeatedly swapping with `(i - 1) / 2` whenever the child beats its parent.",
    analogy:
      "A newly hired superstar joins at the bottom desk, then swaps upward with each immediate boss they outrank until reaching someone senior — or becoming CEO at index 0.",
    keyTakeaways: [
      "Guard against Heap Overflow first when `size == capacity`.",
      "Appending at index `size` preserves the Complete Binary Tree property immediately.",
      "Heapify-Up walks at most the tree height `floor(log2 n)` levels -> O(log n).",
      "Stops as soon as `i == 0` or parent already satisfies heap order.",
    ],
    codeHighlight: "while (i > 0 && better(heap[i], heap[(i - 1) / 2])) { swap(i, (i - 1) / 2); i = (i - 1) / 2; }",
  },
  {
    id: "extract-sift-down",
    title: "4. Extract Root & Heapify-Down (Sift-Down)",
    badge: "Extract • O(log n)",
    summary:
      "Removing the root creates a hole at index `0`. Instead of shifting array items left (which breaks 2i+1 links!), move the LAST leaf `heap[size - 1]` to index `0` and sift down toward the stronger child.",
    analogy:
      "When the top leader steps down, we temporarily move the last team member into the top seat to keep the chart complete, then let the stronger of the two vice presidents swap upward step by step.",
    keyTakeaways: [
      "Empty heap (`size == 0`) triggers Heap Underflow.",
      "Single-element extract returns `heap[0]` and leaves `size = 0`.",
      "Always compare BOTH existing children (`2i+1`, `2i+2`) and swap with the stronger child.",
      "Heapify-Down runs in O(log n) swaps while keeping array indices gap-free.",
    ],
    codeHighlight: "heap[0] = heap[--size]; heapifyDown(0); // Always pick best of (curr, 2i+1, 2i+2)",
  },
  {
    id: "build-heapsort-pq",
    title: "5. Bottom-Up Build Heap, Heap Sort & Priority Queues",
    badge: "O(n) Build • O(n log n) Sort",
    summary:
      "Floyd's Build-Heap converts an arbitrary array into a valid heap in O(n) by sifting down only internal nodes from `(n/2 - 1)` down to `0`. Heap Sort then builds a heap and repeatedly extracts root to sort in-place in O(n log n).",
    analogy:
      "Instead of starting everyone from the bottom one by one, bottom-up construction organizes small 3-person teams first; Heap Sort then crowns the biggest winner repeatedly from `n` down to `1`.",
    keyTakeaways: [
      "Top-down repeated insertion takes O(n log n); Floyd's bottom-up Build Heap takes O(n)!",
      "Heap Sort (Max Heap) swaps `arr[0]` with `arr[heapLen - 1]`, shrinks `heapLen--`, and heapifies down to produce ascending output.",
      "Priority Queues commonly use a Binary Heap under the hood for O(1) peek and O(log n) enqueue/dequeue.",
      "Heap Sort sorts in-place (`O(1)` extra space) and guarantees O(n log n) worst-case time.",
    ],
    codeHighlight: "for (int i = n / 2 - 1; i >= 0; i--) heapifyDown(arr, n, i);",
  },
];

export interface HeapAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  implMode: "max" | "min";
  operation: number;
  initialValues: number[];
  capacity?: number;
  value?: number;
}

export const HEAP_ANIMATION_PRESETS: HeapAnimationPreset[] = [
  {
    id: "max-insert-sift-up",
    label: "1. Max-Heap Insert 60 (Sift-Up)",
    shortDesc: "Appends 60 at index 5 in [50, 30, 40, 10, 20] and bubbles up to root index 0",
    implMode: "max",
    operation: 1,
    initialValues: [50, 30, 40, 10, 20],
    capacity: 7,
    value: 60,
  },
  {
    id: "min-insert-sift-up",
    label: "2. Min-Heap Insert 2 (Sift-Up)",
    shortDesc: "Appends 2 at leaf index 5 in [5, 10, 20, 30, 15] and sifts up to index 0",
    implMode: "min",
    operation: 1,
    initialValues: [5, 10, 20, 30, 15],
    capacity: 7,
    value: 2,
  },
  {
    id: "max-extract-sift-down",
    label: "3. Max-Heap Extract Root (50)",
    shortDesc: "Removes 50, promotes last leaf 10 to index 0, and sifts down to restore Max-Heap",
    implMode: "max",
    operation: 2,
    initialValues: [50, 30, 40, 15, 20, 10],
    capacity: 7,
  },
  {
    id: "min-extract-sift-down",
    label: "4. Min-Heap Extract Root (5)",
    shortDesc: "Removes min root 5, moves 30 to index 0, and sifts down via smaller children",
    implMode: "min",
    operation: 2,
    initialValues: [5, 10, 20, 40, 30],
    capacity: 7,
  },
  {
    id: "build-max-heap",
    label: "5. Bottom-Up Build Max Heap",
    shortDesc: "Converts unsorted [10, 20, 15, 30, 40] into Max Heap [40, 30, 15, 10, 20] in O(n)",
    implMode: "max",
    operation: 4,
    initialValues: [10, 20, 15, 30, 40],
    capacity: 7,
  },
  {
    id: "build-min-heap",
    label: "6. Bottom-Up Build Min Heap",
    shortDesc: "Heapifies unsorted [40, 30, 20, 10, 15] from index (n/2)-1 down to 0",
    implMode: "min",
    operation: 4,
    initialValues: [40, 30, 20, 10, 15],
    capacity: 7,
  },
  {
    id: "heap-sort-ascending",
    label: "7. Heap Sort (Max -> Ascending)",
    shortDesc: "Builds Max Heap on [4, 10, 3, 5, 1] and extracts max into sorted suffix [1, 3, 4, 5, 10]",
    implMode: "max",
    operation: 5,
    initialValues: [4, 10, 3, 5, 1],
    capacity: 7,
  },
  {
    id: "heap-peek-display",
    label: "8. Peek Root & Inspect Indices",
    shortDesc: "Inspects Max root 80 at index 0 in O(1) without modifying the heap",
    implMode: "max",
    operation: 3,
    initialValues: [80, 50, 70, 20, 30],
    capacity: 7,
  },
];

export interface HeapPredictScenario {
  id: string;
  title: string;
  category: string;
  prompt: string;
  heapSummary: string;
  options: { id: string; label: string }[];
}

export const HEAP_PREDICT_SCENARIOS: HeapPredictScenario[] = [
  {
    id: "pred_heap_insert_sift_up",
    title: "Predict Sift-Up Final Position",
    category: "Max Heap Insertion",
    prompt: "Max Heap array is [50, 30, 40, 10, 20]. We insert 60 at index 5. Where does 60 settle after Heapify-Up?",
    heapSummary: "Indices: 0:50, 1:30, 2:40, 3:10, 4:20 | incoming 60 at idx 5 (parent idx 2 = 40)",
    options: [
      { id: "opt_sift_to_root", label: "Swaps with 40 (idx 2), then swaps with 50 (idx 0) -> settles at Root [60, 30, 50, 10, 20, 40]" },
      { id: "opt_stop_idx_2", label: "Stops at index 2 without comparing against root 50" },
      { id: "opt_stay_idx_5", label: "Remains at leaf index 5" },
    ],
  },
  {
    id: "pred_heap_extract_min",
    title: "Predict Min-Heap Root Extraction",
    category: "Min Heap Extract",
    prompt: "Min Heap holds [5, 10, 20, 40, 30]. After extracting 5, which sequence describes Heapify-Down?",
    heapSummary: "Before: [5, 10, 20, 40, 30] -> move last leaf 30 to idx 0",
    options: [
      { id: "opt_shift_left", label: "Shift 10, 20, 40, 30 one slot left directly" },
      { id: "opt_promote_last_sift_down", label: "Move 30 to index 0, swap with smaller child 10 (idx 1) -> [10, 30, 20, 40]" },
      { id: "opt_swap_with_20", label: "Move 30 to index 0 and swap with larger right child 20" },
    ],
  },
  {
    id: "pred_heap_parent_index",
    title: "Compute 0-Indexed Parent Slot",
    category: "Array Mapping",
    prompt: "In a 0-indexed heap array, a node sits at index `i = 6`. What is its parent index?",
    heapSummary: "Formula: parent(i) = (i - 1) / 2 (integer division)",
    options: [
      { id: "opt_parent_index_3", label: "index 3 (since 6 / 2 = 3)" },
      { id: "opt_parent_index_2", label: "index 2 (since (6 - 1) / 2 = 2)" },
      { id: "opt_parent_index_1", label: "index 1" },
    ],
  },
  {
    id: "pred_heap_build_bottom_up",
    title: "Bottom-Up Build Heap Starting Index",
    category: "Floyd Build-Heap O(n)",
    prompt: "To build a heap from an unsorted array of size n = 7 in O(n) bottom-up, which index starts the `heapifyDown` loop?",
    heapSummary: "Unsorted array of length n = 7 (indices 0..6)",
    options: [
      { id: "opt_start_0", label: "Index 0 going forward to 6" },
      { id: "opt_start_n_half_minus_1", label: "Index (7 / 2) - 1 = 2 down to 0 (skipping all leaf indices 3..6)" },
      { id: "opt_start_6", label: "Index 6 down to 0" },
    ],
  },
  {
    id: "pred_heap_sort_order",
    title: "Heap Sort Output Order (Max Heap)",
    category: "Heap Sort",
    prompt: "When Heap Sort builds a Max Heap on [4, 10, 3, 5, 1] and swaps root with the shrinking heap tail, what final array results?",
    heapSummary: "Each extracted maximum is placed at heap_len - 1 from right to left",
    options: [
      { id: "opt_heapsort_ascending", label: "Ascending order [1, 3, 4, 5, 10] in-place" },
      { id: "opt_heapsort_descending", label: "Descending order [10, 5, 4, 3, 1]" },
      { id: "opt_heapsort_unsorted", label: "Only the root is sorted; children remain unordered" },
    ],
  },
];

export interface HeapDebugChallenge {
  id: string;
  title: string;
  buggyCode: string;
  symptom: string;
  options: { action: string; label: string }[];
}

export const HEAP_DEBUG_CHALLENGES: HeapDebugChallenge[] = [
  {
    id: "debug_heap_wrong_parent_formula",
    title: "Bug 1: Off-By-One Parent Index in 0-Indexed Heap",
    buggyCode: `int parentIndex(int i) {\n  return i / 2; // Works only for 1-indexed arrays!\n}`,
    symptom: "Node at index 2 computes parent = 1 instead of root index 0, corrupting sift-up swaps.",
    options: [
      { action: "use_i_minus_1_div_2", label: "Use (i - 1) / 2 so both left (2p+1) and right (2p+2) children map to parent p" },
      { action: "use_i_plus_1_div_2", label: "Use (i + 1) / 2 instead" },
      { action: "use_2i", label: "Use 2 * i" },
    ],
  },
  {
    id: "debug_heap_sift_down_smaller_child",
    title: "Bug 2: Max-Heap Sifts Down With Wrong Child",
    buggyCode: `void heapifyDownMax(int arr[], int n, int i) {\n  int left = 2*i + 1, right = 2*i + 2;\n  int target = left; // Bug: ignores whether right > left!\n  if (arr[target] > arr[i]) swap(arr[i], arr[target]);\n}`,
    symptom: "Left child swaps up even when right child is larger, leaving `arr[parent] < arr[right]`.",
    options: [
      { action: "pick_max_of_children", label: "Pick largest among i, 2i+1 (if < n), and 2i+2 (if < n) before swapping & recursing" },
      { action: "always_pick_right", label: "Always pick right child unconditionally" },
      { action: "stop_after_one_swap", label: "Swap once with left and return without looping" },
    ],
  },
  {
    id: "debug_heap_extract_shifts_array",
    title: "Bug 3: Extracting Root by Shifting Array Left",
    buggyCode: `int extractRoot(int arr[], int *n) {\n  int root = arr[0];\n  for (int i = 0; i < *n - 1; i++) arr[i] = arr[i + 1];\n  (*n)--; return root;\n}`,
    symptom: "Shifting elements takes O(n) AND destroys complete-tree parent/child heap invariants.",
    options: [
      { action: "swap_last_then_heapify_down", label: "Move arr[*n - 1] to arr[0], decrement *n, and call heapifyDown(0) in O(log n)" },
      { action: "set_zero", label: "Overwrite arr[0] = -1 without changing size" },
      { action: "extract_tail", label: "Return arr[*n - 1] instead of arr[0]" },
    ],
  },
  {
    id: "debug_heap_min_vs_max_sign",
    title: "Bug 4: Min-Heap Sift-Up Comparator Flipped",
    buggyCode: `void siftUpMin(int arr[], int i) {\n  while (i > 0 && arr[i] > arr[(i - 1) / 2]) {\n    swap(arr[i], arr[(i - 1) / 2]); i = (i - 1) / 2;\n  }\n}`,
    symptom: "Inserting 5 into Min Heap [10, 20] leaves 10 at root instead of bubbling 5 to index 0.",
    options: [
      { action: "compare_child_less_than_parent", label: "Flip condition to arr[i] < arr[(i - 1) / 2] so smaller keys rise to the top" },
      { action: "flip_index", label: "Change i > 0 to i >= 0" },
      { action: "skip_loop", label: "Use if instead of while so it swaps at most once" },
    ],
  },
  {
    id: "debug_heap_sort_includes_sorted_tail",
    title: "Bug 5: Heap Sort Overwrites Sorted Suffix",
    buggyCode: `for (int end = n - 1; end > 0; end--) {\n  swap(arr[0], arr[end]);\n  heapifyDown(arr, n, 0); // Bug: passes full n instead of end!\n}`,
    symptom: "Heapify-down reaches into arr[end] and pulls already-sorted largest items back up to index 0.",
    options: [
      { action: "pass_shrunk_heap_size", label: "Call heapifyDown(arr, end, 0) so active heap bounds exclude the sorted suffix" },
      { action: "start_end_0", label: "Loop end from 0 up to n" },
      { action: "skip_swap", label: "Remove swap(arr[0], arr[end])" },
    ],
  },
];

export interface HeapQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const HEAP_QUIZ_QUESTIONS: HeapQuizQuestion[] = [
  {
    id: "q1",
    question: "Which two invariants define a Binary Heap?",
    options: [
      { id: "q1_opt_a", label: "Complete binary tree shape + heap-order property (Max: parent >= children, Min: parent <= children)" },
      { id: "q1_opt_b", label: "Strict BST left < parent < right ordering" },
      { id: "q1_opt_c", label: "Doubly linked circular pointers between leaves" },
    ],
  },
  {
    id: "q2",
    question: "In a 0-indexed array heap, what are the parent, left-child, and right-child indices for index `i`?",
    options: [
      { id: "q2_opt_a", label: "parent = i / 2, left = 2i, right = 2i + 1" },
      { id: "q2_opt_b", label: "parent = i - 1, left = i + 1, right = i + 2" },
      { id: "q2_opt_c", label: "parent = (i - 1) / 2, left = 2i + 1, right = 2i + 2" },
    ],
  },
  {
    id: "q3",
    question: "What is the time complexity of Floyd's bottom-up Build Heap algorithm on `n` elements?",
    options: [
      { id: "q3_opt_a", label: "O(n^2)" },
      { id: "q3_opt_b", label: "O(n)" },
      { id: "q3_opt_c", label: "O(1)" },
    ],
  },
  {
    id: "q4",
    question: "How does `extractRoot()` remove the top element of a Binary Heap?",
    options: [
      { id: "q4_opt_a", label: "Deletes index 0 and shifts every remaining element left in O(n)" },
      { id: "q4_opt_b", label: "Moves the last array element to index 0, decreases size, and sifts down in O(log n)" },
      { id: "q4_opt_c", label: "Leaves index 0 blank as a tombstone" },
    ],
  },
  {
    id: "q5",
    question: "What output order does standard in-place Max-Heap Sort produce?",
    options: [
      { id: "q5_opt_a", label: "Ascending sorted order in O(n log n) time and O(1) extra space" },
      { id: "q5_opt_b", label: "Descending sorted order only" },
      { id: "q5_opt_c", label: "Reverse level-order without sorting" },
    ],
  },
  {
    id: "q6",
    question: "What is the time complexity of `peek()` to inspect the Min or Max element of a Binary Heap?",
    options: [
      { id: "q6_opt_a", label: "O(n log n)" },
      { id: "q6_opt_b", label: "O(log n)" },
      { id: "q6_opt_c", label: "O(1) — the root is always at index 0" },
    ],
  },
];

export interface HeapTutorReply {
  answer: string;
  keyRule: string;
}

export function getCuratedHeapTutorReply(question: string): HeapTutorReply {
  const q = question.toLowerCase();
  if (
    q.includes("bst") ||
    q.includes("binary search tree") ||
    q.includes("differ") ||
    q.includes("compare")
  ) {
    return {
      answer:
        "A BST orders keys horizontally (left < root < right) for O(log n) arbitrary search & sorted Inorder traversal. A Heap only enforces vertical parent-child dominance (`parent >= children` or `<=`) in a complete array tree for O(1) min/max peek and O(log n) root extraction.",
      keyRule: "Use BST for range/key search; use Heap for Min/Max root Priority Queues & Heap Sort.",
    };
  }
  if (q.includes("index") || q.includes("array") || q.includes("parent") || q.includes("child")) {
    return {
      answer:
        "For 0-indexed arrays, node `i` has `left = 2*i + 1`, `right = 2*i + 2`, and `parent = (i - 1) / 2` (floor division). Because heaps are Complete Binary Trees, every index `0..size-1` stays packed with no gaps.",
      keyRule: "0-indexed formulas: parent = (i - 1) // 2, left = 2i + 1, right = 2i + 2.",
    };
  }
  if (q.includes("build") || q.includes("o(n)") || q.includes("floyd")) {
    return {
      answer:
        "Bottom-up `buildHeap` skips all leaves (`n/2 .. n-1`) and runs `siftDown` from `(n/2) - 1` down to `0`. Most nodes sit near the bottom with tiny sift distances, giving O(n) total work — faster than n top-down inserts O(n log n)!",
      keyRule: "Bottom-up Build Heap starts at index (n // 2) - 1 and runs in O(n).",
    };
  }
  if (q.includes("sort")) {
    return {
      answer:
        "Max-Heap Sort runs in 2 phases: (1) Build Max Heap in O(n); (2) Swap root `arr[0]` with `arr[heapLen - 1]`, decrement `heapLen`, and sift down in O(log n). Total time is O(n log n) with O(1) extra memory.",
      keyRule: "Each step locks the largest remaining item into the sorted suffix `[heapLen .. n-1]`.",
    };
  }
  return {
    answer:
      "A Binary Heap pairs a Complete Binary Tree with the Max/Min parent-child order rule inside a 0-indexed array. Insert appends at `size` and sifts up; Extract promotes the last leaf to index `0` and sifts down — both in O(log n) time.",
    keyRule: "Insert -> append & siftUp; Extract -> promote last & siftDown.",
  };
}
