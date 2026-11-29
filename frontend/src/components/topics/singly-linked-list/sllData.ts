import { SllOperationType } from "../../../lib/api";

export interface SllConceptLesson {
  id: string;
  number: string;
  title: string;
  summary: string;
  analogyTitle: string;
  analogyText: string;
  keyPoints: string[];
  cLines: { code: string; meaning: string }[];
  optionalNote: string;
}

export interface SllAnimationPreset {
  id: string;
  title: string;
  operation: SllOperationType;
  initialList: number[];
  value: number;
  position: number;
  summary: string;
}

export interface SllPredictionChallenge {
  id: string;
  title: string;
  prompt: string;
  codeHint: string;
  beforeHead: string;
  beforeNodes: { label: string; nextLabel: string }[];
  afterHead: string;
  afterNodes: { label: string; nextLabel: string; highlight?: boolean }[];
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface SllDebugChallenge {
  id: string;
  bugType: string;
  title: string;
  symptom: string;
  brokenHead: string;
  brokenNodes: { label: string; nextLabel: string; isFaulty?: boolean }[];
  brokenNote: string;
  fixedHead: string;
  fixedNodes: { label: string; nextLabel: string }[];
  fixedNote: string;
  brokenCode: string;
  fixedCode: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface SllQuizQuestion {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface SllTutorPrompt {
  id: string;
  category: "Basics" | "Pointers" | "Operations" | "Performance";
  question: string;
  shortAnswer: string;
  deepExplanation: string;
  ruleToRemember: string;
}

export const SLL_CONCEPT_LESSONS: SllConceptLesson[] = [
  {
    id: "what-is-sll",
    number: "01",
    title: "What Is a Linked List?",
    summary:
      "A Singly Linked List stores items in separate nodes connected one after another by arrows (pointers), instead of squeezing them side-by-side into one fixed block.",
    analogyTitle: "Scavenger Hunt Clues",
    analogyText:
      "Each clue card holds one piece of data and tells you where to find the next card. You don't need all cards to sit next to each other on a table.",
    keyPoints: [
      "Elements are stored in separate nodes scattered in memory.",
      "Each node points forward to the next node in line.",
      "The list grows or shrinks node by node whenever you add or remove items.",
    ],
    cLines: [
      { code: "struct Node {", meaning: "Defines the blueprint for one box in the chain." },
      { code: "  int data;", meaning: "Stores the number held by this node." },
      { code: "  struct Node *next;", meaning: "Stores the arrow pointing to the next node." },
      { code: "};", meaning: "Ends the node blueprint." },
    ],
    optionalNote:
      "Because links only go forward (node->next), you always walk from the front toward the end—never directly backward.",
  },
  {
    id: "node-structure",
    number: "02",
    title: "Node Structure: Data & Next Pointer",
    summary:
      "Every node has two compartments: a data field holding your value, and a next pointer holding the address of the following node (or NULL).",
    analogyTitle: "Train Car With One Coupling Hook",
    analogyText:
      "The cargo compartment holds your value (data), and the front/back coupling hook (next) latches onto the next train car.",
    keyPoints: [
      "data holds the actual value (like 10, 25, or 42).",
      "next holds the location of the next node—or NULL if there is no next node.",
      "Changing a node's next pointer rewires the chain without moving nodes in memory.",
    ],
    cLines: [
      { code: "node->data = 25;", meaning: "Stores 25 inside this node's data field." },
      { code: "node->next = second;", meaning: "Points this node's arrow at the second node." },
    ],
    optionalNote:
      "Each node carries extra memory for its next pointer (8 bytes on 64-bit systems) in addition to its data.",
  },
  {
    id: "head-and-null",
    number: "03",
    title: "The head Pointer & NULL End",
    summary:
      "head is the single starting pointer into the list. The final node's next pointer is set to NULL so every loop knows where the chain stops.",
    analogyTitle: "Starting Bookmark & Stop Sign",
    analogyText:
      "Without head, you wouldn't know which node is first. Without NULL at the end, you wouldn't know when to stop walking.",
    keyPoints: [
      "When the list is empty, head points directly to NULL.",
      "Every traversal starts at head and follows node->next step by step.",
      "The last node always has next = NULL.",
    ],
    cLines: [
      { code: "struct Node *head = NULL;", meaning: "Starts an empty list pointing nowhere." },
      { code: "while (curr != NULL) {", meaning: "Keeps walking until the NULL end is reached." },
      { code: "  curr = curr->next;", meaning: "Moves curr one arrow forward." },
      { code: "}", meaning: "Stops cleanly when curr becomes NULL." },
    ],
    optionalNote:
      "Losing head (for example, overwriting head before connecting a new node) orphans the rest of the list in memory.",
  },
  {
    id: "list-vs-array",
    number: "04",
    title: "Linked List vs Array",
    summary:
      "Arrays pack values side-by-side for instant index lookup, while linked lists connect separate nodes so front insertions and deletions don't shift every item.",
    analogyTitle: "Row of Lockers vs Connected Chain",
    analogyText:
      "In a row of lockers, inserting someone at locker #0 forces everyone to shift down. In a linked chain, you just point a new node at the old first node.",
    keyPoints: [
      "Inserting or deleting at the front of a linked list takes O(1) — just update 1 or 2 pointers.",
      "Finding position i or searching for a value takes O(n) — you must walk from head.",
      "Arrays give O(1) index access arr[i], but shifting items at the front costs O(n).",
    ],
    cLines: [
      { code: "// Array: contiguous [10][20][30]", meaning: "Instant arr[2] access, fixed/shifting resize." },
      { code: "// List:  [10|•] -> [20|•] -> [30|NULL]", meaning: "Walk from head; O(1) insert/delete at front." },
    ],
    optionalNote:
      "Arrays are more cache-friendly for sequential scans; linked lists excel when frequent front insertions/deletions or dynamic node splicing are needed.",
  },
  {
    id: "dynamic-nodes",
    number: "05",
    title: "Dynamic Memory for Nodes",
    summary:
      "Each linked-list node is created on the Heap using malloc() when needed, and released with free() when deleted.",
    analogyTitle: "Renting & Returning Boxes One by One",
    analogyText:
      "Instead of guessing a maximum size upfront, you rent one box per item as it arrives and hand it back as soon as it is removed.",
    keyPoints: [
      "Create a node with malloc(sizeof(struct Node)) and check != NULL.",
      "Initialize node->data and node->next = NULL right away.",
      "Always free(removedNode) after unlinking a deleted node so memory doesn't leak.",
    ],
    cLines: [
      { code: "struct Node *n = malloc(sizeof(struct Node));", meaning: "Allocates space for one node on the Heap." },
      { code: "n->data = val; n->next = NULL;", meaning: "Sets the value and marks next as NULL." },
      { code: "free(oldNode);", meaning: "Releases deleted node memory back to the Heap." },
    ],
    optionalNote:
      "If you call free(curr) before reading curr->next, you lose the next pointer (Use-After-Free). Always save next or update links before freeing.",
  },
  {
    id: "pros-and-cons",
    number: "06",
    title: "Advantages & Disadvantages",
    summary:
      "Linked lists shine when sizes change unpredictably and front edits are frequent, but trade away instant index jumps and spend extra bytes on pointers.",
    analogyTitle: "Flexibility vs Direct Access",
    analogyText:
      "A train lets you snap new cars onto the front effortlessly, whereas numbered seats let you jump straight to seat #42.",
    keyPoints: [
      "Advantage: Dynamic size without reallocating and copying an entire array.",
      "Advantage: O(1) insertion and deletion at head.",
      "Disadvantage: No O(1) random access (must walk from head in O(n)).",
      "Disadvantage: Extra memory per node for the next pointer.",
    ],
    cLines: [
      { code: "newNode->next = head;", meaning: "Front insertion needs only 2 pointer steps (O(1))." },
      { code: "head = newNode;", meaning: "No shifting of existing elements required." },
    ],
    optionalNote:
      "Space complexity for storing n items is O(n), with a constant pointer overhead per node.",
  },
  {
    id: "applications",
    number: "07",
    title: "Real-World Applications",
    summary:
      "Singly linked lists power dynamic queues, stacks, undo histories, music playlists, and hash-table collision chains.",
    analogyTitle: "Up-Next Playlist Queue",
    analogyText:
      "Each song points to the next song to play. Adding or skipping the next track only updates one arrow.",
    keyPoints: [
      "Implementing Stacks (push/pop at head in O(1)) and Queues.",
      "Adjacency lists in Graph representations.",
      "Separate chaining buckets inside Hash Tables.",
      "Music playlists and undo chains where items are inserted/removed dynamically.",
    ],
    cLines: [
      { code: "// Push onto Stack via SLL: insert at head", meaning: "Top of stack = head (O(1) push & pop)." },
    ],
    optionalNote:
      "Operating system free-lists and memory allocators themselves often link free blocks together using linked-list pointers.",
  },
];

export const SLL_ANIMATION_PRESETS: SllAnimationPreset[] = [
  {
    id: "anim-create",
    title: "01 Create Empty List",
    operation: SllOperationType.CREATE,
    initialList: [10, 20],
    value: 0,
    position: 0,
    summary: "Initializes an empty list where head points directly to NULL.",
  },
  {
    id: "anim-alloc-first",
    title: "02 Create First Node",
    operation: SllOperationType.INSERT_FRONT,
    initialList: [],
    value: 10,
    position: 0,
    summary: "Allocates a node (10) and sets head to point to it.",
  },
  {
    id: "anim-connect",
    title: "03 Connect Nodes",
    operation: SllOperationType.INSERT_BACK,
    initialList: [10],
    value: 20,
    position: 0,
    summary: "Allocates node (20) and links 10->next to 20.",
  },
  {
    id: "anim-traverse",
    title: "04 Traverse List",
    operation: SllOperationType.TRAVERSE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    summary: "Follows next pointers from head (10) through 20 and 30 until NULL.",
  },
  {
    id: "anim-insert-front",
    title: "05 Insert at Beginning",
    operation: SllOperationType.INSERT_FRONT,
    initialList: [10, 20, 30],
    value: 5,
    position: 0,
    summary: "Links 5->next to old head (10), then moves head to 5.",
  },
  {
    id: "anim-insert-end",
    title: "06 Insert at End",
    operation: SllOperationType.INSERT_BACK,
    initialList: [10, 20, 30],
    value: 40,
    position: 0,
    summary: "Walks to tail (30) and connects 30->next to new node (40).",
  },
  {
    id: "anim-insert-pos",
    title: "07 Insert at Position",
    operation: SllOperationType.INSERT_AT,
    initialList: [10, 20, 40],
    value: 30,
    position: 2,
    summary: "Walks to position 1 (20), wires 30->next to 40, then 20->next to 30.",
  },
  {
    id: "anim-delete-front",
    title: "08 Delete Beginning",
    operation: SllOperationType.DELETE_FRONT,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    summary: "Moves head to 20, then frees old head (10).",
  },
  {
    id: "anim-delete-end",
    title: "09 Delete End",
    operation: SllOperationType.DELETE_BACK,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    summary: "Walks to second-last node (20), sets 20->next = NULL, and frees 30.",
  },
  {
    id: "anim-delete-pos",
    title: "10 Delete at Position",
    operation: SllOperationType.DELETE_AT,
    initialList: [10, 20, 30],
    value: 0,
    position: 1,
    summary: "Links 10->next directly to 30, bypassing and freeing 20.",
  },
  {
    id: "anim-search",
    title: "11 Search Element",
    operation: SllOperationType.SEARCH,
    initialList: [10, 20, 30],
    value: 20,
    position: 0,
    summary: "Compares each node starting at head until 20 is found.",
  },
  {
    id: "anim-reverse",
    title: "12 Reverse List",
    operation: SllOperationType.REVERSE_ITERATIVE,
    initialList: [10, 20, 30],
    value: 0,
    position: 0,
    summary: "Flips each node's next pointer backward using prev, curr, and next, then updates head to 30.",
  },
];

export const SLL_PREDICTION_CHALLENGES: SllPredictionChallenge[] = [
  {
    id: "pred-sll-head-insert",
    title: "Head Pointer After Front Insertion",
    prompt: "You insert a new node with value 5 at the beginning of [10, 20, 30]. Which node will head point to afterward?",
    codeHint: "insertFront(5) on [10 → 20 → 30 → NULL]",
    beforeHead: "10",
    beforeNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    afterHead: "5",
    afterNodes: [
      { label: "5", nextLabel: "10", highlight: true },
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    options: [
      {
        id: "opt-5",
        label: "head points to 5, and 5->next points to 10",
        isCorrect: true,
        feedback: "Correct! The new node 5 becomes the first node, pointing forward to the old head (10).",
      },
      {
        id: "opt-10",
        label: "head stays on 10, and 10->next points to 5",
        isCorrect: false,
        feedback: "Not quite. Front insertion places the new node before 10, so head must update to 5.",
      },
      {
        id: "opt-null",
        label: "head points to 5, and 5->next is NULL",
        isCorrect: false,
        feedback: "Not quite. If 5->next stayed NULL, nodes [10, 20, 30] would be lost!",
      },
    ],
  },
  {
    id: "pred-sll-first-pointer",
    title: "Which Pointer Must Change First During Insertion?",
    prompt: "When inserting new_node (5) in front of head (10), which pointer assignment MUST run first so you don't lose [10 → 20 → 30]?",
    codeHint: "new_node (5) is ready; head points to 10",
    beforeHead: "10",
    beforeNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    afterHead: "5",
    afterNodes: [
      { label: "5", nextLabel: "10", highlight: true },
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    options: [
      {
        id: "opt-head-first",
        label: "head = new_node first",
        isCorrect: false,
        feedback: "Careful! If you move head to new_node first, you overwrite your only reference to node 10 and lose the list.",
      },
      {
        id: "opt-next-first",
        label: "new_node->next = head first",
        isCorrect: true,
        feedback: "Correct! Connecting new_node->next to head keeps the existing list safely attached before moving head = new_node.",
      },
      {
        id: "opt-tail-null",
        label: "tail->next = new_node first",
        isCorrect: false,
        feedback: "Not quite. Front insertion doesn't attach to the tail—that would connect at the end (or create a cycle!).",
      },
    ],
  },
  {
    id: "pred-sll-delete-mid",
    title: "Which Node Becomes Disconnected During Deletion?",
    prompt: "On [10 → 20 → 30 → NULL], you run deleteAt(position = 1) (0-indexed). Which node is bypassed and freed?",
    codeHint: "curr (10)->next = curr->next->next",
    beforeHead: "10",
    beforeNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    afterHead: "10",
    afterNodes: [
      { label: "10", nextLabel: "30", highlight: true },
      { label: "30", nextLabel: "NULL" },
    ],
    options: [
      {
        id: "opt-10",
        label: "Node 10 is disconnected; head moves to 20",
        isCorrect: false,
        feedback: "Not quite. Position 0 is 10; position 1 is 20.",
      },
      {
        id: "opt-20",
        label: "Node 20 is disconnected; 10->next now points directly to 30",
        isCorrect: true,
        feedback: "Correct! Linking 10->next to 30 bypasses node 20 at index 1 so 20 can be safely freed.",
      },
      {
        id: "opt-30",
        label: "Node 30 is disconnected; 20->next becomes NULL",
        isCorrect: false,
        feedback: "Not quite. Node 30 is at position 2, not position 1.",
      },
    ],
  },
  {
    id: "pred-sll-reverse",
    title: "Result After Reversing a List",
    prompt: "After reversing [10 → 20 → 30 → NULL], what does head point to, and what does node 10's next point to?",
    codeHint: "reverse([10 → 20 → 30 → NULL])",
    beforeHead: "10",
    beforeNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    afterHead: "30",
    afterNodes: [
      { label: "30", nextLabel: "20", highlight: true },
      { label: "20", nextLabel: "10" },
      { label: "10", nextLabel: "NULL", highlight: true },
    ],
    options: [
      {
        id: "opt-30-null",
        label: "head points to 30, and 10->next is NULL",
        isCorrect: true,
        feedback: "Correct! Every arrow flips direction: head moves to 30, and the original head (10) becomes the new tail ending at NULL.",
      },
      {
        id: "opt-10-30",
        label: "head stays on 10, and 30->next points to 10",
        isCorrect: false,
        feedback: "Not quite. Pointing 30->next to 10 without reversing links creates an infinite circle instead of reversing.",
      },
      {
        id: "opt-20",
        label: "head points to 20, and 10->next points to 30",
        isCorrect: false,
        feedback: "Not quite. Reversing flips the full order to [30 → 20 → 10 → NULL].",
      },
    ],
  },
  {
    id: "pred-sll-search-absent",
    title: "Searching for a Value Not in the List",
    prompt: "You search for value 99 in [10 → 20 → 30 → NULL]. How does the search stop?",
    codeHint: "search(99) starting from head (10)",
    beforeHead: "10",
    beforeNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    afterHead: "10",
    afterNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    options: [
      {
        id: "opt-loop-forever",
        label: "It loops forever because 99 is missing",
        isCorrect: false,
        feedback: "Not quite! Because the last node ends with next = NULL, the loop stops cleanly.",
      },
      {
        id: "opt-reaches-null",
        label: "It visits 10, 20, and 30, reaches NULL, and reports 'not found'",
        isCorrect: true,
        feedback: "Correct! Search walks through every node from head until curr becomes NULL, confirming 99 is absent.",
      },
      {
        id: "opt-appends-99",
        label: "It adds 99 to the end of the list",
        isCorrect: false,
        feedback: "Not quite. Search only inspects nodes and never modifies the list.",
      },
    ],
  },
];

export const SLL_DEBUG_CHALLENGES: SllDebugChallenge[] = [
  {
    id: "dbg-sll-wrong-head",
    bugType: "Incorrect Head Pointer",
    title: "Head Still Points to Old First Node",
    symptom: "New node 5 was linked before 10 (5->next = 10), but head was forgotten and still points to 10, hiding 5!",
    brokenHead: "10 (Skipped 5!)",
    brokenNodes: [
      { label: "5", nextLabel: "10", isFaulty: true },
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "NULL" },
    ],
    brokenNote: "Node 5 exists and points to 10, but head still starts at 10!",
    fixedHead: "5",
    fixedNodes: [
      { label: "5", nextLabel: "10" },
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "NULL" },
    ],
    fixedNote: "head now points to 5, so traversal visits [5 → 10 → 20 → NULL].",
    brokenCode: "newNode->next = head;\n// Missing: head = newNode;",
    fixedCode: "newNode->next = head;\nhead = newNode;",
    options: [
      {
        id: "fix-update-head",
        label: "Update head = newNode after linking newNode->next = head",
        isCorrect: true,
        explanation: "Correct! Moving head to newNode makes 5 the official entry point of the list.",
      },
      {
        id: "fix-set-next-null",
        label: "Set newNode->next = NULL",
        isCorrect: false,
        explanation: "Not quite. Setting newNode->next = NULL would disconnect 5 from 10 completely.",
      },
    ],
  },
  {
    id: "dbg-sll-broken-next",
    bugType: "Broken Next Pointer",
    title: "Severed Link Leaves Node 30 Unreachable",
    symptom: "Node 20's next pointer was accidentally set to NULL instead of pointing to node 30.",
    brokenHead: "10",
    brokenNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "NULL (!)", isFaulty: true },
      { label: "30", nextLabel: "NULL", isFaulty: true },
    ],
    brokenNote: "Traversal stops at 20 because 20->next is NULL; 30 is unreachable.",
    fixedHead: "10",
    fixedNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    fixedNote: "20->next points to 30 again, restoring the full chain.",
    brokenCode: "node20->next = NULL; // Severs node30!",
    fixedCode: "node20->next = node30;",
    options: [
      {
        id: "fix-relink-20-30",
        label: "Connect node20->next = node30",
        isCorrect: true,
        explanation: "Correct! Pointing node20->next to node30 reconnects the severed tail of the list.",
      },
      {
        id: "fix-head-30",
        label: "Move head = node30",
        isCorrect: false,
        explanation: "Not quite. Moving head to 30 would abandon nodes 10 and 20.",
      },
    ],
  },
  {
    id: "dbg-sll-wrong-pos",
    bugType: "Wrong Insertion Position",
    title: "Off-by-One Loop Inserts at Position 3 Instead of 2",
    symptom: "To insert 25 at position 2 (between 20 and 40), the loop walked one step too far (i < position instead of i < position - 1).",
    brokenHead: "10",
    brokenNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "40" },
      { label: "40", nextLabel: "25 (!)", isFaulty: true },
      { label: "25", nextLabel: "NULL", isFaulty: true },
    ],
    brokenNote: "25 landed after 40 (index 3) instead of between 20 and 40 (index 2).",
    fixedHead: "10",
    fixedNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "25" },
      { label: "25", nextLabel: "40" },
      { label: "40", nextLabel: "NULL" },
    ],
    fixedNote: "Stopping curr at index position - 1 (node 20) places 25 cleanly at index 2.",
    brokenCode: "for (int i = 0; i < pos; i++) curr = curr->next; // Too far!",
    fixedCode: "for (int i = 0; i < pos - 1; i++) curr = curr->next;",
    options: [
      {
        id: "fix-pos-minus-1",
        label: "Stop the loop at i < pos - 1 so curr lands on the node right before position 2",
        isCorrect: true,
        explanation: "Correct! In a singly linked list, you need the predecessor at index (pos - 1) so you can splice the new node right after it.",
      },
      {
        id: "fix-pos-plus-1",
        label: "Walk further to i <= pos",
        isCorrect: false,
        explanation: "Not quite. Walking further moves even farther past the target insertion spot.",
      },
    ],
  },
  {
    id: "dbg-sll-wrong-delete",
    bugType: "Incorrect Deletion Logic",
    title: "Deletion Skipped Node 30 Too (Orphaned Tail)",
    symptom: "Deleting node 20 at index 1 accidentally set 10->next = NULL instead of 10->next = target->next (30).",
    brokenHead: "10",
    brokenNodes: [
      { label: "10", nextLabel: "NULL (!)", isFaulty: true },
      { label: "20", nextLabel: "30", isFaulty: true },
      { label: "30", nextLabel: "NULL", isFaulty: true },
    ],
    brokenNote: "10->next became NULL, dropping node 30 along with 20!",
    fixedHead: "10",
    fixedNodes: [
      { label: "10", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    fixedNote: "10->next = target->next skips 20 and preserves 30.",
    brokenCode: "curr->next = NULL; // Drops everything after 20!",
    fixedCode: "curr->next = target->next;\nfree(target);",
    options: [
      {
        id: "fix-bypass-target",
        label: "Set curr->next = target->next before calling free(target)",
        isCorrect: true,
        explanation: "Correct! Linking curr->next to target->next preserves node 30 and safely bypasses 20.",
      },
      {
        id: "fix-free-curr",
        label: "Call free(curr) instead of free(target)",
        isCorrect: false,
        explanation: "Not quite. curr is node 10, which should stay in the list.",
      },
    ],
  },
  {
    id: "dbg-sll-lost-node",
    bugType: "Lost / Unreachable Node",
    title: "Overwrote head Before Linking new_node->next",
    symptom: "head = newNode ran before newNode->next = head, making newNode point to itself or NULL and stranding [10 → 20].",
    brokenHead: "5",
    brokenNodes: [
      { label: "5", nextLabel: "NULL (!)", isFaulty: true },
      { label: "10 (Lost!)", nextLabel: "20", isFaulty: true },
      { label: "20 (Lost!)", nextLabel: "NULL", isFaulty: true },
    ],
    brokenNote: "[10 → 20] is still in memory, but head points to 5 → NULL and can never reach 10!",
    fixedHead: "5",
    fixedNodes: [
      { label: "5", nextLabel: "10" },
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "NULL" },
    ],
    fixedNote: "Wiring newNode->next = head first keeps [10 → 20] reachable.",
    brokenCode: "head = newNode;\nnewNode->next = head; // Too late!",
    fixedCode: "newNode->next = head;\nhead = newNode;",
    options: [
      {
        id: "fix-link-before-head",
        label: "Swap the order: run newNode->next = head first, then head = newNode",
        isCorrect: true,
        explanation: "Correct! Saving the old head into newNode->next first prevents stranding the existing chain.",
      },
      {
        id: "fix-delete-new",
        label: "Leave head unchanged and omit newNode->next",
        isCorrect: false,
        explanation: "Not quite. That wouldn't insert 5 into the list at all.",
      },
    ],
  },
  {
    id: "dbg-sll-missing-null",
    bugType: "Missing NULL Termination",
    title: "Tail Node Points Back Instead of NULL (Infinite Loop)",
    symptom: "After deleting the old tail or appending 30, 30->next was never set to NULL (it loops back to 10!).",
    brokenHead: "10",
    brokenNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "10 (Loop!)", isFaulty: true },
    ],
    brokenNote: "while (curr != NULL) never stops because 30->next doesn't end at NULL!",
    fixedHead: "10",
    fixedNodes: [
      { label: "10", nextLabel: "20" },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    fixedNote: "Setting 30->next = NULL gives traversal a clear stop condition.",
    brokenCode: "tail->next = head; // Never reaches NULL!",
    fixedCode: "tail->next = NULL;",
    options: [
      {
        id: "fix-tail-null",
        label: "Set the last node's next pointer to NULL (tail->next = NULL)",
        isCorrect: true,
        explanation: "Correct! A Singly Linked List must end with next = NULL so traversals and searches terminate cleanly.",
      },
      {
        id: "fix-head-null",
        label: "Set head = NULL",
        isCorrect: false,
        explanation: "Not quite. Setting head = NULL empties the whole list instead of fixing the tail.",
      },
    ],
  },
  {
    id: "dbg-sll-unfreed",
    bugType: "Memory Not Released",
    title: "Deleted First Node Without Calling free()",
    symptom: "head moved from 10 to 20, so the list reads [20 → 30], yet node 10 was never freed and leaks memory.",
    brokenHead: "20",
    brokenNodes: [
      { label: "10 (Leaked!)", nextLabel: "20", isFaulty: true },
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    brokenNote: "Node 10 is no longer in the list, yet it still occupies Heap memory because free() wasn't called.",
    fixedHead: "20",
    fixedNodes: [
      { label: "20", nextLabel: "30" },
      { label: "30", nextLabel: "NULL" },
    ],
    fixedNote: "Saved temp = head, moved head = head->next, and released temp with free(temp).",
    brokenCode: "head = head->next; // Old head 10 leaked!",
    fixedCode: "struct Node *temp = head;\nhead = head->next;\nfree(temp);",
    options: [
      {
        id: "fix-save-and-free",
        label: "Save temp = head, move head = head->next, then call free(temp)",
        isCorrect: true,
        explanation: "Correct! Saving a temporary pointer lets you advance head and still release the old node with free().",
      },
      {
        id: "fix-free-before-move",
        label: "Call free(head) first, then read head = head->next",
        isCorrect: false,
        explanation: "Careful! Reading head->next after free(head) is a Use-After-Free bug.",
      },
    ],
  },
];

export const SLL_QUIZ_QUESTIONS: SllQuizQuestion[] = [
  {
    id: "sq1",
    question: "What two pieces of information does each node in a Singly Linked List store?",
    options: [
      { id: "a", text: "Only an index and a value" },
      { id: "b", text: "A data value and a next pointer to the following node (or NULL)" },
      { id: "c", text: "Both previous and next pointers" },
      { id: "d", text: "The total length of the list" },
    ],
    correctOptionId: "b",
    explanation: "Each Singly Linked List node stores a data payload and one forward pointer (`next`).",
  },
  {
    id: "sq2",
    question: "What does `head == NULL` tell you about a Singly Linked List?",
    options: [
      { id: "a", text: "The list has 1 node with value 0" },
      { id: "b", text: "The list is currently empty" },
      { id: "c", text: "The list has a cycle" },
      { id: "d", text: "All nodes are stored in an array" },
    ],
    correctOptionId: "b",
    explanation: "When head points to NULL, there are 0 nodes in the list.",
  },
  {
    id: "sq3",
    question: "Why is inserting a new node at the beginning (`head`) O(1) time in a Singly Linked List?",
    options: [
      { id: "a", text: "You only wire new_node->next = head and update head = new_node, without shifting other elements" },
      { id: "b", text: "Because linked lists use binary search" },
      { id: "c", text: "Because the compiler pre-allocates infinite nodes" },
      { id: "d", text: "Because deleting from the end is also O(1)" },
    ],
    correctOptionId: "a",
    explanation: "Prepending only touches the new node and head—regardless of whether the list has 3 nodes or 10,000 nodes.",
  },
  {
    id: "sq4",
    question: "What is the time complexity to search for a value or delete the last node (without a tail pointer)?",
    options: [
      { id: "a", text: "O(1)" },
      { id: "b", text: "O(log n)" },
      { id: "c", text: "O(n)" },
      { id: "d", text: "O(n²)" },
    ],
    correctOptionId: "c",
    explanation: "Without a tail pointer or direct index lookup, you must walk forward node-by-node from head in O(n) time.",
  },
  {
    id: "sq5",
    question: "When deleting the first node, why must you save `temp = head` before writing `head = head->next`?",
    options: [
      { id: "a", text: "So you still have the address to call free(temp) after advancing head" },
      { id: "b", text: "Because head cannot point to NULL" },
      { id: "c", text: "To reverse the list" },
      { id: "d", text: "To double the size of the node" },
    ],
    correctOptionId: "a",
    explanation: "Once head moves to head->next, temp holds the old first node's address so you can release it with free(temp).",
  },
  {
    id: "sq6",
    question: "During iterative reversal (`prev`, `curr`, `next`), why do we save `next = curr->next` before changing `curr->next = prev`?",
    options: [
      { id: "a", text: "Because flipping curr->next to prev would otherwise lose the rest of the forward chain" },
      { id: "b", text: "To delete the middle node" },
      { id: "c", text: "To sort the numbers in ascending order" },
      { id: "d", text: "To convert the list into an array" },
    ],
    correctOptionId: "a",
    explanation: "Saving next first lets you safely point curr->next backward to prev and still step forward to next.",
  },
];

export const SLL_TUTOR_PROMPTS: SllTutorPrompt[] = [
  {
    id: "sll-tutor-order",
    category: "Pointers",
    question: "Why do we set new_node->next = head BEFORE head = new_node?",
    shortAnswer: "Because moving head first erases your only reference to the existing list.",
    deepExplanation:
      "head is your only bookmark to the first node. If you execute head = new_node first, nothing points to the old first node anymore—so the entire existing list becomes unreachable! Wiring new_node->next = head first attaches the chain safely before moving head.",
    ruleToRemember: "Attach the new node to the chain first, then move head.",
  },
  {
    id: "sll-tutor-null",
    category: "Basics",
    question: "Why does the last node always have next = NULL?",
    shortAnswer: "NULL marks the exact end of the chain so loops and searches know when to stop.",
    deepExplanation:
      "Unlike an array, a linked list does not sit inside one fixed block with a known end address. Every traversal uses while (curr != NULL). Without NULL on the final node, curr would keep following garbage or loop forever.",
    ruleToRemember: "Always terminate the tail node with next = NULL.",
  },
  {
    id: "sll-tutor-array",
    category: "Performance",
    question: "When should I choose a Singly Linked List instead of an Array?",
    shortAnswer: "Choose a linked list when size changes dynamically and front insertions/deletions happen often.",
    deepExplanation:
      "Arrays win when you need fast random access like arr[500] in O(1). Singly linked lists win when you frequently add or remove at the front (O(1) vs O(n) shifting in an array) or don't want to copy a huge array when it grows.",
    ruleToRemember: "Arrays = fast index lookup; Linked Lists = fast front edits & dynamic growth.",
  },
  {
    id: "sll-tutor-delete-tail",
    category: "Operations",
    question: "Why does deleting the last node take O(n) steps in a Singly Linked List?",
    shortAnswer: "Because you must find the second-to-last node to set its next pointer to NULL.",
    deepExplanation:
      "Arrows in a Singly Linked List only point forward. To remove the tail cleanly, the node right before the tail must change its next pointer to NULL—which requires walking from head until curr->next->next == NULL.",
    ruleToRemember: "To delete any node at position p > 0, stop curr at position p - 1.",
  },
  {
    id: "sll-tutor-reverse",
    category: "Operations",
    question: "How do three pointers (prev, curr, next) reverse a list without losing nodes?",
    shortAnswer: "next saves the rest of the list ahead of curr while curr flips its arrow backward to prev.",
    deepExplanation:
      "At each node: (1) save next = curr->next so we don't lose the remaining nodes, (2) flip curr->next = prev, and (3) slide prev = curr and curr = next forward. When curr reaches NULL, prev is at the old tail—which becomes the new head!",
    ruleToRemember: "Save next → flip curr->next = prev → advance prev and curr.",
  },
  {
    id: "sll-tutor-free",
    category: "Pointers",
    question: "Why shouldn't I call free(node) before updating the previous node's next?",
    shortAnswer: "Freeing a node first and then reading node->next accesses already-released memory.",
    deepExplanation:
      "Always finish reading node->next and rewiring pointers around the node FIRST. Only after the node is safely bypassed from the chain should you call free(node).",
    ruleToRemember: "Unlink the node from the chain first, then call free().",
  },
];

export interface SllTutorAdapter {
  mode: "curated_offline" | "gemini_api";
  listPrompts: () => SllTutorPrompt[];
}

export const offlineSllTutorAdapter: SllTutorAdapter = {
  mode: "curated_offline",
  listPrompts: () => SLL_TUTOR_PROMPTS,
};
