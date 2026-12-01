import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPolyTraceFrames } from "../components/topics/polynomial-applications/polyTracePlayer";
import { PolynomialApplicationsStudio } from "../components/topics/polynomial-applications/PolynomialApplicationsStudio";
import type { ExecutionTrace } from "../lib/api";
import * as api from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

function makePolyTrace(overrides: Partial<ExecutionTrace>): ExecutionTrace {
  return {
    schema_version: "1.0.0",
    operation_id: "poly-test-1",
    operation: "ADD",
    initial_state: {
      size: 2,
      terms: [
        { coeff: 5, exp: 3 },
        { coeff: 2, exp: 0 },
      ],
      expression: "5x^3 + 2",
    },
    final_state: {
      size: 3,
      terms: [
        { coeff: 8, exp: 3 },
        { coeff: 2, exp: 1 },
        { coeff: 3, exp: 0 },
      ],
      expression: "8x^3 + 2x + 3",
    },
    events: [
      {
        step: 1,
        event_type: "COMPARE",
        node_id: "p1-0",
        payload: { action: "match_exp", exp: 3, c1: 5, c2: 3, sum_coeff: 8, idx1: 0, idx2: 0 },
        pointers: { combined: true },
        counters: { visits: 1, allocations: 1 },
      },
      {
        step: 2,
        event_type: "VISIT_NODE",
        node_id: "p2-1",
        payload: { action: "take_p2", coeff: 2, exp: 1, idx1: 1, idx2: 1 },
        pointers: {},
        counters: { visits: 2, allocations: 2 },
      },
      {
        step: 3,
        event_type: "COMPARE",
        node_id: "p1-1",
        payload: { action: "match_exp", exp: 0, c1: 2, c2: 1, sum_coeff: 3, idx1: 1, idx2: 2 },
        pointers: { combined: true },
        counters: { visits: 3, allocations: 3 },
      },
      {
        step: 4,
        event_type: "OPERATION_COMPLETE",
        node_id: null,
        payload: { status: "polynomials_added" },
        pointers: {},
        counters: { visits: 3, allocations: 3 },
      },
    ],
    validation: { valid: true, message: "Polynomial operation completed successfully" },
    counters: { visits: 3, allocations: 3, steps: 4 },
    ...overrides,
  };
}

describe("Polynomial C-Trace Player", () => {
  it("builds frames and synchronizes activeLineId for ADD", () => {
    const trace = makePolyTrace({});
    const frames = buildPolyTraceFrames(trace, {
      poly1Terms: [
        { coefficient: 5, exponent: 3 },
        { coefficient: 2, exponent: 0 },
      ],
      poly2Terms: [
        { coefficient: 3, exponent: 3 },
        { coefficient: 2, exponent: 1 },
        { coefficient: 1, exponent: 0 },
      ],
    });

    expect(frames.length).toBe(5);
    expect(frames[0].activeLineId).toBe("init");
    expect(frames[1].activeLineId).toBe("insert_sum");
    expect(frames[2].activeLineId).toBe("take_p2");
    expect(frames[4].activeLineId).toBe("done");
    expect(frames[4].resultExpression).toBe("8x^3 + 2x + 3");
  });

  it("handles opposite-coefficient cancellation and zero omission", () => {
    const trace = makePolyTrace({
      operation: "ADD",
      final_state: { size: 1, terms: [{ coeff: 8, exp: 0 }], expression: "8" },
      events: [
        {
          step: 1,
          event_type: "COMPARE",
          node_id: "p1-0",
          payload: { action: "match_exp", exp: 2, c1: 4, c2: -4, sum_coeff: 0, idx1: 0, idx2: 0 },
          pointers: { combined: true },
          counters: { visits: 1, allocations: 0 },
        },
        {
          step: 2,
          event_type: "COMPARE",
          node_id: "p1-1",
          payload: { action: "match_exp", exp: 0, c1: 3, c2: 5, sum_coeff: 8, idx1: 1, idx2: 1 },
          pointers: { combined: true },
          counters: { visits: 2, allocations: 1 },
        },
        {
          step: 3,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: { status: "polynomials_added" },
          pointers: {},
          counters: { visits: 2, allocations: 1 },
        },
      ],
    });

    const frames = buildPolyTraceFrames(trace, {
      poly1Terms: [
        { coefficient: 4, exponent: 2 },
        { coefficient: 0, exponent: 1 },
        { coefficient: 3, exponent: 0 },
      ],
      poly2Terms: [
        { coefficient: -4, exponent: 2 },
        { coefficient: 5, exponent: 0 },
      ],
    });

    expect(frames[0].poly1Nodes.length).toBe(2); // 0x^1 stripped
    expect(frames[1].activeLineId).toBe("match_exp");
    expect(frames[1].resultNodes.length).toBe(0); // 4x^2 + (-4x^2) omitted
    expect(frames[3].resultExpression).toBe("8");
  });

  it("handles MULTIPLY frames cleanly", () => {
    const trace = makePolyTrace({
      operation: "MULTIPLY",
      final_state: {
        size: 3,
        terms: [
          { coeff: 6, exp: 2 },
          { coeff: 7, exp: 1 },
          { coeff: 2, exp: 0 },
        ],
        expression: "6x^2 + 7x + 2",
      },
      events: [
        {
          step: 1,
          event_type: "VISIT_NODE",
          node_id: "p1-0",
          payload: { action: "mul_term", c1: 2, e1: 1, c2: 3, e2: 1, prod_coeff: 6, prod_exp: 2, accum_coeff: 6, idx1: 0, idx2: 0 },
          pointers: {},
          counters: { visits: 1, allocations: 0 },
        },
        {
          step: 2,
          event_type: "COMPARE",
          node_id: null,
          payload: { action: "emit_term", coeff: 6, exp: 2 },
          pointers: { combined: true },
          counters: { visits: 1, allocations: 1 },
        },
        {
          step: 3,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: { status: "polynomials_multiplied" },
          pointers: {},
          counters: { visits: 1, allocations: 1 },
        },
      ],
    });

    const frames = buildPolyTraceFrames(trace, {
      poly1Terms: [
        { coefficient: 2, exponent: 1 },
        { coefficient: 1, exponent: 0 },
      ],
      poly2Terms: [
        { coefficient: 3, exponent: 1 },
        { coefficient: 2, exponent: 0 },
      ],
    });

    expect(frames[1].activeLineId).toBe("accum");
    expect(frames[2].activeLineId).toBe("emit_term");
    expect(frames[3].resultExpression).toBe("6x^2 + 7x + 2");
  });
});

describe("Polynomial Applications Complete Studio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("polynomial-applications");
    vi.restoreAllMocks();
  });

  it("renders all 8 stages, shared AlgorithmPanel in animation, and validates duplicates in Try It", async () => {
    const spy = vi.spyOn(api, "runExecution").mockResolvedValue(makePolyTrace({}));

    render(
      <MemoryRouter>
        <PolynomialApplicationsStudio
          topicId="polynomial-applications"
          topicTitle="Polynomial Applications"
          categoryTitle="Linked Lists"
          topicPath="/learn/polynomial-applications"
        />
      </MemoryRouter>,
    );

    // Stage 01 Concept
    expect(screen.getByText(/Stage 01: Learn Polynomial Linked List Concepts/i)).toBeDefined();

    // Switch to Stage 02 Watch Animation and verify AlgorithmPanel + Visualizer
    fireEvent.click(screen.getByRole("button", { name: /02 Watch Animation/i }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(screen.getByTestId("algorithm-panel")).toBeDefined();
    });
    expect(screen.getByText(/POLY: Add Two Polynomials/i)).toBeDefined();

    // Switch to Stage 03 Try It Yourself
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    await waitFor(() => {
      expect(screen.getByText(/Stage 03: Interactive Polynomial Lab/i)).toBeDefined();
    });

    // Attempt to add duplicate exponent 3 to P(x) (default P(x) has x^3)
    const coeffInput = screen.getByLabelText("Coefficient");
    const expInput = screen.getByLabelText("Exponent");
    fireEvent.change(coeffInput, { target: { value: "2" } });
    fireEvent.change(expInput, { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /Add Term/i }));

    expect(screen.getByText(/Duplicate exponent x\^3 already exists/i)).toBeDefined();
    const combineBtn = screen.getByRole("button", { name: /Combine Like Terms/i });
    fireEvent.click(combineBtn);
    await waitFor(() => {
      expect(screen.queryByText(/Duplicate exponent x\^3 already exists/i)).toBeNull();
    });
  });
});
