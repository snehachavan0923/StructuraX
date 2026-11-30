import { DllOperationType } from "../../../lib/api";

export interface DllConceptLesson {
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

export const DLL_CONCEPT_LESSONS: DllConceptLesson[] = [
  {
    id: "concept-what-is-dll",
    title: "1. What is a Doubly Linked List?",
    subtitle: "A two-way sequence where every node points forward and backward",
    summary:
      "A Doubly Linked List (DLL) is a linear data structure composed of nodes where each node contains three fields: data, a next pointer to the succeeding node, and a prev pointer to the preceding node. This allows seamless traversal in both forward and backward directions.",
    analogy:
      "Think of a train where every carriage is hooked to the carriage ahead and the carriage behind. Passengers can walk forwards to the dining car or backwards to the sleeper car without having to turn around or restart from the engine.",
    visualDiagram: {
      ascii:
        "NULL <--- [prev | 10 | next] <===> [prev | 20 | next] <===> [prev | 30 | next] ---> NULL\n" +
        "                 ^                                                ^\n" +
        "               HEAD                                             TAIL",
      caption:
        "Bidirectional links: every adjacent pair of nodes connects in both directions. Head's prev and Tail's next are both NULL.",
    },
    codeSnippet: {
      title: "C Node Definition",
      code:
        "typedef struct dll_node {\n" +
        "    int value;              // Stored data element\n" +
        "    struct dll_node *prev;  // Address of previous node (NULL if head)\n" +
        "    struct dll_node *next;  // Address of next node (NULL if tail)\n" +
        "} dll_node_t;",
      explanation: [
        "Line 1: Defines a self-referencing structure named `dll_node`.",
        "Line 2: `value` holds the actual integer data.",
        "Line 3: `prev` points backward to the previous node in memory.",
        "Line 4: `next` points forward to the succeeding node.",
      ],
    },
    keyTakeaways: [
      "Every node holds data and two pointer addresses (prev and next).",
      "Both forward and backward traversals are native O(n) operations.",
      "The first node (head) has prev = NULL; the last node (tail) has next = NULL.",
    ],
    technicalDetails: {
      title: "Technical Details: Memory Size & Alignment",
      content:
        "On a 64-bit architecture, each pointer takes 8 bytes. With a 4-byte integer data field, the structure requires 4 + 4(padding) + 8 + 8 = 24 bytes per node due to 8-byte pointer alignment rules in standard C compilers.",
    },
  },
  {
    id: "concept-node-anatomy",
    title: "2. Node Anatomy: [prev | data | next]",
    subtitle: "Three compartments inside a single allocated memory block",
    summary:
      "Each node in a doubly linked list is allocated as a single contiguous chunk of heap memory. Inside that block are three distinct fields: `prev` (pointer to predecessor), `data` (the payload), and `next` (pointer to successor).",
    analogy:
      "Imagine a business card with your phone number in the middle, your left neighbor's address on the left margin, and your right neighbor's address on the right margin.",
    visualDiagram: {
      ascii:
        "+-----------------------------------------+\n" +
        "|  prev pointer  |   data   |  next pointer |\n" +
        "|   (8 bytes)    | (4 bytes)|   (8 bytes)   |\n" +
        "+-----------------------------------------+\n" +
        "  0x1000           0x1008     0x1010",
      caption:
        "A single DLL node in heap memory. Pointers store 64-bit hexadecimal memory addresses of adjacent nodes.",
    },
    codeSnippet: {
      title: "Creating a Node in C",
      code:
        "dll_node_t *create_node(int val) {\n" +
        "    dll_node_t *node = (dll_node_t *)malloc(sizeof(dll_node_t));\n" +
        "    if (node == NULL) return NULL; // Guard against heap exhaustion\n" +
        "    node->value = val;\n" +
        "    node->prev = NULL;  // Initialize backward pointer to safe NULL\n" +
        "    node->next = NULL;  // Initialize forward pointer to safe NULL\n" +
        "    return node;\n" +
        "}",
      explanation: [
        "Line 2: `malloc()` allocates 24 contiguous bytes on the system heap.",
        "Line 3: Always check for NULL to avoid dereferencing failed allocations.",
        "Line 5-6: Initializing both pointers to NULL prevents dangerous dangling garbage values.",
      ],
    },
    keyTakeaways: [
      "A new node must always initialize both prev and next to NULL.",
      "The node's address is used by neighboring nodes to reference it.",
      "Losing either pointer breaks bidirectional navigation.",
    ],
  },
  {
    id: "concept-head-and-tail",
    title: "3. Head & Tail: Dual Entry Points",
    subtitle: "Instant O(1) access to both ends of the list",
    summary:
      "A Doubly Linked List is typically managed by a list container structure holding two main pointers: `head` (pointing to the first node) and `tail` (pointing to the last node). This enables O(1) constant-time insertions and deletions at both ends.",
    analogy:
      "A two-ended ticket queue with an entry gate at the front and an exit gate at the back. Supervisors at both gates can immediately admit or dismiss people without walking the entire line.",
    visualDiagram: {
      ascii:
        "  head                                                    tail\n" +
        "   |                                                       |\n" +
        "   v                                                       v\n" +
        "+-------+     next     +-------+     next     +-------+\n" +
        "|   10  | -----------> |   20  | -----------> |   30  |\n" +
        "|       | <----------- |       | <----------- |       |\n" +
        "+-------+     prev     +-------+     prev     +-------+",
      caption:
        "Head gives immediate entry to the front; Tail gives immediate entry to the rear. No traversal needed for end operations.",
    },
    codeSnippet: {
      title: "DLL List Container in C",
      code:
        "typedef struct {\n" +
        "    dll_node_t *head; // Points to first node, or NULL if empty\n" +
        "    dll_node_t *tail; // Points to last node, or NULL if empty\n" +
        "    int size;         // Number of active nodes\n" +
        "} dll_list_t;\n\n" +
        "dll_list_t list = { .head = NULL, .tail = NULL, .size = 0 };",
      explanation: [
        "Line 2: `head` provides the starting point for forward traversal.",
        "Line 3: `tail` provides the starting point for backward traversal.",
        "Line 4: `size` tracks node count so `list.size` is O(1) instead of an O(n) count loop.",
      ],
    },
    keyTakeaways: [
      "With a tail pointer, appending to the end takes O(1) time without traversal.",
      "When the list has only 1 node, head and tail point to the exact same node.",
      "When the list is empty, both head and tail must be NULL.",
    ],
  },
  {
    id: "concept-traversal",
    title: "4. Forward & Backward Traversal",
    subtitle: "Navigate through elements in both directions with equal ease",
    summary:
      "Forward traversal starts at `head` and advances using `curr = curr->next` until reaching NULL. Backward traversal starts at `tail` and retreats using `curr = curr->prev` until reaching NULL. Both terminate cleanly when reaching the opposite NULL boundary.",
    analogy:
      "Like rewinding and fast-forwarding a magnetic tape or flipping back and forth through a photo album.",
    visualDiagram: {
      ascii:
        "Forward:  HEAD -> [10] -> [20] -> [30] -> NULL\n" +
        "                   ===>   ===>   ===>\n\n" +
        "Backward: NULL <- [10] <- [20] <- [30] <- TAIL\n" +
        "                   <===   <===   <===",
      caption:
        "Symmetric traversal: forward starts at head and advances via next; backward starts at tail and retreats via prev.",
    },
    codeSnippet: {
      title: "Forward and Backward Traversal in C",
      code:
        "// Forward Traversal\n" +
        "for (dll_node_t *curr = list.head; curr != NULL; curr = curr->next) {\n" +
        "    printf(\"%d -> \", curr->value);\n" +
        "}\n\n" +
        "// Backward Traversal\n" +
        "for (dll_node_t *curr = list.tail; curr != NULL; curr = curr->prev) {\n" +
        "    printf(\"%d <- \", curr->value);\n" +
        "}",
      explanation: [
        "Line 2: Starts at `list.head`, loops until `curr == NULL`, advances via `curr->next`.",
        "Line 7: Starts at `list.tail`, loops until `curr == NULL`, retreats via `curr->prev`.",
        "Both loops have time complexity O(n) and auxiliary space complexity O(1).",
      ],
    },
    keyTakeaways: [
      "Forward traversal follows next pointers; stops at tail->next (NULL).",
      "Backward traversal follows prev pointers; stops at head->prev (NULL).",
      "No auxiliary data structures (like a stack or recursion) needed to reverse-read a DLL.",
    ],
  },
  {
    id: "concept-sll-vs-dll",
    title: "5. Singly vs Doubly Linked Lists",
    subtitle: "Tradeoff: Extra pointer memory vs bidirectional flexibility & O(1) deletion",
    summary:
      "While a Singly Linked List (SLL) stores only one pointer per node (`next`), a Doubly Linked List (DLL) stores two (`prev` and `next`). This extra pointer doubles the pointer memory overhead, but grants bidirectional navigation and true O(1) deletion when a node reference is given.",
    analogy:
      "A one-way street vs a two-way street. A one-way street requires fewer lanes and less asphalt, but if you miss your turn, you must drive around the entire block to return. A two-way street lets you reverse immediately.",
    visualDiagram: {
      ascii:
        "+-----------------------------------+-----------------------------------+\n" +
        "| Singly Linked List (SLL)          | Doubly Linked List (DLL)          |\n" +
        "+-----------------------------------+-----------------------------------+\n" +
        "| 1 pointer per node (next)         | 2 pointers per node (prev + next) |\n" +
        "| 16 bytes per node (64-bit)        | 24 bytes per node (64-bit)        |\n" +
        "| Forward traversal only            | Forward and backward traversal    |\n" +
        "| Delete given node: O(n) scan      | Delete given node: O(1) direct    |\n" +
        "| Reversal requires 3 pointer crawl | Reversal is simple swap of ptrs   |\n" +
        "+-----------------------------------+-----------------------------------+",
      caption:
        "Comparison of trade-offs: DLL consumes more memory per node but offers O(1) predecessor lookups.",
    },
    codeSnippet: {
      title: "O(1) Node Deletion in DLL",
      code:
        "void delete_node(dll_list_t *list, dll_node_t *node) {\n" +
        "    if (node->prev) node->prev->next = node->next;\n" +
        "    else list->head = node->next; // Deleted the head node\n\n" +
        "    if (node->next) node->next->prev = node->prev;\n" +
        "    else list->tail = node->prev; // Deleted the tail node\n\n" +
        "    free(node);\n" +
        "}",
      explanation: [
        "Line 2: Links predecessor's next directly to successor. No loop needed!",
        "Line 5: Links successor's prev directly to predecessor.",
        "Total time is strictly O(1) because predecessor is known through `node->prev`.",
      ],
    },
    keyTakeaways: [
      "DLL nodes use 50% more pointer memory than SLL nodes.",
      "DLL allows O(1) deletion when given a pointer to the node to delete.",
      "SLL requires O(n) search to locate the predecessor node before deleting.",
    ],
  },
  {
    id: "concept-memory-requirements",
    title: "6. Memory Requirements & Heap Allocation",
    subtitle: "Understanding node allocation, pointers, and memory layout",
    summary:
      "Every node in a DLL is dynamically allocated on the heap via `malloc()`. Because nodes reside at arbitrary heap memory locations, pointers are required to stitch them into a logical sequence. Each node stores two 8-byte pointer addresses and 4 bytes of data.",
    analogy:
      "Houses scattered across a city. The residents cannot stand shoulder-to-shoulder like an array, so each house must keep the GPS coordinates of its predecessor and successor.",
    visualDiagram: {
      ascii:
        "Heap Memory Addresses:\n" +
        "0x10A0: [prev: NULL    | data: 10 | next: 0x30F0] (Head)\n" +
        "0x30F0: [prev: 0x10A0  | data: 20 | next: 0x50B0]\n" +
        "0x50B0: [prev: 0x30F0  | data: 30 | next: NULL  ] (Tail)",
      caption:
        "Non-contiguous heap layout: pointers hold hexadecimal addresses linking distant nodes together.",
    },
    codeSnippet: {
      title: "Allocating & Freeing a DLL",
      code:
        "void free_entire_dll(dll_list_t *list) {\n" +
        "    dll_node_t *curr = list->head;\n" +
        "    while (curr != NULL) {\n" +
        "        dll_node_t *next_node = curr->next; // Save next before freeing\n" +
        "        free(curr);                         // Release current node memory\n" +
        "        curr = next_node;                   // Advance safely\n" +
        "    }\n" +
        "    list->head = NULL;\n" +
        "    list->tail = NULL;\n" +
        "}",
      explanation: [
        "Line 4: Crucial: save `curr->next` before calling `free(curr)`.",
        "Line 5: Calling `free(curr)` invalidates access to `curr->next`.",
        "Line 8-9: Reset head and tail to NULL to prevent dangling pointers.",
      ],
    },
    keyTakeaways: [
      "Always store `curr->next` before calling `free(curr)`.",
      "Failing to free every node causes memory leaks.",
      "Dangling pointers occur when an address is dereferenced after being freed.",
    ],
    technicalDetails: {
      title: "Technical Details: Cache Locality",
      content:
        "Because DLL nodes are scattered throughout the heap, following pointers can cause CPU cache misses compared to contiguous arrays. However, DLL excels when frequent insertions and deletions happen without shifting elements.",
    },
  },
  {
    id: "concept-applications",
    title: "7. Practical Real-World Applications",
    subtitle: "Where Doubly Linked Lists power modern software systems",
    summary:
      "Doubly linked lists are the foundation for any software feature that requires moving both backwards and forwards through states or items. From web browser history to undo/redo stacks and LRU operating system caches, DLLs are ubiquitous.",
    analogy:
      "A media playlist where the 'Next Song' button moves forward and the 'Previous Song' button moves backward without re-indexing the playlist.",
    visualDiagram: {
      ascii:
        "[Google] <===> [GitHub] <===> [StackOverflow] <===> [Wikipedia]\n" +
        "                  ^ (Current Page)\n" +
        "    Back: GitHub->Google      Forward: GitHub->StackOverflow",
      caption:
        "Browser history navigation: the current page node can step back to Google or forward to StackOverflow in O(1) time.",
    },
    codeSnippet: {
      title: "LRU Cache Doubly Linked List Concept",
      code:
        "// Moving a recently accessed node to the front of LRU cache\n" +
        "void make_most_recent(dll_list_t *cache, dll_node_t *node) {\n" +
        "    if (node == cache->head) return; // Already at front\n" +
        "    // 1. Detach node from current position in O(1)\n" +
        "    node->prev->next = node->next;\n" +
        "    if (node->next) node->next->prev = node->prev;\n" +
        "    else cache->tail = node->prev; // Node was tail\n" +
        "    // 2. Prepend node to head in O(1)\n" +
        "    node->next = cache->head;\n" +
        "    node->prev = NULL;\n" +
        "    cache->head->prev = node;\n" +
        "    cache->head = node;\n" +
        "}",
      explanation: [
        "Detaching a node and moving it to the front is strictly O(1) in a DLL.",
        "When paired with a hash map, this forms the industry-standard LRU Cache.",
      ],
    },
    keyTakeaways: [
      "Web browser Back and Forward history navigation.",
      "Undo (Ctrl+Z) and Redo (Ctrl+Y) state management in text editors.",
      "Music and video playlist Next/Previous track navigation.",
      "Least Recently Used (LRU) cache page replacement in operating systems.",
    ],
  },
];

export interface DllAnimationPreset {
  id: string;
  title: string;
  description: string;
  operation: DllOperationType;
  initialList: number[];
  value: number;
  position: number;
  targetValue?: number;
  category: "Creation" | "Traversal" | "Insertion" | "Deletion" | "Transformation";
}

export const DLL_ANIMATION_PRESETS: DllAnimationPreset[] = [
  {
    id: "create-empty",
    title: "1. Create Empty List",
    description: "Initializes a new doubly linked list where both head and tail pointers point to NULL.",
    operation: DllOperationType.CREATE,
    initialList: [],
    value: 0,
    position: 0,
    category: "Creation",
  },
  {
    id: "create-first",
    title: "2. Create & Connect First Node",
    description: "Inserts the first node (42) into an empty list. Both head and tail point to this single node.",
    operation: DllOperationType.INSERT_FRONT,
    initialList: [],
    value: 42,
    position: 0,
    category: "Creation",
  },
  {
    id: "connect-nodes",
    title: "3. Connect Nodes (Insert Back)",
    description: "Appends node 20 to a list with [10]. Both next and prev pointers link the two nodes.",
    operation: DllOperationType.INSERT_BACK,
    initialList: [10],
    value: 20,
    position: 0,
    category: "Creation",
  },
  {
    id: "traverse-forward",
    title: "4. Forward Traversal",
    description: "Starts at head and steps through each node using next pointers until reaching NULL.",
    operation: DllOperationType.TRAVERSE_FORWARD,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    category: "Traversal",
  },
  {
    id: "traverse-backward",
    title: "5. Backward Traversal",
    description: "Starts at tail and steps backward through each node using prev pointers until reaching NULL.",
    operation: DllOperationType.TRAVERSE_BACKWARD,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    category: "Traversal",
  },
  {
    id: "insert-front",
    title: "6. Insert at Beginning",
    description: "Prepends 10 before [20, 30]. Links new_node->next to head and head->prev to new_node.",
    operation: DllOperationType.INSERT_FRONT,
    initialList: [20, 30],
    value: 10,
    position: 0,
    category: "Insertion",
  },
  {
    id: "insert-back",
    title: "7. Insert at End",
    description: "Appends 30 after [10, 20]. Updates tail->next, new_node->prev, and advances tail pointer.",
    operation: DllOperationType.INSERT_BACK,
    initialList: [10, 20],
    value: 30,
    position: 0,
    category: "Insertion",
  },
  {
    id: "insert-position",
    title: "8. Insert at Position",
    description: "Inserts 20 at index 1 between 10 and 30, updating 4 pointer references to preserve bidirectional links.",
    operation: DllOperationType.INSERT_AT,
    initialList: [10, 30],
    value: 20,
    position: 1,
    category: "Insertion",
  },
  {
    id: "delete-front",
    title: "9. Delete from Beginning",
    description: "Removes 10 from [10, 20, 30]. Moves head to 20, sets 20->prev to NULL, and frees old head.",
    operation: DllOperationType.DELETE_FRONT,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    category: "Deletion",
  },
  {
    id: "delete-back",
    title: "10. Delete from End",
    description: "Removes 30 from [10, 20, 30]. Moves tail to 20, sets 20->next to NULL, and frees old tail.",
    operation: DllOperationType.DELETE_BACK,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    category: "Deletion",
  },
  {
    id: "delete-position",
    title: "11. Delete at Position",
    description: "Deletes node 20 at index 1 from [10, 20, 30], connecting 10's next to 30 and 30's prev to 10.",
    operation: DllOperationType.DELETE_AT,
    initialList: [10, 20, 30],
    value: 0,
    position: 1,
    category: "Deletion",
  },
  {
    id: "search-element",
    title: "12. Search for a Value",
    description: "Scans forward for target value 20, comparing values at each step until a match is found.",
    operation: DllOperationType.SEARCH,
    initialList: [10, 20, 30],
    value: 20,
    position: 0,
    category: "Traversal",
  },
  {
    id: "reverse-list",
    title: "13. Reverse the List",
    description: "Reverses the doubly linked list by swapping prev and next for each node, then swapping head and tail.",
    operation: DllOperationType.REVERSE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    category: "Transformation",
  },
  {
    id: "insert-before-target",
    title: "14. Insert Before Target",
    description: "Traverses to value 20, inserts 25 before it, and rewires four bidirectional pointers.",
    operation: DllOperationType.INSERT_BEFORE,
    initialList: [10, 20, 30],
    value: 25,
    position: 0,
    targetValue: 20,
    category: "Insertion",
  },
  {
    id: "insert-after-target",
    title: "15. Insert After Target",
    description: "Traverses to value 20, inserts 25 after it, and rewires four bidirectional pointers.",
    operation: DllOperationType.INSERT_AFTER,
    initialList: [10, 20, 30],
    value: 25,
    position: 0,
    targetValue: 20,
    category: "Insertion",
  },
  {
    id: "delete-value",
    title: "16. Delete by Value",
    description: "Searches for value 20, bypasses it in both directions, and frees its allocated memory.",
    operation: DllOperationType.DELETE_VALUE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    targetValue: 20,
    category: "Deletion",
  },
  {
    id: "merge-second-list",
    title: "17. Merge Second List",
    description: "Appends a node from a second doubly linked list and connects both next and prev pointers.",
    operation: DllOperationType.MERGE,
    initialList: [10, 20, 30],
    value: 40,
    position: 0,
    targetValue: 0,
    category: "Transformation",
  },
];

export interface DllPredictionChallenge {
  id: string;
  title: string;
  description: string;
  beforeNodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[];
  afterNodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[];
  beforeHead: string | null;
  afterHead: string | null;
  beforeTail: string | null;
  afterTail: string | null;
  question: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export const DLL_PREDICTION_CHALLENGES: DllPredictionChallenge[] = [
  {
    id: "pred_dll_insert_front",
    title: "1. Insert at Front: Connecting Pointers",
    description: "We are inserting a new node with value 5 at the front of [10, 20, 30].",
    beforeNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    afterNodes: [
      { id: "new-0", value: 5, address: "0x08", prevId: null, nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: "new-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    beforeHead: "node-0",
    afterHead: "new-0",
    beforeTail: "node-2",
    afterTail: "node-2",
    question: "After setting new_node->next = head, what backward pointer MUST be updated before moving head?",
    options: [
      {
        id: "opt_head_prev",
        text: "head->prev = new_node",
        isCorrect: true,
        explanation:
          "Correct! In a Doubly Linked List, the existing head's prev pointer must point back to the new node to establish the two-way bidirectional connection.",
      },
      {
        id: "opt_tail_prev",
        text: "tail->prev = new_node",
        isCorrect: false,
        explanation:
          "Incorrect. The tail is at the end of the list and does not connect to the newly prepended front node.",
      },
      {
        id: "opt_null",
        text: "new_node->prev = head",
        isCorrect: false,
        explanation:
          "Incorrect. Since new_node is becoming the first element, its prev pointer must remain NULL, not point to head.",
      },
    ],
  },
  {
    id: "pred_dll_insert_back",
    title: "2. Insert at Back: Connecting Tail",
    description: "We are appending a new node with value 40 at the end of [10, 20, 30].",
    beforeNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    afterNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: "new-0" },
      { id: "new-0", value: 40, address: "0x40", prevId: "node-2", nextId: null },
    ],
    beforeHead: "node-0",
    afterHead: "node-0",
    beforeTail: "node-2",
    afterTail: "new-0",
    question: "Which sequence of pointer assignments properly connects the new node to the tail?",
    options: [
      {
        id: "opt_tail_next_node_prev",
        text: "tail->next = new_node; new_node->prev = tail; tail = new_node;",
        isCorrect: true,
        explanation:
          "Correct! tail->next connects forward to new_node, new_node->prev connects backward to tail, and tail pointer updates to new_node.",
      },
      {
        id: "opt_wrong_order",
        text: "tail = new_node; tail->prev = new_node; new_node->next = NULL;",
        isCorrect: false,
        explanation:
          "Incorrect. Updating tail first loses reference to the old tail, severing the list connection.",
      },
      {
        id: "opt_no_prev",
        text: "tail->next = new_node; tail = new_node;",
        isCorrect: false,
        explanation:
          "Incorrect. This fails to set new_node->prev = tail, breaking backward traversal.",
      },
    ],
  },
  {
    id: "pred_dll_delete_mid",
    title: "3. Delete Middle Node: Pointer Bypass",
    description: "We are deleting node 20 from [10, 20, 30].",
    beforeNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    afterNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-0", nextId: null },
    ],
    beforeHead: "node-0",
    afterHead: "node-0",
    beforeTail: "node-2",
    afterTail: "node-2",
    question: "To cleanly bypass the target node `curr` (20), which TWO pointer updates are required?",
    options: [
      {
        id: "opt_link_neighbors",
        text: "curr->prev->next = curr->next and curr->next->prev = curr->prev",
        isCorrect: true,
        explanation:
          "Correct! Node 10's next is linked to 30, and Node 30's prev is linked to 10. Node 20 is completely unlinked in both directions.",
      },
      {
        id: "opt_forward_only",
        text: "curr->prev->next = curr->next only",
        isCorrect: false,
        explanation:
          "Incorrect. That only updates the forward link; Node 30 would still point backward to deleted Node 20.",
      },
      {
        id: "opt_backward_only",
        text: "curr->next->prev = curr->prev only",
        isCorrect: false,
        explanation:
          "Incorrect. That only updates the backward link; Node 10 would still point forward to deleted Node 20.",
      },
    ],
  },
  {
    id: "pred_dll_delete_single",
    title: "4. Delete Single-Node List: Boundary State",
    description: "The list has only one node [42]. We execute `delete_front`.",
    beforeNodes: [{ id: "node-0", value: 42, address: "0x10", prevId: null, nextId: null }],
    afterNodes: [],
    beforeHead: "node-0",
    afterHead: null,
    beforeTail: "node-0",
    afterTail: null,
    question: "After deleting the only node in the list, what must happen to the head and tail pointers?",
    options: [
      {
        id: "opt_both_null",
        text: "Both head and tail must be set to NULL",
        isCorrect: true,
        explanation:
          "Correct! In an empty list, both head and tail must point to NULL. Forgetting to update tail leaves a dangling pointer to freed memory.",
      },
      {
        id: "opt_head_only",
        text: "Only head is set to NULL; tail stays where it was",
        isCorrect: false,
        explanation:
          "Incorrect. Leaving tail pointing to the freed node creates a dangerous dangling pointer.",
      },
      {
        id: "opt_tail_head",
        text: "tail points to head",
        isCorrect: false,
        explanation:
          "Incorrect. In an empty list, there is no node for tail to point to; both pointers must be NULL.",
      },
    ],
  },
  {
    id: "pred_dll_backward_traversal",
    title: "5. Backward Traversal: Sequence & Boundary",
    description: "We are performing backward traversal on list [10, 20, 30].",
    beforeNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    afterNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    beforeHead: "node-0",
    afterHead: "node-0",
    beforeTail: "node-2",
    afterTail: "node-2",
    question: "Where does backward traversal begin, and in what order are values printed?",
    options: [
      {
        id: "opt_start_tail",
        text: "Starts at tail (30), prints 30 -> 20 -> 10, terminates when curr == NULL",
        isCorrect: true,
        explanation:
          "Correct! Backward traversal initializes `curr = tail` and repeatedly steps `curr = curr->prev` until reaching NULL past head.",
      },
      {
        id: "opt_start_head",
        text: "Starts at head, follows next pointers backwards",
        isCorrect: false,
        explanation:
          "Incorrect. Head has prev = NULL; next pointers only lead forward.",
      },
      {
        id: "opt_start_mid",
        text: "Starts in the middle and searches outward",
        isCorrect: false,
        explanation:
          "Incorrect. Linked lists have no random access to the middle without traversal.",
      },
    ],
  },
  {
    id: "pred_dll_reverse",
    title: "6. Reversing a DLL: Pointer Swapping",
    description: "We execute reverse on list [10, 20, 30].",
    beforeNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    afterNodes: [
      { id: "node-2", value: 30, address: "0x30", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-2", nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: "node-1", nextId: null },
    ],
    beforeHead: "node-0",
    afterHead: "node-2",
    beforeTail: "node-2",
    afterTail: "node-0",
    question: "How does the reversal algorithm invert a Doubly Linked List?",
    options: [
      {
        id: "opt_swap_all_pointers",
        text: "Swaps prev and next for every node, then swaps the head and tail pointers",
        isCorrect: true,
        explanation:
          "Correct! Swapping prev and next in each node reverses the arrow directions. Then setting head = old_tail and tail = old_head completes the reversal.",
      },
      {
        id: "opt_swap_values",
        text: "Copies node values backwards into a newly allocated array",
        isCorrect: false,
        explanation:
          "Incorrect. In-place linked list reversal reorients the actual pointers rather than copying data into external memory.",
      },
      {
        id: "opt_swap_ends",
        text: "Only swaps head and tail without altering internal node pointers",
        isCorrect: false,
        explanation:
          "Incorrect. If you only swap head and tail, following next from new head immediately leads to NULL.",
      },
    ],
  },
];

export interface DllDebugChallenge {
  id: string;
  title: string;
  bugCategory: string;
  symptom: string;
  brokenNodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[];
  fixedNodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[];
  brokenHead: string | null;
  fixedHead: string | null;
  brokenTail: string | null;
  fixedTail: string | null;
  codeSnippet: string;
  options: {
    id: string;
    action: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export const DLL_DEBUG_CHALLENGES: DllDebugChallenge[] = [
  {
    id: "debug_dll_missing_prev",
    title: "1. Missing Previous Pointer Update",
    bugCategory: "Missing Pointer",
    symptom: "Inserting 5 at the front succeeds forward, but backward traversal from 10 encounters NULL instead of 5.",
    brokenNodes: [
      { id: "new-0", value: 5, address: "0x08", prevId: null, nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" }, // Bug: prev is NULL!
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    fixedNodes: [
      { id: "new-0", value: 5, address: "0x08", prevId: null, nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: "new-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    brokenHead: "new-0",
    fixedHead: "new-0",
    brokenTail: "node-1",
    fixedTail: "node-1",
    codeSnippet:
      "// Buggy front insertion:\n" +
      "new_node->next = head;\n" +
      "// MISSING: head->prev = new_node;\n" +
      "head = new_node;",
    options: [
      {
        id: "fix_link_prev",
        action: "link_prev",
        text: "Add: head->prev = new_node (before moving head)",
        isCorrect: true,
        explanation:
          "Repaired! Setting head->prev = new_node ensures the old head points back to the new node, preserving two-way navigation.",
      },
      {
        id: "fix_tail_prev",
        action: "wrong_tail",
        text: "Set tail->prev = new_node",
        isCorrect: false,
        explanation:
          "Incorrect. Tail is at the end; it has nothing to do with the front node.",
      },
      {
        id: "fix_new_prev",
        action: "wrong_new",
        text: "Set new_node->prev = head",
        isCorrect: false,
        explanation:
          "Incorrect. new_node is the first node, so its prev pointer must be NULL.",
      },
    ],
  },
  {
    id: "debug_dll_missing_next",
    title: "2. Missing Next Pointer Update",
    bugCategory: "Missing Pointer",
    symptom: "Node 15 was inserted between 10 and 20, but forward traversal from 10 still jumps directly to 20.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" }, // Bug: points to 20 instead of 15!
      { id: "new-0", value: 15, address: "0x18", prevId: "node-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "new-0", nextId: null },
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "new-0" },
      { id: "new-0", value: 15, address: "0x18", prevId: "node-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "new-0", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "node-1",
    fixedTail: "node-1",
    codeSnippet:
      "// Buggy middle insertion:\n" +
      "new_node->next = curr;\n" +
      "new_node->prev = curr->prev;\n" +
      "curr->prev = new_node;\n" +
      "// MISSING: new_node->prev->next = new_node;",
    options: [
      {
        id: "fix_link_next",
        action: "link_next",
        text: "Connect predecessor's forward arrow: prev_node->next = new_node",
        isCorrect: true,
        explanation:
          "Repaired! Now forward traversal from Node 10 reaches the new node 15 before moving to 20.",
      },
      {
        id: "fix_head_next",
        action: "wrong_head",
        text: "Set head->next = new_node",
        isCorrect: false,
        explanation:
          "Incorrect if inserting after an arbitrary node deep in the list.",
      },
    ],
  },
  {
    id: "debug_dll_incorrect_head",
    title: "3. Incorrect Head Pointer",
    bugCategory: "Pointer Anchor",
    symptom: "New node 5 was prepended, but `head` still points to 10. Node 5 is unreachable from head.",
    brokenNodes: [
      { id: "new-0", value: 5, address: "0x08", prevId: null, nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: "new-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    fixedNodes: [
      { id: "new-0", value: 5, address: "0x08", prevId: null, nextId: "node-0" },
      { id: "node-0", value: 10, address: "0x10", prevId: "new-0", nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    brokenHead: "node-0", // Bug: head points to 10 instead of 5
    fixedHead: "new-0",
    brokenTail: "node-1",
    fixedTail: "node-1",
    codeSnippet:
      "// Buggy prepend:\n" +
      "new_node->next = head;\n" +
      "head->prev = new_node;\n" +
      "// FORGOT: head = new_node;",
    options: [
      {
        id: "fix_update_head",
        action: "update_head",
        text: "Re-anchor head: head = new_node",
        isCorrect: true,
        explanation:
          "Repaired! Head now points directly to the newly prepended first node.",
      },
      {
        id: "fix_tail",
        action: "wrong_tail",
        text: "Set tail = new_node",
        isCorrect: false,
        explanation:
          "Incorrect. Prepending affects head, not tail.",
      },
    ],
  },
  {
    id: "debug_dll_incorrect_tail",
    title: "4. Incorrect Tail Pointer",
    bugCategory: "Pointer Anchor",
    symptom: "Deleted the last node 30, but `tail` still points to the freed memory of node 30.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "freed-node", // Bug: dangling tail pointer!
    fixedTail: "node-1",
    codeSnippet:
      "// Buggy delete back:\n" +
      "dll_node_t *temp = tail;\n" +
      "tail->prev->next = NULL;\n" +
      "free(temp);\n" +
      "// FORGOT: tail = tail->prev (or tail = new_tail);",
    options: [
      {
        id: "fix_update_tail",
        action: "update_tail",
        text: "Update tail to predecessor before freeing: tail = tail->prev",
        isCorrect: true,
        explanation:
          "Repaired! Tail now points to the new final node (20), eliminating the dangling pointer.",
      },
      {
        id: "fix_null_tail",
        action: "wrong_null",
        text: "Set tail = NULL",
        isCorrect: false,
        explanation:
          "Incorrect unless the list is now empty; here nodes 10 and 20 still remain.",
      },
    ],
  },
  {
    id: "debug_dll_broken_bidirectional",
    title: "5. Broken Bidirectional Connection",
    bugCategory: "Asymmetric Pointer",
    symptom: "Node 10's next is 20, but Node 20's prev points to garbage instead of 10. Traversal crashes backward.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "garbage", nextId: "node-2" }, // Bug: bad prev
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "node-2",
    fixedTail: "node-2",
    codeSnippet:
      "// Asymmetric link bug:\n" +
      "node10->next = node20;\n" +
      "// node20->prev was uninitialized or pointed to invalid memory!",
    options: [
      {
        id: "fix_sync_bidi",
        action: "sync_bidirectional",
        text: "Synchronize bidirectional link: node20->prev = node10",
        isCorrect: true,
        explanation:
          "Repaired! Both forward (10->20) and backward (20->10) pointers are synchronized.",
      },
      {
        id: "fix_set_null",
        action: "wrong_null",
        text: "Set node20->prev = NULL",
        isCorrect: false,
        explanation:
          "Incorrect. Only the head node's prev should be NULL. Setting node20->prev to NULL isolates it from node 10.",
      },
    ],
  },
  {
    id: "debug_dll_orphaned_node",
    title: "6. Orphaned Node Reference",
    bugCategory: "Dangling Reference",
    symptom: "Node 20 was deleted by linking 10->next = 30, but Node 30's prev was left pointing to Node 20.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "orphaned-20", nextId: null }, // Bug: stale prev
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-0", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "node-2",
    fixedTail: "node-2",
    codeSnippet:
      "// Half-deleted node:\n" +
      "node10->next = node30;\n" +
      "free(node20);\n" +
      "// node30->prev was never updated and holds freed address!",
    options: [
      {
        id: "fix_unlink_orphaned",
        action: "unlink_orphaned",
        text: "Update backward link before free: node30->prev = node10",
        isCorrect: true,
        explanation:
          "Repaired! Now both directions bypass the deleted node, preventing use-after-free bugs.",
      },
      {
        id: "fix_reverse",
        action: "wrong_reverse",
        text: "Reverse the list to clear the pointer",
        isCorrect: false,
        explanation:
          "Incorrect. Reversing does not fix an invalid memory reference.",
      },
    ],
  },
  {
    id: "debug_dll_use_after_free",
    title: "7. Use After Free in Deletion Loop",
    bugCategory: "Memory Corruption",
    symptom: "A cleanup function called `free(curr)` before reading `curr->next`, corrupting the heap pointer.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-0", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "node-2",
    fixedTail: "node-2",
    codeSnippet:
      "// Crash: Use-after-free\n" +
      "free(curr);\n" +
      "curr->prev->next = curr->next; // SEGFAULT! curr is already freed",
    options: [
      {
        id: "fix_reorder_free",
        action: "reorder_free",
        text: "Unlink neighbors FIRST, and only call free(curr) as the final step",
        isCorrect: true,
        explanation:
          "Repaired! Always rewire `curr->prev->next` and `curr->next->prev` while `curr` memory is still valid, then call `free(curr)`.",
      },
      {
        id: "fix_malloc_again",
        action: "wrong_alloc",
        text: "Allocate new memory before freeing",
        isCorrect: false,
        explanation:
          "Incorrect. Reordering the statements is the proper bug fix without extra allocations.",
      },
    ],
  },
  {
    id: "debug_dll_missing_null",
    title: "8. Missing NULL Termination",
    bugCategory: "Boundary Termination",
    symptom: "Head's prev pointer points to uninitialized garbage instead of NULL, causing backward loops to run off into random memory.",
    brokenNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: "0xDEADBEEF", nextId: "node-1" }, // Bug: not NULL!
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    fixedNodes: [
      { id: "node-0", value: 10, address: "0x10", prevId: null, nextId: "node-1" },
      { id: "node-1", value: 20, address: "0x20", prevId: "node-0", nextId: "node-2" },
      { id: "node-2", value: 30, address: "0x30", prevId: "node-1", nextId: null },
    ],
    brokenHead: "node-0",
    fixedHead: "node-0",
    brokenTail: "node-2",
    fixedTail: "node-2",
    codeSnippet:
      "// Uninitialized head node:\n" +
      "dll_node_t *node = malloc(sizeof(dll_node_t));\n" +
      "node->value = 10;\n" +
      "node->next = next_node;\n" +
      "// FORGOT: node->prev = NULL;",
    options: [
      {
        id: "fix_terminate_null",
        action: "terminate_null",
        text: "Explicitly set head->prev = NULL (and tail->next = NULL)",
        isCorrect: true,
        explanation:
          "Repaired! In standard linear DLLs, both boundaries must be NULL-terminated so traversal conditions (`curr != NULL`) terminate safely.",
      },
      {
        id: "fix_point_to_tail",
        action: "wrong_circle",
        text: "Point head->prev to tail (make it circular)",
        isCorrect: false,
        explanation:
          "Incorrect for a standard Doubly Linked List; that would transform it into a Circular Doubly Linked List.",
      },
    ],
  },
];

export interface DllQuizQuestion {
  id: string;
  question: string;
  options: {
    id: string;
    text: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export const DLL_QUIZ_QUESTIONS: DllQuizQuestion[] = [
  {
    id: "q1",
    question: "What are the three essential components of a node in a Doubly Linked List?",
    options: [
      { id: "q1_opt_a", text: "Key, value, and left child pointer" },
      { id: "q1_opt_b", text: "Data value, previous pointer (prev), and next pointer (next)" },
      { id: "q1_opt_c", text: "Data value, index position, and head reference" },
      { id: "q1_opt_d", text: "Array pointer, size counter, and capacity integer" },
    ],
    correctOptionId: "q1_opt_b",
    explanation:
      "Each node in a Doubly Linked List encapsulates the data element and two pointer addresses: prev (pointing to the predecessor) and next (pointing to the successor).",
  },
  {
    id: "q2",
    question: "Given a direct pointer to an arbitrary node `curr` in a Doubly Linked List, what is the time complexity to delete it?",
    options: [
      { id: "q2_opt_a", text: "O(n), because we must search from head to find the node before it" },
      { id: "q2_opt_b", text: "O(1), because `curr->prev` gives instant access to the predecessor" },
      { id: "q2_opt_c", text: "O(log n), using binary pointer search" },
      { id: "q2_opt_d", text: "O(n²), because both forward and backward chains must be rebuilt" },
    ],
    correctOptionId: "q2_opt_b",
    explanation:
      "Unlike a Singly Linked List, a DLL node already knows its predecessor via `curr->prev`. We can directly bridge `curr->prev->next = curr->next` in O(1) constant time without searching.",
  },
  {
    id: "q3",
    question: "How does backward traversal begin, and when does it terminate?",
    options: [
      { id: "q3_opt_a", text: "Starts at `tail` and terminates when `curr->prev` reaches NULL" },
      { id: "q3_opt_b", text: "Starts at `head` and terminates when `curr->next` reaches NULL" },
      { id: "q3_opt_c", text: "Starts at index 0 and counts down to -1" },
      { id: "q3_opt_d", text: "Starts at `tail` and loops indefinitely back to head" },
    ],
    correctOptionId: "q3_opt_a",
    explanation:
      "Backward traversal starts at `tail` and follows `curr = curr->prev`. When it moves past the head node, `curr` becomes NULL and the loop terminates.",
  },
  {
    id: "q4",
    question: "What is the core step required to reverse a Doubly Linked List in-place?",
    options: [
      { id: "q4_opt_a", text: "Allocate a second doubly linked list and insert nodes in reverse" },
      { id: "q4_opt_b", text: "Shift all values into an array, reverse the array, and write them back" },
      { id: "q4_opt_c", text: "For each node, swap its `prev` and `next` pointers, then swap `head` and `tail`" },
      { id: "q4_opt_d", text: "Set head = tail and delete all intermediate nodes" },
    ],
    correctOptionId: "q4_opt_c",
    explanation:
      "Inverting a DLL requires swapping the `prev` and `next` pointer fields in every node, and exchanging the `head` and `tail` pointers. Time is O(n), auxiliary space is O(1).",
  },
  {
    id: "q5",
    question: "On a 64-bit architecture, what is the memory overhead of pointers in a Doubly Linked List compared to a Singly Linked List?",
    options: [
      { id: "q5_opt_a", text: "Same memory; prev pointers share storage with next pointers" },
      { id: "q5_opt_b", text: "DLL uses 4 bytes less memory because it does not need a tail" },
      { id: "q5_opt_c", text: "DLL stores two 8-byte pointers (16 bytes) per node vs one 8-byte pointer (8 bytes) in SLL" },
      { id: "q5_opt_d", text: "DLL requires 64 bytes extra per node for garbage collection" },
    ],
    correctOptionId: "q5_opt_c",
    explanation:
      "Each node in a DLL stores both prev (8 bytes) and next (8 bytes) = 16 bytes in pointers, compared to SLL's single 8-byte next pointer.",
  },
  {
    id: "q6",
    question: "What are the values of `head->prev` and `tail->next` in a valid non-empty linear Doubly Linked List?",
    options: [
      { id: "q6_opt_a", text: "Both are NULL" },
      { id: "q6_opt_b", text: "`head->prev` points to tail, and `tail->next` points to head" },
      { id: "q6_opt_c", text: "`head->prev` points to head, and `tail->next` points to tail" },
      { id: "q6_opt_d", text: "They are undefined uninitialized memory addresses" },
    ],
    correctOptionId: "q6_opt_a",
    explanation:
      "In a linear Doubly Linked List, the first element has no predecessor (`head->prev == NULL`) and the last element has no successor (`tail->next == NULL`).",
  },
];

export interface DllTutorPrompt {
  id: string;
  category: "Basics" | "Bidirectional Pointers" | "Operations & Edge Cases" | "Performance & Applications";
  prompt: string;
  shortAnswer: string;
  detailedExplanation: string;
  codeExample?: string;
  analogy?: string;
}

export const DLL_TUTOR_PROMPTS: DllTutorPrompt[] = [
  {
    id: "tutor-what-is-dll",
    category: "Basics",
    prompt: "Why would I use a Doubly Linked List instead of a Singly Linked List?",
    shortAnswer:
      "Use a DLL when you need two-way traversal or frequent O(1) deletions/insertions given a direct node pointer.",
    detailedExplanation:
      "In a Singly Linked List, you can only move forward. If you need to delete a node, you must scan from the head to find the node before it (O(n)). In a Doubly Linked List, every node knows its predecessor (`node->prev`), allowing immediate O(1) deletion and natural backward navigation.",
    analogy:
      "A Singly Linked List is a one-way subway track. A Doubly Linked List is a dual-track railway with trains running in both directions.",
  },
  {
    id: "tutor-pointer-ordering",
    category: "Bidirectional Pointers",
    prompt: "Why does the order of pointer assignments matter so much during insertion?",
    shortAnswer:
      "Updating existing list pointers before linking the new node breaks the chain and loses elements in memory.",
    detailedExplanation:
      "When inserting a new node, always connect the new node's pointers first (`new_node->next` and `new_node->prev`). If you overwrite `curr->prev->next` or `head` too early, you sever the link to the existing nodes, creating unreachable orphaned memory.",
    codeExample:
      "// Correct order:\n" +
      "new_node->next = curr;\n" +
      "new_node->prev = curr->prev;\n" +
      "if (curr->prev) curr->prev->next = new_node;\n" +
      "curr->prev = new_node;",
  },
  {
    id: "tutor-empty-list",
    category: "Operations & Edge Cases",
    prompt: "What happens when inserting into or deleting from an empty list?",
    shortAnswer:
      "Inserting into an empty list sets both head and tail to the new node; deleting from an empty list is an illegal operation.",
    detailedExplanation:
      "When the list is empty (`head == NULL`), inserting the first node requires setting both `head = new_node` and `tail = new_node`, with `new_node->prev = NULL` and `new_node->next = NULL`. Attempting to delete from an empty list must return an error guard rather than dereferencing NULL.",
  },
  {
    id: "tutor-reversing-dll",
    category: "Operations & Edge Cases",
    prompt: "Why is reversing a Doubly Linked List easier than a Singly Linked List?",
    shortAnswer:
      "Because each node already has both pointer slots; reversing simply swaps `prev` and `next` for every node.",
    detailedExplanation:
      "In an SLL, reversal requires juggling three pointers (`prev`, `curr`, `next`) to reverse the unidirectional arrows. In a DLL, you simply iterate through all nodes and execute `temp = curr->prev; curr->prev = curr->next; curr->next = temp;`. Finally, swap `head` and `tail`.",
  },
  {
    id: "tutor-memory-tradeoff",
    category: "Performance & Applications",
    prompt: "How much extra memory does a Doubly Linked List consume?",
    shortAnswer:
      "A DLL uses 8 additional bytes per node on 64-bit systems (plus possible padding) for the `prev` pointer.",
    detailedExplanation:
      "For a list of 1,000,000 integers: an array uses 4 MB. An SLL uses 16 MB (4 bytes int + 4 padding + 8 bytes next). A DLL uses 24 MB (4 bytes int + 4 padding + 8 bytes prev + 8 bytes next). You pay a 50% pointer memory premium for bidirectional navigation.",
  },
  {
    id: "tutor-real-world",
    category: "Performance & Applications",
    prompt: "Where are Doubly Linked Lists used in real-world systems?",
    shortAnswer:
      "Web browser navigation, text editor undo/redo history, music playlists, and LRU caches.",
    detailedExplanation:
      "1. Web browsers: Forward and Back buttons navigate a DLL of page URLs.\n2. Text editors: Undo and Redo operations step back and forward through document state snapshots.\n3. LRU Cache: Combining a hash map with a DLL allows O(1) eviction of the least recently used element and O(1) promotion of accessed elements.",
  },
];

export interface DllTutorAdapter {
  mode: "curated_offline" | "gemini_api";
  isLiveConnected: boolean;
  listPrompts: () => DllTutorPrompt[];
  getPromptById: (id: string) => DllTutorPrompt | undefined;
}

export const offlineDllTutorAdapter: DllTutorAdapter = {
  mode: "curated_offline",
  isLiveConnected: false,
  listPrompts: () => DLL_TUTOR_PROMPTS,
  getPromptById: (id: string) => DLL_TUTOR_PROMPTS.find((p) => p.id === id),
};
