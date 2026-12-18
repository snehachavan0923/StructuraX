import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LinkedListBuilderStage } from "../components/topics/linked-list-builder/LinkedListBuilderStage";
import { LinkedListTryItWrapper } from "../components/topics/linked-list-builder/LinkedListTryItWrapper";
import {
  validateList,
  type BuilderNode,
  type LLKind,
  type PointerState,
} from "../components/topics/linked-list-builder/llBuilderCore";

const nodesOf = (...ids: string[]): BuilderNode[] =>
  ids.map((id, index) => ({ id, data: (index + 1) * 10, x: 0, y: 0 }));

const ptr = (next: string | null, prev: string | null = null): PointerState => ({ next, prev });

describe("linked-list builder validation core", () => {
  it("accepts a valid singly linked list chain ending in NULL", () => {
    const result = validateList({
      kind: "singly",
      nodes: nodesOf("a", "b", "c"),
      pointers: { a: ptr("b"), b: ptr("c"), c: ptr(null) },
      headId: "a",
    });
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("flags a cycle in a singly linked list", () => {
    const result = validateList({
      kind: "singly",
      nodes: nodesOf("a", "b"),
      pointers: { a: ptr("b"), b: ptr("a") },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => /cycle/i.test(issue.message))).toBe(true);
    expect(result.issues.some((issue) => issue.nodeId === "b" && issue.target === "next")).toBe(true);
  });

  it("flags nodes that are not connected to the chain", () => {
    const result = validateList({
      kind: "singly",
      nodes: nodesOf("a", "b", "c"),
      pointers: { a: ptr("b"), b: ptr(null), c: ptr(null) },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => /still not connected/i.test(issue.message))).toBe(true);
    expect(result.issues.some((issue) => issue.nodeId === "c" && issue.target === "node")).toBe(true);
  });

  it("requires at least one extra node beyond the starter", () => {
    const result = validateList({
      kind: "singly",
      nodes: nodesOf("a"),
      pointers: { a: ptr(null) },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues[0]?.message).toMatch(/add at least one more node/i);
  });

  it("accepts a mirrored doubly linked list", () => {
    const result = validateList({
      kind: "doubly",
      nodes: nodesOf("a", "b", "c"),
      pointers: { a: ptr("b"), b: ptr("c", "a"), c: ptr(null, "b") },
      headId: "a",
    });
    expect(result.valid).toBe(true);
  });

  it("flags a missing prev pointer in a doubly linked list", () => {
    const result = validateList({
      kind: "doubly",
      nodes: nodesOf("a", "b"),
      pointers: { a: ptr("b"), b: ptr(null, null) },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.nodeId === "b" && issue.target === "prev")).toBe(true);
  });

  it("flags head.prev that is not NULL in a doubly linked list", () => {
    const result = validateList({
      kind: "doubly",
      nodes: nodesOf("a", "b"),
      pointers: { a: ptr("b", "b"), b: ptr(null, "a") },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.nodeId === "a" && issue.target === "prev")).toBe(true);
  });

  it("accepts a circular list that loops back to head", () => {
    const result = validateList({
      kind: "circular",
      nodes: nodesOf("a", "b", "c"),
      pointers: { a: ptr("b"), b: ptr("c"), c: ptr("a") },
      headId: "a",
    });
    expect(result.valid).toBe(true);
  });

  it("flags a NULL next pointer in a circular list", () => {
    const result = validateList({
      kind: "circular",
      nodes: nodesOf("a", "b"),
      pointers: { a: ptr("b"), b: ptr(null) },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.nodeId === "b" && issue.target === "next")).toBe(true);
  });

  it("flags nodes skipped by the circular loop", () => {
    const result = validateList({
      kind: "circular",
      nodes: nodesOf("a", "b", "c"),
      pointers: { a: ptr("b"), b: ptr("a"), c: ptr("a") },
      headId: "a",
    });
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.nodeId === "c")).toBe(true);
  });

  it("accepts a valid doubly circular list (head.prev points to tail)", () => {
    const result = validateList({
      kind: "circular-doubly",
      nodes: nodesOf("a", "b", "c"),
      pointers: {
        a: ptr("b", "c"),
        b: ptr("c", "a"),
        c: ptr("a", "b"),
      },
      headId: "a",
    });
    expect(result.valid).toBe(true);
  });

  it("flags NULL and mismatched prev pointers in a doubly circular list", () => {
    const nullPrev = validateList({
      kind: "circular-doubly",
      nodes: nodesOf("a", "b"),
      pointers: { a: ptr("b", null), b: ptr("a", "a") },
      headId: "a",
    });
    expect(nullPrev.valid).toBe(false);
    expect(
      nullPrev.issues.some((issue) => issue.nodeId === "a" && issue.target === "prev"),
    ).toBe(true);

    const wrongPrev = validateList({
      kind: "circular-doubly",
      nodes: nodesOf("a", "b", "c"),
      pointers: {
        a: ptr("b", "c"),
        b: ptr("c", "c"),
        c: ptr("a", "b"),
      },
      headId: "a",
    });
    expect(wrongPrev.valid).toBe(false);
    expect(
      wrongPrev.issues.some(
        (issue) => issue.nodeId === "b" && issue.target === "prev" && /should point/i.test(issue.message),
      ),
    ).toBe(true);
  });
});

describe("LinkedListBuilderStage", () => {
  function addNode() {
    const palette = screen.getByRole("button", {
      name: /drag node \d+ into the canvas or click to add/i,
    });
    fireEvent.keyDown(palette, { key: "Enter" });
  }

  function selectNextSocket(nodeData: number) {
    fireEvent.keyDown(screen.getByRole("button", { name: `next pointer of node ${nodeData}` }), {
      key: "Enter",
    });
  }

  function clickNode(nodeId: string) {
    const host = document.querySelector<HTMLElement>(`[data-builder-node="${nodeId}"]`);
    if (!host) throw new Error(`Missing node ${nodeId}`);
    fireEvent.click(host);
  }

  it("builds and validates a singly linked list", () => {
    const onExecuted = vi.fn();
    render(<LinkedListBuilderStage defaultKind="singly" onOperationExecuted={onExecuted} />);

    // Starter node is pre-placed.
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("head")).toBeInTheDocument();

    // Checking with only the starter node is rejected.
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/add at least one more node/i);

    addNode();
    expect(screen.getByText("20")).toBeInTheDocument();

    // Checking before wiring highlights the missing connection.
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "next pointer of node 10" }).className,
    ).toContain("error");

    // Wire 10.next -> 20 via click-to-connect and check again.
    selectNextSocket(10);
    clickNode("node-2");
    expect(screen.getByText(/10\.next → 20/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/correct/i);
    expect(screen.getByRole("status")).toHaveTextContent("10 → 20 → NULL");
    expect(onExecuted).toHaveBeenCalledWith("Build SLL List");
  });

  it("auto-wires the reverse prev pointer for a doubly linked list", () => {
    render(<LinkedListBuilderStage defaultKind="doubly" />);
    addNode();

    // Starter node exposes both prev and next sockets.
    expect(screen.getByRole("button", { name: "prev pointer of node 10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "next pointer of node 20" })).toBeInTheDocument();

    selectNextSocket(10);
    clickNode("node-2");

    // One drag wires both directions.
    expect(screen.getByText(/10\.next → 20/)).toBeInTheDocument();
    expect(screen.getByText(/20\.prev → 10/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/correct/i);
  });

  it("supports closing a circular list back to head and shows the loop", () => {
    render(<LinkedListBuilderStage defaultKind="circular" />);
    addNode();

    selectNextSocket(10);
    clickNode("node-2");
    selectNextSocket(20);
    clickNode("node-1");

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/correct/i);
    expect(screen.getByRole("status")).toHaveTextContent("10 → 20 → head");
  });

  it("lets the user switch implementation and resets the canvas", () => {
    render(<LinkedListBuilderStage defaultKind="singly" />);
    addNode();
    expect(screen.getByText("20")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Doubly Linked List" }));
    expect(document.querySelectorAll("[data-builder-node]")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "prev pointer of node 10" })).toBeInTheDocument();
  });

  it("supports the doubly circular variant with mirrored prev pointers", () => {
    render(<LinkedListBuilderStage defaultKind="singly" />);
    fireEvent.click(screen.getByRole("button", { name: "Doubly Circular" }));
    addNode();

    expect(screen.getByRole("button", { name: "prev pointer of node 10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "prev pointer of node 20" })).toBeInTheDocument();

    // Wire head -> node 2, then close the loop node 2 -> head.
    selectNextSocket(10);
    clickNode("node-2");
    selectNextSocket(20);
    clickNode("node-1");

    // Both next links and their mirrored prev links exist.
    expect(screen.getByText(/10\.next → 20/)).toBeInTheDocument();
    expect(screen.getByText(/20\.next → 10/)).toBeInTheDocument();
    expect(screen.getByText(/20\.prev → 10/)).toBeInTheDocument();
    expect(screen.getByText(/10\.prev → 20/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/correct/i);
    expect(screen.getByRole("status")).toHaveTextContent("10 → 20 → head");
  });

  it("offers all four linked list variants", () => {
    render(<LinkedListBuilderStage defaultKind="singly" />);
    for (const label of ["Singly Linked List", "Doubly Linked List", "Singly Circular", "Doubly Circular"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("uses a custom node value when provided and falls back to continuous values", () => {
    render(<LinkedListBuilderStage defaultKind="singly" />);
    const input = screen.getByLabelText("Custom node value");

    // Palette preview reflects the custom value while typing.
    fireEvent.change(input, { target: { value: "77" } });
    expect(
      screen.getByRole("button", { name: /Drag node 77 into the canvas/i }),
    ).toBeInTheDocument();

    // Adding from the input uses 77, clears the field, and previews the next continuous value.
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("77")).toBeInTheDocument();
    expect((input as HTMLInputElement).value).toBe("");
    expect(
      screen.getByRole("button", { name: /Drag node 87 into the canvas/i }),
    ).toBeInTheDocument();

    // The next palette addition auto-continues from the highest value.
    addNode();
    expect(screen.getByText("87")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Drag node 97 into the canvas/i }),
    ).toBeInTheDocument();
  });

  it("removes a connection and re-validates", () => {
    render(<LinkedListBuilderStage defaultKind="singly" />);
    addNode();
    selectNextSocket(10);
    clickNode("node-2");
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toBeInTheDocument();

    const removeChip = screen.getByRole("button", {
      name: "Remove connection 10 next 20",
    });
    fireEvent.click(removeChip);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});

describe("LinkedListTryItWrapper", () => {
  it("shows the C sandbox by default and swaps to the builder on request", () => {
    render(
      <LinkedListTryItWrapper kind={"singly" satisfies LLKind} onOperationExecuted={vi.fn()}>
        <div>SANDBOX_CONTENT</div>
      </LinkedListTryItWrapper>,
    );
    expect(screen.getByText("SANDBOX_CONTENT")).toBeInTheDocument();
    expect(screen.queryByText("Build It Yourself", { selector: "h2" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.queryByText("SANDBOX_CONTENT")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.getByText("head")).toBeInTheDocument();
  });
});
