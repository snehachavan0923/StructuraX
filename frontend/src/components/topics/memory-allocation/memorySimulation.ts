export type BlockStatus = "uninitialized" | "allocated" | "freed" | "leaked";
export type PointerStatus = "valid" | "null" | "dangling" | "uninitialized";
export type FeedbackTone = "success" | "info" | "warning" | "error";

export interface StaticVariable {
  name: string;
  type: string;
  address: string;
  value: string;
  segment: ".data" | ".bss";
}

export interface StackPointer {
  name: string;
  stackAddress: string;
  frame: string;
  pointsTo: number | null; // heap address e.g. 0x2000, or null
  status: PointerStatus;
  targetSizeBytes?: number;
}

export interface HeapBlock {
  id: string;
  startOffset: number; // byte offset from HEAP_BASE (0..HEAP_CAPACITY-1)
  sizeBytes: number;
  cells: (number | null)[]; // null represents indeterminate '?' bytes from malloc
  status: BlockStatus;
  origin: "malloc" | "calloc" | "realloc";
  label?: string;
}

export interface MemoryArenaState {
  staticVars: StaticVariable[];
  pointers: StackPointer[];
  blocks: HeapBlock[];
  nextPtrIndex: number;
  nextBlockSeq: number;
}

export interface SimulationOutcome {
  state: MemoryArenaState;
  tone: FeedbackTone;
  title: string;
  message: string;
  operationTag: string;
  highlightedAddress: number | null;
}

export const HEAP_BASE = 0x2000;
export const HEAP_CAPACITY = 64; // 64 bytes total simulated heap
export const STACK_BASE = 0x7ff0;

export function formatHex(address: number): string {
  return `0x${address.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function createInitialArenaState(): MemoryArenaState {
  return {
    staticVars: [
      {
        name: "MAX_BUFFER",
        type: "const int",
        address: "0x0400",
        value: "64",
        segment: ".data",
      },
      {
        name: "alloc_count",
        type: "static int",
        address: "0x0404",
        value: "0",
        segment: ".bss",
      },
    ],
    pointers: [],
    blocks: [],
    nextPtrIndex: 1,
    nextBlockSeq: 1,
  };
}

function getActiveBlocks(blocks: HeapBlock[]): HeapBlock[] {
  return blocks
    .filter((b) => b.status !== "freed")
    .sort((a, b) => a.startOffset - b.startOffset);
}

function findFirstFitOffset(blocks: HeapBlock[], sizeBytes: number): number | null {
  const active = getActiveBlocks(blocks);
  let cursor = 0;

  for (const block of active) {
    if (block.startOffset - cursor >= sizeBytes) {
      return cursor;
    }
    cursor = Math.max(cursor, block.startOffset + block.sizeBytes);
  }

  if (HEAP_CAPACITY - cursor >= sizeBytes) {
    return cursor;
  }

  return null;
}

function findAdjacentFreeBytes(blocks: HeapBlock[], target: HeapBlock): number {
  const active = getActiveBlocks(blocks);
  const blockEnd = target.startOffset + target.sizeBytes;
  const nextBlock = active.find((b) => b.startOffset >= blockEnd && b.id !== target.id);
  const limit = nextBlock ? nextBlock.startOffset : HEAP_CAPACITY;
  return limit - blockEnd;
}

function syncLeakStatuses(blocks: HeapBlock[], pointers: StackPointer[]): HeapBlock[] {
  const referencedAddrs = new Set(
    pointers
      .filter((p) => p.pointsTo !== null && p.status === "valid")
      .map((p) => p.pointsTo as number),
  );

  return blocks.map((block) => {
    if (block.status === "freed") return block;
    const addr = HEAP_BASE + block.startOffset;
    if (!referencedAddrs.has(addr)) {
      return { ...block, status: "leaked" };
    }
    return block;
  });
}

function updateStaticAllocCount(staticVars: StaticVariable[], blocks: HeapBlock[]): StaticVariable[] {
  const activeCount = blocks.filter((b) => b.status !== "freed").length;
  return staticVars.map((sv) =>
    sv.name === "alloc_count" ? { ...sv, value: String(activeCount) } : sv,
  );
}

function allocateStackAddress(pointers: StackPointer[]): string {
  return formatHex(STACK_BASE - pointers.length * 8);
}

export function simulateAllocate(
  prev: MemoryArenaState,
  kind: "malloc" | "calloc",
  requestedBytes: number,
): SimulationOutcome {
  if (!Number.isInteger(requestedBytes) || requestedBytes < 4 || requestedBytes > HEAP_CAPACITY) {
    return {
      state: prev,
      tone: "error",
      title: "Invalid Allocation Size",
      message: `Enter a byte size between 4 and ${HEAP_CAPACITY} bytes (in 4-byte word increments).`,
      operationTag: `${kind}_invalid`,
      highlightedAddress: null,
    };
  }

  const alignedBytes = Math.ceil(requestedBytes / 4) * 4;
  const slotCount = alignedBytes / 4;
  const ptrName = `p${prev.nextPtrIndex}`;
  const fitOffset = findFirstFitOffset(prev.blocks, alignedBytes);

  if (fitOffset === null) {
    const nullPtr: StackPointer = {
      name: ptrName,
      stackAddress: allocateStackAddress(prev.pointers),
      frame: "main()",
      pointsTo: null,
      status: "null",
    };

    return {
      state: {
        ...prev,
        pointers: [...prev.pointers, nullPtr],
        nextPtrIndex: prev.nextPtrIndex + 1,
      },
      tone: "warning",
      title: `${kind}() Returned NULL (Insufficient Contiguous Heap)`,
      message: `Could not find ${alignedBytes} contiguous free bytes in the ${HEAP_CAPACITY}B heap. Always check if (${ptrName} == NULL) before dereferencing.`,
      operationTag: `${kind}_oom`,
      highlightedAddress: null,
    };
  }

  const addr = HEAP_BASE + fitOffset;
  const newBlock: HeapBlock = {
    id: `blk_${prev.nextBlockSeq}`,
    startOffset: fitOffset,
    sizeBytes: alignedBytes,
    cells: kind === "calloc" ? Array(slotCount).fill(0) : Array(slotCount).fill(null),
    status: kind === "calloc" ? "allocated" : "uninitialized",
    origin: kind,
    label: ptrName,
  };

  // Replace any freed blocks completely overlapped by the new allocation
  const prunedBlocks = prev.blocks.filter((b) => {
    if (b.status !== "freed") return true;
    const bEnd = b.startOffset + b.sizeBytes;
    const nEnd = fitOffset + alignedBytes;
    return bEnd <= fitOffset || b.startOffset >= nEnd;
  });

  const nextBlocks = [...prunedBlocks, newBlock];
  const newPtr: StackPointer = {
    name: ptrName,
    stackAddress: allocateStackAddress(prev.pointers),
    frame: "main()",
    pointsTo: addr,
    status: "valid",
    targetSizeBytes: alignedBytes,
  };
  const nextPointers = [...prev.pointers, newPtr];

  return {
    state: {
      ...prev,
      staticVars: updateStaticAllocCount(prev.staticVars, nextBlocks),
      pointers: nextPointers,
      blocks: syncLeakStatuses(nextBlocks, nextPointers),
      nextPtrIndex: prev.nextPtrIndex + 1,
      nextBlockSeq: prev.nextBlockSeq + 1,
    },
    tone: "success",
    title:
      kind === "malloc"
        ? `malloc(${alignedBytes}) Allocated at ${formatHex(addr)}`
        : `calloc(${slotCount}, 4) Allocated & Zeroed at ${formatHex(addr)}`,
    message:
      kind === "malloc"
        ? `${ptrName} now stores ${formatHex(addr)} (${slotCount} int slot${slotCount > 1 ? "s" : ""}). Bytes are indeterminate (?) until written.`
        : `${ptrName} now stores ${formatHex(addr)}. Every byte in the ${alignedBytes}B block was zero-initialized (0).`,
    operationTag: kind,
    highlightedAddress: addr,
  };
}

export function simulateWriteSlot(
  prev: MemoryArenaState,
  ptrName: string,
  slotIndex: number,
  value: number,
): SimulationOutcome {
  const ptr = prev.pointers.find((p) => p.name === ptrName);
  if (!ptr) {
    return {
      state: prev,
      tone: "error",
      title: "Unknown Pointer",
      message: `Select an active stack pointer before writing to heap memory.`,
      operationTag: "write_error",
      highlightedAddress: null,
    };
  }

  if (ptr.pointsTo === null || ptr.status === "null") {
    return {
      state: prev,
      tone: "error",
      title: "NULL Pointer Dereference Blocked",
      message: `${ptr.name} is NULL. Writing to *${ptr.name} would cause a segmentation fault.`,
      operationTag: "write_null_blocked",
      highlightedAddress: null,
    };
  }

  if (ptr.status === "dangling") {
    return {
      state: prev,
      tone: "error",
      title: "Use-After-Free Blocked",
      message: `${ptr.name} still holds ${formatHex(ptr.pointsTo)}, which was already freed! Writing here causes Undefined Behavior.`,
      operationTag: "write_uaf_blocked",
      highlightedAddress: ptr.pointsTo,
    };
  }

  const block = prev.blocks.find(
    (b) => HEAP_BASE + b.startOffset === ptr.pointsTo && b.status !== "freed",
  );

  if (!block) {
    return {
      state: prev,
      tone: "error",
      title: "Target Block Unavailable",
      message: `No active heap allocation exists at ${formatHex(ptr.pointsTo)}.`,
      operationTag: "write_missing_block",
      highlightedAddress: null,
    };
  }

  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= block.cells.length) {
    return {
      state: prev,
      tone: "error",
      title: "Buffer Boundary Violation Detected",
      message: `Index ${slotIndex} is out of bounds for ${ptr.name} (valid indices: 0 to ${block.cells.length - 1}). Writing past the end corrupts adjacent heap memory.`,
      operationTag: "write_oob_blocked",
      highlightedAddress: ptr.pointsTo,
    };
  }

  const nextBlocks = prev.blocks.map((b) => {
    if (b.id !== block.id) return b;
    const nextCells = [...b.cells];
    nextCells[slotIndex] = value;
    return { ...b, cells: nextCells, status: "allocated" as BlockStatus };
  });

  return {
    state: {
      ...prev,
      blocks: nextBlocks,
    },
    tone: "success",
    title: `Wrote ${ptr.name}[${slotIndex}] = ${value}`,
    message: `Stored ${value} at ${formatHex(ptr.pointsTo + slotIndex * 4)}. Indeterminate bytes at that offset are now initialized.`,
    operationTag: "write",
    highlightedAddress: ptr.pointsTo,
  };
}

export function simulateRealloc(
  prev: MemoryArenaState,
  ptrName: string,
  newSizeBytes: number,
): SimulationOutcome {
  if (!Number.isInteger(newSizeBytes) || newSizeBytes < 4 || newSizeBytes > HEAP_CAPACITY) {
    return {
      state: prev,
      tone: "error",
      title: "Invalid Realloc Size",
      message: `Choose a target size between 4 and ${HEAP_CAPACITY} bytes.`,
      operationTag: "realloc_invalid",
      highlightedAddress: null,
    };
  }

  const ptr = prev.pointers.find((p) => p.name === ptrName);
  if (!ptr || ptr.pointsTo === null || ptr.status !== "valid") {
    return {
      state: prev,
      tone: "error",
      title: "Cannot Reallocate Pointer",
      message:
        ptr?.status === "dangling"
          ? `${ptr.name} is a dangling pointer! Reallocating freed memory is Undefined Behavior.`
          : `Select a valid allocated pointer to resize.`,
      operationTag: "realloc_invalid_ptr",
      highlightedAddress: null,
    };
  }

  const block = prev.blocks.find(
    (b) => HEAP_BASE + b.startOffset === ptr.pointsTo && b.status !== "freed",
  );
  if (!block) {
    return {
      state: prev,
      tone: "error",
      title: "Allocation Not Found",
      message: `Target block for ${ptr.name} is no longer active.`,
      operationTag: "realloc_missing",
      highlightedAddress: null,
    };
  }

  const alignedNewBytes = Math.ceil(newSizeBytes / 4) * 4;
  const newSlotCount = alignedNewBytes / 4;

  if (alignedNewBytes === block.sizeBytes) {
    return {
      state: prev,
      tone: "info",
      title: `realloc(${ptr.name}, ${alignedNewBytes}) Unchanged`,
      message: `${ptr.name} is already ${alignedNewBytes}B at ${formatHex(ptr.pointsTo)}.`,
      operationTag: "realloc_noop",
      highlightedAddress: ptr.pointsTo,
    };
  }

  // Case 1: Shrink in place
  if (alignedNewBytes < block.sizeBytes) {
    const nextBlocks = prev.blocks.map((b) =>
      b.id === block.id
        ? {
            ...b,
            sizeBytes: alignedNewBytes,
            cells: b.cells.slice(0, newSlotCount),
            origin: "realloc" as const,
          }
        : b,
    );
    const nextPointers = prev.pointers.map((p) =>
      p.name === ptrName ? { ...p, targetSizeBytes: alignedNewBytes } : p,
    );

    return {
      state: { ...prev, pointers: nextPointers, blocks: nextBlocks },
      tone: "info",
      title: `Shrunk ${ptr.name} In-Place to ${alignedNewBytes}B`,
      message: `${ptr.name} stayed at ${formatHex(ptr.pointsTo)}; trailing ${block.sizeBytes - alignedNewBytes}B returned to the heap free list.`,
      operationTag: "realloc_shrink",
      highlightedAddress: ptr.pointsTo,
    };
  }

  // Case 2: Expand in place if adjacent bytes are free
  const extraNeeded = alignedNewBytes - block.sizeBytes;
  const adjacentFree = findAdjacentFreeBytes(prev.blocks, block);

  if (adjacentFree >= extraNeeded) {
    const addedSlots = newSlotCount - block.cells.length;
    const nextBlocks = prev.blocks
      .filter((b) => {
        if (b.status !== "freed") return true;
        const nEnd = block.startOffset + alignedNewBytes;
        const bEnd = b.startOffset + b.sizeBytes;
        return bEnd <= block.startOffset || b.startOffset >= nEnd;
      })
      .map((b) =>
        b.id === block.id
          ? {
              ...b,
              sizeBytes: alignedNewBytes,
              cells: [...b.cells, ...Array(addedSlots).fill(null)],
              origin: "realloc" as const,
            }
          : b,
      );

    const nextPointers = prev.pointers.map((p) =>
      p.name === ptrName ? { ...p, targetSizeBytes: alignedNewBytes } : p,
    );

    return {
      state: { ...prev, pointers: nextPointers, blocks: nextBlocks },
      tone: "success",
      title: `realloc() Expanded In-Place at ${formatHex(ptr.pointsTo)}`,
      message: `Adjacent heap bytes were free, so ${ptr.name} grew from ${block.sizeBytes}B to ${alignedNewBytes}B at the same address. New tail bytes are indeterminate (?).`,
      operationTag: "realloc_inplace",
      highlightedAddress: ptr.pointsTo,
    };
  }

  // Case 3: Relocate because adjacent space is blocked
  const newOffset = findFirstFitOffset(prev.blocks, alignedNewBytes);
  if (newOffset === null) {
    return {
      state: prev,
      tone: "warning",
      title: `realloc() Failed — Original Block Preserved`,
      message: `No contiguous ${alignedNewBytes}B region is available. Using the safe pattern (tmp = realloc(${ptr.name}, ${alignedNewBytes})) keeps ${ptr.name} intact at ${formatHex(ptr.pointsTo)} instead of leaking it.`,
      operationTag: "realloc_oom",
      highlightedAddress: ptr.pointsTo,
    };
  }

  const newAddr = HEAP_BASE + newOffset;
  const addedSlots = newSlotCount - block.cells.length;
  const relocatedBlock: HeapBlock = {
    id: `blk_${prev.nextBlockSeq}`,
    startOffset: newOffset,
    sizeBytes: alignedNewBytes,
    cells: [...block.cells, ...Array(addedSlots).fill(null)],
    status: block.cells.some((c) => c !== null) ? "allocated" : "uninitialized",
    origin: "realloc",
    label: ptr.name,
  };

  const nextBlocks = prev.blocks
    .filter((b) => {
      if (b.status !== "freed") return true;
      const nEnd = newOffset + alignedNewBytes;
      const bEnd = b.startOffset + b.sizeBytes;
      return bEnd <= newOffset || b.startOffset >= nEnd;
    })
    .map((b) => (b.id === block.id ? { ...b, status: "freed" as BlockStatus } : b))
    .concat(relocatedBlock);

  const nextPointers = prev.pointers.map((p) =>
    p.name === ptrName
      ? { ...p, pointsTo: newAddr, targetSizeBytes: alignedNewBytes }
      : p,
  );

  return {
    state: {
      ...prev,
      staticVars: updateStaticAllocCount(prev.staticVars, nextBlocks),
      pointers: nextPointers,
      blocks: syncLeakStatuses(nextBlocks, nextPointers),
      nextBlockSeq: prev.nextBlockSeq + 1,
    },
    tone: "info",
    title: `realloc() Relocated ${ptr.name}: ${formatHex(ptr.pointsTo)} → ${formatHex(newAddr)}`,
    message: `Adjacent space after ${formatHex(ptr.pointsTo)} was blocked. Allocator allocated ${alignedNewBytes}B at ${formatHex(newAddr)}, copied existing data, and freed ${formatHex(ptr.pointsTo)}.`,
    operationTag: "realloc_relocate",
    highlightedAddress: newAddr,
  };
}

export function simulateFree(
  prev: MemoryArenaState,
  ptrName: string,
  clearToNull: boolean,
): SimulationOutcome {
  const ptr = prev.pointers.find((p) => p.name === ptrName);
  if (!ptr) {
    return {
      state: prev,
      tone: "error",
      title: "Unknown Pointer",
      message: `Select a pointer to free.`,
      operationTag: "free_unknown",
      highlightedAddress: null,
    };
  }

  if (ptr.pointsTo === null || ptr.status === "null") {
    return {
      state: prev,
      tone: "info",
      title: `free(${ptr.name}) Safely Ignored (NULL)`,
      message: `${ptr.name} is NULL. In C, calling free(NULL) is guaranteed to be a safe no-op.`,
      operationTag: "free_null",
      highlightedAddress: null,
    };
  }

  if (ptr.status === "dangling") {
    return {
      state: prev,
      tone: "error",
      title: "Double Free Prevented (Heap Corruption Hazard)",
      message: `${ptr.name} still holds ${formatHex(ptr.pointsTo)}, which was already freed! Calling free() twice corrupts allocator metadata and triggers SIGABRT.`,
      operationTag: "double_free_blocked",
      highlightedAddress: ptr.pointsTo,
    };
  }

  const targetAddr = ptr.pointsTo;
  const nextBlocks = prev.blocks.map((b) =>
    HEAP_BASE + b.startOffset === targetAddr && b.status !== "freed"
      ? { ...b, status: "freed" as BlockStatus }
      : b,
  );

  const nextPointers: StackPointer[] = prev.pointers.map((p) => {
    if (p.pointsTo !== targetAddr) return p;
    if (p.name === ptrName && clearToNull) {
      return { ...p, pointsTo: null, status: "null", targetSizeBytes: undefined };
    }
    return { ...p, status: "dangling" };
  });

  return {
    state: {
      ...prev,
      staticVars: updateStaticAllocCount(prev.staticVars, nextBlocks),
      pointers: nextPointers,
      blocks: nextBlocks,
    },
    tone: clearToNull ? "success" : "warning",
    title: clearToNull
      ? `Freed ${formatHex(targetAddr)} & Cleared ${ptr.name} = NULL`
      : `Freed ${formatHex(targetAddr)} — ${ptr.name} Is Now Dangling!`,
    message: clearToNull
      ? `Block at ${formatHex(targetAddr)} returned to the heap free list, and ${ptr.name} was reset to NULL to prevent dangling-pointer bugs.`
      : `Block at ${formatHex(targetAddr)} was returned to the free list, but ${ptr.name} still points to ${formatHex(targetAddr)}. Always set ${ptr.name} = NULL immediately after free().`,
    operationTag: clearToNull ? "free_safe" : "free_dangling",
    highlightedAddress: targetAddr,
  };
}

export function simulateLeakPointer(
  prev: MemoryArenaState,
  ptrName: string,
): SimulationOutcome {
  const ptr = prev.pointers.find((p) => p.name === ptrName);
  if (!ptr || ptr.pointsTo === null || ptr.status !== "valid") {
    return {
      state: prev,
      tone: "warning",
      title: "Nothing Active to Leak",
      message: `Select a valid pointer pointing to an active heap block to demonstrate an orphaned memory leak.`,
      operationTag: "leak_noop",
      highlightedAddress: null,
    };
  }

  const leakedAddr = ptr.pointsTo;
  const nextPointers: StackPointer[] = prev.pointers.map((p) =>
    p.name === ptrName
      ? { ...p, pointsTo: null, status: "null", targetSizeBytes: undefined }
      : p,
  );
  const nextBlocks = syncLeakStatuses(prev.blocks, nextPointers);

  return {
    state: {
      ...prev,
      staticVars: updateStaticAllocCount(prev.staticVars, nextBlocks),
      pointers: nextPointers,
      blocks: nextBlocks,
    },
    tone: "warning",
    title: `Memory Leak Simulated (${formatHex(leakedAddr)} Orphaned)`,
    message: `${ptr.name} was cleared/reassigned without calling free(). The block at ${formatHex(leakedAddr)} remains occupied in the heap with zero reachable pointers.`,
    operationTag: "simulate_leak",
    highlightedAddress: leakedAddr,
  };
}
