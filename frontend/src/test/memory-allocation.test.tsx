import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import {
  HEAP_BASE,
  createInitialArenaState,
  formatHex,
  simulateAllocate,
  simulateFree,
  simulateLeakPointer,
  simulateRealloc,
  simulateWriteSlot,
} from "../components/topics/memory-allocation/memorySimulation";
import { MemoryAllocationStudio } from "../components/topics/memory-allocation/MemoryAllocationStudio";
import { useProgressStore } from "../stores/progress-store";

describe("Deterministic Memory Allocation Simulation", () => {
  it("allocates uninitialized malloc blocks and zero-initialized calloc blocks", () => {
    const s0 = createInitialArenaState();
    const r1 = simulateAllocate(s0, "malloc", 12);
    expect(r1.tone).toBe("success");
    expect(r1.state.pointers[0].pointsTo).toBe(HEAP_BASE);
    expect(r1.state.blocks[0].status).toBe("uninitialized");
    expect(r1.state.blocks[0].cells).toEqual([null, null, null]);

    const r2 = simulateAllocate(r1.state, "calloc", 8);
    expect(r2.tone).toBe("success");
    expect(r2.state.pointers[1].pointsTo).toBe(HEAP_BASE + 12);
    expect(r2.state.blocks[1].status).toBe("allocated");
    expect(r2.state.blocks[1].cells).toEqual([0, 0]);
  });

  it("enforces write bounds, NULL checks, and Use-After-Free guards", () => {
    let state = simulateAllocate(createInitialArenaState(), "malloc", 8).state;
    const validWrite = simulateWriteSlot(state, "p1", 1, 77);
    expect(validWrite.tone).toBe("success");
    expect(validWrite.state.blocks[0].cells).toEqual([null, 77]);

    const oobWrite = simulateWriteSlot(validWrite.state, "p1", 2, 99);
    expect(oobWrite.tone).toBe("error");
    expect(oobWrite.title).toMatch(/Buffer Boundary Violation/i);

    const danglingFree = simulateFree(validWrite.state, "p1", false);
    expect(danglingFree.tone).toBe("warning");
    expect(danglingFree.state.pointers[0].status).toBe("dangling");

    const uafWrite = simulateWriteSlot(danglingFree.state, "p1", 0, 10);
    expect(uafWrite.tone).toBe("error");
    expect(uafWrite.title).toMatch(/Use-After-Free Blocked/i);

    const doubleFree = simulateFree(danglingFree.state, "p1", true);
    expect(doubleFree.tone).toBe("error");
    expect(doubleFree.title).toMatch(/Double Free Prevented/i);
  });

  it("handles realloc in-place growth, relocation when blocked, and OOM preservation", () => {
    let state = simulateAllocate(createInitialArenaState(), "calloc", 8).state;
    state = simulateWriteSlot(state, "p1", 0, 11).state;
    state = simulateWriteSlot(state, "p1", 1, 22).state;

    // In-place expand (nothing blocks 0x2008)
    const inPlace = simulateRealloc(state, "p1", 12);
    expect(inPlace.tone).toBe("success");
    expect(inPlace.state.pointers[0].pointsTo).toBe(HEAP_BASE);
    expect(inPlace.state.blocks[0].cells).toEqual([11, 22, null]);

    // Allocate p2 directly after p1 to block in-place growth
    const withP2 = simulateAllocate(inPlace.state, "calloc", 8);
    expect(withP2.state.pointers[1].pointsTo).toBe(HEAP_BASE + 12);

    // Realloc p1 to 20B must relocate to 0x2014 and preserve [11, 22, null]
    const relocated = simulateRealloc(withP2.state, "p1", 20);
    expect(relocated.tone).toBe("info");
    expect(relocated.state.pointers[0].pointsTo).toBe(HEAP_BASE + 20);
    const newBlock = relocated.state.blocks.find(
      (b) => HEAP_BASE + b.startOffset === relocated.state.pointers[0].pointsTo,
    );
    expect(newBlock?.cells).toEqual([11, 22, null, null, null]);

    // OOM when requesting 64B while p2 occupies space
    const oom = simulateRealloc(relocated.state, "p1", 64);
    expect(oom.tone).toBe("warning");
    expect(oom.state.pointers[0].pointsTo).toBe(HEAP_BASE + 20);
  });

  it("detects orphaned memory leaks and handles safe free(NULL)", () => {
    const alloc = simulateAllocate(createInitialArenaState(), "malloc", 16);
    const leaked = simulateLeakPointer(alloc.state, "p1");
    expect(leaked.tone).toBe("warning");
    expect(leaked.state.blocks[0].status).toBe("leaked");
    expect(leaked.state.pointers[0].pointsTo).toBeNull();

    const freeNull = simulateFree(leaked.state, "p1", true);
    expect(freeNull.tone).toBe("info");
    expect(formatHex(HEAP_BASE)).toBe("0x2000");
  });
});

describe("MemoryAllocationStudio 8-Stage Workspace", () => {
  beforeEach(() => {
    localStorage.clear();
    useProgressStore.getState().resetTopicProgress("static-dynamic-memory");
  });

  it("renders Topic 1 memory allocation content without linked list artifacts", () => {
    render(
      <MemoryRouter>
        <MemoryAllocationStudio
          topicId="static-dynamic-memory"
          topicTitle="Static & Dynamic Memory"
          categoryTitle="Memory Allocation"
          topicPath="/learn/static-dynamic-memory"
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Memory Allocation Foundations")).toBeInTheDocument();
    expect(screen.getByText(/Deterministic frontend allocator simulation/i)).toBeInTheDocument();
    expect(screen.queryByText(/Node Anatomy in Memory/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Doubly Linked List/i)).not.toBeInTheDocument();
  });

  it("executes interactive stages and persists authentic progress", () => {
    render(
      <MemoryRouter>
        <MemoryAllocationStudio
          topicId="static-dynamic-memory"
          topicTitle="Static & Dynamic Memory"
          categoryTitle="Memory Allocation"
          topicPath="/learn/static-dynamic-memory"
        />
      </MemoryRouter>,
    );

    // Stage 03: Try It Yourself -> allocate malloc
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    fireEvent.click(screen.getByRole("button", { name: /\+ malloc/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/malloc\(12\) Allocated at 0x2000/i);

    // Stage 05: Debugging -> repair Memory Leak
    fireEvent.click(screen.getByRole("button", { name: /05 Debugging/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Call free\(buf\) before reassigning/i }),
    );
    expect(screen.getByText(/REPAIRED: 0x2000 freed/i)).toBeInTheDocument();

    // Stage 08: Progress -> verifies authentic recorded counts
    fireEvent.click(screen.getByRole("button", { name: /08 Progress/i }));
    expect(screen.getByText(/Static & Dynamic Memory Mastery Record/i)).toBeInTheDocument();
    const completed = useProgressStore.getState().completedStages["static-dynamic-memory"] || [];
    expect(completed).toContain("concept");
    expect(completed).toContain("try_it");
    expect(completed).toContain("debug");
  });
});
