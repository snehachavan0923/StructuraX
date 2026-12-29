import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  buildHeapNodesFromArray,
  deriveHeapArrayFromTree,
  heapLeftIndex,
  heapParentIndex,
  heapRightIndex,
  validateManualHeap,
  type ManualHeapNode,
} from "../components/topics/heap-builder/heapBuilderCore";
import {
  buildBottomUpHeapSteps,
  buildHeapDeleteSteps,
  buildHeapExtractSteps,
  buildHeapInsertSteps,
  buildHeapSortSteps,
  buildHeapifyNodeSteps,
  searchHeapOp,
} from "../components/topics/heap-builder/heapOperations";
import { HeapBuilderStage } from "../components/topics/heap-builder/HeapBuilderStage";
import { HeapTryItWrapper } from "../components/topics/heap-builder/HeapTryItWrapper";

function makeNode(id: string, value: number, leftId: string | null = null, rightId: string | null = null): ManualHeapNode {
  return { id, x: 0, y: 0, value, leftId, rightId };
}

describe("heapBuilderCore & heapOperations", () => {
  it("maps complete trees to 0-indexed arrays using parent/left/right formulas and rejects incomplete/disconnected/order bugs", () => {
    expect(heapParentIndex(5)).toBe(2);
    expect(heapLeftIndex(2)).toBe(5);
    expect(heapRightIndex(2)).toBe(6);

    const validMax = [
      makeNode("n0", 50, "n1", "n2"),
      makeNode("n1", 30, "n3", null),
      makeNode("n2", 40, null, null),
      makeNode("n3", 10, null, null),
    ];
    expect(validateManualHeap({ mode: "max", nodes: validMax, rootId: "n0" }).valid).toBe(true);
    expect(deriveHeapArrayFromTree(validMax, "n0").slots.map((s) => s.node.value)).toEqual([50, 30, 40, 10]);

    // Max heap violation: child 30 > parent 20
    const badMax = [makeNode("n0", 20, "n1"), makeNode("n1", 30)];
    const maxCheck = validateManualHeap({ mode: "max", nodes: badMax, rootId: "n0" });
    expect(maxCheck.valid).toBe(false);
    expect(maxCheck.issues[0]?.message).toContain("Max Heap violation: child 30 is greater than parent 20");
    expect(maxCheck.correction?.type).toBe("heapify_restore");

    // Min heap violation: child 10 < parent 30
    const badMin = [makeNode("n0", 30, "n1"), makeNode("n1", 10)];
    const minCheck = validateManualHeap({ mode: "min", nodes: badMin, rootId: "n0" });
    expect(minCheck.valid).toBe(false);
    expect(minCheck.issues[0]?.message).toContain("Min Heap violation: child 10 is smaller than parent 30");

    // Incomplete shape: index 2 has child at index 5 while index 1 is a leaf (gap at index 3, 4)
    const incomplete = [
      makeNode("n0", 90, "n1", "n2"),
      makeNode("n1", 70),
      makeNode("n2", 80, "n5"),
      makeNode("n5", 60),
    ];
    const incCheck = validateManualHeap({ mode: "max", nodes: incomplete, rootId: "n0" });
    expect(incCheck.valid).toBe(false);
    expect(incCheck.issues.some((i) => i.code === "incomplete")).toBe(true);

    // Disconnected node 40
    const disconnected = [makeNode("n0", 50), makeNode("n1", 40)];
    const discCheck = validateManualHeap({ mode: "max", nodes: disconnected, rootId: "n0" });
    expect(discCheck.valid).toBe(false);
    expect(discCheck.issues[0]?.message).toContain("Node 40 is disconnected from the Heap root");
  });

  it("executes Max Heap Insert, Search, Delete, Extract Max, Build Heap, and Heapify-Up/Down", () => {
    let seq = 1;
    const createId = () => `h-${seq++}`;
    let state = buildHeapNodesFromArray([50, 30, 40, 10, 20], createId);

    // Insert 60 -> heapify-up to index 0
    const ins = buildHeapInsertSteps({ ...state, mode: "max", value: 60, createId });
    expect(ins.steps.length).toBeGreaterThan(2);
    expect(ins.finalNodes.find((n) => n.id === ins.finalRootId)?.value).toBe(60);
    state = { nodes: ins.finalNodes, rootId: ins.finalRootId };
    expect(validateManualHeap({ mode: "max", ...state }).valid).toBe(true);

    // Search
    expect(searchHeapOp({ ...state, value: 40 }).found).toBe(true);
    expect(searchHeapOp({ ...state, value: 999 }).found).toBe(false);

    // Extract Max -> removes 60, new root 50
    const ext = buildHeapExtractSteps({ ...state, mode: "max" });
    expect(ext.extractedValue).toBe(60);
    expect(ext.finalNodes.find((n) => n.id === ext.finalRootId)?.value).toBe(50);
    state = { nodes: ext.finalNodes, rootId: ext.finalRootId };
    expect(validateManualHeap({ mode: "max", ...state }).valid).toBe(true);

    // Delete 30
    const del = buildHeapDeleteSteps({ ...state, mode: "max", value: 30 });
    expect(validateManualHeap({ mode: "max", nodes: del.finalNodes, rootId: del.finalRootId }).valid).toBe(true);
    expect(searchHeapOp({ nodes: del.finalNodes, rootId: del.finalRootId, value: 30 }).found).toBe(false);

    // Bottom-Up Build Max Heap on [10, 20, 15, 30, 40] -> [40, 30, 15, 10, 20]
    const built = buildBottomUpHeapSteps({ values: [10, 20, 15, 30, 40], mode: "max", createId });
    expect(deriveHeapArrayFromTree(built.finalNodes, built.finalRootId).slots.map((s) => s.node.value)).toEqual([
      40, 30, 15, 10, 20,
    ]);
  });

  it("executes Min Heap Insert, Extract Min, Delete, Build Min Heap, and Heapify-Down", () => {
    let seq = 1;
    const createId = () => `m-${seq++}`;
    let state = buildHeapNodesFromArray([5, 10, 20, 30, 15], createId);

    const ins = buildHeapInsertSteps({ ...state, mode: "min", value: 2, createId });
    expect(ins.finalNodes.find((n) => n.id === ins.finalRootId)?.value).toBe(2);
    state = { nodes: ins.finalNodes, rootId: ins.finalRootId };
    expect(validateManualHeap({ mode: "min", ...state }).valid).toBe(true);

    const ext = buildHeapExtractSteps({ ...state, mode: "min" });
    expect(ext.extractedValue).toBe(2);
    expect(ext.finalNodes.find((n) => n.id === ext.finalRootId)?.value).toBe(5);

    const built = buildBottomUpHeapSteps({ values: [40, 30, 20, 10, 15], mode: "min", createId });
    expect(validateManualHeap({ mode: "min", nodes: built.finalNodes, rootId: built.finalRootId }).valid).toBe(true);

    // Manual Heapify-Up check
    const raw = [makeNode("a", 30, "b"), makeNode("b", 5)];
    const hUp = buildHeapifyNodeSteps({ nodes: raw, rootId: "a", mode: "min", direction: "up", nodeId: "b", createId });
    expect(hUp.finalNodes.find((n) => n.id === hUp.finalRootId)?.value).toBe(5);
  });

  it("produces step-by-step Heap Sort traces for Ascending (Max Heap) and Descending (Min Heap)", () => {
    let seq = 1;
    const createId = () => `hs-${seq++}`;

    const asc = buildHeapSortSteps({ values: [4, 10, 3, 5, 1], sortOrder: "ascending", createId });
    expect(asc.steps.length).toBeGreaterThan(5);
    expect(asc.steps[0].arrayValues).toEqual([4, 10, 3, 5, 1]);
    expect(asc.steps[asc.steps.length - 1].arrayValues).toEqual([1, 3, 4, 5, 10]);
    expect(asc.steps[asc.steps.length - 1].sortedFrom).toBe(0);

    const desc = buildHeapSortSteps({ values: [4, 10, 3, 5, 1], sortOrder: "descending", createId });
    expect(desc.steps[desc.steps.length - 1].arrayValues).toEqual([10, 5, 4, 3, 1]);
    expect(desc.steps[desc.steps.length - 1].sortedFrom).toBe(0);
  });
});

describe("HeapBuilderStage UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lets learner manually create circular nodes, wire L/R pointers, detect Max Heap violation, and restore heap", () => {
    const onOp = vi.fn();
    render(<HeapBuilderStage defaultVariant="max" onOperationExecuted={onOp} />);

    const valInput = screen.getByLabelText("Custom node value");
    const createBtn = screen.getByRole("button", { name: /Create Node/i });
    fireEvent.change(valInput, { target: { value: "20" } });
    fireEvent.click(createBtn);
    fireEvent.change(valInput, { target: { value: "30" } });
    fireEvent.click(createBtn);

    // Connect 20.L -> 30 (invalid Max Heap!)
    fireEvent.click(screen.getByRole("button", { name: "Left child pointer of node 20" }));
    fireEvent.click(document.querySelector('[data-builder-node="node-2"]')!);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Max Heap violation: child 30 is greater than parent 20/i);

    // Restore Max Heap -> [30, 20] synchronized in tree + array
    fireEvent.click(screen.getByRole("button", { name: /Restore Max Heap/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/Array: \[30, 20\]/);
    expect(screen.getByTestId("heap-builder-array-slot-0")).toHaveTextContent("30");
    expect(onOp).toHaveBeenCalled();
  });

  it("supports Min Heap operations (Insert, Extract Min, Delete, Build Min Heap) updating tree and array together", () => {
    render(<HeapBuilderStage defaultVariant="min" />);

    fireEvent.change(screen.getByLabelText("Build heap array"), { target: { value: "40, 20, 30, 10" } });
    fireEvent.click(screen.getByRole("button", { name: "Build Min Heap" }));
    expect(screen.getByTestId("heap-builder-array-slot-0")).toHaveTextContent("10");

    fireEvent.change(screen.getByLabelText("Heap operation value"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Insert" }));
    expect(screen.getByTestId("heap-builder-array-slot-0")).toHaveTextContent("5");

    fireEvent.click(screen.getByRole("button", { name: "Extract Min" }));
    expect(screen.getByTestId("heap-action-banner")).toHaveTextContent(/Extracted Min root 5/i);
    expect(screen.getByTestId("heap-builder-array-slot-0")).toHaveTextContent("10");
  });

  it("supports Heap Sort step-by-step in Ascending and Descending order and Reset", () => {
    render(<HeapBuilderStage defaultVariant="heapsort" />);

    fireEvent.change(screen.getByLabelText("Heap sort array"), { target: { value: "4, 10, 3, 5, 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Run Heap Sort" }));

    const nextStep = screen.getByRole("button", { name: "Next heap step" });
    while (!nextStep.hasAttribute("disabled")) {
      fireEvent.click(nextStep);
    }
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Sorted: \[1, 3, 4, 5, 10\]/);

    fireEvent.click(screen.getByRole("button", { name: /Descending \(Min Heap\)/i }));
    fireEvent.click(screen.getByRole("button", { name: "Run Heap Sort" }));
    while (!screen.getByRole("button", { name: "Next heap step" }).hasAttribute("disabled")) {
      fireEvent.click(screen.getByRole("button", { name: "Next heap step" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Sorted: \[10, 5, 4, 3, 1\]/);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText(/Empty Heap Array/i)).toBeInTheDocument();
  });

  it("switches cleanly between C Engine Sandbox and Build It Yourself inside HeapTryItWrapper", () => {
    render(
      <MemoryRouter>
        <HeapTryItWrapper defaultVariant="max" onOperationExecuted={vi.fn()}>
          <div data-testid="c-heap-sandbox">Native C Heap Sandbox</div>
        </HeapTryItWrapper>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("c-heap-sandbox")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /C Engine Sandbox/i }));
    expect(screen.getByTestId("c-heap-sandbox")).toBeInTheDocument();
  });
});
