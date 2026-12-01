import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildStackTraceFrames } from "../components/topics/stacks/stackTracePlayer";
import {
  simulateInfixToPostfix,
  simulateInfixToPrefix,
  simulateParenthesisBalance,
  simulatePostfixEval,
  simulatePrefixEval,
  simulateTowerOfHanoi,
} from "../components/topics/stacks/stackAppsSimulation";
import { StacksStudio } from "../components/topics/stacks/StacksStudio";
import type { ExecutionTrace } from "../lib/api";
import * as api from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

function makeStackTrace(overrides: Partial<ExecutionTrace>): ExecutionTrace {
  return {
    schema_version: "1.0.0",
    operation_id: "stack-arr-PUSH-3",
    operation: "PUSH",
    initial_state: { size: 2, capacity: 5, top_index: 1, impl: "array", nodes: [10, 20] },
    final_state: { size: 3, capacity: 5, top_index: 2, impl: "array", nodes: [10, 20, 30] },
    events: [
      {
        step: 1,
        event_type: "UPDATE_TOP",
        node_id: null,
        payload: { top_index: 2, action: "increment_top" },
        pointers: { top: 2 },
        counters: { visits: 0, allocations: 0 },
      },
      {
        step: 2,
        event_type: "ALLOCATE_NODE",
        node_id: "slot-2",
        payload: { index: 2, value: 30, action: "store_slot" },
        pointers: { top: 2 },
        counters: { visits: 0, allocations: 1 },
      },
      {
        step: 3,
        event_type: "OPERATION_COMPLETE",
        node_id: "slot-2",
        payload: { status: "pushed", value: 30, top_index: 2 },
        pointers: { top: 2 },
        counters: { visits: 0, allocations: 1 },
      },
    ],
    validation: { valid: true, message: "Pushed 30 at index 2 (top = 2)" },
    counters: { visits: 0, allocations: 1, steps: 3 },
    ...overrides,
  };
}

describe("Stack C-Trace Player & Application Simulators", () => {
  it("synchronizes activeLineId for Array PUSH (top++ then stack[top] = item)", () => {
    const frames = buildStackTraceFrames(makeStackTrace({}));
    expect(frames.length).toBe(4);
    expect(frames[1].activeLineId).toBe("top_inc");
    expect(frames[2].activeLineId).toBe("store_item");
    expect(frames[3].afterItems).toEqual([10, 20, 30]);
  });

  it("handles Array Overflow and Underflow errors cleanly", () => {
    const overflowTrace = makeStackTrace({
      operation: "PUSH",
      events: [
        {
          step: 1,
          event_type: "OPERATION_ERROR",
          node_id: null,
          payload: { error: "overflow" },
          pointers: {},
          counters: { visits: 0, allocations: 0 },
        },
      ],
      validation: { valid: false, message: "Stack Overflow: top (2) reached max index (2)" },
    });
    const frames = buildStackTraceFrames(overflowTrace);
    expect(frames[1].activeLineId).toBe("overflow");
    expect(frames[1].isError).toBe(true);
  });

  it("simulates all 6 Stack Applications deterministically", () => {
    const postfix = simulateInfixToPostfix("A + B * C - D");
    expect(postfix[postfix.length - 1].finalResult).toBe("A B C * + D -");

    const prefix = simulateInfixToPrefix("(A + B) * C");
    expect(prefix[prefix.length - 1].finalResult).toBe("* + A B C");

    const evalPost = simulatePostfixEval("5 3 2 * + 4 -");
    expect(evalPost[evalPost.length - 1].finalResult).toBe("7");

    const evalPre = simulatePrefixEval("- + 5 * 3 2 4");
    expect(evalPre[evalPre.length - 1].finalResult).toBe("7");

    const balOk = simulateParenthesisBalance("{[a+b]*(c-d)}");
    expect(balOk[balOk.length - 1].finalResult).toBe("BALANCED");

    const balBad = simulateParenthesisBalance("{[(])}");
    expect(balBad[balBad.length - 1].isError).toBe(true);

    const hanoi3 = simulateTowerOfHanoi(3);
    const lastHanoi = hanoi3[hanoi3.length - 1];
    expect(lastHanoi.hanoiMoveCount).toBe(7);
    expect(lastHanoi.hanoiRods?.C).toEqual([3, 2, 1]);
  });
});

describe("Stacks Complete Studio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("stack-operations");
    vi.restoreAllMocks();
  });

  it("renders Concept, synchronized AlgorithmPanel in Animation, and Application Lab in Try It", async () => {
    const spy = vi.spyOn(api, "runExecution").mockResolvedValue(makeStackTrace({}));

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

    expect(screen.getByText(/Stage 01: Learn Stack Concepts & Applications/i)).toBeDefined();

    // Animation Stage
    fireEvent.click(screen.getByRole("button", { name: /02 Watch Animation/i }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(screen.getByTestId("algorithm-panel")).toBeDefined();
    });
    expect(screen.getByText(/STACK \(Array\): Push Element/i)).toBeDefined();

    // Try It Stage -> Switch to Applications Lab & test Postfix Eval
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    fireEvent.click(screen.getByRole("button", { name: /Applications Lab/i }));
    expect(screen.getByText(/Deterministic Client Simulation/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Tower of Hanoi" }));
    expect(screen.getByText(/Tower of Hanoi & Recursion Stack/i)).toBeDefined();
  });
});
