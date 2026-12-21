import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StackBuilderStage } from "../components/topics/stack-builder/StackBuilderStage";
import { StackTryItWrapper } from "../components/topics/stack-builder/StackTryItWrapper";
import { StacksStudio } from "../components/topics/stacks/StacksStudio";
import {
  validateStack,
  type StackBuilderItem,
  type StackOperationRecord,
} from "../components/topics/stack-builder/stackBuilderCore";
import { useProgressStore } from "../stores/progress-store";

function makeItem(
  seq: number,
  value: number,
  nextId: string | null = null,
): StackBuilderItem {
  return {
    id: `stack-item-${seq}`,
    value,
    pushSeq: seq,
    address: `0x${(0x10 + (seq - 1) * 16).toString(16).toUpperCase()}`,
    nextId,
  };
}

describe("stackBuilderCore validation", () => {
  it("rejects empty array and linked-list stacks", () => {
    const emptyArray = validateStack({
      impl: "array",
      capacity: 5,
      items: [],
      topIndex: -1,
      topId: null,
      operations: [],
    });
    expect(emptyArray.valid).toBe(false);
    expect(emptyArray.issues[0]?.code).toBe("empty_stack");

    const emptyLinked = validateStack({
      impl: "linked_list",
      capacity: 5,
      items: [],
      topIndex: -1,
      topId: null,
      operations: [],
    });
    expect(emptyLinked.valid).toBe(false);
    expect(emptyLinked.issues[0]?.code).toBe("empty_stack");
  });

  it("accepts a valid Array Stack and flags overflow or topIndex mismatch", () => {
    const items = [makeItem(1, 10), makeItem(2, 20), makeItem(3, 30)];
    const ops: StackOperationRecord[] = [
      { op: "push", value: 10, impl: "array", succeeded: true },
      { op: "push", value: 20, impl: "array", succeeded: true },
      { op: "push", value: 30, impl: "array", succeeded: true },
    ];

    expect(
      validateStack({
        impl: "array",
        capacity: 5,
        items,
        topIndex: 2,
        topId: "stack-item-3",
        operations: ops,
      }).valid,
    ).toBe(true);

    const overflowed = validateStack({
      impl: "array",
      capacity: 2,
      items,
      topIndex: 2,
      topId: "stack-item-3",
      operations: ops,
    });
    expect(overflowed.valid).toBe(false);
    expect(overflowed.issues.some((issue) => issue.code === "overflow")).toBe(true);

    const badTop = validateStack({
      impl: "array",
      capacity: 5,
      items,
      topIndex: 0,
      topId: "stack-item-3",
      operations: ops,
    });
    expect(badTop.valid).toBe(false);
    expect(badTop.issues.some((issue) => issue.code === "top_index_mismatch")).toBe(true);
  });

  it("validates Linked-List Stack chaining, cycles, and LIFO order mismatch", () => {
    const n1 = makeItem(1, 10, null);
    const n2 = makeItem(2, 20, n1.id);
    const ops: StackOperationRecord[] = [
      { op: "push", value: 10, impl: "linked_list", succeeded: true },
      { op: "push", value: 20, impl: "linked_list", succeeded: true },
    ];

    expect(
      validateStack({
        impl: "linked_list",
        capacity: 5,
        items: [n1, n2],
        topIndex: 1,
        topId: n2.id,
        operations: ops,
      }).valid,
    ).toBe(true);

    const cyclic = validateStack({
      impl: "linked_list",
      capacity: 5,
      items: [makeItem(1, 10, n2.id), n2],
      topIndex: 1,
      topId: n2.id,
      operations: ops,
    });
    expect(cyclic.valid).toBe(false);
    expect(cyclic.issues.some((issue) => issue.code === "broken_link")).toBe(true);

    const lifoMismatch = validateStack({
      impl: "linked_list",
      capacity: 5,
      items: [makeItem(2, 20, null), makeItem(1, 10, "stack-item-2")],
      topIndex: 1,
      topId: "stack-item-1",
      operations: ops,
    });
    expect(lifoMismatch.valid).toBe(false);
    expect(lifoMismatch.issues.some((issue) => issue.code === "lifo_mismatch")).toBe(true);
  });
});

describe("StackBuilderStage UI", () => {
  it("supports custom Push, Peek, Pop, Underflow, Overflow, Check, and Reset on Array Stack", () => {
    const onExecuted = vi.fn();
    const { container } = render(
      <StackBuilderStage defaultImpl="array" onOperationExecuted={onExecuted} />,
    );

    // No linked-list pointer sockets exist in the Stack builder.
    expect(container.querySelectorAll("[data-socket-node]")).toHaveLength(0);

    // Starts empty and rejects Check with an alert.
    expect(screen.getByText(/Empty Stack \(top = -1\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Stack is empty/i);

    // Pop and Peek on empty stack handle empty conditions cleanly.
    fireEvent.click(screen.getByRole("button", { name: "Pop" }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(/Stack Underflow/i);
    fireEvent.click(screen.getByRole("button", { name: "Peek" }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(/Empty Stack/i);

    // Set capacity to 3 and push custom value 42, then auto-continue 52 and 62.
    fireEvent.change(screen.getByLabelText("Stack capacity"), { target: { value: "3" } });
    const input = screen.getByLabelText("Custom stack value");
    fireEvent.change(input, { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: /Push 42/i }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(
      /Pushed 42 at stack\[0\] \(top = 0\)/i,
    );

    fireEvent.click(screen.getByRole("button", { name: /Push 52/i }));
    fireEvent.click(screen.getByRole("button", { name: /Push 62/i }));

    // Attempting to push a 4th item triggers Stack Overflow without altering stack.
    fireEvent.click(screen.getByRole("button", { name: /Push 72/i }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(/Stack Overflow/i);

    // Peek highlights TOP without removing it.
    fireEvent.click(screen.getByRole("button", { name: "Peek" }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(
      /Peek: TOP element is 62/i,
    );
    expect(screen.getByText("PEEK: 62")).toBeInTheDocument();

    // Check validates valid LIFO structure.
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Correct! Your array stack/i);
    expect(screen.getByRole("status")).toHaveTextContent("TOP → [62 | 52 | 42] → Bottom");
    expect(onExecuted).toHaveBeenCalledWith("Build ARR Stack");

    // Pop removes topmost element (62) first.
    fireEvent.click(screen.getByRole("button", { name: "Pop" }));
    expect(screen.getByTestId("stack-builder-feedback")).toHaveTextContent(
      /Popped 62 from TOP\. New TOP is 52/i,
    );

    // Reset clears the stack and indicators.
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText(/Empty Stack \(top = -1\)/i)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/PEEK:/i)).not.toBeInTheDocument();
  });

  it("supports Linked-List Stack variant with vertical TOP -> NULL layout", () => {
    const onExecuted = vi.fn();
    render(<StackBuilderStage defaultImpl="array" onOperationExecuted={onExecuted} />);

    fireEvent.click(screen.getByRole("button", { name: "Linked-List Stack" }));
    expect(screen.getByTestId("linked-stack-vessel")).toBeInTheDocument();
    expect(screen.getByText(/Empty Stack — push a node to allocate at TOP/i)).toBeInTheDocument();

    // Click palette block directly to Push 10, then Push custom 25.
    fireEvent.click(
      screen.getByRole("button", { name: /Drag block 10 into stack or click to Push/i }),
    );
    const input = screen.getByLabelText("Custom stack value");
    fireEvent.change(input, { target: { value: "25" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByTestId("linked-stack-vessel")).toHaveTextContent("25");
    expect(screen.getByTestId("linked-stack-vessel")).toHaveTextContent("10");
    expect(screen.getByText(/NULL \(Bottom of Stack\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("top → 25 → 10 → NULL");
    expect(onExecuted).toHaveBeenCalledWith("Build LL Stack");
  });
});

describe("StackTryItWrapper & StacksStudio integration", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("stack-operations");
  });

  it("defaults to C Engine Sandbox and switches to Stack Build It Yourself inside Stage 03", () => {
    render(
      <StackTryItWrapper onOperationExecuted={vi.fn()}>
        <div>STACK_SANDBOX_CONTENT</div>
      </StackTryItWrapper>,
    );

    expect(screen.getByText("STACK_SANDBOX_CONTENT")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Build It Yourself" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.queryByText("STACK_SANDBOX_CONTENT")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();
    expect(screen.getByTestId("array-stack-vessel")).toBeInTheDocument();
  });

  it("renders Build It Yourself inside StacksStudio -> Try It Yourself without breaking other stages", () => {
    render(
      <MemoryRouter>
        <StacksStudio
          topicId="stack-operations"
          topicTitle="Array & Linked Stacks"
          categoryTitle="Stacks"
          topicPath="/learn/stacks"
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Build It Yourself/i }));
    expect(screen.getByRole("heading", { name: "Build It Yourself" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Push 10/i }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent(/Correct! Your array stack/i);
  });
});
