import { CllOperationType } from "../../../lib/api";

export interface CllConceptLesson {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  analogy: string;
  visualDiagram: {
    ascii: string;
    caption: string;
  };
  codeSnippet: {
    title: string;
    code: string;
    explanation: string[];
  };
  keyTakeaways: string[];
  technicalDetails?: {
    title: string;
    content: string;
  };
}

export const CLL_CONCEPT_LESSONS: CllConceptLesson[] = [
  {
    id: "concept-what-is-cll",
    title: "1. What is a Circular Linked List?",
    subtitle: "A continuous loop where the last node links directly back to the head",
    summary:
      "A Circular Linked List (CLL) is a linked data structure in which there is no NULL pointer at the end. Instead, the final node (tail) stores the address of the first node (head), forming an unbroken ring of memory references. Every node is reachable from any starting position.",
    analogy:
      "Think of a round-table conference or a carousel: there is no 'dead end' or 'cliff'. If you keep walking in the same direction, you will naturally return to your starting position.",
    visualDiagram: {
      ascii:
        "      +-------------------------------------------------------+\n" +
        "      |                                                       |\n" +
        "      v                                                       |\n" +
        "[head: 10 | next] ---> [20 | next] ---> [tail: 30 | next] ----+\n" +
        "                                           (points back to head!)",
      caption:
        "The circular topology: tail->next stores the pointer to head, creating a closed loop without NULL.",
    },
    codeSnippet: {
      title: "C Node Definition",
      code:
        "typedef struct cll_node {\n" +
        "    int value;              // Data stored in this node\n" +
        "    struct cll_node *next;  // Pointer to next node (or head if tail)\n" +
        "} cll_node_t;\n\n" +
        "typedef struct cll_list {\n" +
        "    cll_node_t *head;       // Entry point of the circular list\n" +
        "    cll_node_t *tail;       // Direct reference to the last node\n" +
        "    int size;               // Total count of elements\n" +
        "} cll_list_t;",
      explanation: [
        "Line 1-4: The node structure is identical to a singly linked list node, containing value and next.",
        "Line 6-10: Storing both `head` and `tail` enables O(1) insertion at both the beginning and the end of the circular list.",
      ],
    },
    keyTakeaways: [
      "There is no NULL pointer terminating the list in a circular linked list.",
      "The tail node's `next` field always points to `head`.",
      "Any node can serve as a starting point for full-list traversal.",
    ],
    technicalDetails: {
      title: "Memory Comparison with Singly Linked List",
      content:
        "A circular singly linked list consumes the exact same 16 bytes per node (8-byte pointer + 4-byte int + 4-byte padding on 64-bit systems) as a standard linear SLL, but eliminates edge-case checks for NULL during circular dispatch.",
    },
  },
  {
    id: "concept-single-node-self-loop",
    title: "2. The Single-Node Self-Loop",
    subtitle: "When a list contains exactly one node, it must point to itself",
    summary:
      "In a circular list with size = 1, `head` and `tail` point to the identical node. Because the list must remain circular without NULL, `head->next` must be set to `head` itself. This self-loop maintains circular invariants even with a solitary element.",
    analogy:
      "A solitary dancer in a circular spotlight holding hands with themselves: they are both the beginning and the end of the dance ring.",
    visualDiagram: {
      ascii:
        "     +------------+\n" +
        "     |            |\n" +
        "     v            |\n" +
        "+-----------------+---+\n" +
        "|  HEAD/TAIL: 42  | * |\n" +
        "+-----------------+---+",
      caption:
        "Single-node self-loop: node->next = node. head == tail. Size = 1.",
    },
    codeSnippet: {
      title: "Initializing a Single Node Circular List",
      code:
        "cll_node_t *node = (cll_node_t *)malloc(sizeof(cll_node_t));\n" +
        "node->value = 42;\n" +
        "node->next = node;  // Crucial: loops back to self!\n" +
        "list->head = node;\n" +
        "list->tail = node;\n" +
        "list->size = 1;",
      explanation: [
        "Line 3: Setting `node->next = node` ensures any traversal algorithm never crashes into a NULL pointer.",
        "Line 4-5: Both `head` and `tail` reference this single node.",
      ],
    },
    keyTakeaways: [
      "A 1-node circular list NEVER points to NULL.",
      "The invariant `tail->next == head` is fulfilled because `head == tail` and `node->next == node`.",
      "Special case handling: deleting this single node must set both `head` and `tail` back to NULL.",
    ],
  },
  {
    id: "concept-circular-traversal",
    title: "3. Circular Traversal & Stopping Conditions",
    subtitle: "How to visit every node without getting trapped in an infinite loop",
    summary:
      "Because there is no NULL pointer, a naive `while (curr != NULL)` loop will run forever! Instead, circular traversal begins at `head`, advances through nodes, and halts the moment `curr` circles back to equal `head`. The idiomatic C construct is `do { ... } while (curr != head);`.",
    analogy:
      "Running laps on a circular athletic track: you know you've completed one full lap when you cross the start line a second time.",
    visualDiagram: {
      ascii:
        "Start: curr = head (10)\n" +
        "Step 1: curr advances to 20\n" +
        "Step 2: curr advances to 30 (tail)\n" +
        "Step 3: curr advances to curr->next (10 = head) ---> STOP! (curr == head)",
      caption:
        "do-while loop ensures the first node is visited before the termination test checks `curr != head`.",
    },
    codeSnippet: {
      title: "Idiomatic Circular Traversal in C",
      code:
        "void print_cll(cll_node_t *head) {\n" +
        "    if (head == NULL) return;\n" +
        "    cll_node_t *curr = head;\n" +
        "    do {\n" +
        "        printf(\"%d -> \", curr->value);\n" +
        "        curr = curr->next;\n" +
        "    } while (curr != head); // Stop when cycle completes!\n" +
        "    printf(\"(head: %d)\\n\", head->value);\n" +
        "}",
      explanation: [
        "Line 2: Guard against empty list (head == NULL).",
        "Line 4-7: `do-while` executes the body first, advancing `curr`, so `curr != head` is tested only after taking the first step.",
        "Line 8: Prints the return to head to visually confirm the circular closure.",
      ],
    },
    keyTakeaways: [
      "Never use `while (curr != NULL)` on a circular list; it is an infinite loop.",
      "Use `do { ... } while (curr != head);` to visit each node exactly once.",
      "Always check if `head == NULL` before starting traversal.",
    ],
  },
  {
    id: "concept-insertion-mechanics",
    title: "4. Insertion Mechanics: Front, Back, and Middle",
    subtitle: "Preserving the circular closure across all insertion points",
    summary:
      "When inserting into a circular linked list, the key invariant `tail->next == head` must be preserved. When inserting at the front, `new_node->next` becomes the old `head`, `tail->next` is redirected to `new_node`, and `head` is updated. When maintaining a `tail` pointer, both front and back insertions are O(1) operations!",
    analogy:
      "Adding a new dancer into a circle: two adjacent dancers unlock their hands, hold hands with the new dancer on each side, and the circle is restored.",
    visualDiagram: {
      ascii:
        "Before: [tail: 30] -----------> [head: 10] ---> [20]\n" +
        "Insert 5 at Front:\n" +
        "1. alloc [5]\n" +
        "2. [5]->next = [10] (old head)\n" +
        "3. [tail: 30]->next = [5] (rewire tail to new head)\n" +
        "4. head = [5]\n" +
        "Result: [5] ---> [10] ---> [20] ---> [30] ---loops back to---> [5]",
      caption:
        "Inserting at front requires updating tail's next pointer to keep the circle intact.",
    },
    codeSnippet: {
      title: "Insert Front in O(1) using Tail Pointer",
      code:
        "void insert_front(cll_list_t *list, int val) {\n" +
        "    cll_node_t *node = create_node(val);\n" +
        "    if (list->head == NULL) {\n" +
        "        list->head = node;\n" +
        "        list->tail = node;\n" +
        "        node->next = node;\n" +
        "    } else {\n" +
        "        node->next = list->head;\n" +
        "        list->tail->next = node; // Rewire tail!\n" +
        "        list->head = node;\n" +
        "    }\n" +
        "    list->size++;\n" +
        "}",
      explanation: [
        "Line 4-7: If empty, create self-loop.",
        "Line 8-11: With tail pointer, no traversal is needed: O(1) front insertion!",
        "Line 12: Increment size counter.",
      ],
    },
    keyTakeaways: [
      "Keeping a direct `tail` pointer makes both insert-front and insert-back O(1).",
      "Whenever `head` changes, `tail->next` MUST be updated to point to the new head.",
      "Whenever `tail` changes, `new_tail->next` MUST point to `head`.",
    ],
  },
  {
    id: "concept-deletion-mechanics",
    title: "5. Deletion Mechanics & Edge Cases",
    subtitle: "Safely unlinking nodes without leaking memory or breaking the ring",
    summary:
      "Deleting from a circular linked list requires special handling for three cases: deleting from a multi-node list at front, deleting the tail, and deleting the single remaining node. When the list has 1 node, freeing it must reset both `head` and `tail` to NULL.",
    analogy:
      "Removing a link from a key ring: you reconnect the two exposed ends before closing the loop, or if it's the only key ring, you put it away.",
    visualDiagram: {
      ascii:
        "Delete Front from [10] ---> [20] ---> [30] ---> (back to 10):\n" +
        "1. target = head (10)\n" +
        "2. head = target->next (20)\n" +
        "3. tail->next = head (30 now points to 20)\n" +
        "4. free(target)\n" +
        "Result: [20] ---> [30] ---> (back to 20)",
      caption:
        "Deleting head requires updating tail->next to the new head before calling free().",
    },
    codeSnippet: {
      title: "Delete Front in C",
      code:
        "void delete_front(cll_list_t *list) {\n" +
        "    if (list->head == NULL) return;\n" +
        "    cll_node_t *target = list->head;\n" +
        "    if (list->head == list->tail) {\n" +
        "        list->head = NULL;\n" +
        "        list->tail = NULL;\n" +
        "    } else {\n" +
        "        list->head = target->next;\n" +
        "        list->tail->next = list->head;\n" +
        "    }\n" +
        "    free(target);\n" +
        "    list->size--;\n" +
        "}",
      explanation: [
        "Line 2: Guard check against empty list.",
        "Line 4-6: If single node, both head and tail become NULL.",
        "Line 7-9: Multi-node case: advance head and link tail to the new head.",
        "Line 11-12: Free the unlinked node and decrement size.",
      ],
    },
    keyTakeaways: [
      "Always check if `head == tail` (single node) to avoid dangling pointer references.",
      "For front deletion, update `tail->next = new_head` before freeing old head.",
      "For back deletion without a doubly-linked structure, you must traverse to find the predecessor of tail (O(n)).",
    ],
  },
  {
    id: "concept-real-world-applications",
    title: "6. Real-World Applications & Complexity",
    subtitle: "Where circular structures power operating systems and multimedia engines",
    summary:
      "Circular linked lists excel whenever tasks or resources must be cycled repeatedly. Operating systems use them for Round-Robin CPU scheduling so every process gets a recurring time slice. Media players use them for continuous loop playlists, and multiplayer turn-based games use them for turn rotations.",
    analogy:
      "A poker table or Monopoly board where the dice pass clockwise to each player indefinitely until the game ends.",
    visualDiagram: {
      ascii:
        "Process 1 (Time slice: 10ms)\n" +
        "    |\n" +
        "    v\n" +
        "Process 2 (Time slice: 10ms)\n" +
        "    |\n" +
        "    v\n" +
        "Process 3 (Time slice: 10ms)\n" +
        "    |\n" +
        "    +--------> (loops back to Process 1!)",
      caption:
        "Round-robin scheduler: each process executes for a quantum, then the scheduler simply advances `curr = curr->next`.",
    },
    codeSnippet: {
      title: "Round-Robin Step Simulation",
      code:
        "// OS CPU scheduler quantum tick:\n" +
        "void execute_quantum(cll_list_t *tasks) {\n" +
        "    if (!tasks->head) return;\n" +
        "    static cll_node_t *current_task = NULL;\n" +
        "    if (!current_task) current_task = tasks->head;\n" +
        "    \n" +
        "    run_process(current_task->value);\n" +
        "    current_task = current_task->next; // Seamlessly wraps to head!\n" +
        "}",
      explanation: [
        "Advancing to the next task is a single O(1) pointer dereference `curr = curr->next`.",
        "No boundary checks, modulo operations, or array resets needed.",
      ],
    },
    keyTakeaways: [
      "Ideal for Round-Robin schedulers, audio playlist loops, and turn-based games.",
      "Time Complexity: Insert Front O(1)*, Insert Back O(1)*, Delete Front O(1), Search O(n). (*with tail pointer).",
      "Space Complexity: O(n) total memory, identical to singly linked list.",
    ],
  },
];

export interface CllAnimationPreset {
  id: string;
  title: string;
  subtitle: string;
  operation: CllOperationType;
  initialList: number[];
  value: number;
  position: number;
  badge: string;
  description: string;
}

export const CLL_ANIMATION_PRESETS: CllAnimationPreset[] = [
  {
    id: "anim-insert-front",
    title: "Insert Front",
    subtitle: "Prepend node and preserve circular closure via tail->next",
    operation: CllOperationType.INSERT_FRONT,
    initialList: [10, 20],
    value: 5,
    position: 0,
    badge: "O(1) with tail",
    description:
      "Watch how allocating node 5 updates head and rewires tail->next back to node 5.",
  },
  {
    id: "anim-insert-back",
    title: "Insert Back",
    subtitle: "Append node to tail and link new node back to head",
    operation: CllOperationType.INSERT_BACK,
    initialList: [10, 20],
    value: 30,
    position: 0,
    badge: "O(1) with tail",
    description:
      "Observe how tail->next connects to new node 30, node 30->next loops to head 10, and tail updates.",
  },
  {
    id: "anim-single-node",
    title: "Create Single-Node Self-Loop",
    subtitle: "Insert into empty list creating node->next = node",
    operation: CllOperationType.INSERT_FRONT,
    initialList: [],
    value: 42,
    position: 0,
    badge: "Self-Loop",
    description:
      "When inserting into an empty list, head and tail both point to node 42, and its next pointer loops to itself.",
  },
  {
    id: "anim-insert-mid",
    title: "Insert at Position 1",
    subtitle: "Traverse to index and splice into the circular list",
    operation: CllOperationType.INSERT_AT,
    initialList: [10, 30],
    value: 20,
    position: 1,
    badge: "O(n) Traversal",
    description:
      "Traverses to predecessor index 0, allocates node 20, and rewires node 10->next and node 20->next.",
  },
  {
    id: "anim-delete-front",
    title: "Delete Front",
    subtitle: "Advance head and reconnect tail->next to new head",
    operation: CllOperationType.DELETE_FRONT,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    badge: "O(1) with tail",
    description:
      "Unlinks old head (10), sets head to 20, rewires tail (30) to point to 20, and frees 10.",
  },
  {
    id: "anim-delete-back",
    title: "Delete Back",
    subtitle: "Find predecessor of tail, update tail, and reconnect to head",
    operation: CllOperationType.DELETE_BACK,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    badge: "O(n) Predecessor Scan",
    description:
      "Because this is a singly-linked circular list, finding tail's predecessor requires scanning around to node 20.",
  },
  {
    id: "anim-delete-single",
    title: "Delete Only Node",
    subtitle: "Deleting from size 1 sets head and tail to NULL",
    operation: CllOperationType.DELETE_FRONT,
    initialList: [99],
    value: 0,
    position: 0,
    badge: "Edge Case",
    description:
      "Notice how deleting the only node releases 99 and sets both head and tail to NULL.",
  },
  {
    id: "anim-search",
    title: "Search Value",
    subtitle: "Step through nodes and stop when target is found",
    operation: CllOperationType.SEARCH,
    initialList: [10, 25, 40],
    value: 25,
    position: 0,
    badge: "O(n) Lookup",
    description:
      "Visits nodes starting at head. Compares each value with 25 until a match is detected.",
  },
  {
    id: "anim-traverse-cycle",
    title: "Circular Traversal",
    subtitle: "Complete full loop and safely exit when reaching head",
    operation: CllOperationType.TRAVERSE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    badge: "Cycle Exit",
    description:
      "Demonstrates do-while traversal: visits 10, 20, 30, and stops as soon as tail->next returns to head.",
  },
  {
    id: "anim-reverse",
    title: "Reverse Circular List",
    subtitle: "Invert all next pointers and swap head and tail",
    operation: CllOperationType.REVERSE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    badge: "Full Inversion",
    description:
      "Inverts every next pointer around the circle, then swaps head and tail to preserve circularity in reverse.",
  },
];

export interface CllPredictionChallenge {
  id: string;
  title: string;
  scenario: string;
  currentList: number[];
  operationName: string;
  operationArg?: number;
  question: string;
  options: {
    id: string;
    text: string;
    codePreview?: string;
  }[];
  correctOptionId: string;
  explanation: string;
  hint: string;
}

export const CLL_PREDICTION_CHALLENGES: CllPredictionChallenge[] = [
  {
    id: "pred_cll_insert_front",
    title: "Challenge 1: Insert at Front Pointer Rewire",
    scenario: "You have a circular list [10, 20, 30]. You are prepending node 5 at the front.",
    currentList: [10, 20, 30],
    operationName: "INSERT_FRONT(5)",
    question: "After allocating new_node (5) and linking new_node->next = head (10), which pointer MUST be updated to maintain the circle?",
    options: [
      {
        id: "opt_tail_next",
        text: "tail->next must be set to new_node (5)",
        codePreview: "tail->next = new_node;",
      },
      {
        id: "opt_head_next",
        text: "head->next must be set to NULL",
        codePreview: "head->next = NULL;",
      },
      {
        id: "opt_tail_null",
        text: "tail->next must be set to NULL",
        codePreview: "tail->next = NULL;",
      },
      {
        id: "opt_no_update",
        text: "No other pointer needs to be updated",
      },
    ],
    correctOptionId: "opt_tail_next",
    explanation:
      "In a Circular Linked List, the tail node must always point to head. Since the new node is becoming the new head, tail->next must be redirected to point to new_node.",
    hint: "Think about where tail was pointing before, and where it must point now.",
  },
  {
    id: "pred_cll_insert_back",
    title: "Challenge 2: Appending to Circular List",
    scenario: "You have a circular list [10, 20]. You call INSERT_BACK(30).",
    currentList: [10, 20],
    operationName: "INSERT_BACK(30)",
    question: "What should the newly allocated node's `next` pointer point to?",
    options: [
      {
        id: "opt_cll_tail_next_head",
        text: "It must point to head (10)",
        codePreview: "new_node->next = head;",
      },
      {
        id: "opt_cll_point_null",
        text: "It must point to NULL",
        codePreview: "new_node->next = NULL;",
      },
      {
        id: "opt_cll_point_self",
        text: "It must point to itself",
        codePreview: "new_node->next = new_node;",
      },
      {
        id: "opt_cll_point_old_tail",
        text: "It must point to old tail (20)",
        codePreview: "new_node->next = tail;",
      },
    ],
    correctOptionId: "opt_cll_tail_next_head",
    explanation:
      "Because the new node is the new tail of the circular list, its `next` pointer must loop back to `head` to close the ring.",
    hint: "In a circular list, the last element always closes the loop by referencing the first element.",
  },
  {
    id: "pred_cll_single_node",
    title: "Challenge 3: The Solitary Node Invariant",
    scenario: "An empty circular list (head == NULL) has its first node allocated with value 42.",
    currentList: [],
    operationName: "INSERT_FRONT(42)",
    question: "What must node->next be assigned to satisfy the circular invariant?",
    options: [
      {
        id: "opt_cll_self_loop",
        text: "node->next = node (self-loop)",
        codePreview: "node->next = node;",
      },
      {
        id: "opt_cll_null",
        text: "node->next = NULL",
        codePreview: "node->next = NULL;",
      },
      {
        id: "opt_cll_undefined",
        text: "node->next can be left uninitialized",
      },
      {
        id: "opt_cll_zero",
        text: "node->next = 0",
      },
    ],
    correctOptionId: "opt_cll_self_loop",
    explanation:
      "When there is only one node in a circular list, head and tail are the same node, and next must point to itself so any traversal will safely loop rather than crash into NULL.",
    hint: "A circular list never contains NULL. Where can a single node point?",
  },
  {
    id: "pred_cll_traversal_stop",
    title: "Challenge 4: Preventing Infinite Loops in Traversal",
    scenario: "You are implementing a print traversal over a circular linked list [10, 20, 30].",
    currentList: [10, 20, 30],
    operationName: "TRAVERSE",
    question: "Which loop condition correctly visits every node once and halts?",
    options: [
      {
        id: "opt_cll_stop_at_head",
        text: "do { ... curr = curr->next; } while (curr != head);",
        codePreview: "do {\n  process(curr);\n  curr = curr->next;\n} while (curr != head);",
      },
      {
        id: "opt_cll_while_not_null",
        text: "while (curr != NULL) { ... }",
        codePreview: "while (curr != NULL) { curr = curr->next; }",
      },
      {
        id: "opt_cll_while_not_tail",
        text: "while (curr != tail) { ... }",
        codePreview: "while (curr != tail) { curr = curr->next; }",
      },
      {
        id: "opt_cll_for_size",
        text: "while (curr->next != NULL) { ... }",
      },
    ],
    correctOptionId: "opt_cll_stop_at_head",
    explanation:
      "Using `do-while` ensures the head node is processed first, and traversal terminates as soon as `curr` circles back to `head`. `while (curr != NULL)` would loop indefinitely.",
    hint: "Since there is no NULL, what landmark signals you've completed a full revolution?",
  },
  {
    id: "pred_cll_delete_front",
    title: "Challenge 5: Deleting Head Node",
    scenario: "You have a circular list [10, 20, 30]. You delete the head node (10).",
    currentList: [10, 20, 30],
    operationName: "DELETE_FRONT",
    question: "Before freeing node 10, how must tail->next be updated?",
    options: [
      {
        id: "opt_cll_tail_next_newhead",
        text: "tail->next = head->next (pointing to 20)",
        codePreview: "tail->next = head->next;\nhead = head->next;",
      },
      {
        id: "opt_cll_tail_null",
        text: "tail->next = NULL",
        codePreview: "tail->next = NULL;",
      },
      {
        id: "opt_cll_tail_keep",
        text: "tail->next is left pointing to 10",
      },
      {
        id: "opt_cll_head_tail",
        text: "tail = head->next",
      },
    ],
    correctOptionId: "opt_cll_tail_next_newhead",
    explanation:
      "To delete head (10), tail->next must be reconnected to 10's successor (20). This maintains the unbroken ring before node 10 is freed.",
    hint: "If 10 is removed, which node becomes the new head that tail must link to?",
  },
  {
    id: "pred_cll_delete_single",
    title: "Challenge 6: Deleting the Sole Remaining Node",
    scenario: "A circular list contains only node [50] (head == tail && head->next == head). You delete it.",
    currentList: [50],
    operationName: "DELETE_FRONT",
    question: "What should head and tail become after freeing this node?",
    options: [
      {
        id: "opt_cll_head_tail_null",
        text: "Both head and tail become NULL",
        codePreview: "list->head = NULL;\nlist->tail = NULL;",
      },
      {
        id: "opt_cll_head_stays",
        text: "head points to NULL but tail remains pointing to 50",
      },
      {
        id: "opt_cll_points_dummy",
        text: "head points to a dummy node",
      },
      {
        id: "opt_cll_unmodified",
        text: "Nothing, pointers don't need updates if list is empty",
      },
    ],
    correctOptionId: "opt_cll_head_tail_null",
    explanation:
      "When the only element in the list is deleted, the list becomes empty. Both head and tail must be reset to NULL to avoid dangling pointers.",
    hint: "What represents an empty list in our C data structure?",
  },
];

export interface CllDebuggingChallenge {
  id: string;
  title: string;
  bugType: string;
  difficulty: "Beginner" | "Intermediate";
  symptom: string;
  brokenCode: string;
  fixedCode: string;
  actionKey: string;
  actionLabel: string;
  explanation: string;
  initialList: number[];
}

export const CLL_DEBUGGING_CHALLENGES: CllDebuggingChallenge[] = [
  {
    id: "debug_cll_broken_cycle",
    title: "Bug 1: Broken Circular Link (Tail Points to NULL)",
    bugType: "Linear Leak in Circular Structure",
    difficulty: "Beginner",
    symptom: "Circular traversal crashes or unexpectedly stops because tail->next is NULL instead of head.",
    brokenCode:
      "// BUGGY: Developer treated circular list like a linear singly linked list!\n" +
      "void insert_back(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    list->tail->next = node;\n" +
      "    node->next = NULL; // BUG: Should point back to head!\n" +
      "    list->tail = node;\n" +
      "}",
    fixedCode:
      "void insert_back(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    list->tail->next = node;\n" +
      "    node->next = list->head; // FIXED: Closes the circle!\n" +
      "    list->tail = node;\n" +
      "}",
    actionKey: "close_circle",
    actionLabel: "Reconnect tail->next = head",
    explanation:
      "In a Circular Linked List, the tail node must always wrap back to head. Setting tail->next = NULL breaks the circular topology.",
    initialList: [10, 20, 30],
  },
  {
    id: "debug_cll_single_node_self_loop",
    title: "Bug 2: Single Node Missing Self-Loop",
    bugType: "Missing Self-Reference Invariant",
    difficulty: "Beginner",
    symptom: "A 1-node circular list segfaults when calling circular traversal or delete operations.",
    brokenCode:
      "// BUGGY: Forgot to initialize self-loop for single node\n" +
      "void insert_into_empty(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    list->head = node;\n" +
      "    list->tail = node;\n" +
      "    // BUG: node->next is still NULL from malloc!\n" +
      "}",
    fixedCode:
      "void insert_into_empty(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    list->head = node;\n" +
      "    list->tail = node;\n" +
      "    node->next = node; // FIXED: Self-loop established!\n" +
      "}",
    actionKey: "restore_self_loop",
    actionLabel: "Set node->next = node",
    explanation:
      "When size = 1, `node->next = node` is mandatory. Without it, subsequent operations expecting a circular structure encounter NULL.",
    initialList: [42],
  },
  {
    id: "debug_cll_tail_pointing_null",
    title: "Bug 3: Disconnected Tail After Insertion",
    bugType: "Dangling Circular Reference",
    difficulty: "Intermediate",
    symptom: "Pre-existing tail pointer not redirected when new head was prepended.",
    brokenCode:
      "// BUGGY: Insert front without updating tail's next pointer\n" +
      "void insert_front(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    node->next = list->head;\n" +
      "    list->head = node;\n" +
      "    // BUG: list->tail->next still points to OLD head!\n" +
      "}",
    fixedCode:
      "void insert_front(cll_list_t *list, int val) {\n" +
      "    cll_node_t *node = create_node(val);\n" +
      "    node->next = list->head;\n" +
      "    list->tail->next = node; // FIXED: tail updated to point to new head!\n" +
      "    list->head = node;\n" +
      "}",
    actionKey: "relink_tail_to_head",
    actionLabel: "Update tail->next = new_head",
    explanation:
      "When prepending a new head, the existing tail's `next` pointer must be redirected to the new head. Otherwise, the old head remains looped and the new head is bypassed.",
    initialList: [5, 15, 25],
  },
  {
    id: "debug_cll_infinite_traversal",
    title: "Bug 4: Infinite Traversal Loop",
    bugType: "Incorrect Termination Condition",
    difficulty: "Intermediate",
    symptom: "Traversal code hangs the program and consumes 100% CPU.",
    brokenCode:
      "// BUGGY: Using linear loop condition on a circular list\n" +
      "void print_list(cll_node_t *head) {\n" +
      "    cll_node_t *curr = head;\n" +
      "    while (curr != NULL) { // BUG: curr is NEVER NULL in a circular list!\n" +
      "        printf(\"%d \", curr->value);\n" +
      "        curr = curr->next;\n" +
      "    }\n" +
      "}",
    fixedCode:
      "void print_list(cll_node_t *head) {\n" +
      "    if (!head) return;\n" +
      "    cll_node_t *curr = head;\n" +
      "    do {\n" +
      "        printf(\"%d \", curr->value);\n" +
      "        curr = curr->next;\n" +
      "    } while (curr != head); // FIXED: Stops when returning to head!\n" +
      "}",
    actionKey: "fix_loop_condition",
    actionLabel: "Change condition to do-while (curr != head)",
    explanation:
      "Because circular lists never have NULL, a `while (curr != NULL)` condition will cycle infinitely. The loop must stop when `curr == head` after visiting.",
    initialList: [10, 20, 30, 40],
  },
  {
    id: "debug_cll_delete_front_orphan_tail",
    title: "Bug 5: Dangling Tail Pointer After Delete Front",
    bugType: "Use-After-Free / Stale Reference",
    difficulty: "Intermediate",
    symptom: "Memory corruption or crash on subsequent iterations because tail points to a deallocated address.",
    brokenCode:
      "// BUGGY: Deleted head without updating tail->next\n" +
      "void delete_front(cll_list_t *list) {\n" +
      "    cll_node_t *target = list->head;\n" +
      "    list->head = target->next;\n" +
      "    free(target); // BUG: tail->next still points to freed target!\n" +
      "}",
    fixedCode:
      "void delete_front(cll_list_t *list) {\n" +
      "    cll_node_t *target = list->head;\n" +
      "    list->head = target->next;\n" +
      "    list->tail->next = list->head; // FIXED: tail updated to new head!\n" +
      "    free(target);\n" +
      "}",
    actionKey: "update_tail_next",
    actionLabel: "Relink tail->next to new head before free()",
    explanation:
      "When deleting the head node, `tail->next` must be redirected to `head->next` before freeing the memory to prevent a dangling reference.",
    initialList: [20, 30],
  },
];

export interface CllQuizQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    text: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export const CLL_QUIZ_QUESTIONS: CllQuizQuestion[] = [
  {
    id: "q1",
    prompt: "In a circular singly linked list, where does the last node's (tail's) `next` pointer point to?",
    options: [
      { id: "q1_opt_a", text: "Back to the head node (first node)" },
      { id: "q1_opt_b", text: "NULL" },
      { id: "q1_opt_c", text: "Back to itself" },
      { id: "q1_opt_d", text: "To the middle node" },
    ],
    correctOptionId: "q1_opt_a",
    explanation:
      "In a circular linked list, there are no terminating NULL pointers. The last node points back to the head node to form a continuous loop.",
  },
  {
    id: "q2",
    prompt: "How does standard traversal in a circular linked list terminate without creating an infinite loop?",
    options: [
      { id: "q2_opt_a", text: "By encountering a NULL pointer" },
      { id: "q2_opt_b", text: "By using an OS hardware interrupt" },
      { id: "q2_opt_c", text: "By terminating when the advancing pointer returns to head" },
      { id: "q2_opt_d", text: "By running for a fixed time quantum of 100 iterations" },
    ],
    correctOptionId: "q2_opt_c",
    explanation:
      "Because there is no NULL pointer, traversal tests whether `curr == head` (typically via a `do-while` loop) after taking at least one step.",
  },
  {
    id: "q3",
    prompt: "Which practical operating system feature is most naturally implemented with a circular linked list?",
    options: [
      { id: "q3_opt_a", text: "LIFO call stack management" },
      { id: "q3_opt_b", text: "Round-Robin CPU process scheduling" },
      { id: "q3_opt_c", text: "File system inode index allocation" },
      { id: "q3_opt_d", text: "Binary search in sorted memory" },
    ],
    correctOptionId: "q3_opt_b",
    explanation:
      "Round-robin scheduling repeatedly gives time slices to processes in cyclic order. A circular list allows the scheduler to advance with `curr = curr->next` indefinitely.",
  },
  {
    id: "q4",
    prompt: "When a circular linked list has exactly one node, what does that node's `next` pointer point to?",
    options: [
      { id: "q4_opt_a", text: "To itself (self-loop)" },
      { id: "q4_opt_b", text: "To NULL" },
      { id: "q4_opt_c", text: "To memory address 0x0" },
      { id: "q4_opt_d", text: "It is uninitialized" },
    ],
    correctOptionId: "q4_opt_a",
    explanation:
      "To preserve the circular property `tail->next == head` when size = 1, `head == tail`, so `node->next` must point directly to `node`.",
  },
  {
    id: "q5",
    prompt: "What is the time complexity of inserting a node at the front or back of a circular linked list if a direct `tail` pointer is maintained?",
    options: [
      { id: "q5_opt_a", text: "O(n)" },
      { id: "q5_opt_b", text: "O(1)" },
      { id: "q5_opt_c", text: "O(log n)" },
      { id: "q5_opt_d", text: "O(n^2)" },
    ],
    correctOptionId: "q5_opt_b",
    explanation:
      "With a tail pointer, `tail->next` is the head node. Inserting at the front or back requires only constant-time pointer reassignments without scanning the list.",
  },
  {
    id: "q6",
    prompt: "What happens to `head` and `tail` when the sole remaining node of a circular linked list is deleted?",
    options: [
      { id: "q6_opt_a", text: "They remain pointing to the freed memory" },
      { id: "q6_opt_b", text: "Only head becomes NULL, tail points to itself" },
      { id: "q6_opt_c", text: "Both head and tail become NULL" },
      { id: "q6_opt_d", text: "They are replaced with dummy sentinel nodes" },
    ],
    correctOptionId: "q6_opt_c",
    explanation:
      "When the only node is deleted, the list becomes completely empty, which is represented by `head = NULL` and `tail = NULL`.",
  },
];

export interface CllTutorPrompt {
  id: string;
  category: "Core Concept" | "Algorithms" | "Edge Cases" | "Real-World";
  question: string;
  curatedAnswer: string;
}

export const CLL_TUTOR_PROMPTS: CllTutorPrompt[] = [
  {
    id: "tutor-diff-sll",
    category: "Core Concept",
    question: "How does a Circular Linked List fundamentally differ from a standard Singly Linked List?",
    curatedAnswer:
      "### Key Differences Between SLL and CLL\n\n1. **Termination Point:**\n   - **Singly Linked List:** The last node has `next = NULL`. Traversal terminates when reaching `NULL`.\n   - **Circular Linked List:** The last node has `tail->next = head`. There is **no NULL pointer** anywhere in the active list.\n\n2. **Entry Points:**\n   - **SLL:** Must start traversal from `head` to reach every node.\n   - **CLL:** You can start traversal from *any* node and visit every other node in the ring.\n\n3. **Insertion Efficiency:**\n   - With only a `tail` pointer, a CLL can insert at the front (`tail->next`) and at the back (`tail`) in **O(1)** time without even keeping a separate `head` variable!",
  },
  {
    id: "tutor-self-loop",
    category: "Edge Cases",
    question: "Why does a 1-node Circular Linked List need a self-loop (node->next = node)?",
    curatedAnswer:
      "### The Purpose of the Self-Loop\n\nWhen a circular list has only one element:\n- That element is both the **first** element (`head`) and the **last** element (`tail`).\n- The fundamental invariant of a circular list is: `tail->next == head`.\n- Substituting `head` for `tail`: `head->next == head`!\n\nIf you set `node->next = NULL`, any generic circular traversal algorithm (`do { curr = curr->next; } while (curr != head);`) will dereference a NULL pointer on the second step and crash the program.",
  },
  {
    id: "tutor-infinite-loop",
    category: "Algorithms",
    question: "How do we write bug-free traversal loops for Circular Linked Lists without infinite loops?",
    curatedAnswer:
      "### Idiomatic Circular Traversal Pattern\n\nThe standard pattern in C / C++ uses a `do-while` loop:\n\n```c\nvoid traverse(cll_node_t *head) {\n    if (head == NULL) return;\n    \n    cll_node_t *curr = head;\n    do {\n        // 1. Process current node\n        printf(\"%d \", curr->value);\n        \n        // 2. Advance pointer\n        curr = curr->next;\n    } while (curr != head); // 3. Stop when we wrap back to head!\n}\n```\n\n**Why `do-while`?**\nIf you used `while (curr != head)`, the condition would immediately evaluate to `false` on step 0 before the first node is ever visited! `do-while` ensures at least one node is processed before checking the return-to-head condition.",
  },
  {
    id: "tutor-tail-pointer",
    category: "Algorithms",
    question: "Why do expert DSA implementations often maintain only a TAIL pointer for Circular Lists?",
    curatedAnswer:
      "### The Elegant 'Tail Only' Trick\n\nIn an ordinary linked list, maintaining only `tail` makes it hard to find `head`. But in a Circular Linked List:\n\n$$\\text{head} = \\text{tail}\\rightarrow\\text{next}$$\n\nThis means:\n- **Access Head:** `tail->next` (O(1))\n- **Access Tail:** `tail` (O(1))\n- **Insert at Front:** allocate `new_node`, link `new_node->next = tail->next`, then `tail->next = new_node`. (O(1))\n- **Insert at Back:** allocate `new_node`, link `new_node->next = tail->next`, then `tail->next = new_node`, then `tail = new_node`. (O(1))\n\nYou get full O(1) front AND back operations while saving 8 bytes by not needing a separate `head` pointer variable!",
  },
  {
    id: "tutor-real-world",
    category: "Real-World",
    question: "Where are Circular Linked Lists used in real-world operating systems and software?",
    curatedAnswer:
      "### Real-World Applications\n\n1. **Round-Robin CPU Scheduling:**\n   Operating system kernels maintain ready processes in a circular queue. When a process finishes its time slice, the CPU scheduler simply executes `curr = curr->next`.\n\n2. **Audio / Video Loopers:**\n   Music streaming apps (like Spotify or VLC) use circular lists for repeat-playlist modes so track playback naturally loops from the final track back to track 1.\n\n3. **Turn-Based Multiplayer Games:**\n   Games like Poker, Uno, or Monopoly use circular lists to pass the active turn clockwise between players.\n\n4. **Hardware Ring Buffers:**\n   Network interface cards and DMA controllers use circular descriptor rings for packet transmission and reception.",
  },
  {
    id: "tutor-cycle-detection",
    category: "Core Concept",
    question: "How does Floyd's Cycle Detection Algorithm relate to Circular Linked Lists?",
    curatedAnswer:
      "### Floyd's Cycle Detection (Tortoise and Hare)\n\nFloyd's algorithm uses two pointers:\n- `slow` advances 1 step at a time (`slow = slow->next`).\n- `fast` advances 2 steps at a time (`fast = fast->next->next`).\n\nIn an intentional Circular Linked List, `fast` and `slow` will **always** meet at `head` or within the cycle in $O(n)$ time.\n\nFloyd's algorithm is commonly used in DSA interviews to detect **unintentional** memory cycles (accidental loops caused by buggy pointer reassignments in linear singly linked lists).",
  },
];

export interface CllTutorAdapter {
  mode: "curated_offline";
  isLiveConnected: boolean;
  listPrompts: () => CllTutorPrompt[];
  getPromptById: (id: string) => CllTutorPrompt | undefined;
}

export const offlineCllTutorAdapter: CllTutorAdapter = {
  mode: "curated_offline",
  isLiveConnected: false,
  listPrompts: () => CLL_TUTOR_PROMPTS,
  getPromptById: (id: string) => CLL_TUTOR_PROMPTS.find((p) => p.id === id),
};
