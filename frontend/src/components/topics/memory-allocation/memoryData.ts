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
  beginnerTakeaways: string[];
  technicalDetails: string[];
  cSnippet: string;
}

export interface AnimationStepFrame {
  title: string;
  description: string;
  technicalNote: string;
  codeLine: string;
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
    title: "Static vs Dynamic Memory Allocation",
    summary:
      "Static and automatic allocations have fixed sizes known before a block runs, whereas dynamic allocation requests flexible heap memory at runtime.",
    analogyTitle: "Reserved Train Seat vs On-Demand Rental Locker",
    analogyText:
      "Booking a fixed 4-seat compartment before a trip is fast and automatic, but if 10 friends arrive later you are stuck. Renting lockers at runtime lets you acquire or release exact capacity as demand changes.",
    beginnerTakeaways: [
      "Static/global variables exist for the entire program run with fixed size.",
      "Automatic local variables live on the Stack only while their function runs.",
      "Dynamic heap allocations are requested at runtime and persist until freed.",
    ],
    technicalDetails: [
      "Static storage duration (.data / .bss) is allocated at load time and persists until process exit.",
      "Automatic storage duration lives in Stack frames (pushed on call, popped on return).",
      "Allocated storage duration lives on the Heap via malloc/calloc/realloc and requires explicit free().",
    ],
    cSnippet:
      "static int total = 0;          // .bss (program lifetime)\nint count = 4;                 // Stack frame (auto cleanup)\nint *arr = malloc(n * 4);      // Heap (manual lifetime)",
  },
  {
    id: "stack-vs-heap",
    number: "02",
    title: "Stack vs Heap Regions",
    summary:
      "The Call Stack manages short-lived function frames in strict LIFO order, while the Heap is a flexible pool for variable-sized, long-lived data.",
    analogyTitle: "Cafeteria Plate Dispenser vs Warehouse Floor",
    analogyText:
      "The Stack works like a spring-loaded plate stack—only the top frame is active and leaves automatically when a function returns. The Heap is a warehouse where blocks can be rented and returned in any order.",
    beginnerTakeaways: [
      "Stack allocation is nearly instant (just moves the stack pointer).",
      "Stack variables vanish automatically when a function returns.",
      "Heap memory stays alive across function boundaries until you call free().",
    ],
    technicalDetails: [
      "Stack frames grow downward from high virtual addresses (e.g., 0x7FF0) with bounded capacity (risk of Stack Overflow on deep recursion).",
      "Heap grows upward from lower addresses (e.g., 0x2000) and is managed by an allocator free-list.",
      "Heap allocations incur allocator metadata overhead and potential fragmentation.",
    ],
    cSnippet:
      "int* makeArray(int n) {\n  int *p = malloc(n * sizeof(int)); // Safe to return\n  return p;                         // Heap survives return\n}",
  },
  {
    id: "layout-lifetime",
    number: "03",
    title: "Program Memory Layout & Lifetime",
    summary:
      "A running program organizes virtual memory into distinct segments—Code, Static/Global, Heap, and Stack—each with its own rules and lifetime.",
    analogyTitle: "Four Floors of a Building",
    analogyText:
      "The ground floor holds immutable instructions (Text), the second floor holds building-wide records (Static), the third floor is a flexible storage hall (Heap), and the top floor handles active workbenches (Stack).",
    beginnerTakeaways: [
      "Code (.text) stores compiled instructions and is read-only.",
      "Static (.data/.bss) holds globals and static locals for the whole run.",
      "Heap and Stack grow toward each other from opposite ends of address space.",
    ],
    technicalDetails: [
      ".data holds initialized static/global data; .bss holds zero-initialized static/global data.",
      "Returning &localVar returns an address inside a popped Stack frame (Undefined Behavior).",
      "Heap lifetime spans explicitly from malloc/calloc until matching free().",
    ],
    cSnippet:
      "// Text: instructions | .data: int g = 5; | .bss: static int s;\n// Heap: malloc(...)  | Stack: local parameters & pointers",
  },
  {
    id: "pointers-null",
    number: "04",
    title: "Pointers, Symbolic Addresses & NULL",
    summary:
      "Every byte in memory has a numeric address. A pointer is simply a variable whose value is another memory address—or NULL when pointing nowhere.",
    analogyTitle: "Locker Key vs Locker Contents",
    analogyText:
      "A pointer is not the locker itself; it is a tag holding the locker number (0x2000). A NULL pointer is a blank tag meaning 'no locker assigned yet'.",
    beginnerTakeaways: [
      "&x gives the memory address of variable x; *ptr reads the value at that address.",
      "NULL (0x0000) signals that a pointer intentionally points to no valid memory.",
      "Always verify ptr != NULL before dereferencing *ptr.",
    ],
    technicalDetails: [
      "On 64-bit systems (including Apple Silicon ARM64), pointers occupy 8 bytes.",
      "Dereferencing NULL or an uninitialized wildcard address triggers a fault / Undefined Behavior.",
      "Pointers commonly live on the Stack while pointing into the Heap.",
    ],
    cSnippet:
      "int *ptr = NULL;         // Safe empty initialization\nptr = malloc(sizeof(int));\nif (ptr != NULL) { *ptr = 42; }",
  },
  {
    id: "allocator-primitives",
    number: "05",
    title: "malloc(), calloc(), realloc() & free()",
    summary:
      "C provides four core heap primitives: allocate raw bytes (malloc), allocate zeroed bytes (calloc), resize an allocation (realloc), and release it (free).",
    analogyTitle: "Blank Notebook vs Clean Whiteboard vs Moving Truck",
    analogyText:
      "malloc hands you a used notebook with leftover scribble (?); calloc gives you a freshly wiped board (0); realloc either extends your desk or moves your items to a bigger room; free hands the room back.",
    beginnerTakeaways: [
      "malloc(bytes) leaves indeterminate (?) garbage values in memory.",
      "calloc(count, size) initializes every allocated byte to 0.",
      "realloc(ptr, newBytes) may grow in-place OR relocate to a new address.",
      "free(ptr) returns the block to the allocator—set ptr = NULL afterward.",
    ],
    technicalDetails: [
      "Always multiply count by sizeof(type), e.g., malloc(n * sizeof(int)).",
      "Use a temporary pointer for realloc: int *tmp = realloc(ptr, newSize); so failure doesn't overwrite and leak ptr.",
      "free(NULL) is guaranteed safe; freeing the same non-NULL address twice is a Double Free error.",
    ],
    cSnippet:
      "int *a = calloc(4, sizeof(int));\nint *tmp = realloc(a, 8 * sizeof(int));\nif (tmp != NULL) a = tmp;\nfree(a); a = NULL;",
  },
  {
    id: "leaks-dangling",
    number: "06",
    title: "Memory Leaks & Dangling Pointers",
    summary:
      "Two classic pointer bugs happen at opposite extremes: forgetting to free unreachable heap memory (Leak) vs keeping a pointer to already-freed memory (Dangling).",
    analogyTitle: "Lost Locker Key vs Cancelled Hotel Keycard",
    analogyText:
      "Throwing away your locker key without checking out leaves the locker occupied forever (Memory Leak). Checking out while keeping an old keycard lets you walk into someone else's room (Dangling Pointer).",
    beginnerTakeaways: [
      "Memory Leak: No pointer references an allocated block anymore, so it can never be freed.",
      "Dangling Pointer: free(ptr) released the heap block, but ptr still holds the old address.",
      "Fix leaks by freeing before overwriting/returning; fix dangling pointers with ptr = NULL.",
    ],
    technicalDetails: [
      "Use-After-Free (dereferencing a dangling pointer) is Undefined Behavior and a major security vulnerability.",
      "Double Free occurs when two pointers alias the same freed block or free() is called twice without NULLing.",
      "In long-running processes, repeated leaks exhaust heap memory and cause allocation failures.",
    ],
    cSnippet:
      "free(ptr);     // Heap block released\nptr = NULL;    // Dangling pointer neutralized safely",
  },
];

export const ANIMATION_SCENARIOS: AnimationScenario[] = [
  {
    id: "anim-static-stack",
    title: "Static & Automatic Stack Allocation",
    badge: "Lifetime",
    summary: "Compare a permanent .data global variable with a temporary function stack frame.",
    steps: [
      {
        title: "Program Startup (.data Loaded)",
        description: "Global variable MAX_ITEMS = 8 is placed in Static (.data) memory at 0x0400 before main() runs.",
        technicalNote: "Static storage duration exists for the entire process lifetime.",
        codeLine: "int MAX_ITEMS = 8; // Static .data segment",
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
        title: "Call helper() — Push Stack Frame",
        description: "Calling helper() pushes a new Stack frame containing local array buf[2] = {12, 24}.",
        technicalNote: "Stack pointer moves downward in O(1); size must be fixed at compile time.",
        codeLine: "void helper() { int buf[2] = {12, 24}; }",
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
        title: "helper() Returns — Automatic Pop",
        description: "When helper() returns, its entire Stack frame is popped automatically, while MAX_ITEMS remains in .data.",
        technicalNote: "Never return &buf[0] from helper()—that Stack address is now invalid.",
        codeLine: "return; // helper() frame popped; .data persists",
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
    title: "Dynamic Heap Allocation with malloc()",
    badge: "malloc",
    summary: "Watch malloc(12) reserve 3 uninitialized (?) int slots on the Heap.",
    steps: [
      {
        title: "Declare Uninitialized Stack Pointer",
        description: "Pointer variable ptr is created on the Stack inside main(), initially set to NULL.",
        technicalNote: "Initializing pointers to NULL prevents accidental wild-pointer dereferences.",
        codeLine: "int *ptr = NULL;",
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
        title: "malloc(12) Reserves 12 Bytes on Heap",
        description: "Allocator finds 12 contiguous bytes at 0x2000. Contents are indeterminate (?) — NOT zero!",
        technicalNote: "malloc returns void* (0x2000) without clearing old bytes.",
        codeLine: "ptr = malloc(3 * sizeof(int));",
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
        title: "Write Concrete Values Through Pointer",
        description: "Assigning ptr[0] = 10, ptr[1] = 20, ptr[2] = 30 replaces indeterminate (?) bytes with valid integers.",
        technicalNote: "Now every byte in block 0x2000 has a deterministic defined value.",
        codeLine: "ptr[0] = 10; ptr[1] = 20; ptr[2] = 30;",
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
    id: "anim-pointer-ref",
    title: "Pointer Indirection Across Stack & Heap",
    badge: "Pointers",
    summary: "See how a Stack pointer stores a Heap address and survives across function calls.",
    steps: [
      {
        title: "Helper Allocates Heap Block",
        description: "createNode() allocates 8 bytes at 0x2010 and initializes values {42, 99}.",
        technicalNote: "The block sits on the Heap, independent of createNode()'s Stack frame.",
        codeLine: "int *p = malloc(8); p[0] = 42; p[1] = 99;",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: false,
            vars: [{ name: "result", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
          {
            frameName: "createNode()",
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
        title: "Return Address 0x2010 to main()",
        description: "createNode() returns 0x2010 into main()'s result pointer; createNode()'s Stack frame pops, but Heap block 0x2010 stays alive!",
        technicalNote: "Pointer values copy cheaply (8 bytes), transferring ownership of the Heap block.",
        codeLine: "result = createNode(); // result now holds 0x2010",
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
    id: "anim-calloc",
    title: "Zero-Initialized Allocation with calloc()",
    badge: "calloc",
    summary: "Contrast calloc(4, 4B) with malloc: all bytes are scrubbed to 0 immediately.",
    steps: [
      {
        title: "Request calloc(4, sizeof(int))",
        description: "Caller passes item count (4) and element size (4B) separately to calloc().",
        technicalNote: "calloc also checks for multiplication overflow (count * size).",
        codeLine: "int *scores = calloc(4, sizeof(int));",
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
        title: "Heap Block Allocated & Zeroed",
        description: "Allocator reserves 16B at 0x2000 and zeroes every single bit: [0, 0, 0, 0].",
        technicalNote: "Safe to read immediately without writing first, unlike malloc().",
        codeLine: "// scores -> 0x2000: [0, 0, 0, 0]",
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
    id: "anim-realloc",
    title: "realloc() — In-Place vs Relocation",
    badge: "realloc",
    summary: "See why realloc() can either extend at the same address or move data to a new block.",
    steps: [
      {
        title: "Initial Layout (Two Adjacent Blocks)",
        description: "Block A (8B at 0x2000) holds [10, 20]. Right next to it sits Block B (8B at 0x2008) owned by otherPtr.",
        technicalNote: "Because 0x2008 is occupied, Block A cannot grow in place!",
        codeLine: "int *a = ...; // [10, 20] at 0x2000; b occupies 0x2008",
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
        title: "Allocator Finds Larger Free Region (0x2010)",
        description: "realloc(a, 16) allocates 16B at 0x2010, copies [10, 20], and leaves new slots uninitialized (?, ?).",
        technicalNote: "Using tmp = realloc(a, 16) preserves a if allocation fails.",
        codeLine: "int *tmp = realloc(a, 16); // New block at 0x2010",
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
        title: "Old Block Freed & Pointer Updated",
        description: "Allocator frees old 0x2000 automatically, and a = tmp now points to 0x2010.",
        technicalNote: "Any stale copy of the old 0x2000 address would now be dangling!",
        codeLine: "a = tmp; // a -> 0x2010; old 0x2000 freed",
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
          { id: "a", address: "0x2000", sizeLabel: "8B (Freed)", cells: ["—", "—"], status: "freed" },
          { id: "b", address: "0x2008", sizeLabel: "8B", cells: ["99", "88"], status: "allocated" },
          { id: "a2", address: "0x2010", sizeLabel: "16B", cells: ["10", "20", "?", "?"], status: "allocated", highlighted: true },
        ],
      },
    ],
  },
  {
    id: "anim-free-null",
    title: "free() & Neutralizing Dangling Pointers",
    badge: "free",
    summary: "See what happens between free(ptr) and ptr = NULL.",
    steps: [
      {
        title: "Active Allocation",
        description: "Pointer ptr on Stack holds 0x2000, referencing an active 8B Heap block [15, 30].",
        technicalNote: "Memory is healthy and reachable.",
        codeLine: "// Active heap block at 0x2000",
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
        title: "free(ptr) Releases Heap Block (Dangling Window)",
        description: "free(ptr) returns 0x2000 to the allocator free-list, but ptr STILL holds 0x2000! Right now ptr is a dangling pointer.",
        technicalNote: "free() receives a copy of the pointer value, so it cannot modify ptr itself.",
        codeLine: "free(ptr); // Block freed, ptr STILL equals 0x2000!",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "0x2000 (!)", pointsTo: "0x2000", status: "dangling" }],
          },
        ],
        heapBlocks: [
          { id: "b1", address: "0x2000", sizeLabel: "8B (Freed)", cells: ["—", "—"], status: "freed", highlighted: true },
        ],
      },
      {
        title: "ptr = NULL Neutralizes Dangling Hazard",
        description: "Setting ptr = NULL immediately eliminates Use-After-Free and Double-Free risks.",
        technicalNote: "Calling free(NULL) later is guaranteed safe by the C standard.",
        codeLine: "ptr = NULL; // Safe cleanup complete",
        staticVars: [],
        stackFrames: [
          {
            frameName: "main()",
            active: true,
            vars: [{ name: "ptr", address: "0x7FF0", value: "NULL", pointsTo: null, status: "null" }],
          },
        ],
        heapBlocks: [
          { id: "b1", address: "0x2000", sizeLabel: "8B (Freed)", cells: ["—", "—"], status: "freed" },
        ],
      },
    ],
  },
];

export const PREDICTION_CHALLENGES: PredictionChallenge[] = [
  {
    id: "pred-malloc-contents",
    title: "Initial Contents After malloc()",
    prompt: "What is stored inside the 3 integer slots at 0x2000 immediately after malloc(3 * sizeof(int)) returns?",
    codeContext: "int *p = malloc(3 * sizeof(int));",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "NULL",
      heapAddr: "0x2000 (Pending 12B)",
      heapCells: ["—", "—", "—"],
      heapStatusLabel: "Unallocated",
    },
    postState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (12B)",
      heapCells: ["?", "?", "?"],
      heapStatusLabel: "Allocated (Uninitialized)",
    },
    options: [
      {
        id: "zeros",
        label: "[0, 0, 0] — malloc automatically clears bytes to zero",
        isCorrect: false,
        feedback: "Incorrect. malloc() does NOT initialize memory. Only calloc() guarantees zero-initialized bytes.",
      },
      {
        id: "indeterminate",
        label: "[?, ?, ?] — Indeterminate leftover bytes until explicitly written",
        isCorrect: true,
        feedback: "Correct! malloc() reserves the 12B region and returns 0x2000, leaving indeterminate (?) bytes that must be written before reading.",
      },
      {
        id: "nulls",
        label: "[NULL, NULL, NULL] — Pointer stays NULL until written",
        isCorrect: false,
        feedback: "Incorrect. On success, p holds 0x2000 right away; the heap bytes hold indeterminate values, not NULL.",
      },
    ],
  },
  {
    id: "pred-realloc-move",
    title: "realloc() When Adjacent Heap Space Is Occupied",
    prompt: "Block p (8B at 0x2000) has values [11, 22], and block q occupies 0x2008. What happens when tmp = realloc(p, 16) succeeds?",
    codeContext: "int *tmp = realloc(p, 16); // 0x2008 is occupied by q",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (8B) | 0x2008 (q)",
      heapCells: ["11", "22"],
      heapStatusLabel: "Blocked at 0x2008",
    },
    postState: {
      stackVar: "tmp",
      stackAddr: "0x7FE8",
      stackValue: "0x2010",
      heapAddr: "0x2010 (16B) | 0x2000 Freed",
      heapCells: ["11", "22", "?", "?"],
      heapStatusLabel: "Relocated & Copied",
    },
    options: [
      {
        id: "overwrite-q",
        label: "It stays at 0x2000 and overwrites q's bytes at 0x2008",
        isCorrect: false,
        feedback: "Incorrect. The allocator never overwrites another live allocation. When adjacent space is blocked, it relocates.",
      },
      {
        id: "relocate-copy",
        label: "It allocates 16B at a new address (0x2010), copies [11, 22], and frees 0x2000",
        isCorrect: true,
        feedback: "Correct! Because 0x2008 is occupied, realloc() allocates a fresh 16B block at 0x2010, copies existing bytes, frees 0x2000, and returns 0x2010.",
      },
      {
        id: "always-null",
        label: "realloc() always fails and returns NULL whenever adjacent bytes are busy",
        isCorrect: false,
        feedback: "Incorrect. realloc() only returns NULL if NO contiguous 16B region exists anywhere in the heap.",
      },
    ],
  },
  {
    id: "pred-free-value",
    title: "Pointer Value Immediately After free(p)",
    prompt: "Pointer p currently stores 0x2000. After free(p); runs (before any other statement), what address does p hold?",
    codeContext: "free(p);\n// What is p right here?",
    preState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000",
      heapAddr: "0x2000 (8B)",
      heapCells: ["5", "10"],
      heapStatusLabel: "Allocated",
    },
    postState: {
      stackVar: "p",
      stackAddr: "0x7FF0",
      stackValue: "0x2000 (DANGLING)",
      heapAddr: "0x2000 (8B)",
      heapCells: ["—", "—"],
      heapStatusLabel: "Freed",
    },
    options: [
      {
        id: "auto-null",
        label: "free(p) automatically sets p to NULL",
        isCorrect: false,
        feedback: "Incorrect! C passes p by value into free(), so free() cannot overwrite your local variable p. You must write p = NULL yourself.",
      },
      {
        id: "still-2000",
        label: "p still holds 0x2000 — it is now a dangling pointer",
        isCorrect: true,
        feedback: "Correct! Heap block 0x2000 is released, while stack variable p still stores 0x2000 until you explicitly set p = NULL.",
      },
      {
        id: "zero-address",
        label: "p becomes uninitialized stack garbage (?)",
        isCorrect: false,
        feedback: "Incorrect. Stack memory for p was not modified; p still contains its previous value 0x2000.",
      },
    ],
  },
  {
    id: "pred-stack-return",
    title: "Returning the Address of a Stack Variable",
    prompt: "Function makeScore() declares int x = 75; and returns &x. What happens after makeScore() returns to main()?",
    codeContext: "int* makeScore() { int x = 75; return &x; }",
    preState: {
      stackVar: "x (in makeScore)",
      stackAddr: "0x7FE4",
      stackValue: "75",
      heapAddr: "(None — Stack only)",
      heapCells: ["75"],
      heapStatusLabel: "Active Stack Frame",
    },
    postState: {
      stackVar: "ptr (in main)",
      stackAddr: "0x7FF0",
      stackValue: "0x7FE4 (INVALID)",
      heapAddr: "0x7FE4 Frame Popped",
      heapCells: ["?"],
      heapStatusLabel: "Popped Stack Frame",
    },
    options: [
      {
        id: "dangling-stack",
        label: "makeScore()'s Stack frame is popped, so ptr points to reclaimed invalid stack memory",
        isCorrect: true,
        feedback: "Correct! Automatic stack variables die when the function returns. Allocate on the Heap with malloc() if data must outlive the function.",
      },
      {
        id: "moves-to-heap",
        label: "The compiler automatically moves x onto the Heap",
        isCorrect: false,
        feedback: "Incorrect. C does not promote local variables to the Heap on return; returning &x creates a dangling stack pointer.",
      },
      {
        id: "static-safe",
        label: "x stays permanently locked in .data",
        isCorrect: false,
        feedback: "Incorrect. Only variables declared with static or at file scope live in .data/.bss.",
      },
    ],
  },
  {
    id: "pred-oom-null",
    title: "Handling Out-of-Memory Allocation Failure",
    prompt: "The Heap has 64B capacity and 48B are already allocated. What happens when int *big = malloc(32); executes?",
    codeContext: "int *big = malloc(32); // Only 16B contiguous free",
    preState: {
      stackVar: "big",
      stackAddr: "0x7FF0",
      stackValue: "unassigned",
      heapAddr: "16B Free Remaining",
      heapCells: ["48B Used"],
      heapStatusLabel: "Heap Nearly Full",
    },
    postState: {
      stackVar: "big",
      stackAddr: "0x7FF0",
      stackValue: "NULL",
      heapAddr: "No New Block",
      heapCells: ["48B Used"],
      heapStatusLabel: "malloc Returned NULL",
    },
    options: [
      {
        id: "returns-null",
        label: "malloc() returns NULL, so *big must NOT be dereferenced without a NULL check",
        isCorrect: true,
        feedback: "Correct! When contiguous heap memory cannot satisfy the request, malloc() returns NULL. Always guard with if (big == NULL).",
      },
      {
        id: "partial-16",
        label: "malloc() silently allocates 16B instead of 32B",
        isCorrect: false,
        feedback: "Incorrect. malloc() is all-or-nothing: if it cannot reserve the full 32B, it returns NULL.",
      },
      {
        id: "frees-old",
        label: "malloc() automatically frees older allocations to make room",
        isCorrect: false,
        feedback: "Incorrect. C has no garbage collector; old heap allocations remain until your code calls free().",
      },
    ],
  },
];

export const DEBUG_CHALLENGES: DebugChallenge[] = [
  {
    id: "dbg-memory-leak",
    bugType: "Memory Leak",
    severity: "Critical",
    title: "Orphaned Block on Pointer Reassignment",
    symptom:
      "Pointer buf held 0x2000 (16B), then was overwritten with a new malloc(8) at 0x2010 without calling free(). Block 0x2000 is now unreachable!",
    brokenCode:
      "int *buf = malloc(16);  // 0x2000\nbuf = malloc(8);        // LEAK! 0x2000 lost",
    fixedCode:
      "int *buf = malloc(16);  // 0x2000\nfree(buf);              // Release 0x2000 first\nbuf = malloc(8);        // Safe reassignment",
    brokenDiagram: {
      stackLabel: "buf (0x7FF0)",
      stackValue: "0x2010",
      stackStatus: "valid",
      heapAddr: "0x2000 (16B)",
      heapCells: ["12", "44", "9", "7"],
      heapStatus: "leaked",
      hazardLabel: "ORPHANED LEAK: 0 pointers reference 0x2000",
    },
    fixedDiagram: {
      stackLabel: "buf (0x7FF0)",
      stackValue: "0x2010",
      stackStatus: "valid",
      heapAddr: "0x2000 (16B)",
      heapCells: ["—", "—", "—", "—"],
      heapStatus: "freed",
      resolvedLabel: "REPAIRED: 0x2000 freed before buf was reassigned",
    },
    options: [
      {
        id: "fix-free-first",
        label: "Call free(buf) before reassigning buf = malloc(8)",
        isCorrect: true,
        explanation:
          "Correct! Releasing 0x2000 before overwriting buf ensures every allocated block is returned to the heap free-list.",
      },
      {
        id: "fix-set-null",
        label: "Set buf = NULL before buf = malloc(8)",
        isCorrect: false,
        explanation:
          "Incorrect. Setting buf = NULL without calling free(buf) still drops the only reference to 0x2000 and leaks it.",
      },
      {
        id: "fix-calloc",
        label: "Switch the second allocation to calloc(2, 4)",
        isCorrect: false,
        explanation:
          "Incorrect. calloc() still allocates a brand-new block without freeing the previous 0x2000 block.",
      },
    ],
  },
  {
    id: "dbg-dangling-pointer",
    bugType: "Dangling Pointer",
    severity: "Critical",
    title: "Stale Address Kept After free()",
    symptom:
      "Block 0x2000 was freed, yet ptr still contains 0x2000 and a later check if (ptr != NULL) incorrectly treats it as valid memory!",
    brokenCode:
      "free(ptr);\nif (ptr != NULL) { *ptr = 99; } // Use-After-Free!",
    fixedCode:
      "free(ptr);\nptr = NULL;\nif (ptr != NULL) { *ptr = 99; } // Safely skipped",
    brokenDiagram: {
      stackLabel: "ptr (0x7FF0)",
      stackValue: "0x2000 (!)",
      stackStatus: "dangling",
      heapAddr: "0x2000 (8B)",
      heapCells: ["—", "—"],
      heapStatus: "freed",
      hazardLabel: "DANGLING POINTER: ptr still points to freed 0x2000",
    },
    fixedDiagram: {
      stackLabel: "ptr (0x7FF0)",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "0x2000 (8B)",
      heapCells: ["—", "—"],
      heapStatus: "freed",
      resolvedLabel: "NEUTRALIZED: ptr = NULL makes future NULL guards reliable",
    },
    options: [
      {
        id: "fix-null-ptr",
        label: "Assign ptr = NULL immediately after free(ptr)",
        isCorrect: true,
        explanation:
          "Correct! Clearing ptr = NULL ensures if (ptr != NULL) evaluates to false and prevents Use-After-Free.",
      },
      {
        id: "fix-free-again",
        label: "Call free(ptr) inside the if block too",
        isCorrect: false,
        explanation:
          "Incorrect! Calling free(ptr) a second time on a non-NULL dangling address causes a Double Free crash.",
      },
      {
        id: "fix-realloc-zero",
        label: "Call realloc(ptr, 4) after free(ptr)",
        isCorrect: false,
        explanation:
          "Incorrect. Passing an already-freed pointer to realloc() is Undefined Behavior.",
      },
    ],
  },
  {
    id: "dbg-double-free",
    bugType: "Double Free",
    severity: "Critical",
    title: "Duplicate free() Corrupting Allocator Free-List",
    symptom:
      "Two cleanup paths both call free(data) on 0x2020 without clearing data = NULL, corrupting heap metadata and triggering SIGABRT.",
    brokenCode:
      "free(data);     // Releases 0x2020\n// ... error cleanup ...\nfree(data);     // CRASH: Double Free on 0x2020!",
    fixedCode:
      "free(data);\ndata = NULL;    // Clear pointer\n// ... error cleanup ...\nfree(data);     // Safe: free(NULL) is a no-op",
    brokenDiagram: {
      stackLabel: "data (0x7FF0)",
      stackValue: "0x2020 (x2)",
      stackStatus: "dangling",
      heapAddr: "0x2020 (12B)",
      heapCells: ["!", "!", "!"],
      heapStatus: "freed",
      hazardLabel: "DOUBLE FREE: 0x2020 freed twice (allocator corruption)",
    },
    fixedDiagram: {
      stackLabel: "data (0x7FF0)",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "0x2020 (12B)",
      heapCells: ["—", "—", "—"],
      heapStatus: "freed",
      resolvedLabel: "SAFE CLEANUP: data = NULL makes duplicate cleanup harmless",
    },
    options: [
      {
        id: "fix-single-free-null",
        label: "Remove duplicate free / set data = NULL immediately after first free(data)",
        isCorrect: true,
        explanation:
          "Correct! Setting data = NULL after the first free() guarantees any later free(data) is a safe no-op.",
      },
      {
        id: "fix-malloc-before-second",
        label: "Write *data = 0 before the second free(data)",
        isCorrect: false,
        explanation:
          "Incorrect! Writing *data = 0 after free() is Use-After-Free, and the second free() still crashes.",
      },
      {
        id: "fix-omit-all-free",
        label: "Remove both free(data) calls completely",
        isCorrect: false,
        explanation:
          "Incorrect. Removing all free() calls trades a Double Free for a Memory Leak.",
      },
    ],
  },
  {
    id: "dbg-invalid-access",
    bugType: "Invalid Memory Access",
    severity: "Critical",
    title: "Dereferencing NULL / Unallocated Pointer",
    symptom:
      "Pointer slotPtr is NULL (allocation was skipped or returned NULL), yet code immediately writes slotPtr[0] = 55.",
    brokenCode:
      "int *slotPtr = NULL;\nslotPtr[0] = 55; // CRASH: NULL dereference",
    fixedCode:
      "int *slotPtr = malloc(sizeof(int));\nif (slotPtr != NULL) {\n  slotPtr[0] = 55;\n}",
    brokenDiagram: {
      stackLabel: "slotPtr (0x7FF0)",
      stackValue: "NULL",
      stackStatus: "null",
      heapAddr: "No Block Allocated",
      heapCells: ["×"],
      heapStatus: "freed",
      hazardLabel: "INVALID ACCESS: Dereferencing 0x0000 (Segmentation Fault)",
    },
    fixedDiagram: {
      stackLabel: "slotPtr (0x7FF0)",
      stackValue: "0x2000",
      stackStatus: "valid",
      heapAddr: "0x2000 (4B)",
      heapCells: ["55"],
      heapStatus: "allocated",
      resolvedLabel: "VALIDATED: Allocated 4B and checked slotPtr != NULL before write",
    },
    options: [
      {
        id: "fix-alloc-guard",
        label: "Allocate memory with malloc(sizeof(int)) and verify slotPtr != NULL before writing",
        isCorrect: true,
        explanation:
          "Correct! A pointer must target valid allocated memory—and pass a NULL check—before dereferencing.",
      },
      {
        id: "fix-uninitialized",
        label: "Leave int *slotPtr; uninitialized instead of NULL",
        isCorrect: false,
        explanation:
          "Incorrect! An uninitialized wild pointer points to random garbage memory, which is even harder to diagnose.",
      },
      {
        id: "fix-free-null",
        label: "Call free(slotPtr) before slotPtr[0] = 55",
        isCorrect: false,
        explanation:
          "Incorrect. free(NULL) does nothing, so slotPtr is still NULL when dereferenced.",
      },
    ],
  },
  {
    id: "dbg-buffer-boundary",
    bugType: "Buffer Boundary Violation",
    severity: "High",
    title: "Off-by-One Heap Buffer Overflow",
    symptom:
      "Allocated 12B (3 ints: indices 0, 1, 2) at 0x2030, but loop runs i <= 3 and writes arr[3] = 999 past the end of the block!",
    brokenCode:
      "int *arr = calloc(3, sizeof(int));\nfor (int i = 0; i <= 3; i++) arr[i] = i * 10; // i=3 overflows!",
    fixedCode:
      "int *arr = calloc(3, sizeof(int));\nfor (int i = 0; i < 3; i++) arr[i] = i * 10;  // Indices 0..2 only",
    brokenDiagram: {
      stackLabel: "arr (0x7FF0)",
      stackValue: "0x2030",
      stackStatus: "valid",
      heapAddr: "0x2030 (12B: idx 0..2)",
      heapCells: ["0", "10", "20", "OOB!"],
      heapStatus: "allocated",
      hazardLabel: "BUFFER OVERFLOW: Index 3 (0x203C) writes outside 12B block",
    },
    fixedDiagram: {
      stackLabel: "arr (0x7FF0)",
      stackValue: "0x2030",
      stackStatus: "valid",
      heapAddr: "0x2030 (12B: idx 0..2)",
      heapCells: ["0", "10", "20"],
      heapStatus: "allocated",
      resolvedLabel: "BOUNDARY SAFE: Loop constrained to valid indices 0 <= i < 3",
    },
    options: [
      {
        id: "fix-loop-bound",
        label: "Fix loop condition to i < 3 (valid indices 0..2) or resize to 4 ints via realloc",
        isCorrect: true,
        explanation:
          "Correct! A 3-element allocation only owns indices 0, 1, and 2. Keeping i < 3 prevents writing past the 12-byte boundary.",
      },
      {
        id: "fix-use-malloc",
        label: "Replace calloc(3, 4) with malloc(12)",
        isCorrect: false,
        explanation:
          "Incorrect. malloc(12) still allocates 3 ints (indices 0..2), so i <= 3 still overflows.",
      },
      {
        id: "fix-start-one",
        label: "Start the loop at i = 1 with i <= 3",
        isCorrect: false,
        explanation:
          "Incorrect! Index 3 is still out of bounds for a 3-element allocation.",
      },
    ],
  },
];

export const MEMORY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "mq1",
    question:
      "Which memory region stores local variables declared inside a function and reclaims them automatically when the function returns?",
    options: [
      { id: "a", text: "The Call Stack (Automatic storage duration)" },
      { id: "b", text: "The Heap (Dynamic allocated storage)" },
      { id: "c", text: "The .bss Static Segment" },
      { id: "d", text: "The Read-Only .text Segment" },
    ],
    correctOptionId: "a",
    explanation:
      "Local variables without the static keyword live in the function's Stack frame, which is pushed on call and popped automatically on return.",
  },
  {
    id: "mq2",
    question:
      "What is the key difference between malloc(4 * sizeof(int)) and calloc(4, sizeof(int))?",
    options: [
      { id: "a", text: "malloc allocates on the Stack while calloc allocates on the Heap" },
      { id: "b", text: "calloc zero-initializes all allocated bytes, whereas malloc leaves indeterminate (?) values" },
      { id: "c", text: "calloc does not require free() when the function exits" },
      { id: "d", text: "malloc automatically resizes itself if you write past the end" },
    ],
    correctOptionId: "b",
    explanation:
      "Both allocate on the Heap and require free(), but calloc() guarantees every allocated byte is initialized to 0 while malloc() leaves indeterminate contents.",
  },
  {
    id: "mq3",
    question:
      "Why is writing `ptr = realloc(ptr, newSize);` considered unsafe compared to using a temporary pointer?",
    scenarioCode: "int *ptr = malloc(16);\nptr = realloc(ptr, 1000000000); // Fails -> returns NULL",
    options: [
      { id: "a", text: "realloc() always triggers a Double Free on success" },
      { id: "b", text: "If realloc() returns NULL on failure, overwriting ptr destroys your only reference to the original 16B block, causing a memory leak" },
      { id: "c", text: "realloc() can only shrink memory, never expand it" },
      { id: "d", text: "realloc() changes Stack variables into static globals" },
    ],
    correctOptionId: "b",
    explanation:
      "Using `int *tmp = realloc(ptr, newSize);` ensures that if realloc fails and returns NULL, `ptr` still preserves the original allocation so you can recover or free it.",
  },
  {
    id: "mq4",
    question:
      "After executing `free(p);` without setting `p = NULL;`, what state is `p` in?",
    options: [
      { id: "a", text: "Memory Leak — the heap block was never released" },
      { id: "b", text: "Dangling Pointer — p still holds the freed address, risking Use-After-Free or Double Free" },
      { id: "c", text: "NULL Pointer — C automatically zeroes p" },
      { id: "d", text: "Static Global — p moves to .data" },
    ],
    correctOptionId: "b",
    explanation:
      "free(p) releases the heap block, but p is passed by value and still stores the old address. Setting p = NULL immediately neutralizes the dangling pointer.",
  },
  {
    id: "mq5",
    question:
      "How does a variable declared with `static int counter = 0;` differ from an ordinary local variable `int counter = 0;`?",
    options: [
      { id: "a", text: "static variables are allocated on the Heap with malloc" },
      { id: "b", text: "static variables have static storage duration (.data/.bss) and retain their value for the entire program lifetime, rather than living on the Stack" },
      { id: "c", text: "Ordinary local variables live longer than static variables" },
      { id: "d", text: "There is no difference in lifetime or storage location" },
    ],
    correctOptionId: "b",
    explanation:
      "Static storage duration (.data/.bss) persists across function calls for the entire run, whereas automatic local variables live only during one Stack frame invocation.",
  },
  {
    id: "mq6",
    question:
      "You allocate `int *nums = calloc(5, sizeof(int));` (20 bytes). Which index write causes a Buffer Boundary Violation?",
    options: [
      { id: "a", text: "nums[0] = 10;" },
      { id: "b", text: "nums[4] = 50;" },
      { id: "c", text: "nums[5] = 60;" },
      { id: "d", text: "nums[2] = 30;" },
    ],
    correctOptionId: "c",
    explanation:
      "An array of 5 ints has valid indices 0, 1, 2, 3, and 4. Accessing nums[5] writes 4 bytes past the allocated 20-byte block.",
  },
];

export const TUTOR_PROMPTS: TutorPromptItem[] = [
  {
    id: "tutor-malloc-vs-calloc",
    category: "Allocation",
    question: "Why does malloc() leave garbage (?) bytes while calloc() zeroes memory?",
    shortAnswer: "malloc() prioritizes raw speed by skipping memory clearing; calloc() scrubs every allocated byte to 0.",
    deepExplanation:
      "When you immediately plan to fill an array from a file or loop, zeroing megabytes beforehand wastes CPU cycles, so malloc() hands back the raw heap block as-is (indeterminate bytes). When you need safe default zeros—such as counters, flags, or pointer tables—calloc(count, size) both clears every byte to 0 and checks count * size for arithmetic overflow.",
    keyTakeaway: "Never read from malloc()-allocated memory before writing to it.",
  },
  {
    id: "tutor-leak-vs-dangling",
    category: "Safety",
    question: "What is the exact difference between a Memory Leak and a Dangling Pointer?",
    shortAnswer: "A Memory Leak loses all pointers to an active block; a Dangling Pointer keeps a pointer to an already-freed block.",
    deepExplanation:
      "In a Memory Leak, the heap block is still marked busy/allocated, but every pointer holding its address was overwritten or popped off the stack, so free() can never be called on it. In a Dangling Pointer, free() WAS called, so the heap block is back in the free-list, yet a pointer variable still holds the stale address. Dereferencing it causes Use-After-Free, and freeing it again causes Double Free.",
    keyTakeaway: "Always free() before losing the last pointer, and set ptr = NULL right after free().",
  },
  {
    id: "tutor-realloc-move",
    category: "Allocation",
    question: "Why does realloc() sometimes keep the same address and other times move my data?",
    shortAnswer: "It expands in-place only if the adjacent heap bytes are free; otherwise it allocates elsewhere, copies, and frees the old block.",
    deepExplanation:
      "Heap blocks sit next to each other. If free space directly follows your block, the allocator extends your block size in O(1) at the same base address. If another allocation sits right after yours, the allocator finds a larger free gap elsewhere, copies your existing bytes into it, frees your old block, and returns the new address. That is why you must update all pointers referencing the resized block.",
    keyTakeaway: "Always assign to a temp pointer first: tmp = realloc(ptr, newSize).",
  },
  {
    id: "tutor-stack-return",
    category: "Architecture",
    question: "Why is returning &localVar from a function broken even if it seems to print once?",
    shortAnswer: "Local variables live in a popped Stack frame; reading that address later reads overwritten stack memory.",
    deepExplanation:
      "When a function returns, its Stack frame is popped by moving the stack pointer—the old bytes aren't instantly scrubbed, so reading the address immediately might accidentally look right for a moment. As soon as the next function call runs, it reuses those exact stack bytes and silently corrupts your value. Use Heap allocation (malloc/calloc) whenever data must outlive the creating function.",
    keyTakeaway: "Stack memory ends at function return; Heap memory ends only at free().",
  },
  {
    id: "tutor-free-os",
    category: "Architecture",
    question: "Does calling free(ptr) immediately return RAM back to the operating system?",
    shortAnswer: "Not necessarily—free() returns the block to the C runtime heap allocator's free-list for reuse.",
    deepExplanation:
      "The C standard library maintains an internal allocator free-list inside your process. Calling free() marks that block available so future malloc() or calloc() calls in your program can reuse it quickly without expensive OS system calls. Only very large allocations or special allocator trim thresholds return pages directly to the OS kernel.",
    keyTakeaway: "free() prevents unbounded heap growth by recycling blocks inside your process.",
  },
  {
    id: "tutor-boundary-double-free",
    category: "Debugging",
    question: "How can I prevent buffer boundary violations and double-free bugs systematically?",
    shortAnswer: "Store element count alongside pointers, check bounds before indexing, and set pointers to NULL after free().",
    deepExplanation:
      "A raw C pointer does not remember how many elements it points to. Always pass the capacity alongside the pointer, enforce 0 <= index < count, and pair every free(ptr) with ptr = NULL. Remember that free(NULL) is guaranteed safe, so NULLing neutralized pointers eliminates Double Free crashes.",
    keyTakeaway: "Track length alongside every heap pointer and follow the free(p); p = NULL; pair.",
  },
];

// Clean adapter interface so a future Gemini API backend integration can plug in without UI rewrites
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
