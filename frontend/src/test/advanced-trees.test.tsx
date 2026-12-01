import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdvancedTreesStudio } from "../components/topics/advanced-trees/AdvancedTreesStudio";
import { buildAdvancedTreeTraceFrames } from "../components/topics/advanced-trees/advancedTreeTracePlayer";
import { AdvancedTreeVisualizer } from "../components/topics/advanced-trees/AdvancedTreeVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Advanced Trees Trace Player & Specialized Visualizers", () => {
  it("builds AVL before/after rotation frames with BF labels and activeLineId sync", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "adv-avl-INSERT-1",
      operation: "INSERT",
      initial_state: {
        size: 2,
        impl: "avl",
        order: 2,
        nodes: [10, 30],
        tree_nodes: [
          {
            id: "node-30",
            value: 30,
            left_id: "node-10",
            right_id: null,
            parent_id: null,
            depth: 0,
            array_index: 0,
            degree: 1,
            height: 2,
            balance_factor: 1,
          },
          {
            id: "node-10",
            value: 10,
            left_id: null,
            right_id: null,
            parent_id: "node-30",
            depth: 1,
            array_index: 1,
            degree: 0,
            height: 1,
            balance_factor: 0,
          },
        ],
      },
      final_state: {
        size: 3,
        impl: "avl",
        order: 2,
        rotation: "LR",
        nodes: [10, 20, 30],
        before_rotation_nodes: [
          {
            id: "node-30",
            value: 30,
            left_id: "node-10",
            right_id: null,
            parent_id: null,
            depth: 0,
            array_index: 0,
            degree: 1,
            height: 3,
            balance_factor: 2,
          },
          {
            id: "node-10",
            value: 10,
            left_id: null,
            right_id: "node-20",
            parent_id: "node-30",
            depth: 1,
            array_index: 1,
            degree: 1,
            height: 2,
            balance_factor: -1,
          },
          {
            id: "node-20",
            value: 20,
            left_id: null,
            right_id: null,
            parent_id: "node-10",
            depth: 2,
            array_index: 4,
            degree: 0,
            height: 1,
            balance_factor: 0,
          },
        ],
        tree_nodes: [
          {
            id: "node-20",
            value: 20,
            left_id: "node-10",
            right_id: "node-30",
            parent_id: null,
            depth: 0,
            array_index: 0,
            degree: 2,
            height: 2,
            balance_factor: 0,
          },
          {
            id: "node-10",
            value: 10,
            left_id: null,
            right_id: null,
            parent_id: "node-20",
            depth: 1,
            array_index: 1,
            degree: 0,
            height: 1,
            balance_factor: 0,
          },
          {
            id: "node-30",
            value: 30,
            left_id: null,
            right_id: null,
            parent_id: "node-20",
            depth: 1,
            array_index: 2,
            degree: 0,
            height: 1,
            balance_factor: 0,
          },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "COMPARE",
          node_id: "node-30",
          payload: { current: 30, target: 20, comparison: "less" },
          pointers: {},
          counters: { visits: 1, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "ALLOCATE_NODE",
          node_id: "node-20",
          payload: { value: 20, height: 1, bf: 0 },
          pointers: {},
          counters: { visits: 2, allocations: 1, steps: 2 },
        },
        {
          step: 3,
          event_type: "ROTATE_LR",
          node_id: "node-30",
          payload: { pivot: 30, type: "LR" },
          pointers: { root: "node-20" },
          counters: { visits: 2, allocations: 1, steps: 3 },
        },
      ],
      validation: { valid: true, message: "Inserted 20 with LR rotation" },
      counters: { visits: 2, allocations: 1, steps: 3 },
    };

    const frames = buildAdvancedTreeTraceFrames(trace);
    expect(frames.length).toBe(3);
    expect(frames[1].activeLineId).toBe("alloc");
    expect(frames[2].activeLineId).toBe("rotate");
    expect(frames[2].rotationKind).toBe("LR");

    render(<AdvancedTreeVisualizer frame={frames[2]} />);
    expect(screen.getByText("Before Rotation")).toBeDefined();
    expect(screen.getByText("After LR")).toBeDefined();
    expect(screen.getAllByText(/BF:\+2/).length).toBeGreaterThan(0);
  });

  it("renders B+ Tree linked leaf chain strip and Trie character nodes", () => {
    const bplusTrace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "adv-bplus-RANGE_SCAN-1",
      operation: "RANGE_SCAN",
      initial_state: {
        size: 4,
        impl: "bplus",
        order: 3,
        multi_nodes: [
          {
            id: "m1",
            keys: [20],
            child_ids: ["m2", "m3"],
            next_id: null,
            is_leaf: false,
            depth: 0,
            index_in_level: 0,
          },
          { id: "m2", keys: [10], child_ids: [], next_id: "m3", is_leaf: true, depth: 1, index_in_level: 0 },
          { id: "m3", keys: [20, 30], child_ids: [], next_id: null, is_leaf: true, depth: 1, index_in_level: 1 },
        ],
        leaf_chain: [
          { id: "m2", keys: [10], next_id: "m3" },
          { id: "m3", keys: [20, 30], next_id: null },
        ],
      },
      final_state: {
        size: 4,
        impl: "bplus",
        order: 3,
        nodes: [10, 20, 30],
        scan_values: [20, 30],
        multi_nodes: [
          {
            id: "m1",
            keys: [20],
            child_ids: ["m2", "m3"],
            next_id: null,
            is_leaf: false,
            depth: 0,
            index_in_level: 0,
          },
          { id: "m2", keys: [10], child_ids: [], next_id: "m3", is_leaf: true, depth: 1, index_in_level: 0 },
          { id: "m3", keys: [20, 30], child_ids: [], next_id: null, is_leaf: true, depth: 1, index_in_level: 1 },
        ],
        leaf_chain: [
          { id: "m2", keys: [10], next_id: "m3" },
          { id: "m3", keys: [20, 30], next_id: null },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "LEAF_LINK_STEP",
          node_id: "m3",
          payload: {},
          pointers: {},
          counters: { visits: 1, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: {},
          pointers: {},
          counters: { visits: 2, allocations: 0, steps: 2 },
        },
      ],
      validation: { valid: true, message: "Scanned 2 keys" },
      counters: { visits: 2, allocations: 0, steps: 2 },
    };

    const bpFrames = buildAdvancedTreeTraceFrames(bplusTrace);
    expect(bpFrames[0].activeLineId).toBe("leaf_step");
    const { rerender } = render(<AdvancedTreeVisualizer frame={bpFrames[1]} />);
    expect(screen.getByText(/Linked B\+ Leaf Chain/i)).toBeDefined();
    expect(screen.getByText(/Range Scan Result: \[20, 30\]/)).toBeDefined();

    rerender(
      <AdvancedTreeVisualizer
        frame={{
          ...bpFrames[1],
          implMode: "trie",
          trieNodes: [
            { id: "t1", label: "ROOT", parent_id: null, is_end: false, depth: 0 },
            { id: "t2", label: "c", parent_id: "t1", is_end: false, depth: 1 },
            { id: "t3", label: "a", parent_id: "t2", is_end: false, depth: 2 },
            { id: "t4", label: "r", parent_id: "t3", is_end: true, depth: 3 },
          ],
          words: ["car"],
          prefixMatch: true,
        }}
      />
    );
    expect(screen.getByText("car")).toBeDefined();
    expect(screen.getByText("prefix_match=true")).toBeDefined();
  });
});

describe("AdvancedTreesStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("avl-trees");
  });

  it("renders all 5 concept lessons, switches structures in Try It, and discloses offline AI Tutor", () => {
    render(
      <MemoryRouter>
        <AdvancedTreesStudio
          topicId="avl-trees"
          topicTitle="Advanced Trees"
          categoryTitle="Trees"
          topicPath="/learn/advanced-trees"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Advanced Tree Concepts/i)).toBeDefined();
    expect(screen.getAllByText(/B\+ Tree/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Interactive Advanced Trees Sandbox/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Trie" }));
    expect(screen.getByRole("button", { name: "Prefix Search" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /07 AI Tutor/i }));
    expect(screen.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeDefined();
  });
});
