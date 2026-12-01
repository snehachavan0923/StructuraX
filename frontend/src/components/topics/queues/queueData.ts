export interface QueueConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const QUEUE_CONCEPT_LESSONS: QueueConceptLesson[] = [
  {
    id: "fifo-linear",
    title: "1. Simple / Linear Array Queue & False Overflow",
    badge: "FIFO • O(1)",
    summary:
      "A Queue follows First-In, First-Out (FIFO): items enter at REAR (Enqueue) and leave at FRONT (Dequeue). In a simple linear array, front advances forward on each dequeue, leaving vacated slots unused.",
    analogy:
      "Imagine a ticket counter line where painted floor spots are numbered 0..4. If people only step forward without anyone shifting seats backward, once the line reaches spot 4, no new person can join — even if spots 0 and 1 are empty!",
    keyTakeaways: [
      "Init empty linear queue: front = -1, rear = -1.",
      "Enqueue increments rear++ and writes queue[rear] = value.",
      "Dequeue reads queue[front] and advances front++ — leaving old low indices vacant.",
      "False Overflow happens when rear == capacity - 1 while front > 0.",
    ],
    codeHighlight: "if (rear == capacity - 1) return OVERFLOW; // Even if front > 0!",
  },
  {
    id: "linked-queue",
    title: "2. Linked-List Queue (Dynamic Capacity)",
    badge: "Heap • O(1)",
    summary:
      "A Linked-List Queue maintains both a front pointer and a rear pointer. Enqueue allocates a new node and links rear->next in O(1); Dequeue removes front and frees it — eliminating fixed capacity and false overflow.",
    analogy:
      "Like adding coaches to the back of a train and uncoupling from the locomotive end: no fixed parking lot slots needed, because memory grows and shrinks dynamically.",
    keyTakeaways: [
      "Empty state invariant: front == NULL && rear == NULL.",
      "Enqueue calls malloc(sizeof(Node)), sets rear->next = newNode, and updates rear = newNode.",
      "Dequeue stores temp = front, advances front = front->next, then calls free(temp).",
      "Crucial edge case: if front becomes NULL after dequeue, also set rear = NULL so rear never dangles!",
    ],
    codeHighlight: "front = front->next; if (front == NULL) rear = NULL; free(temp);",
  },
  {
    id: "circular-queue",
    title: "3. Circular Queue (Modulo Wraparound)",
    badge: "Wraparound • O(1)",
    summary:
      "Circular Queues connect the end of a fixed array back to index 0 using modulo arithmetic. When rear passes capacity - 1, (rear + 1) % capacity wraps smoothly to index 0 to reuse vacated slots.",
    analogy:
      "A revolving sushi conveyor belt with 5 numbered plates: once you pass plate 4, the next position wraps back to plate 0.",
    keyTakeaways: [
      "Advance rear clockwise: rear = (rear + 1) % capacity.",
      "Advance front clockwise: front = (front + 1) % capacity.",
      "Full condition (without size counter): (rear + 1) % capacity == front.",
      "Solves Linear Array false overflow in O(1) time and O(capacity) fixed space.",
    ],
    codeHighlight: "rear = (rear + 1) % capacity; // Wraps index 3 -> 0 cleanly when cap = 4",
  },
  {
    id: "deque",
    title: "4. Deque (Double-Ended Queue) & Variants",
    badge: "2-Ended • O(1)",
    summary:
      "A Double-Ended Queue (Deque) supports insertions and deletions at BOTH FRONT and REAR in O(1) time using circular modulo arithmetic.",
    analogy:
      "A boarding hallway with doors at both ends, supporting both normal FIFO waiting lines and stack-like LIFO Undo/History buffers.",
    keyTakeaways: [
      "Full 4 operations: insertFront, insertRear, deleteFront, deleteRear.",
      "insertFront wraps counterclockwise: front = (front - 1 + capacity) % capacity.",
      "Input-Restricted Deque: deletions at both ends, insertions ONLY at rear.",
      "Output-Restricted Deque: insertions at both ends, deletions ONLY at front.",
    ],
    codeHighlight: "front = (front - 1 + capacity) % capacity; // Step backward safely",
  },
  {
    id: "priority-queue",
    title: "5. Priority Queue & Real-World Applications",
    badge: "Priority + Applications",
    summary:
      "In a Priority Queue, every item carries a priority rank. Urgent items jump ahead of lower-priority items (lower priority number = served first here), with FIFO tie-breaking for equal priorities.",
    analogy:
      "Hospital ER triage: Priority 1 cardiac patients are seen before Priority 4 sprains, regardless of arrival time, while two Priority 2 patients follow FIFO.",
    keyTakeaways: [
      "Dequeue always removes the highest-priority item waiting at FRONT.",
      "Sorted-array insertion preserves priority rank so Peek/Dequeue are immediate.",
      "OS CPU scheduling, print spooling, network packet buffering, BFS graph traversal, and customer ticket queues rely on Queue variants.",
    ],
    codeHighlight: "while (i >= 0 && prio[i] > newPrio) shiftRight(i--);",
  },
];

export interface QueueAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  implMode: "linear_array" | "linked_list" | "circular" | "deque" | "priority";
  operation: number;
  initialValues: number[];
  initialPriorities?: number[];
  frontIndex?: number;
  capacity?: number;
  value?: number;
  priority?: number;
}

export const QUEUE_ANIMATION_PRESETS: QueueAnimationPreset[] = [
  {
    id: "linear-enqueue-fifo",
    label: "Linear: Enqueue 30",
    shortDesc: "Standard FIFO insertion at REAR in an array queue [10, 20]",
    implMode: "linear_array",
    operation: 1,
    initialValues: [10, 20],
    frontIndex: 0,
    capacity: 5,
    value: 30,
  },
  {
    id: "linear-dequeue-vacate",
    label: "Linear: Dequeue (Vacates Slot)",
    shortDesc: "Removes FRONT (10) and advances front++, leaving slot 0 unused",
    implMode: "linear_array",
    operation: 2,
    initialValues: [10, 20, 30],
    frontIndex: 0,
    capacity: 4,
  },
  {
    id: "linear-false-overflow",
    label: "Linear: False Overflow Trap",
    shortDesc: "front=2, rear=3 in cap=4 — 2 free front slots exist yet Enqueue overflows!",
    implMode: "linear_array",
    operation: 1,
    initialValues: [30, 40],
    frontIndex: 2,
    capacity: 4,
    value: 50,
  },
  {
    id: "linked-enqueue-node",
    label: "Linked: Enqueue (malloc)",
    shortDesc: "Allocates heap node 40 and updates rear->next in O(1)",
    implMode: "linked_list",
    operation: 1,
    initialValues: [10, 20, 30],
    value: 40,
  },
  {
    id: "linked-dequeue-single",
    label: "Linked: Dequeue Last Node",
    shortDesc: "Removes sole node (99), sets both front=NULL and rear=NULL, frees node",
    implMode: "linked_list",
    operation: 2,
    initialValues: [99],
  },
  {
    id: "circular-wraparound",
    label: "Circular: Modulo Wraparound",
    shortDesc: "front=2, rear=3 in cap=4 — Enqueue 50 wraps rear = (3 + 1) % 4 = 0!",
    implMode: "circular",
    operation: 1,
    initialValues: [30, 40],
    frontIndex: 2,
    capacity: 4,
    value: 50,
  },
  {
    id: "circular-dequeue-wrap",
    label: "Circular: Dequeue & Reuse",
    shortDesc: "Dequeues wrapped front=3 in [40, 50], wrapping front from 3 to 0",
    implMode: "circular",
    operation: 2,
    initialValues: [40, 50],
    frontIndex: 3,
    capacity: 4,
  },
  {
    id: "deque-insert-front",
    label: "Deque: Insert Front (5)",
    shortDesc: "Double-ended insert at front wraps counterclockwise to slot 3",
    implMode: "deque",
    operation: 8, // INSERT_FRONT
    initialValues: [10, 20],
    frontIndex: 0,
    capacity: 4,
    value: 5,
  },
  {
    id: "deque-delete-rear",
    label: "Deque: Delete Rear",
    shortDesc: "Removes from REAR end (30) and retreats rear index cleanly",
    implMode: "deque",
    operation: 9, // DELETE_REAR
    initialValues: [10, 20, 30],
    frontIndex: 0,
    capacity: 4,
  },
  {
    id: "priority-insert-urgent",
    label: "Priority: Insert P1 Urgent Item",
    shortDesc: "Inserts 99 (P1) ahead of [10 (P2), 20 (P4)] by comparing priority ranks",
    implMode: "priority",
    operation: 1,
    initialValues: [10, 20],
    initialPriorities: [2, 4],
    capacity: 5,
    value: 99,
    priority: 1,
  },
];

export interface QueuePredictScenario {
  id: string;
  title: string;
  queueType: string;
  prompt: string;
  stateSummary: string;
  options: { id: string; label: string }[];
}

export const QUEUE_PREDICT_SCENARIOS: QueuePredictScenario[] = [
  {
    id: "pred_queue_fifo_dequeue",
    title: "Predict FIFO Dequeue Target",
    queueType: "Linear Array Queue",
    prompt: "Queue holds [10, 20, 30] in FIFO arrival order (front = 0). Which value is removed by Dequeue(), and where does front point next?",
    stateSummary: "front=0 -> [10, 20, 30] <- rear=2",
    options: [
      { id: "opt_dequeue_10", label: "Removes 10 (FIFO front) and advances front to index 1 (value 20)" },
      { id: "opt_dequeue_30", label: "Removes 30 (rear) just like Stack.pop()" },
      { id: "opt_shift_20", label: "Deletes 20 from the middle without updating front" },
    ],
  },
  {
    id: "pred_queue_false_overflow",
    title: "Spot Linear Queue False Overflow",
    queueType: "Simple Linear Array (cap = 4)",
    prompt: "After two Enqueues and two Dequeues, front = 2 and rear = 3 (slots [null, null, 30, 40]). What happens when calling enqueue(50)?",
    stateSummary: "Slots: [vacated, vacated, 30 (FRONT), 40 (REAR)] | cap = 4",
    options: [
      { id: "opt_wrap_0", label: "Linear array automatically wraps 50 into slot 0" },
      { id: "opt_false_overflow", label: "False Overflow error! rear == capacity - 1 blocks enqueue even though slots 0 and 1 are empty" },
      { id: "opt_overwrite_40", label: "50 overwrites 40 at index 3" },
    ],
  },
  {
    id: "pred_queue_circular_wrap",
    title: "Circular Queue Modulo Wraparound",
    queueType: "Circular Queue (cap = 4)",
    prompt: "Same state (front = 2, rear = 3, cap = 4), now in a Circular Queue. Where does enqueue(50) place 50?",
    stateSummary: "Circular slots: [free, free, 30 (FRONT), 40 (REAR)] | cap = 4",
    options: [
      { id: "opt_wrap_index_0", label: "rear wraps via (3 + 1) % 4 = 0, placing 50 in index 0" },
      { id: "opt_error_full", label: "Circular queue still triggers Overflow because rear == 3" },
      { id: "opt_wrap_index_1", label: "rear jumps to (3 + 2) % 4 = 1" },
    ],
  },
  {
    id: "pred_queue_linked_single_dequeue",
    title: "Single-Node Linked Queue Dequeue",
    queueType: "Linked-List Queue",
    prompt: "A linked queue has 1 node: front = 0x10 (42), rear = 0x10 (42). After dequeue() removes and frees 0x10, what must happen to front and rear?",
    stateSummary: "front -> [42 | NULL] <- rear",
    options: [
      { id: "opt_front_only", label: "Only set front = NULL; leave rear pointing to 0x10" },
      { id: "opt_reset_front_rear_null", label: "Set BOTH front = NULL and rear = NULL before freeing 0x10 so rear never dangles" },
      { id: "opt_keep_dummy", label: "Keep 0x10 allocated as a sentinel node" },
    ],
  },
  {
    id: "pred_queue_priority_insert",
    title: "Priority Queue Ordering",
    queueType: "Priority Queue (Lower # = Higher Priority)",
    prompt: "Current queue has [10 (P2), 20 (P4)]. We enqueue 99 with urgent priority P1. Where does 99 sit?",
    stateSummary: "Active pairs: [(10, P2), (20, P4)] | incoming: (99, P1)",
    options: [
      { id: "opt_append_rear", label: "Wait behind P4 at the rear regardless of priority" },
      { id: "opt_insert_p1_front", label: "Placed at FRONT ahead of P2 because 1 < 2, so 99 is dequeued next" },
      { id: "opt_insert_middle", label: "Inserted between P2 and P4" },
    ],
  },
];

export interface QueueDebugChallenge {
  id: string;
  title: string;
  buggyCode: string;
  symptom: string;
  options: { action: string; label: string }[];
}

export const QUEUE_DEBUG_CHALLENGES: QueueDebugChallenge[] = [
  {
    id: "debug_queue_false_overflow",
    title: "Bug 1: False Overflow After Dequeues",
    buggyCode: `void enqueue(int x) {\n  if (rear == cap - 1) return ERROR_FULL;\n  rear = rear + 1;\n  arr[rear] = x;\n}`,
    symptom: "Slots 0 and 1 are empty after dequeues, yet enqueue rejects new items once rear hits cap - 1.",
    options: [
      { action: "use_circular_modulo", label: "Switch to circular indexing: (rear + 1) % cap to reuse vacated front slots" },
      { action: "reset_front_zero", label: "Always force front = 0 during every enqueue" },
      { action: "skip_full_check", label: "Delete the full check completely" },
    ],
  },
  {
    id: "debug_queue_missing_wrap",
    title: "Bug 2: Circular Rear Out-of-Bounds Write",
    buggyCode: `void circularEnqueue(int x) {\n  rear = rear + 1; // Missing wraparound!\n  arr[rear] = x;\n}`,
    symptom: "Writing arr[rear] when rear reaches cap writes out of bounds instead of index 0.",
    options: [
      { action: "apply_modulo_capacity", label: "Update rear = (rear + 1) % capacity so rear wraps safely back to 0" },
      { action: "double_rear", label: "Set rear = rear * 2" },
      { action: "decrement_front", label: "Leave rear and decrement front instead" },
    ],
  },
  {
    id: "debug_queue_stale_rear_linked",
    title: "Bug 3: Dangling Rear in Linked Dequeue",
    buggyCode: `int dequeueLinked() {\n  Node* tmp = front;\n  front = front->next;\n  free(tmp); // Bug: rear unchanged when empty!\n}`,
    symptom: "After emptying a 1-node queue, next enqueue writes rear->next on freed memory (use-after-free).",
    options: [
      { action: "reset_rear_null", label: "Add if (front == NULL) rear = NULL; before freeing tmp" },
      { action: "skip_free", label: "Never call free(tmp) so rear remains valid" },
      { action: "set_rear_front_next", label: "Set rear = front->next even when front is NULL" },
    ],
  },
  {
    id: "debug_queue_circular_empty_full_clash",
    title: "Bug 4: Full vs Empty Collision in Circular Array",
    buggyCode: `bool isFull() {\n  return front == rear; // Bug: true for empty AND 1-item!\n}`,
    symptom: "isFull() triggers on an empty (-1 == -1) or single-element (front == rear) circular queue.",
    options: [
      { action: "check_next_rear_equals_front", label: "Check (rear + 1) % cap == front (or explicit size == cap)" },
      { action: "check_front_zero", label: "Return front == 0" },
      { action: "check_rear_minus_two", label: "Check rear == -2" },
    ],
  },
  {
    id: "debug_queue_priority_wrong_order",
    title: "Bug 5: Urgent Task Ignored in Priority Queue",
    buggyCode: `void pqInsert(int val, int prio) {\n  items[count++] = {val, prio}; // Appends blindly FIFO!\n}`,
    symptom: "Emergency Priority-1 job sits behind Priority-5 items until all low-priority tasks drain.",
    options: [
      { action: "insert_sorted_ascending_priority", label: "Compare prio against existing elements and insert ahead of higher-number priorities" },
      { action: "reverse_array", label: "Reverse the entire queue after every dequeue" },
      { action: "overwrite_front", label: "Overwrite items[0] directly without shifting" },
    ],
  },
];

export interface QueueQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const QUEUE_QUIZ_QUESTIONS: QueueQuizQuestion[] = [
  {
    id: "q1",
    question: "Which ordering rule defines a standard Queue?",
    options: [
      { id: "q1_opt_a", label: "LIFO — Last-In, First-Out at a single TOP" },
      { id: "q1_opt_b", label: "FIFO — First-In, First-Out (enqueue at REAR, dequeue at FRONT)" },
      { id: "q1_opt_c", label: "Random access removal from any index" },
    ],
  },
  {
    id: "q2",
    question: "What causes 'False Overflow' in a Simple Linear Array Queue?",
    options: [
      { id: "q2_opt_a", label: "rear reaches capacity - 1 while vacated low indices before front sit unused" },
      { id: "q2_opt_b", label: "Queue has 0 elements and dequeue is called" },
      { id: "q2_opt_c", label: "front points backward past -1" },
    ],
  },
  {
    id: "q3",
    question: "How does a Circular Queue advance rear cleanly past the end of an array of size N?",
    options: [
      { id: "q3_opt_a", label: "rear = rear + N" },
      { id: "q3_opt_b", label: "rear = rear - 1" },
      { id: "q3_opt_c", label: "rear = (rear + 1) % N" },
    ],
  },
  {
    id: "q4",
    question: "In a Linked-List Queue, what must happen if dequeuing the last node makes front == NULL?",
    options: [
      { id: "q4_opt_a", label: "Increment front by 1" },
      { id: "q4_opt_b", label: "Set rear = NULL as well so rear does not dangle on freed memory" },
      { id: "q4_opt_c", label: "Point rear->next back to itself" },
    ],
  },
  {
    id: "q5",
    question: "How do Input-Restricted and Output-Restricted Deques differ?",
    options: [
      { id: "q5_opt_a", label: "Input-restricted allows insertion at ONE end (deletions at both); output-restricted allows deletion at ONE end (insertions at both)" },
      { id: "q5_opt_b", label: "Input-restricted cannot store integers" },
      { id: "q5_opt_c", label: "Output-restricted bans all dequeue operations" },
    ],
  },
  {
    id: "q6",
    question: "In a Priority Queue where lower priority numbers represent higher urgency, which item is dequeued first?",
    options: [
      { id: "q6_opt_a", label: "Whichever item arrived most recently" },
      { id: "q6_opt_b", label: "The item with the highest priority number" },
      { id: "q6_opt_c", label: "The item with the lowest priority number (breaking ties by FIFO arrival)" },
    ],
  },
];

export interface QueueTutorReply {
  answer: string;
  keyRule: string;
}

export function getCuratedQueueTutorReply(question: string): QueueTutorReply {
  const q = question.toLowerCase();
  if (q.includes("false") || q.includes("linear") || q.includes("waste")) {
    return {
      answer:
        "In a Simple Linear Array Queue, dequeuing increments front without moving remaining items left. Once rear reaches capacity - 1, no new item fits at the back — even when indices 0..front-1 are empty. That limitation is called False Overflow.",
      keyRule: "Fix: switch to Circular Queue modulo wraparound or shift / linked-list nodes.",
    };
  }
  if (q.includes("circular") || q.includes("modulo") || q.includes("%")) {
    return {
      answer:
        "Circular Queues connect slot capacity - 1 logically back to slot 0 using (index + 1) % capacity. That lets rear reuse vacated slots freed at the front in constant O(1) time.",
      keyRule: "Full check: (rear + 1) % capacity == front (or size == capacity).",
    };
  }
  if (q.includes("linked") || q.includes("null") || q.includes("rear") || q.includes("malloc")) {
    return {
      answer:
        "A Linked-List Queue keeps two pointers: front (for O(1) dequeue) and rear (for O(1) enqueue). Always update rear = NULL when dequeuing the single remaining node (front->next == NULL) so rear never points to freed heap memory.",
      keyRule: "Empty invariant: front == NULL && rear == NULL.",
    };
  }
  if (q.includes("deque") || q.includes("double") || q.includes("restricted")) {
    return {
      answer:
        "A Deque supports insertFront, insertRear, deleteFront, and deleteRear in O(1) using modulo wraparound (e.g., (front - 1 + cap) % cap). Input-restricted deques restrict inserts to rear; output-restricted deques restrict deletes to front.",
      keyRule: "A full Deque can simulate both a FIFO Queue and a LIFO Stack.",
    };
  }
  if (q.includes("priority") || q.includes("cpu") || q.includes("triage")) {
    return {
      answer:
        "A Priority Queue serves items by priority rank rather than raw arrival order. In our C11 engine, smaller priority numbers (like P1) outrank larger numbers (P3), while equal priorities preserve FIFO order.",
      keyRule: "Dequeue always pops the most urgent element sitting at FRONT.",
    };
  }
  return {
    answer:
      "Queues enforce First-In, First-Out (FIFO) ordering: Enqueue adds to REAR and Dequeue removes from FRONT in O(1) time. Use Linear Array to learn index movement, Circular Array to reuse slots via % capacity, Linked List for unbounded growth, Deque for two-ended access, and Priority Queue when urgency outranks arrival order.",
    keyRule: "Linear FIFO -> Circular % capacity -> Linked Pointers -> Deque -> Priority Queue.",
  };
}
