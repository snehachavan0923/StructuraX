import type {
  BlockStatus,
  PointerStatus,
  StaticVariable,
} from "./memorySimulation";

export interface ConceptModule {
  id: string;
  number: string;
  title: string;
  summary: string;
  analogyTitle: string;
  analogyText: string;
  keyPoints: string[];
  cLines: { code: string; meaning: string }[];
  optionalTechnicalNote: string;
}

export interface AnimationStepFrame {
  title: string;
  description: string;
  pointerBefore: string;
  pointerAfter: string;
  codeLine: string;
  optionalNote: string;
  staticVars: StaticVariable[];
  stackFrames: {
    frameName: string;
    active: boolean;
    vars: {
      name: string;
      address: string;
      value: string;
      pointsTo?: string | null;
      status: PointerStatus;
    }[];
  }[];
  heapBlocks: {
    id: string;
    address: string;
    sizeLabel: string;
    cells: string[];
    status: BlockStatus;
    highlighted?: boolean;
  }[];
}

export interface AnimationScenario {
  id: string;
  title: string;
  badge: string;
  summary: string;
  steps: AnimationStepFrame[];
}

export interface PredictionChallenge {
  id: string;
  title: string;
  prompt: string;
  codeContext: string;
  preState: {
    stackVar: string;
    stackAddr: string;
    stackValue: string;
    heapAddr: string;
    heapCells: string[];
    heapStatusLabel: string;
  };
  postState: {
    stackVar: string;
    stackAddr: string;
    stackValue: string;
    heapAddr: string;
    heapCells: string[];
    heapStatusLabel: string;
  };
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface DebugChallenge {
  id: string;
  bugType: string;
  severity: "Critical" | "High";
  title: string;
  symptom: string;
  brokenCode: string;
  fixedCode: string;
  brokenDiagram: {
    stackLabel: string;
    stackValue: string;
    stackStatus: PointerStatus;
    heapAddr: string;
    heapCells: string[];
    heapStatus: BlockStatus;
    hazardLabel: string;
  };
  fixedDiagram: {
    stackLabel: string;
    stackValue: string;
    stackStatus: PointerStatus;
    heapAddr: string;
    heapCells: string[];
    heapStatus: BlockStatus;
    resolvedLabel: string;
  };
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  scenarioCode?: string;
  options: {
    id: string;
    text: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export interface TutorPromptItem {
  id: string;
  category: "Allocation" | "Safety" | "Architecture" | "Debugging";
  question: string;
  shortAnswer: string;
  deepExplanation: string;
  keyTakeaway: string;
}

export const CONCEPT_MODULES: ConceptModule[] = [
  {
    id: "static-vs-dynamic",
    number: "01",
    title: "Static vs Dynamic Memory",
    summary:
      "Static and Stack variables have fixed sizes chosen before a block runs. Dynamic allocation lets your program request flexible Heap memory while it is running.",
    analogyTitle: "Fixed Train Seat vs On-Demand Storage Locker",
    analogyText:
      "Booking a 4-seat table ahead of time is fast and automatic, but if 10 people show up you cannot expand it. Renting lockers at runtime lets you request the exact space you need and return it later.",
    keyPoints: [
      "Static variables are created once when the program starts and last until it ends.",
      "Stack variables live inside a function and disappear automatically when the function returns.",
      "Dynamic Heap blocks are requested at runtime and stay alive until you call free().",
    ],
    cLines: [
      { code: "static int total = 0;", meaning: "Lives in Static memory for the entire program run." },
      { code: "int count = 4;", meaning: "Lives on the Stack only while this function is running." },
      { code: "int *arr = malloc(n * 4);", meaning: "Requests n boxes (4 bytes each) on the Heap at runtime." },
    ],
    optionalTechnicalNote:
      "In C, these correspond to static storage duration (.data/.bss), automatic storage duration (Stack frames), and allocated storage duration (Heap).",
  },
  {
    id: "stack-vs-heap",
    number: "02",
    title: "Stack vs Heap",
    summary:
      "The Stack automatically cleans up each function's local variables when it finishes. The Heap keeps your memory alive across functions until you explicitly release it.",
    analogyTitle: "Cafeteria Plate Stack vs Storage Warehouse",
    analogyText:
      "Plates on a spring stack come off in reverse order automatically. A storage warehouse holds boxes in any spot for as long as you keep the key.",
    keyPoints: [
      "Stack memory is fast and automatic, but disappears as soon as a function returns.",
      "Heap memory stays valid after the creating function ends, as long as you return its pointer.",
      "Use the Stack for small temporary variables; use the Heap for flexible or long-lived data.",
    ],
    cLines: [
      { code: "int* makeBox(void) {", meaning: "Starts a function that returns a pointer." },
      { code: "  int *p = malloc(sizeof(int));", meaning: "Creates a Heap block that outlives makeBox()." },
      { code: "  return p;", meaning: "Returns the Heap address safely to the caller." },
    ],
    optionalTechnicalNote:
      "Stack frames grow downward in LIFO order with fixed thread limits; Heap blocks are managed separately and persist across function returns.",
  },
  {
    id: "layout-lifetime",
    number: "03",
    title: "Memory Layout & Lifetime",
    summary:
      "A running program divides memory into four zones: Program Code, Static Variables, the Heap, and the Stack. Knowing where data lives tells you when it disappears.",
    analogyTitle: "Four Floors of a Building",
    analogyText:
      "Floor 1 stores the instruction manual (Code), Floor 2 holds building-wide records (Static), Floor 3 is flexible storage (Heap), and Floor 4 holds temporary workbenches (Stack).",
    keyPoints: [
      "Code holds compiled instructions (read-only).",
      "Static holds global and static variables for the full program run.",
      "Heap holds dynamic blocks until free() is called.",
      "Stack holds active function variables and cleans them up on return.",
    ],
    cLines: [
      { code: "int globalMax = 10;", meaning: "Stored in Static memory (lives the whole run)." },
      { code: "int local = 5;", meaning: "Stored on the Stack (removed when function ends)." },
      { code: "int *dyn = calloc(2, 4);", meaning: "dyn sits on the Stack, pointing to a Heap block." },
    ],
    optionalTechnicalNote:
      "Returning the address of a local Stack variable (&local) leaves a dangling pointer because that Stack frame is popped upon return.",
  },
  {
    id: "pointers-null",
    number: "04",
    title: "Pointers, Addresses & NULL",
    summary:
      "A pointer is a variable that stores the location (address) of another piece of memory instead of holding the data itself. NULL means the pointer points nowhere.",
    analogyTitle: "Locker Key vs Locker Contents",
    analogyText:
      "A pointer is like a key tag with a locker number (0x2000) written on it. NULL is a blank tag meaning 'no locker assigned yet'.",
    keyPoints: [
      "&x gives the location of variable x.",
      "*ptr follows the pointer arrow to read or change the value stored there.",
      "NULL means the pointer currently points to nothing—always check ptr != NULL before using *ptr.",
    ],
    cLines: [
      { code: "int *ptr = NULL;", meaning: "Creates a pointer that safely points nowhere." },
      { code: "ptr = malloc(sizeof(int));", meaning: "Stores the new Heap block's address inside ptr." },
      { code: "if (ptr != NULL) *ptr = 42;", meaning: "Checks ptr is valid, then writes 42 into the block." },
    ],
    optionalTechnicalNote:
      "On 64-bit systems like Apple Silicon, a pointer variable takes 8 bytes on the Stack regardless of the size of the Heap block it points to.",
  },
  {
    id: "allocator-primitives",
    number: "05",
    title: "malloc(), calloc(), realloc() & free()",
    summary:
      "These four functions let you create, zero-initialize, resize, and release Heap memory blocks.",
    analogyTitle: "Blank Box, Clean Box, Bigger Box, Return Box",
    analogyText:
      "malloc gives uninitialized boxes (?); calloc gives boxes wiped clean to 0; realloc resizes in place or moves your items to a larger spot; free hands the boxes back.",
    keyPoints: [
      "malloc(bytes) reserves memory, but its contents are uninitialized (?) — never assume zeros.",
      "calloc(count, size) reserves memory and sets every box to 0.",
      "realloc(ptr, newBytes) may expand in place OR move your data to a new location.",
      "free(ptr) releases the memory, and you should then set ptr = NULL yourself.",
    ],
    cLines: [
      { code: "int *a = malloc(12);", meaning: "Reserves 3 uninitialized (?) integer boxes." },
      { code: "int *b = calloc(3, 4);", meaning: "Reserves 3 integer boxes initialized to 0." },
      { code: "int *tmp = realloc(b, 20);", meaning: "Resizes b to 5 boxes (in place or at a new block)." },
      { code: "free(b); b = NULL;", meaning: "Releases b's block, then clears b to NULL." },
    ],
    optionalTechnicalNote:
      "Always capture realloc() in a temporary pointer (tmp = realloc(b, ...)) so that if resizing fails and returns NULL, you do not lose the original pointer b.",
  },
  {
    id: "leaks-dangling",
    number: "06",
    title: "Memory Leaks & Dangling Pointers",
    summary:
      "Two opposite mistakes happen with Heap memory: losing your pointer before calling free() (Leak), or keeping a pointer after calling free() (Dangling).",
    analogyTitle: "Lost Key vs Expired Keycard",
    analogyText:
      "Throwing away your locker key without checking out leaves the locker stuck full (Memory Leak). Checking out while keeping the keycard lets you try opening a released locker (Dangling Pointer).",
    keyPoints: [
      "Memory Leak: No pointer points to an allocated block anymore, so it can never be freed.",
      "Dangling Pointer: free(ptr) released the block, but ptr still holds the old address.",
      "free(ptr) does NOT automatically set ptr to NULL — you must write ptr = NULL yourself.",
    ],
    cLines: [
      { code: "free(ptr);", meaning: "Releases the Heap block; ptr still holds the old address!" },
      { code: "ptr = NULL;", meaning: "Clears ptr so it can no longer accidentally touch freed memory." },
    ],
    optionalTechnicalNote:
      "Dereferencing a dangling pointer causes Use-After-Free bugs; calling free() twice on the same non-NULL address causes a Double Free error.",
  },
];

export const ANIMATION_SCENARIOS: AnimationScenario[] = [
  {
    id: "anim-static-stack",
    title: "Static & Stack Lifetime",
    badge: "Lifetime",
    summary: "Watch how Static memory stays forever while a Stack frame disappears when a function returns.",
    steps: [
      {
        title: "Program Starts (Static Variable Loaded)",
        description: "MAX_ITEMS = 8 is placed in Static memory before main() starts. main() has local variable total = 0 on the Stack.",
        pointerBefore: "Program starting",
        pointerAfter: "Static MAX_ITEMS = 8",
        codeLine: "static int MAX_ITEMS = 8;",
        optionalNote: "Static variables live until the program exits.",
        staticVars: [
          { name: "MAX_ITEMS", type: "int", address: "0x0400", value: "8", segment: ".data" },
        ],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "total", address: "0x7FF0", value: "0", status: "valid", pointsTo: null }],
          },
        ],
        heapBlocks: [],
      },
      {
        title: "helper() Is Called — New Stack Frame Added",
        description: "Calling helper() creates temporary boxes buf[0] = 12 and buf[1] = 24 on top of the Stack.",
        pointerBefore: "Only main() on Stack",
        pointerAfter: "helper() pushed on Stack",
        codeLine: "void helper() { int buf[2] = {12, 24}; }",
        optionalNote: "Each function call gets its own temporary Stack workspace.",
        staticVars: [
          { name: "MAX_ITEMS", type: "int", address: "0x0400", value: "8", segment: ".data" },
        ],
        stackFrames: [
          {
            frameName: "main()",
            active: false,
            vars: [{ name: "total", address: "0x7FF0", value: "0", status: "valid", pointsTo: null }],
          },
          {
            frameName: "helper()",
            active: true,
            vars: [
              { name: "buf[0]", address: "0x7FE4", value: "12", status: "valid", pointsTo: null },
              { name: "buf[1]", address: "0x7FE0", value: "24", status: "valid", pointsTo: null },
            ],
          },
        ],
        heapBlocks: [],
      },
      {
        title: "helper() Finishes — Stack Frame Automatically Removed",
        description: "When helper() returns, its Stack variables vanish automatically. Static MAX_ITEMS stays untouched.",
        pointerBefore: "helper() active",
        pointerAfter: "helper() removed; MAX_ITEMS stays",
        codeLine: "return; // helper() cleaned up automatically",
        optionalNote: "Because helper()'s Stack frame disappears, returning &buf[0] would point to invalid memory.",
        staticVars: [
          { name: "MAX_ITEMS", type: "int", address: "0x0400", value: "8", segment: ".data" },
        ],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "total", address: "0x7FF0", value: "36", status: "valid", pointsTo: null }],
          },
        ],
        heapBlocks: [],
      },
    ],
  },
  {
    id: "anim-malloc",
    title: "malloc() vs Uninitialized Memory",
    badge: "malloc",
    summary: "See malloc() create uninitialized (?) boxes that must be written before reading.",
    steps: [
      {
        title: "Create a NULL Pointer",
        description: "Pointer ptr starts on the Stack set to NULL, so it points nowhere yet.",
        pointerBefore: "(none)",
        pointerAfter: "ptr → NULL",
        codeLine: "int *ptr = NULL;",
        optionalNote: "Starting pointers at NULL makes it obvious they are not pointing to a block yet.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
        ],
        heapBlocks: [],
      },
      {
        title: "malloc() Reserves 3 Uninitialized Boxes",
        description: "ptr now points to the newly allocated memory at 0x2000. Its 3 boxes are uninitialized (?) — malloc() does NOT set them to zero.",
        pointerBefore: "ptr → NULL",
        pointerAfter: "ptr → 0x2000 (3 uninitialized boxes)",
        codeLine: "ptr = malloc(3 * sizeof(int));",
        optionalNote: "Never assume malloc() memory contains zeros or predictable old values.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" }],
          },
        ],
        heapBlocks: [
          {
            id: "b1",
            address: "0x2000",
            sizeLabel: "12B (3 ints)",
            cells: ["?", "?", "?"],
            status: "uninitialized",
            highlighted: true,
          },
        ],
      },
      {
        title: "Write Values Through ptr",
        description: "Writing 10, 20, and 30 fills the 3 boxes. The block is now initialized, and ptr still points to 0x2000.",
        pointerBefore: "ptr → 0x2000 [?, ?, ?]",
        pointerAfter: "ptr → 0x2000 [10, 20, 30]",
        codeLine: "ptr[0] = 10; ptr[1] = 20; ptr[2] = 30;",
        optionalNote: "Each index ptr[i] updates one 4-byte integer box inside the block.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" }],
          },
        ],
        heapBlocks: [
          {
            id: "b1",
            address: "0x2000",
            sizeLabel: "12B (3 ints)",
            cells: ["10", "20", "30"],
            status: "allocated",
            highlighted: true,
          },
        ],
      },
    ],
  },
  {
    id: "anim-calloc",
    title: "calloc() Zero-Initialization",
    badge: "calloc",
    summary: "Compare calloc() with malloc(): every allocated box starts at 0.",
    steps: [
      {
        title: "Pointer Starts at NULL",
        description: "Pointer scores starts on the Stack pointing nowhere (NULL).",
        pointerBefore: "(none)",
        pointerAfter: "scores → NULL",
        codeLine: "int *scores = NULL;",
        optionalNote: "calloc(count, size) takes how many items and the size of each item.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "scores", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
        ],
        heapBlocks: [],
      },
      {
        title: "calloc() Allocates & Clears Every Box to 0",
        description: "scores now points to 0x2000, and all 4 boxes contain zero immediately.",
        pointerBefore: "scores → NULL",
        pointerAfter: "scores → 0x2000 [0, 0, 0, 0]",
        codeLine: "scores = calloc(4, sizeof(int));",
        optionalNote: "Unlike malloc(), calloc() guarantees all allocated bytes are initialized to 0.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "scores", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" }],
          },
        ],
        heapBlocks: [
          {
            id: "b1",
            address: "0x2000",
            sizeLabel: "16B (4 ints)",
            cells: ["0", "0", "0", "0"],
            status: "allocated",
            highlighted: true,
          },
        ],
      },
    ],
  },
  {
    id: "anim-pointer-ref",
    title: "Pointer Surviving a Function Return",
    badge: "Pointers",
    summary: "Watch a Heap block stay alive after its creating function ends because the pointer is returned.",
    steps: [
      {
        title: "createBlock() Allocates on the Heap",
        description: "Inside createBlock(), p points to a new 2-box block [42, 99] at 0x2010 on the Heap.",
        pointerBefore: "result → NULL (in main)",
        pointerAfter: "p → 0x2010 (in createBlock)",
        codeLine: "int *p = malloc(8); p[0] = 42; p[1] = 99;",
        optionalNote: "Even though p is a local Stack variable, the block it points to is on the Heap.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: false,
            vars: [{ name: "result", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
          {
            frameName: "createBlock()",
            active: true,
            vars: [{ name: "p", address: "0x7FE4", value: "0x2010", pointsTo: "0x2010", status: "valid" }],
          },
        ],
        heapBlocks: [
          {
            id: "b1",
            address: "0x2010",
            sizeLabel: "8B (2 ints)",
            cells: ["42", "99"],
            status: "allocated",
            highlighted: true,
          },
        ],
      },
      {
        title: "Pointer Copied to main() Before createBlock() Ends",
        description: "createBlock() finishes and disappears from the Stack, but result in main() now points to 0x2010. The Heap block is still safe!",
        pointerBefore: "p → 0x2010",
        pointerAfter: "result → 0x2010",
        codeLine: "result = createBlock();",
        optionalNote: "Heap memory stays alive across functions until free(result) is called.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "result", address: "0x7FF0", value: "0x2010", pointsTo: "0x2010", status: "valid" }],
          },
        ],
        heapBlocks: [
          {
            id: "b1",
            address: "0x2010",
            sizeLabel: "8B (2 ints)",
            cells: ["42", "99"],
            status: "allocated",
            highlighted: true,
          },
        ],
      },
    ],
  },
  {
    id: "anim-realloc",
    title: "realloc() — Resize or Move",
    badge: "realloc",
    summary: "See what happens when a block cannot grow in place and realloc() moves it to a larger spot.",
    steps: [
      {
        title: "Space Next to Block 0x2000 Is Busy",
        description: "Pointer a points to [10, 20] at 0x2000. Right next to it sits b's block at 0x2008, so a cannot grow in place.",
        pointerBefore: "a → 0x2000 [10, 20]",
        pointerAfter: "b blocks 0x2008",
        codeLine: "// a -> 0x2000 (8B), b -> 0x2008 (8B)",
        optionalNote: "If space next to a had been empty, realloc() could have grown a in place without moving.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [
              { name: "a", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" },
              { name: "b", address: "0x7FE8", value: "0x2008", pointsTo: "0x2008", status: "valid" },
            ],
          },
        ],
        heapBlocks: [
          { id: "a", address: "0x2000", sizeLabel: "8B", cells: ["10", "20"], status: "allocated", highlighted: true },
          { id: "b", address: "0x2008", sizeLabel: "8B", cells: ["99", "88"], status: "allocated" },
        ],
      },
      {
        title: "New Larger Block Created & Data Copied",
        description: "realloc(a, 16) finds free space at 0x2010, creates a 4-box block, copies [10, 20], and leaves the 2 new boxes uninitialized (?).",
        pointerBefore: "a → 0x2000",
        pointerAfter: "tmp → 0x2010 [10, 20, ?, ?]",
        codeLine: "int *tmp = realloc(a, 16);",
        optionalNote: "Storing the result in tmp keeps a safe if realloc() fails and returns NULL.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [
              { name: "a", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" },
              { name: "b", address: "0x7FE8", value: "0x2008", pointsTo: "0x2008", status: "valid" },
              { name: "tmp", address: "0x7FE0", value: "0x2010", pointsTo: "0x2010", status: "valid" },
            ],
          },
        ],
        heapBlocks: [
          { id: "a", address: "0x2000", sizeLabel: "8B", cells: ["10", "20"], status: "allocated" },
          { id: "b", address: "0x2008", sizeLabel: "8B", cells: ["99", "88"], status: "allocated" },
          { id: "a2", address: "0x2010", sizeLabel: "16B", cells: ["10", "20", "?", "?"], status: "allocated", highlighted: true },
        ],
      },
      {
        title: "Old Block Released & Pointer Updated",
        description: "The old block at 0x2000 is automatically released, and a = tmp now points to the moved block at 0x2010.",
        pointerBefore: "a → 0x2000",
        pointerAfter: "a → 0x2010 (0x2000 freed)",
        codeLine: "a = tmp; // a now points to 0x2010",
        optionalNote: "Always update your pointer to the address returned by realloc().",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [
              { name: "a", address: "0x7FF0", value: "0x2010", pointsTo: "0x2010", status: "valid" },
              { name: "b", address: "0x7FE8", value: "0x2008", pointsTo: "0x2008", status: "valid" },
            ],
          },
        ],
        heapBlocks: [
          { id: "a", address: "0x2000", sizeLabel: "8B", cells: ["—", "—"], status: "freed" },
          { id: "b", address: "0x2008", sizeLabel: "8B", cells: ["99", "88"], status: "allocated" },
          { id: "a2", address: "0x2010", sizeLabel: "16B", cells: ["10", "20", "?", "?"], status: "allocated", highlighted: true },
        ],
      },
    ],
  },
  {
    id: "anim-free-null",
    title: "free() & Setting NULL Safely",
    badge: "free",
    summary: "See why free(ptr) releases memory while leaving ptr unchanged until you set ptr = NULL.",
    steps: [
      {
        title: "Allocated Block in Use",
        description: "ptr points to an active 2-box block [15, 30] at 0x2000.",
        pointerBefore: "ptr → 0x2000",
        pointerAfter: "ptr → 0x2000 [15, 30]",
        codeLine: "// Active block at 0x2000",
        optionalNote: "Memory is currently valid and safe to use.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "0x2000", pointsTo: "0x2000", status: "valid" }],
          },
        ],
        heapBlocks: [
          { id: "b1", address: "0x2000", sizeLabel: "8B", cells: ["15", "30"], status: "allocated" },
        ],
      },
      {
        title: "free(ptr) Releases Block (ptr Still Points There!)",
        description: "The memory at 0x2000 has been released, but free(ptr) does NOT set ptr to NULL. Right now ptr is a dangling pointer!",
        pointerBefore: "ptr → 0x2000 (valid)",
        pointerAfter: "ptr → 0x2000 (Dangling!)",
        codeLine: "free(ptr); // Block freed, ptr STILL holds 0x2000",
        optionalNote: "Because free() only receives a copy of the address, it cannot clear your ptr variable.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "0x2000 (!)", pointsTo: "0x2000", status: "dangling" }],
          },
        ],
        heapBlocks: [
          { id: "b1", address: "0x2000", sizeLabel: "8B", cells: ["—", "—"], status: "freed", highlighted: true },
        ],
      },
      {
        title: "Separate Step: Set ptr = NULL",
        description: "The memory has been released. The pointer is now NULL, making accidental reuse impossible.",
        pointerBefore: "ptr → 0x2000 (Dangling!)",
        pointerAfter: "ptr → NULL",
        codeLine: "ptr = NULL; // Safe!",
        optionalNote: "Setting ptr = NULL right after free(ptr) prevents both Use-After-Free and Double Free.",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
        ],
        heapBlocks: [
          { id: "b1", address: "0x2000", sizeLabel: "8B", cells: ["—", "—"], status: "freed" },
        ],
      },
    ],
  },
];

export const PREDICTION_CHALLENGES: PredictionChallenge[] = [
  {
    id: "pred-malloc-contents",
    title: "What Does malloc() Put Inside the Boxes?",
    prompt: "After int *p = malloc(3 * sizeof(int)); succeeds, what is inside the 3 new boxes at 0x2000?",
    codeContext: "int *p = malloc(3 * sizeof(int));",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "NULL",
      heapAddr: "0x2000 (Pending 3 boxes)",
      heapCells: ["—", "—", "—"],
      heapStatusLabel: "Not allocated yet",
    },
    postState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (3 boxes)",
      heapCells: ["?", "?", "?"],
      heapStatusLabel: "Allocated (Uninitialized)",
    },
    options: [
      {
        id: "zeros",
        label: "[0, 0, 0] — malloc() automatically sets every box to zero",
        isCorrect: false,
        feedback: "Not quite. malloc() leaves memory uninitialized (?). Only calloc() sets every box to 0.",
      },
      {
        id: "indeterminate",
        label: "[?, ?, ?] — Uninitialized memory until your program writes values into it",
        isCorrect: true,
        feedback: "Correct! p now points to the newly allocated block at 0x2000, and its 3 boxes are uninitialized (?) until you assign values.",
      },
      {
        id: "nulls",
        label: "[NULL, NULL, NULL] — Pointer stays NULL until written",
        isCorrect: false,
        feedback: "Not quite. On success, p points to 0x2000 right away; the boxes themselves hold uninitialized memory.",
      },
    ],
  },
  {
    id: "pred-realloc-move",
    title: "What Happens When realloc() Cannot Grow in Place?",
    prompt: "Block p at 0x2000 holds [11, 22], and q already uses the space right after it (0x2008). What happens when tmp = realloc(p, 16) runs?",
    codeContext: "int *tmp = realloc(p, 16); // Space at 0x2008 is taken by q",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (2 boxes) | 0x2008 (q)",
      heapCells: ["11", "22"],
      heapStatusLabel: "Space next to p is busy",
    },
    postState: {
      stackVar: "tmp",
      stackAddr: "0x7FE8",
      stackValue: "0x2010",
      heapAddr: "0x2010 (4 boxes) | 0x2000 Freed",
      heapCells: ["11", "22", "?", "?"],
      heapStatusLabel: "Moved & Copied",
    },
    options: [
      {
        id: "overwrite-q",
        label: "It stays at 0x2000 and overwrites q's memory",
        isCorrect: false,
        feedback: "Not quite. Memory blocks never overwrite another active allocation. When space next to a block is busy, realloc() moves it.",
      },
      {
        id: "relocate-copy",
        label: "It allocates a larger block at 0x2010, copies [11, 22], and frees 0x2000",
        isCorrect: true,
        feedback: "Correct! Because 0x2008 was occupied, realloc() moved the allocation to 0x2010, copied your existing values [11, 22], and released 0x2000.",
      },
      {
        id: "always-null",
        label: "realloc() always returns NULL whenever the space next to p is taken",
        isCorrect: false,
        feedback: "Not quite. realloc() only returns NULL if there is no room anywhere in the Heap.",
      },
    ],
  },
  {
    id: "pred-free-value",
    title: "Where Does Pointer p Point Right After free(p)?",
    prompt: "Pointer p currently points to 0x2000. Right after free(p); runs (before any other line), what does p contain?",
    codeContext: "free(p);\n// Where does p point right here?",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (2 boxes)",
      heapCells: ["5", "10"],
      heapStatusLabel: "Allocated",
    },
    postState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000 (Dangling!)",
      heapAddr: "0x2000 (2 boxes)",
      heapCells: ["—", "—"],
      heapStatusLabel: "Freed",
    },
    options: [
      {
        id: "auto-null",
        label: "free(p) automatically changes p to NULL",
        isCorrect: false,
        feedback: "Not quite! free(p) releases the Heap block, but it never modifies your variable p. Setting p = NULL is a separate assignment.",
      },
      {
        id: "still-2000",
        label: "p still holds 0x2000, so p is now a dangling pointer",
        isCorrect: true,
        feedback: "Correct! The block at 0x2000 has been released, yet p still points to 0x2000 until you write p = NULL.",
      },
      {
        id: "zero-address",
        label: "p becomes uninitialized (?)",
        isCorrect: false,
        feedback: "Not quite. Variable p on the Stack was not modified—it keeps the old address 0x2000.",
      },
    ],
  },
  {
    id: "pred-stack-return",
    title: "Returning the Address of a Local Stack Variable",
    prompt: "makeScore() declares int x = 75; on the Stack and returns &x. What happens when makeScore() finishes?",
    codeContext: "int* makeScore() { int x = 75; return &x; }",
    preState: {
      stackVar: "x (inside makeScore)",
      stackAddr: "0x7FE4",
      stackValue: "75",
      heapAddr: "(Stack only — no Heap block)",
      heapCells: ["75"],
      heapStatusLabel: "Function running",
    },
    postState: {
      stackVar: "ptr (in main)",
      stackAddr: "0x7FF0",
      stackValue: "0x7FE4 (Invalid!)",
      heapAddr: "makeScore() removed",
      heapCells: ["?"],
      heapStatusLabel: "Stack Frame Gone",
    },
    options: [
      {
        id: "dangling-stack",
        label: "makeScore()'s Stack frame disappears, leaving ptr pointing to dead Stack memory",
        isCorrect: true,
        feedback: "Correct! Stack variables are removed when the function returns. Allocate on the Heap with malloc() or calloc() when data must survive.",
      },
      {
        id: "moves-to-heap",
        label: "C automatically moves x to the Heap when its address is returned",
        isCorrect: false,
        feedback: "Not quite. C never moves local Stack variables to the Heap automatically.",
      },
      {
        id: "static-safe",
        label: "x stays permanently in Static memory",
        isCorrect: false,
        feedback: "Not quite. Only variables declared with static or outside functions live in Static memory.",
      },
    ],
  },
  {
    id: "pred-oom-null",
    title: "When There Isn't Enough Heap Space",
    prompt: "The Heap only has 16 bytes free, and your program calls int *big = malloc(32);. What happens?",
    codeContext: "int *big = malloc(32); // Only 16B free",
    preState: {
      stackVar: "big",
      stackAddr: "0x7FF0",
      stackValue: "(waiting)",
      heapAddr: "Only 16B Free",
      heapCells: ["48B Used"],
      heapStatusLabel: "Almost Full",
    },
    postState: {
      stackVar: "big",
      stackAddr: "0x7FF0",
      stackValue: "NULL",
      heapAddr: "No New Block",
      heapCells: ["48B Used"],
      heapStatusLabel: "malloc() Returned NULL",
    },
    options: [
      {
        id: "returns-null",
        label: "malloc() returns NULL, so your code must check if (big != NULL) before using it",
        isCorrect: true,
        feedback: "Correct! When malloc() cannot give you the full size requested, it returns NULL so your program can handle it safely.",
      },
      {
        id: "partial-16",
        label: "malloc() silently gives you 16B instead of 32B",
        isCorrect: false,
        feedback: "Not quite. malloc() either grants the full requested size or returns NULL.",
      },
      {
        id: "frees-old",
        label: "malloc() automatically frees older Heap blocks to make room",
        isCorrect: false,
        feedback: "Not quite. C never frees Heap blocks automatically; old blocks stay until you call free().",
      },
    ],
  },
];

export const DEBUG_CHALLENGES: DebugChallenge[] = [
  {
    id: "dbg-memory-leak",
    bugType: "Memory Leak",
    severity: "Critical",
    title: "Old Block Lost When Pointer Changes",
    symptom:
      "Pointer buf pointed to 0x2000 (4 boxes), then was reassigned to a new block at 0x2010 without calling free(buf). Nobody points to 0x2000 anymore!",
    brokenCode:
      "int *buf = malloc(16);  // buf -> 0x2000\nbuf = malloc(8);        // LEAK! 0x2000 lost forever",
    fixedCode:
      "int *buf = malloc(16);  // buf -> 0x2000\nfree(buf);              // Release 0x2000 first\nbuf = malloc(8);        // Now buf -> 0x2010 safely",
    brokenDiagram: {
      stackLabel: "buf",
      stackValue: "0x2010",
      stackStatus: "valid",
      heapAddr: "0x2000 (16B)",
      heapCells: ["12", "44", "9", "7"],
      heapStatus: "leaked",
      hazardLabel: "MEMORY LEAK: Block 0x2000 is still allocated, but no pointer points to it",
    },
    fixedDiagram: {
      stackLabel: "buf",
      stackValue: "0x2010",
      stackStatus: "valid",
      heapAddr: "0x2000 (16B)",
      heapCells: ["—", "—", "—", "—"],
      heapStatus: "freed",
      resolvedLabel: "FIXED: Block 0x2000 was released before buf pointed to 0x2010",
    },
    options: [
      {
        id: "fix-free-first",
        label: "Call free(buf) before reassigning buf = malloc(8)",
        isCorrect: true,
        explanation:
          "Correct! Releasing 0x2000 before pointing buf elsewhere ensures no Heap block is stranded.",
      },
      {
        id: "fix-set-null",
        label: "Set buf = NULL before buf = malloc(8)",
        isCorrect: false,
        explanation:
          "Not quite. Setting buf = NULL without calling free(buf) still loses the only pointer to 0x2000 and leaks it.",
      },
      {
        id: "fix-calloc",
        label: "Use calloc(2, 4) for the second allocation instead",
        isCorrect: false,
        explanation:
          "Not quite. calloc() still allocates a brand-new block without releasing the first one.",
      },
    ],
  },
  {
    id: "dbg-dangling-pointer",
    bugType: "Dangling Pointer",
    severity: "Critical",
    title: "Pointer Still Holds Old Address After free()",
    symptom:
      "Block 0x2000 was released with free(ptr), yet ptr still holds 0x2000. Later, if (ptr != NULL) mistakenly thinks the block is still valid!",
    brokenCode:
      "free(ptr);\nif (ptr != NULL) { *ptr = 99; } // BUG: ptr still holds 0x2000!",
    fixedCode:
      "free(ptr);\nptr = NULL;\nif (ptr != NULL) { *ptr = 99; } // Safely skipped",
    brokenDiagram: {
      stackLabel: "ptr",
      stackValue: "0x2000 (!)",
      stackStatus: "dangling",
      heapAddr: "0x2000 (8B)",
      heapCells: ["—", "—"],
      heapStatus: "freed",
      hazardLabel: "DANGLING POINTER: Memory is freed, but ptr still points to 0x2000",
    },
    fixedDiagram: {
      stackLabel: "ptr",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "0x2000 (8B)",
      heapCells: ["—", "—"],
      heapStatus: "freed",
      resolvedLabel: "FIXED: The memory is released and ptr is now NULL",
    },
    options: [
      {
        id: "fix-null-ptr",
        label: "Set ptr = NULL right after free(ptr)",
        isCorrect: true,
        explanation:
          "Correct! free(ptr) does not change ptr automatically, so assigning ptr = NULL makes future NULL checks work properly.",
      },
      {
        id: "fix-free-again",
        label: "Call free(ptr) inside the if block too",
        isCorrect: false,
        explanation:
          "Not quite! Freeing the same address twice creates a Double Free bug.",
      },
      {
        id: "fix-realloc-zero",
        label: "Call realloc(ptr, 4) after free(ptr)",
        isCorrect: false,
        explanation:
          "Not quite. You cannot resize a block after it has already been freed.",
      },
    ],
  },
  {
    id: "dbg-double-free",
    bugType: "Double Free",
    severity: "Critical",
    title: "Releasing the Same Memory Block Twice",
    symptom:
      "Two parts of the function both call free(data) on 0x2020 without clearing data = NULL in between.",
    brokenCode:
      "free(data);     // Releases 0x2020\n// ... cleanup ...\nfree(data);     // BUG: Double Free on 0x2020!",
    fixedCode:
      "free(data);\ndata = NULL;    // Clear pointer\n// ... cleanup ...\nfree(data);     // Safe: free(NULL) does nothing",
    brokenDiagram: {
      stackLabel: "data",
      stackValue: "0x2020 (x2)",
      stackStatus: "dangling",
      heapAddr: "0x2020 (12B)",
      heapCells: ["!", "!", "!"],
      heapStatus: "freed",
      hazardLabel: "DOUBLE FREE: free(data) called twice on already-released 0x2020",
    },
    fixedDiagram: {
      stackLabel: "data",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "0x2020 (12B)",
      heapCells: ["—", "—", "—"],
      heapStatus: "freed",
      resolvedLabel: "FIXED: data = NULL makes any extra free(data) safely do nothing",
    },
    options: [
      {
        id: "fix-single-free-null",
        label: "Set data = NULL immediately after the first free(data) (or remove the duplicate free)",
        isCorrect: true,
        explanation:
          "Correct! Setting data = NULL ensures the block is freed only once and any extra free(NULL) is a safe no-op.",
      },
      {
        id: "fix-malloc-before-second",
        label: "Write *data = 0 before the second free(data)",
        isCorrect: false,
        explanation:
          "Not quite! Writing to *data after freeing it is unsafe, and the second free() still fails.",
      },
      {
        id: "fix-omit-all-free",
        label: "Remove both free(data) calls",
        isCorrect: false,
        explanation:
          "Not quite. Removing both free() calls fixes the double free by creating a Memory Leak instead.",
      },
    ],
  },
  {
    id: "dbg-invalid-access",
    bugType: "Invalid Memory Access",
    severity: "Critical",
    title: "Writing Through a NULL Pointer",
    symptom:
      "Pointer slotPtr is NULL (it points nowhere), yet the code tries to write slotPtr[0] = 55.",
    brokenCode:
      "int *slotPtr = NULL;\nslotPtr[0] = 55; // BUG: slotPtr points nowhere!",
    fixedCode:
      "int *slotPtr = malloc(sizeof(int));\nif (slotPtr != NULL) {\n  slotPtr[0] = 55;\n}",
    brokenDiagram: {
      stackLabel: "slotPtr",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "No Block Allocated",
      heapCells: ["×"],
      heapStatus: "freed",
      hazardLabel: "INVALID ACCESS: Tried to write through a NULL pointer",
    },
    fixedDiagram: {
      stackLabel: "slotPtr",
      stackValue: "0x2000",
      stackStatus: "valid",
      heapAddr: "0x2000 (4B)",
      heapCells: ["55"],
      heapStatus: "allocated",
      resolvedLabel: "FIXED: Allocated 4B and checked slotPtr != NULL before writing 55",
    },
    options: [
      {
        id: "fix-alloc-guard",
        label: "Allocate memory with malloc(sizeof(int)) and check slotPtr != NULL before writing",
        isCorrect: true,
        explanation:
          "Correct! A pointer must point to an allocated block — and pass a NULL check — before you read or write through it.",
      },
      {
        id: "fix-uninitialized",
        label: "Remove = NULL and leave int *slotPtr; uninitialized",
        isCorrect: false,
        explanation:
          "Not quite! An uninitialized pointer holds a random location, which is even more dangerous than NULL.",
      },
      {
        id: "fix-free-null",
        label: "Call free(slotPtr) before slotPtr[0] = 55",
        isCorrect: false,
        explanation:
          "Not quite. free(NULL) does nothing, so slotPtr still points nowhere.",
      },
    ],
  },
  {
    id: "dbg-buffer-boundary",
    bugType: "Buffer Boundary Violation",
    severity: "High",
    title: "Writing Past the End of a 3-Box Block",
    symptom:
      "Allocated 3 integer boxes (indices 0, 1, 2) at 0x2030, but the loop uses i <= 3 and writes to box [3] outside the block!",
    brokenCode:
      "int *arr = calloc(3, sizeof(int));\nfor (int i = 0; i <= 3; i++) arr[i] = i * 10; // i=3 is out of bounds!",
    fixedCode:
      "int *arr = calloc(3, sizeof(int));\nfor (int i = 0; i < 3; i++) arr[i] = i * 10;  // Indices 0, 1, 2 only",
    brokenDiagram: {
      stackLabel: "arr",
      stackValue: "0x2030",
      stackStatus: "valid",
      heapAddr: "0x2030 (3 boxes: 0..2)",
      heapCells: ["0", "10", "20", "OOB!"],
      heapStatus: "allocated",
      hazardLabel: "BOUNDARY VIOLATION: Index 3 steps outside the 3-box block",
    },
    fixedDiagram: {
      stackLabel: "arr",
      stackValue: "0x2030",
      stackStatus: "valid",
      heapAddr: "0x2030 (3 boxes: 0..2)",
      heapCells: ["0", "10", "20"],
      heapStatus: "allocated",
      resolvedLabel: "FIXED: Loop stops at i < 3 (valid boxes 0, 1, and 2)",
    },
    options: [
      {
        id: "fix-loop-bound",
        label: "Change the loop condition to i < 3 so it only writes boxes 0, 1, and 2",
        isCorrect: true,
        explanation:
          "Correct! A 3-box allocation only owns indices 0, 1, and 2. Using i < 3 keeps every write inside the block.",
      },
      {
        id: "fix-use-malloc",
        label: "Replace calloc(3, 4) with malloc(12)",
        isCorrect: false,
        explanation:
          "Not quite. malloc(12) still gives 3 boxes (0..2), so i <= 3 still writes past the end.",
      },
      {
        id: "fix-start-one",
        label: "Start the loop at i = 1 with i <= 3",
        isCorrect: false,
        explanation:
          "Not quite! Index 3 is still outside the 3-box block.",
      },
    ],
  },
];

export const MEMORY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "mq1",
    question:
      "Which memory region stores local variables declared inside a function and removes them automatically when the function returns?",
    options: [
      { id: "a", text: "The Stack (Automatic cleanup when function ends)" },
      { id: "b", text: "The Heap (Dynamic memory)" },
      { id: "c", text: "Static Memory (Lives for whole program)" },
      { id: "d", text: "Program Code (Read-only instructions)" },
    ],
    correctOptionId: "a",
    explanation:
      "Local variables without the static keyword live on the Stack and are cleaned up automatically as soon as their function returns.",
  },
  {
    id: "mq2",
    question:
      "What is the key difference between malloc(4 * sizeof(int)) and calloc(4, sizeof(int))?",
    options: [
      { id: "a", text: "malloc allocates on the Stack while calloc allocates on the Heap" },
      { id: "b", text: "calloc sets all allocated boxes to zero, whereas malloc leaves uninitialized memory" },
      { id: "c", text: "calloc does not require free() when you are done" },
      { id: "d", text: "malloc automatically resizes itself if you write past the end" },
    ],
    correctOptionId: "b",
    explanation:
      "Both allocate on the Heap and need free(), but calloc() initializes every box to 0 while malloc() leaves uninitialized contents.",
  },
  {
    id: "mq3",
    question:
      "Why is `ptr = realloc(ptr, newSize);` unsafe compared to saving the result in a temporary pointer first?",
    scenarioCode: "int *ptr = malloc(16);\nptr = realloc(ptr, 1000000000); // If it fails -> returns NULL",
    options: [
      { id: "a", text: "realloc() always triggers a Double Free on success" },
      { id: "b", text: "If realloc() fails and returns NULL, overwriting ptr erases your only pointer to the original block, causing a memory leak" },
      { id: "c", text: "realloc() can only shrink memory, never grow it" },
      { id: "d", text: "realloc() turns Stack variables into Static variables" },
    ],
    correctOptionId: "b",
    explanation:
      "Using `int *tmp = realloc(ptr, newSize);` ensures that if resizing fails and returns NULL, `ptr` still points to your original block.",
  },
  {
    id: "mq4",
    question:
      "Right after `free(p);` runs (without `p = NULL;`), what state is `p` in?",
    options: [
      { id: "a", text: "Memory Leak — the Heap block was never released" },
      { id: "b", text: "Dangling Pointer — the memory was released, but p still holds the old address" },
      { id: "c", text: "NULL Pointer — free() automatically changes p to NULL" },
      { id: "d", text: "Static Global — p moves to Static memory" },
    ],
    correctOptionId: "b",
    explanation:
      "free(p) releases the Heap block, but it does not change p. Setting p = NULL is a separate assignment you should write afterward.",
  },
  {
    id: "mq5",
    question:
      "How does `static int counter = 0;` differ from an ordinary local variable `int counter = 0;`?",
    options: [
      { id: "a", text: "static variables are allocated on the Heap with malloc" },
      { id: "b", text: "static variables live for the entire program run and keep their value between function calls" },
      { id: "c", text: "Ordinary local variables live longer than static variables" },
      { id: "d", text: "There is no difference in lifetime or where they live" },
    ],
    correctOptionId: "b",
    explanation:
      "Static variables stay alive for the entire program run, whereas ordinary local Stack variables are recreated and destroyed on every function call.",
  },
  {
    id: "mq6",
    question:
      "You allocate 5 integer boxes with `int *nums = calloc(5, sizeof(int));`. Which write steps outside the allocated block?",
    options: [
      { id: "a", text: "nums[0] = 10;" },
      { id: "b", text: "nums[4] = 50;" },
      { id: "c", text: "nums[5] = 60;" },
      { id: "d", text: "nums[2] = 30;" },
    ],
    correctOptionId: "c",
    explanation:
      "5 boxes use indices 0, 1, 2, 3, and 4. Writing to nums[5] steps past the end of the block (a Buffer Boundary Violation).",
  },
];

export const TUTOR_PROMPTS: TutorPromptItem[] = [
  {
    id: "tutor-malloc-vs-calloc",
    category: "Allocation",
    question: "Why does malloc() leave boxes uninitialized (?) while calloc() sets them to 0?",
    shortAnswer: "malloc() hands you raw memory quickly without clearing it; calloc() clears every box to 0.",
    deepExplanation:
      "If you are about to fill an array with your own data right away, clearing every box to zero first takes extra time—so malloc() skips that step and leaves uninitialized contents. When you want safe starting zeros (for counters or flags), calloc(count, size) allocates the boxes and clears every byte to 0.",
    keyTakeaway: "Write values into malloc() memory before reading from it.",
  },
  {
    id: "tutor-leak-vs-dangling",
    category: "Safety",
    question: "What is the difference between a Memory Leak and a Dangling Pointer?",
    shortAnswer: "A Memory Leak loses all pointers to an active block; a Dangling Pointer still points to a block that was already freed.",
    deepExplanation:
      "With a Memory Leak, the Heap block is still marked in use, but every pointer to it was overwritten or disappeared—so you can never free it. With a Dangling Pointer, free() already released the block, yet your pointer variable still holds that old address.",
    keyTakeaway: "Call free(ptr) before losing the pointer, and set ptr = NULL right after free(ptr).",
  },
  {
    id: "tutor-realloc-move",
    category: "Allocation",
    question: "Why does realloc() sometimes keep the same address and sometimes move the block?",
    shortAnswer: "It grows in place if the space right next to your block is free; otherwise it moves your data to a larger spot.",
    deepExplanation:
      "If free Heap space sits immediately after your block, realloc() simply extends the block at the same address. If another allocation sits right next to it, realloc() finds a bigger open spot, copies your existing values over, releases the old block, and returns the new address.",
    keyTakeaway: "Always store realloc()'s return value in a temporary pointer first: tmp = realloc(ptr, newSize).",
  },
  {
    id: "tutor-stack-return",
    category: "Architecture",
    question: "Why shouldn't a function return the address of a local Stack variable (&x)?",
    shortAnswer: "Local Stack variables disappear when the function finishes, so the returned pointer points to dead memory.",
    deepExplanation:
      "When a function ends, its Stack frame is removed so the next function can reuse that space. Any pointer pointing to &x becomes invalid right away. If data needs to outlive the function that created it, allocate it on the Heap with malloc() or calloc().",
    keyTakeaway: "Stack variables end when the function returns; Heap blocks live until free().",
  },
  {
    id: "tutor-free-null",
    category: "Safety",
    question: "Does calling free(ptr) automatically change ptr to NULL?",
    shortAnswer: "No — free(ptr) only releases the Heap block. Setting ptr = NULL is a separate step you write yourself.",
    deepExplanation:
      "free() only receives the address stored inside ptr, not permission to change the ptr variable itself. After free(ptr) runs, the Heap block is released while ptr still holds the old address until you explicitly write ptr = NULL.",
    keyTakeaway: "Always pair free(ptr); with ptr = NULL;.",
  },
  {
    id: "tutor-boundary-double-free",
    category: "Debugging",
    question: "How can I avoid stepping past a block's boundary or freeing memory twice?",
    shortAnswer: "Keep track of how many boxes you allocated (indices 0 to count - 1), and set ptr = NULL after calling free(ptr).",
    deepExplanation:
      "A pointer only remembers where a block starts—not how many boxes it holds. Always check that your index is from 0 up to count - 1. And if you set ptr = NULL right after free(ptr), any accidental second free(ptr) is safely ignored because free(NULL) does nothing.",
    keyTakeaway: "Check indices (0 <= i < count) and always clear ptr = NULL after free(ptr).",
  },
];

export interface TutorAdapter {
  mode: "curated_offline" | "gemini_api";
  askCurated: (promptId: string) => TutorPromptItem | undefined;
  listPrompts: () => TutorPromptItem[];
}

export const offlineMemoryTutorAdapter: TutorAdapter = {
  mode: "curated_offline",
  askCurated: (promptId) => TUTOR_PROMPTS.find((item) => item.id === promptId),
  listPrompts: () => TUTOR_PROMPTS,
};
