import { StackOperationType } from "../../../lib/api";
import type { StackAppKind } from "./stackAppsSimulation";

export interface StackConceptLesson {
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

export const STACK_CONCEPT_LESSONS: StackConceptLesson[] = [
  {
    id: "stack-what-is",
    title: "1. What Is a Stack? (LIFO Principle)",
    subtitle: "Last-In, First-Out linear structure with a single active endpoint called TOP",
    summary:
      "A Stack restricts all insertions (push) and removals (pop) to one end called TOP. The last item placed onto the stack is always the very first item removed — just like a stack of cafeteria trays or browser Back history.",
    analogy:
      "Imagine stacking plates inside a spring-loaded dispenser: you can only place a new plate on top and take the top plate off. Reaching the bottom plate requires popping every plate above it first.",
    visualDiagram: {
      ascii:
        "    push(30) -->   |  30  |  <-- TOP (last in, first out!)\n" +
        "                   |  20  |\n" +
        "                   |  10  |\n" +
        "                   +------+",
      caption:
        "All stack ADT operations (push, pop, peek, isEmpty, isFull) interact only with TOP in O(1) time.",
    },
    codeSnippet: {
      title: "Stack ADT Core Operations",
      code:
        "void push(Stack *s, int item); // Add item to TOP\n" +
        "int  pop(Stack *s);            // Remove and return TOP\n" +
        "int  peek(Stack *s);           // Inspect TOP without removing\n" +
        "bool isEmpty(Stack *s);        // True when empty\n" +
        "bool isFull(Stack *s);         // True when array capacity reached",
      explanation: [
        "Every core operation operates in O(1) constant time.",
        "Attempted push when full triggers Stack Overflow; attempted pop/peek when empty triggers Stack Underflow.",
      ],
    },
    keyTakeaways: [
      "LIFO means the newest element leaves first.",
      "Push adds on top; Pop removes from top; Peek inspects without removing.",
      "Every Stack ADT access runs in O(1) time.",
    ],
  },
  {
    id: "stack-array-impl",
    title: "2. Stack Using Array (top Index, Overflow & Underflow)",
    subtitle: "Contiguous buffer indexed by top starting at -1",
    summary:
      "An Array Stack stores elements in stack[0..MAX-1] using an integer cursor `top`. Empty means `top == -1`. Pushing increments `top++` before writing `stack[top] = item`; popping reads `stack[top]` then decrements `top--`. Because capacity MAX is fixed, pushing when `top == MAX - 1` triggers Stack Overflow.",
    analogy:
      "A vertical elevator shaft with numbered floors 0 to 4: `top = -1` means no cars are parked; `top = 4` means all floors are full.",
    visualDiagram: {
      ascii:
        "Index:  [ 0 ]   [ 1 ]   [ 2 ]   [ 3 ]\n" +
        "Value:  | 10 |  | 20 |  | 30 |  |    |\n" +
        "                          ^-- top = 2   (MAX = 4, isFull = false)",
      caption:
        "Push increments top++ then assigns stack[top]; Pop reads stack[top] then decrements top--.",
    },
    codeSnippet: {
      title: "Array Stack Push & Pop (C11)",
      code:
        "if (top == MAX - 1)\n" +
        "    printf(\"Stack Overflow\");\n" +
        "else {\n" +
        "    top++;\n" +
        "    stack[top] = item;\n" +
        "}\n\n" +
        "if (top == -1) printf(\"Stack Underflow\");\n" +
        "else return stack[top--];",
      explanation: [
        "top = -1 unambiguously represents 0 items so the very first push lands at index 0.",
        "Overflow check prevents corrupting memory past MAX - 1.",
      ],
    },
    keyTakeaways: [
      "Initialize top = -1 (not 0) for an empty array stack.",
      "isEmpty() checks top == -1; isFull() checks top == MAX - 1.",
      "Array stacks have great cache locality but fixed capacity MAX.",
    ],
  },
  {
    id: "stack-linked-impl",
    title: "3. Stack Using Linked List & Comparison",
    subtitle: "Dynamic heap nodes chained from top pointer down to NULL",
    summary:
      "A Linked-List Stack pushes by allocating a new node, wiring `newNode->next = top`, and setting `top = newNode` — identical to SLL insert-front! Popping saves `temp = top`, advances `top = top->next`, and calls `free(temp)`. It grows dynamically until heap memory runs out.",
    analogy:
      "Adding train cars at the front engine rather than a fixed-length garage: you can attach as many cars as available track allows.",
    visualDiagram: {
      ascii:
        "top ---> [ 30 | next ] ---> [ 20 | next ] ---> [ 10 | NULL ]\n" +
        "         (newest node)                         (oldest node)",
      caption:
        "Linked Stack grows dynamically via malloc() and releases popped nodes via free().",
    },
    codeSnippet: {
      title: "Linked Stack Push & Pop (C11)",
      code:
        "// Push O(1):\n" +
        "node_t *n = malloc(sizeof(node_t));\n" +
        "n->data = item; n->next = top; top = n;\n\n" +
        "// Pop O(1):\n" +
        "if (top == NULL) return UNDERFLOW;\n" +
        "node_t *tmp = top; top = top->next; free(tmp);",
      explanation: [
        "No fixed capacity check (`isFull` only fails if malloc() returns NULL).",
        "Uses extra pointer memory per node compared to contiguous array slots.",
      ],
    },
    keyTakeaways: [
      "Array Stack: fixed size, zero pointer overhead, fast contiguous memory.",
      "Linked Stack: dynamic capacity, 1 pointer per node overhead, uses malloc()/free().",
      "Both achieve O(1) push, pop, and peek.",
    ],
  },
  {
    id: "stack-expressions",
    title: "4. Expressions: Infix, Prefix & Postfix + Parentheses",
    subtitle: "Why compilers convert Infix into operator-stack-friendly Postfix and Prefix",
    summary:
      "Humans write Infix (`A + B * C`), which needs parentheses and precedence rules. Computers convert Infix to Postfix (`A B C * +`) or Prefix (`+ A * B C`) using an operator stack, then evaluate them cleanly in a single O(n) pass using an operand stack. Stacks also validate balanced brackets (`{[()]}`).",
    analogy:
      "An operator stack acts like a waiting room: low-precedence `+` waits in the room while high-precedence `*` finishes first!",
    visualDiagram: {
      ascii:
        "Infix:    A + B * C\n" +
        "Postfix:  A B C * +    (scan left->right with operand stack)\n" +
        "Prefix:   + A * B C    (scan right->left with operand stack)",
      caption:
        "Postfix and Prefix need zero parentheses because operator order is encoded in token position.",
    },
    codeSnippet: {
      title: "Operator Precedence Table",
      code:
        "^  (Exponentiation)  -> precedence 3 (Right-to-Left)\n" +
        "* / (Mul / Div)      -> precedence 2 (Left-to-Right)\n" +
        "+ - (Add / Sub)      -> precedence 1 (Left-to-Right)",
      explanation: [
        "In Shunting-Yard (Infix -> Postfix), operators with >= precedence pop before pushing incoming operators.",
        "In Parenthesis Balancing, every closer pops and verifies the most recent unmatched opener.",
      ],
    },
    keyTakeaways: [
      "Infix -> Postfix uses an operator stack based on precedence.",
      "Postfix Evaluation scans left-to-right; Prefix Evaluation scans right-to-left.",
      "Balanced parentheses mean stack is empty at the end with zero mismatches.",
    ],
  },
  {
    id: "stack-hanoi-recursion",
    title: "5. Recursion & Tower of Hanoi",
    subtitle: "How the program call stack orchestrates 2^N - 1 recursive disk moves",
    summary:
      "Every recursive function call pushes a stack frame (holding `n`, `src`, `aux`, `dst`) onto the system call stack. In Tower of Hanoi, solving `N` disks splits recursively into moving `N-1` disks to the auxiliary rod, moving disk `N` to destination, and moving the `N-1` disks onto destination — requiring 2^N - 1 total moves.",
    analogy:
      "Leaving sticky notes on your desk (`Finish 3-disk move after moving 2 disks`): each note goes on top of the stack until the smallest 1-disk task completes, then notes unwind one by one.",
    visualDiagram: {
      ascii:
        "Hanoi(3, A -> C):\n" +
        "  1. Call Hanoi(2, A -> B)  [pushed to call stack]\n" +
        "  2. Move Disk 3: A -> C\n" +
        "  3. Call Hanoi(2, B -> C)  [pushed to call stack]",
      caption:
        "Total moves = 2^N - 1 (e.g., 3 disks = 7 moves; 4 disks = 15 moves).",
    },
    codeSnippet: {
      title: "Recursive Tower of Hanoi",
      code:
        "void hanoi(int n, char src, char aux, char dst) {\n" +
        "    if (n == 0) return;\n" +
        "    hanoi(n - 1, src, dst, aux);\n" +
        "    moveDisk(src, dst);\n" +
        "    hanoi(n - 1, aux, src, dst);\n" +
        "}",
      explanation: [
        "Call stack maximum depth is N frames (O(N) space).",
        "Each rod itself behaves like a physical stack: only the top disk can be popped or pushed.",
      ],
    },
    keyTakeaways: [
      "Recursion relies implicitly on the system call stack (LIFO activation records).",
      "Tower of Hanoi executes 2^N - 1 disk moves.",
      "A larger disk may never rest on a smaller disk.",
    ],
  },
];

export interface StackAnimationPreset {
  id: string;
  title: string;
  category: "core" | "application";
  // Core native C options
  implMode?: "array" | "linked_list";
  capacity?: number;
  initialStack?: number[];
  operation: number | string;
  value?: number;
  // Application simulation options
  appKind?: StackAppKind;
  expression?: string;
  hanoiDisks?: number;
  summary: string;
}

export const STACK_ANIMATION_PRESETS: StackAnimationPreset[] = [
  {
    id: "arr-push",
    title: "01 Array: Push",
    category: "core",
    implMode: "array",
    capacity: 5,
    initialStack: [10, 20],
    operation: StackOperationType.PUSH,
    value: 30,
    summary: "Array Stack PUSH: check overflow, increment top++, and store 30 at stack[top].",
  },
  {
    id: "arr-overflow",
    title: "02 Array: Overflow",
    category: "core",
    implMode: "array",
    capacity: 3,
    initialStack: [10, 20, 30],
    operation: StackOperationType.PUSH,
    value: 40,
    summary: "Array Stack OVERFLOW: top == capacity - 1 (2 == 2), so push is safely rejected.",
  },
  {
    id: "arr-pop",
    title: "03 Array: Pop",
    category: "core",
    implMode: "array",
    capacity: 5,
    initialStack: [10, 20, 30],
    operation: StackOperationType.POP,
    summary: "Array Stack POP: read top item (30) and decrement top-- from 2 to 1.",
  },
  {
    id: "ll-push",
    title: "04 Linked: Push",
    category: "core",
    implMode: "linked_list",
    capacity: 0,
    initialStack: [10, 20],
    operation: StackOperationType.PUSH,
    value: 30,
    summary: "Linked Stack PUSH: malloc node 30, link newNode->next = top, update top.",
  },
  {
    id: "ll-pop",
    title: "05 Linked: Pop",
    category: "core",
    implMode: "linked_list",
    capacity: 0,
    initialStack: [10, 20, 30],
    operation: StackOperationType.POP,
    summary: "Linked Stack POP: hold temp = top, move top = top->next, and free(temp).",
  },
  {
    id: "app-infix-postfix",
    title: "06 App: Infix -> Postfix",
    category: "application",
    operation: "INFIX_POSTFIX",
    appKind: "infix_postfix",
    expression: "A + B * C - D",
    summary: "Convert Infix (A + B * C - D) to Postfix using operator precedence & stack.",
  },
  {
    id: "app-infix-prefix",
    title: "07 App: Infix -> Prefix",
    category: "application",
    operation: "INFIX_PREFIX",
    appKind: "infix_prefix",
    expression: "(A + B) * C",
    summary: "Convert Infix ((A + B) * C) to Prefix by reversing, swapping parens, and converting.",
  },
  {
    id: "app-eval-postfix",
    title: "08 App: Postfix Eval",
    category: "application",
    operation: "EVAL_POSTFIX",
    appKind: "eval_postfix",
    expression: "5 3 2 * + 4 -",
    summary: "Evaluate Postfix `5 3 2 * + 4 -` -> 7 using an operand stack.",
  },
  {
    id: "app-eval-prefix",
    title: "09 App: Prefix Eval",
    category: "application",
    operation: "EVAL_PREFIX",
    appKind: "eval_prefix",
    expression: "- + 5 * 3 2 4",
    summary: "Evaluate Prefix `- + 5 * 3 2 4` right-to-left -> 7.",
  },
  {
    id: "app-parentheses",
    title: "10 App: Brackets Check",
    category: "application",
    operation: "PARENTHESES",
    appKind: "parentheses",
    expression: "{[a+b]*(c-d)}",
    summary: "Check balanced brackets `{[a+b]*(c-d)}` with a symbol stack.",
  },
  {
    id: "app-hanoi",
    title: "11 App: Tower of Hanoi",
    category: "application",
    operation: "TOWER_OF_HANOI",
    appKind: "tower_of_hanoi",
    hanoiDisks: 3,
    summary: "Animate 3-disk Tower of Hanoi (7 moves) with live recursion call stack & rod stacks.",
  },
];

export interface StackPredictChallenge {
  id: string;
  title: string;
  operationName: string;
  scenario: string;
  question: string;
  stackValues: number[];
  implMode: "array" | "linked_list";
  capacity: number;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const STACK_PREDICTION_CHALLENGES: StackPredictChallenge[] = [
  {
    id: "pred_stack_push_top",
    title: "1. Predict Array TOP After Push",
    operationName: "PUSH",
    scenario:
      "An Array Stack with capacity 5 currently holds [10, 20] (top = 1). We execute push(30).",
    question: "What will TOP index equal, and which step happens first in C?",
    stackValues: [10, 20],
    implMode: "array",
    capacity: 5,
    options: [
      { id: "opt_top_becomes_2", text: "top increments to 2 first, then stack[2] = 30." },
      { id: "opt_top_becomes_1", text: "top stays at 1 and overwrites 20 with 30." },
      { id: "opt_top_becomes_3", text: "top jumps to 3." },
      { id: "opt_store_before", text: "stack[top] = 30 writes to index 1, then top++." },
    ],
    correctOptionId: "opt_top_becomes_2",
    explanation:
      "In an array stack where top holds the active top element's index, push must increment top++ first (1 -> 2) before storing into stack[2].",
  },
  {
    id: "pred_stack_pop_lifo",
    title: "2. Predict Next Popped Element",
    operationName: "POP",
    scenario:
      "We pushed 10, then 20, then 30 onto the stack: [10, 20, 30] (top = 2). Now we call pop().",
    question: "Which element is returned, and what is the new TOP?",
    stackValues: [10, 20, 30],
    implMode: "array",
    capacity: 5,
    options: [
      { id: "opt_pop_10", text: "10 is returned and top becomes 1." },
      { id: "opt_pop_30", text: "30 is returned (LIFO) and top becomes 1." },
      { id: "opt_pop_20", text: "20 is returned and top stays 2." },
      { id: "opt_pop_underflow", text: "Stack Underflow occurs." },
    ],
    correctOptionId: "opt_pop_30",
    explanation:
      "Stacks follow Last-In, First-Out: 30 was pushed most recently, so pop() returns 30 and moves top down to index 1.",
  },
  {
    id: "pred_stack_overflow",
    title: "3. Boundary Condition (Overflow)",
    operationName: "PUSH",
    scenario:
      "An Array Stack has capacity MAX = 3 and already contains [10, 20, 30] (top = 2). We call push(40).",
    question: "What happens when the overflow check runs?",
    stackValues: [10, 20, 30],
    implMode: "array",
    capacity: 3,
    options: [
      { id: "opt_overflow_blocked", text: "top == MAX - 1 is true -> Stack Overflow blocks push(40)." },
      { id: "opt_resize_auto", text: "Array automatically doubles to capacity 6." },
      { id: "opt_replace_top", text: "40 replaces 30 at index 2." },
      { id: "opt_underflow_err", text: "Stack Underflow occurs." },
    ],
    correctOptionId: "opt_overflow_blocked",
    explanation:
      "Fixed-size array stacks detect fullness with `top == MAX - 1`. Writing at index 3 would overflow the array.",
  },
  {
    id: "pred_stack_postfix_eval",
    title: "4. Predict Postfix Evaluation Step",
    operationName: "EVAL_POSTFIX",
    scenario:
      "Evaluating postfix `5 3 2 * +`: Operand stack currently contains [5, 3, 2] (top = 2). Next token is `*`.",
    question: "What value is pushed back onto the stack after processing `*`?",
    stackValues: [5, 3, 2],
    implMode: "array",
    capacity: 5,
    options: [
      { id: "opt_eval_15", text: "15 (multiplies 5 and 3)" },
      { id: "opt_eval_6", text: "6 (pops 2 and 3, computes 3 * 2 = 6, pushes 6 -> [5, 6])" },
      { id: "opt_eval_5", text: "5 (adds 3 + 2)" },
      { id: "opt_eval_30", text: "30 (multiplies all three items)" },
    ],
    correctOptionId: "opt_eval_6",
    explanation:
      "Operators pop only the top TWO operands (`2` and `3`), compute `3 * 2 = 6`, and push `6` onto the stack above `5`.",
  },
  {
    id: "pred_stack_infix_postfix",
    title: "5. Operator Precedence in Infix -> Postfix",
    operationName: "INFIX_POSTFIX",
    scenario:
      "Converting `A + B * C`: output is `A B` and operator stack holds `+`. Now we scan `*`.",
    question: "Should `*` pop `+` or sit on top of `+`?",
    stackValues: [10, 20],
    implMode: "linked_list",
    capacity: 0,
    options: [
      { id: "opt_pop_plus", text: "Pop '+' to output first, then push '*'." },
      { id: "opt_mul_higher_prec", text: "Push '*' on top of '+' because precedence('*') > precedence('+')." },
      { id: "opt_discard_plus", text: "Discard '+' because '*' overrides addition." },
      { id: "opt_append_mul", text: "Append '*' straight to postfix output immediately." },
    ],
    correctOptionId: "opt_mul_higher_prec",
    explanation:
      "Because '*' (prec 2) must evaluate BEFORE '+' (prec 1), '*' waits on TOP of the operator stack so '*' pops before '+'!",
  },
];

export interface StackDebugChallenge {
  id: string;
  title: string;
  symptom: string;
  brokenCode: string;
  fixedCode: string;
  actionKey: string;
  actionLabel: string;
  explanation: string;
  implMode: "array" | "linked_list";
  capacity: number;
  brokenStack: number[];
  fixedStack: number[];
}

export const STACK_DEBUG_CHALLENGES: StackDebugChallenge[] = [
  {
    id: "debug_stack_wrong_init",
    title: "Wrong TOP Initialization (`top = 0`)",
    symptom:
      "First push(10) stores 10 at index 1 instead of index 0, wasting slot 0 and making empty checks fail!",
    brokenCode:
      "int top = 0; // BUG: Should start at -1!\n" +
      "top++; stack[top] = 10; // Writes at stack[1]!",
    fixedCode:
      "int top = -1; // FIXED!\n" +
      "top++; stack[top] = 10; // Writes at stack[0]!",
    actionKey: "init_top_minus_one",
    actionLabel: "Initialize `top = -1` for empty array stack",
    explanation:
      "Zero-based arrays start at index 0. Setting empty `top = -1` guarantees the first `top++` places index at `0`.",
    implMode: "array",
    capacity: 4,
    brokenStack: [0, 10],
    fixedStack: [10],
  },
  {
    id: "debug_stack_push_order",
    title: "Inverted Push Order Overwrites Top",
    symptom:
      "Pushing 20 onto [10] (top = 0) writes `stack[top] = 20` BEFORE `top++`, erasing 10!",
    brokenCode:
      "stack[top] = item; // BUG: Overwrites stack[0] = 10!\n" +
      "top++;",
    fixedCode:
      "top++;             // FIXED: Move to index 1 first!\n" +
      "stack[top] = item; // Stores 20 at index 1",
    actionKey: "increment_before_store",
    actionLabel: "Increment `top++` before assigning `stack[top] = item`",
    explanation:
      "Because `top` already indexes the current top item, you must advance `top++` first or you overwrite the existing top element.",
    implMode: "array",
    capacity: 4,
    brokenStack: [20],
    fixedStack: [10, 20],
  },
  {
    id: "debug_stack_missing_overflow",
    title: "Missing Overflow Check Corrupts Memory",
    symptom:
      "Pushing 40 onto a full capacity-3 stack writes out of bounds at `stack[3]` instead of stopping!",
    brokenCode:
      "void push(int item) {\n" +
      "    top++; // BUG: No check if top == MAX - 1!\n" +
      "    stack[top] = item;\n" +
      "}",
    fixedCode:
      "void push(int item) {\n" +
      "    if (top == MAX - 1) return OVERFLOW; // FIXED!\n" +
      "    stack[++top] = item;\n" +
      "}",
    actionKey: "add_overflow_guard",
    actionLabel: "Add `if (top == MAX - 1)` Stack Overflow guard",
    explanation:
      "Without a capacity boundary check, pushing onto a full array causes buffer overflow and memory corruption.",
    implMode: "array",
    capacity: 3,
    brokenStack: [10, 20, 30, 40],
    fixedStack: [10, 20, 30],
  },
  {
    id: "debug_stack_missing_underflow",
    title: "Missing Underflow Check on Pop",
    symptom:
      "Popping when `top == -1` reads garbage at `stack[-1]` and drops `top` to `-2`!",
    brokenCode:
      "int pop(void) {\n" +
      "    return stack[top--]; // BUG: crashes when top == -1!\n" +
      "}",
    fixedCode:
      "int pop(void) {\n" +
      "    if (top == -1) return UNDERFLOW; // FIXED!\n" +
      "    return stack[top--];\n" +
      "}",
    actionKey: "add_underflow_guard",
    actionLabel: "Add `if (top == -1)` Stack Underflow guard",
    explanation:
      "Always verify `!isEmpty()` before indexing `stack[top]` or dereferencing `top->data`.",
    implMode: "array",
    capacity: 4,
    brokenStack: [-999],
    fixedStack: [],
  },
  {
    id: "debug_stack_linked_top_update",
    title: "Linked Stack Overwrites top Before Linking",
    symptom:
      "Moving `top = newNode` BEFORE `newNode->next = top` makes `newNode->next` point to itself and leaks the entire stack!",
    brokenCode:
      "top = newNode;           // BUG: Lost old top!\n" +
      "newNode->next = top;     // Points to itself!",
    fixedCode:
      "newNode->next = top;     // FIXED: Save link to old top first!\n" +
      "top = newNode;",
    actionKey: "link_before_move_top",
    actionLabel: "Wire `newNode->next = top` before `top = newNode`",
    explanation:
      "Just like insert-front in a singly linked list, link the new node to the existing `top` BEFORE reassigning `top`.",
    implMode: "linked_list",
    capacity: 0,
    brokenStack: [30],
    fixedStack: [10, 20, 30],
  },
  {
    id: "debug_stack_precedence_bug",
    title: "Infix -> Postfix Precedence Bug (`A + B - C`)",
    symptom:
      "Checking `>` instead of `>=` leaves `+` behind `-`, outputting `A B C - +` instead of left-associative `A B + C -`!",
    brokenCode:
      "while (prec(top(stack)) > prec(ch)) // BUG: Fails on equal precedence!\n" +
      "    popToOutput();",
    fixedCode:
      "while (prec(top(stack)) >= prec(ch)) // FIXED: Left-to-right equal prec!\n" +
      "    popToOutput();",
    actionKey: "pop_ge_precedence",
    actionLabel: "Use `>=` for left-associative operators (+, -, *, /)",
    explanation:
      "Left-associative operators of equal precedence (like `+` and `-`) must pop the stacked operator first so evaluation happens left-to-right.",
    implMode: "array",
    capacity: 4,
    brokenStack: [1, 2],
    fixedStack: [1, 2, 3],
  },
];

export interface StackQuizQuestion {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const STACK_QUIZ_QUESTIONS: StackQuizQuestion[] = [
  {
    id: "q1",
    prompt: "Which ordering rule defines a Stack data structure?",
    options: [
      { id: "q1_opt_a", text: "LIFO (Last-In, First-Out)" },
      { id: "q1_opt_b", text: "FIFO (First-In, First-Out)" },
      { id: "q1_opt_c", text: "Sorted ascending order" },
      { id: "q1_opt_d", text: "Random heap access" },
    ],
    correctOptionId: "q1_opt_a",
    explanation: "In a stack, push and pop both happen at TOP, so the last pushed element leaves first.",
  },
  {
    id: "q2",
    prompt: "What should `top` be initialized to for an empty Array Stack (`stack[0..MAX-1]`)?",
    options: [
      { id: "q2_opt_a", text: "0" },
      { id: "q2_opt_b", text: "MAX" },
      { id: "q2_opt_c", text: "-1" },
      { id: "q2_opt_d", text: "1" },
    ],
    correctOptionId: "q2_opt_c",
    explanation: "Setting `top = -1` ensures the first push (`top++`) stores at index `0`.",
  },
  {
    id: "q3",
    prompt: "What is the time complexity of `push`, `pop`, and `peek` in BOTH Array and Linked-List stacks?",
    options: [
      { id: "q3_opt_a", text: "O(n)" },
      { id: "q3_opt_b", text: "O(1)" },
      { id: "q3_opt_c", text: "O(log n)" },
      { id: "q3_opt_d", text: "O(n^2)" },
    ],
    correctOptionId: "q3_opt_b",
    explanation: "Both implementations access only the TOP index/pointer without traversing other items.",
  },
  {
    id: "q4",
    prompt: "When does Stack Overflow occur in a bounded Array Stack of capacity MAX?",
    options: [
      { id: "q4_opt_a", text: "When popping with top == -1" },
      { id: "q4_opt_b", text: "When pushing while top == MAX - 1" },
      { id: "q4_opt_c", text: "When peeking at index 0" },
      { id: "q4_opt_d", text: "When calling isEmpty()" },
    ],
    correctOptionId: "q4_opt_b",
    explanation: "Index `MAX - 1` is the final valid slot; pushing again overflows array capacity.",
  },
  {
    id: "q5",
    prompt: "What is the postfix evaluation result of `5 3 2 * + 4 -`?",
    options: [
      { id: "q5_opt_a", text: "7 (3*2=6 -> 5+6=11 -> 11-4=7)" },
      { id: "q5_opt_b", text: "12" },
      { id: "q5_opt_c", text: "3" },
      { id: "q5_opt_d", text: "16" },
    ],
    correctOptionId: "q5_opt_a",
    explanation: "Operand stack pushes 5, 3, 2; `*` yields 6; `+` yields 11; `-` computes 11 - 4 = 7.",
  },
  {
    id: "q6",
    prompt: "How many disk moves does Tower of Hanoi require for N = 3 disks?",
    options: [
      { id: "q6_opt_a", text: "3 moves" },
      { id: "q6_opt_b", text: "6 moves" },
      { id: "q6_opt_c", text: "7 moves (2^3 - 1)" },
      { id: "q6_opt_d", text: "8 moves (2^3)" },
    ],
    correctOptionId: "q6_opt_c",
    explanation: "Optimal Tower of Hanoi takes 2^N - 1 moves: for N = 3, 2^3 - 1 = 7 moves.",
  },
];

export interface StackTutorPrompt {
  id: string;
  category: "Core Stack" | "Array vs Linked" | "Expressions" | "Recursion";
  question: string;
  curatedAnswer: string;
}

export const STACK_TUTOR_PROMPTS: StackTutorPrompt[] = [
  {
    id: "tutor-stack-arr-vs-ll",
    category: "Array vs Linked",
    question: "Should I choose an Array Stack or a Linked-List Stack?",
    curatedAnswer:
      "### Choosing Between Array and Linked-List Stacks\n\n- **Array Stack:** Fixed maximum size (`MAX`), zero pointer overhead per element, cache-friendly contiguous slots, can suffer **Stack Overflow**.\n- **Linked-List Stack:** Dynamic growth via `malloc()`/`free()`, never overflows unless system heap runs out, costs 1 extra `next` pointer per node.\n\nBoth execute `push`, `pop`, and `peek` in **O(1)** time!",
  },
  {
    id: "tutor-stack-top-minus-one",
    category: "Core Stack",
    question: "Why do Array Stacks initialize top = -1 instead of 0?",
    curatedAnswer:
      "### Why top Starts at -1\n\nArray indices in C start at `0`. If `top` tracks the index of the **current topmost element**:\n- When `top = 0`, 1 item is already stored at `stack[0]`!\n- Therefore `top = -1` means zero elements are stored (`isEmpty() == true`).\n- Pushing increments `top` (`-1 -> 0`) and stores at `stack[0]`.",
  },
  {
    id: "tutor-stack-postfix",
    category: "Expressions",
    question: "Why do compilers prefer Postfix (Reverse Polish) over Infix expressions?",
    curatedAnswer:
      "### Why Postfix Needs Zero Parentheses\n\nInfix `A + B * C` requires precedence tables and backtracking to see whether `*` comes after `+`. Postfix `A B C * +` orders operators exactly when their operands are ready! An operand stack evaluates any postfix expression in **one O(n) left-to-right pass** without recursion or lookahead.",
  },
  {
    id: "tutor-stack-prefix-eval",
    category: "Expressions",
    question: "Why does Prefix Evaluation pop LEFT before RIGHT, unlike Postfix?",
    curatedAnswer:
      "### Direction Reverses Pop Order!\n\n- **Postfix** (`5 4 -`, scanned Left -> Right): pushes `5`, then `4` (4 is on top!). First `pop()` is **right** (`4`), second `pop()` is **left** (`5`) -> `5 - 4 = 1`.\n- **Prefix** (`- 5 4`, scanned Right -> Left): pushes `4`, then `5` (`5` is on top!). First `pop()` is **left** (`5`), second `pop()` is **right** (`4`) -> `5 - 4 = 1`.",
  },
  {
    id: "tutor-stack-hanoi",
    category: "Recursion",
    question: "How is Tower of Hanoi connected to Stacks and Recursion?",
    curatedAnswer:
      "### Call Stack + Rod Stacks\n\n1. **System Call Stack:** Calling `hanoi(n - 1, ...)` pushes an activation frame onto the runtime stack until reaching base case `n == 1`, then frames unwind in LIFO order.\n2. **Physical Rod Stacks:** Each peg (`A`, `B`, `C`) is itself a stack of disks — you can only pop or push the topmost disk on any rod!",
  },
];

export interface StackTutorAdapter {
  mode: "curated_offline";
  isLiveConnected: boolean;
  listPrompts: () => StackTutorPrompt[];
  getPromptById: (id: string) => StackTutorPrompt | undefined;
}

export const offlineStackTutorAdapter: StackTutorAdapter = {
  mode: "curated_offline",
  isLiveConnected: false,
  listPrompts: () => STACK_TUTOR_PROMPTS,
  getPromptById: (id: string) => STACK_TUTOR_PROMPTS.find((p) => p.id === id),
};
