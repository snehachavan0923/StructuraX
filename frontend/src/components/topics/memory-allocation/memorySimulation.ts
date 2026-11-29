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
  cells: (number | null)[]; // null represents uninitialized '?' boxes from malloc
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

export interface PointerChangeNote {
  name: string;
  before: string;
  after: string;
}

export interface SimulationOutcome {
  state: MemoryArenaState;
  tone: FeedbackTone;
  title: string;
  message: string;
  operationTag: string;
  highlightedAddress: number | null;
  pointerChange?: PointerChangeNote;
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
        name: "MAX_BOXES",
        type: "const int",
        address: "0x0400",
        value: "16",
        segment: ".data",
      },
      {
        name: "active_blocks",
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
    sv.name === "active_blocks" ? { ...sv, value: String(activeCount) } : sv,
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
      title: "Choose a size between 4 and 64 bytes",
      message: `Enter a byte size from 4 to ${HEAP_CAPACITY} bytes so it fits inside the simulated Heap.`,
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
      title: `Not enough free space — ${ptrName} is NULL`,
      message: `There wasn't enough room in the Heap for ${alignedBytes}B, so ${kind}() returned NULL. Always check if (${ptrName} != NULL) before using it.`,
      operationTag: `${kind}_oom`,
      highlightedAddress: null,
      pointerChange: { name: ptrName, before: "(new)", after: "NULL" },
    };
  }

  const addr = HEAP_BASE + fitOffset;
  const addrHex = formatHex(addr);
  const newBlock: HeapBlock = {
    id: `blk_${prev.nextBlockSeq}`,
    startOffset: fitOffset,
    sizeBytes: alignedBytes,
    cells: kind === "calloc" ? Array(slotCount).fill(0) : Array(slotCount).fill(null),
    status: kind === "calloc" ? "allocated" : "uninitialized",
    origin: kind,
    label: ptrName,
  };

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

  const boxWord = slotCount === 1 ? "box" : "boxes";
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
        ? `malloc(${alignedBytes}) allocated ${slotCount} uninitialized ${boxWord} at ${addrHex}`
        : `calloc(${slotCount}, 4) allocated and zeroed ${slotCount} ${boxWord} at ${addrHex}`,
    message:
      kind === "malloc"
        ? `${ptrName} now points to the newly allocated memory (${addrHex}). Its ${slotCount} ${boxWord} are uninitialized (?) until you write values into them.`
        : `${ptrName} now points to the newly allocated memory (${addrHex}). ${slotCount === 1 ? "This box contains zero." : `These ${slotCount} boxes contain zero.`}`,
    operationTag: kind,
    highlightedAddress: addr,
    pointerChange: { name: ptrName, before: "(new)", after: addrHex },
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
      title: "Select a pointer first",
      message: `Choose a pointer on the Stack before writing a value into memory.`,
      operationTag: "write_error",
      highlightedAddress: null,
    };
  }

  if (ptr.pointsTo === null || ptr.status === "null") {
    return {
      state: prev,
      tone: "error",
      title: "Stopped: cannot write through a NULL pointer",
      message: `${ptr.name} is NULL (it points nowhere), so there is no memory block to write into.`,
      operationTag: "write_null_blocked",
      highlightedAddress: null,
    };
  }

  if (ptr.status === "dangling") {
    return {
      state: prev,
      tone: "error",
      title: "Stopped: memory was already released (Use-After-Free)",
      message: `${ptr.name} still holds ${formatHex(ptr.pointsTo)}, but that block was already freed. Writing to freed memory is unsafe.`,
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
      title: "Target block not found",
      message: `No active Heap block exists at ${formatHex(ptr.pointsTo)}.`,
      operationTag: "write_missing_block",
      highlightedAddress: null,
    };
  }

  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= block.cells.length) {
    return {
      state: prev,
      tone: "error",
      title: "Stopped: index is outside the allocated block (Buffer Boundary Violation)",
      message: `${ptr.name} only owns boxes 0 to ${block.cells.length - 1}. Writing to index ${slotIndex} would step outside the memory block.`,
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

  const addrHex = formatHex(ptr.pointsTo);
  return {
    state: {
      ...prev,
      blocks: nextBlocks,
    },
    tone: "success",
    title: `Wrote ${value} into ${ptr.name}[${slotIndex}]`,
    message: `Box [${slotIndex}] at ${addrHex} is now initialized to ${value}. ${ptr.name} still points to ${addrHex}.`,
    operationTag: "write",
    highlightedAddress: ptr.pointsTo,
    pointerChange: { name: ptr.name, before: addrHex, after: addrHex },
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
      title: "Choose a new size between 4 and 64 bytes",
      message: `Enter a target size from 4 to ${HEAP_CAPACITY} bytes.`,
      operationTag: "realloc_invalid",
      highlightedAddress: null,
    };
  }

  const ptr = prev.pointers.find((p) => p.name === ptrName);
  if (!ptr || ptr.pointsTo === null || ptr.status !== "valid") {
    return {
      state: prev,
      tone: "error",
      title: "Cannot resize this pointer",
      message:
        ptr?.status === "dangling"
          ? `${ptr.name} points to released memory. Only active allocations can be resized with realloc().`
          : `Select a pointer that currently points to an active memory block.`,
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
      title: "Memory block not found",
      message: `The block for ${ptr.name} is no longer active.`,
      operationTag: "realloc_missing",
      highlightedAddress: null,
    };
  }

  const alignedNewBytes = Math.ceil(newSizeBytes / 4) * 4;
  const newSlotCount = alignedNewBytes / 4;
  const oldHex = formatHex(ptr.pointsTo);

  if (alignedNewBytes === block.sizeBytes) {
    return {
      state: prev,
      tone: "info",
      title: `${ptr.name} stayed the same size (${alignedNewBytes}B)`,
      message: `${ptr.name} already points to a ${alignedNewBytes}B block at ${oldHex}.`,
      operationTag: "realloc_noop",
      highlightedAddress: ptr.pointsTo,
      pointerChange: { name: ptr.name, before: oldHex, after: oldHex },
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
      title: `${ptr.name} shrank in place to ${alignedNewBytes}B`,
      message: `${ptr.name} still points to ${oldHex}, and the extra ${block.sizeBytes - alignedNewBytes}B at the end was released.`,
      operationTag: "realloc_shrink",
      highlightedAddress: ptr.pointsTo,
      pointerChange: { name: ptr.name, before: oldHex, after: oldHex },
    };
  }

  // Case 2: Expand in place if space right after the block is free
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
      title: `${ptr.name} grew in place at ${oldHex}`,
      message: `Space right after ${oldHex} was free, so the block grew from ${block.sizeBytes}B to ${alignedNewBytes}B without moving. ${ptr.name} still points to ${oldHex}, and the new boxes start uninitialized (?).`,
      operationTag: "realloc_inplace",
      highlightedAddress: ptr.pointsTo,
      pointerChange: { name: ptr.name, before: oldHex, after: oldHex },
    };
  }

  // Case 3: Move to a new block because space right after the block is occupied
  const newOffset = findFirstFitOffset(prev.blocks, alignedNewBytes);
  if (newOffset === null) {
    return {
      state: prev,
      tone: "warning",
      title: `Resize failed — original block kept safe`,
      message: `There wasn't enough room for ${alignedNewBytes}B. Using a temporary pointer (tmp = realloc(${ptr.name}, ...)) keeps ${ptr.name} safely pointing to ${oldHex}.`,
      operationTag: "realloc_oom",
      highlightedAddress: ptr.pointsTo,
      pointerChange: { name: ptr.name, before: oldHex, after: oldHex },
    };
  }

  const newAddr = HEAP_BASE + newOffset;
  const newHex = formatHex(newAddr);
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
    title: `${ptr.name} moved to a new block: ${oldHex} → ${newHex}`,
    message: `Space next to ${oldHex} was already in use, so realloc() created a larger ${alignedNewBytes}B block at ${newHex}, copied your existing values, and released ${oldHex}. ${ptr.name} now points to ${newHex}.`,
    operationTag: "realloc_relocate",
    highlightedAddress: newAddr,
    pointerChange: { name: ptr.name, before: oldHex, after: newHex },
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
      title: "Select a pointer to release",
      message: `Choose a pointer on the Stack first.`,
      operationTag: "free_unknown",
      highlightedAddress: null,
    };
  }

  if (ptr.pointsTo === null || ptr.status === "null") {
    return {
      state: prev,
      tone: "info",
      title: `free(${ptr.name}) did nothing safely because ${ptr.name} is NULL`,
      message: `Calling free(NULL) is always safe and makes no changes.`,
      operationTag: "free_null",
      highlightedAddress: null,
      pointerChange: { name: ptr.name, before: "NULL", after: "NULL" },
    };
  }

  const targetAddr = ptr.pointsTo;
  const addrHex = formatHex(targetAddr);

  if (ptr.status === "dangling") {
    return {
      state: prev,
      tone: "error",
      title: "Stopped: Double Free (memory was already released)",
      message: `${ptr.name} still holds ${addrHex}, which was already freed! Calling free() twice on the same block is an error. Always set ${ptr.name} = NULL after freeing.`,
      operationTag: "double_free_blocked",
      highlightedAddress: targetAddr,
      pointerChange: { name: ptr.name, before: `${addrHex} (dangling)`, after: `${addrHex} (dangling)` },
    };
  }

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
      ? `The memory has been released. ${ptr.name} is now NULL.`
      : `Memory at ${addrHex} released, but ${ptr.name} still points there!`,
    message: clearToNull
      ? `free(${ptr.name}) released the block at ${addrHex}, and the separate step ${ptr.name} = NULL cleared the pointer safely.`
      : `free(${ptr.name}) released the block at ${addrHex}, but free() does NOT automatically set ${ptr.name} to NULL. ${ptr.name} is now a dangling pointer.`,
    operationTag: clearToNull ? "free_safe" : "free_dangling",
    highlightedAddress: targetAddr,
    pointerChange: {
      name: ptr.name,
      before: addrHex,
      after: clearToNull ? "NULL" : `${addrHex} (dangling)`,
    },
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
      title: "Select an active pointer to demonstrate a leak",
      message: `Choose a pointer that currently points to an allocated block.`,
      operationTag: "leak_noop",
      highlightedAddress: null,
    };
  }

  const leakedAddr = ptr.pointsTo;
  const addrHex = formatHex(leakedAddr);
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
    title: `Memory Leak: ${addrHex} is still allocated with no pointer left`,
    message: `${ptr.name} was cleared without calling free() first. The block at ${addrHex} stays stuck in the Heap because nothing points to it anymore.`,
    operationTag: "simulate_leak",
    highlightedAddress: leakedAddr,
    pointerChange: { name: ptr.name, before: addrHex, after: "NULL (lost reference)" },
  };
}
