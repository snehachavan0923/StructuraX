import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TreesStudio } from "../components/topics/trees/TreesStudio";
import { buildTreeTraceFrames } from "../components/topics/trees/treeTracePlayer";
import { TreeVisualizer } from "../components/topics/trees/TreeVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Tree Trace Player & Visualizer", () => {
  it("builds frames for BST Delete Two-Children and renders both Linked and Array views", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "tree-DELETE-5",
      operation: "DELETE",
      initial_state: {
        size: 3,
        height: 1,
        levels: 2,
        root: "node-50",
        nodes: [50, 30, 70],
        preorder: [50, 30, 70],
        inorder: [30, 50, 70],
        tree_nodes: [
          {
            id: "node-50",
            value: 50,
            left_id: "node-30",
            right_id: "node-70",
            parent_id: null,
            depth: 0,
            array_index: 0,
            degree: 2,
          },
          {
            id: "node-30",
            value: 30,
            left_id: null,
            right_id: null,
            parent_id: "node-50",
            depth: 1,
            array_index: 1,
            degree: 0,
          },
          {
            id: "node-70",
            value: 70,
            left_id: null,
            right_id: null,
            parent_id: "node-50",
            depth: 1,
            array_index: 2,
            degree: 0,
          },
        ],
      },
      final_state: {
        size: 2,
        height: 1,
        levels: 2,
        root: "node-70",
        nodes: [70, 30],
        preorder: [70, 30],
        inorder: [30, 70],
        delete_case: "two_children",
        result_value: 50,
        tree_nodes: [
          {
            id: "node-70",
            value: 70,
            left_id: "node-30",
            right_id: null,
            parent_id: null,
            depth: 0,
            array_index: 0,
            degree: 1,
          },
          {
            id: "node-30",
            value: 30,
            left_id: null,
            right_id: null,
            parent_id: "node-70",
            depth: 1,
            array_index: 1,
            degree: 0,
          },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "COMPARE",
          node_id: "node-50",
          payload: { current: 50, target: 50, comparison: "equal" },
          pointers: {},
          counters: { visits: 1, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "VISIT_NODE",
          node_id: "node-70",
          payload: { value: 70, action: "successor_found" },
          pointers: {},
          counters: { visits: 2, allocations: 0, steps: 2 },
        },
        {
          step: 3,
          event_type: "REPLACE_VALUE",
          node_id: "node-50",
          payload: { old_value: 50, successor: 70 },
          pointers: {},
          counters: { visits: 2, allocations: 0, steps: 3 },
        },
        {
          step: 4,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: { deleted: 50, case: "two_children" },
          pointers: {},
          counters: { visits: 2, allocations: 0, steps: 4 },
        },
      ],
      validation: { valid: true, message: "Deleted 50 using BST two-children (inorder successor) case" },
      counters: { visits: 2, allocations: 0, steps: 4 },
    };

    const frames = buildTreeTraceFrames(trace);
    expect(frames.length).toBe(5);
    expect(frames[2].activeLineId).toBe("find_succ");
    expect(frames[3].activeLineId).toBe("replace_val");
    expect(frames[4].nodes.length).toBe(2);

    render(<TreeVisualizer frame={frames[4]} />);
    expect(screen.getByText(/Binary Search Tree Diagram/i)).toBeDefined();
    expect(screen.getByTestId("tree-node-70")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Array View/i }));
    expect(screen.getByTestId("tree-array-slot-0")).toBeDefined();
    expect(screen.getByTestId("tree-array-slot-1")).toBeDefined();
  });
});

describe("TreesStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("binary-search-tree");
  });

  it("renders Concept stage covering all 5 lessons and switches across stages", () => {
    render(
      <MemoryRouter>
        <TreesStudio
          topicId="binary-search-tree"
          topicTitle="Binary Search Trees"
          categoryTitle="Trees"
          topicPath="/learn/trees"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Tree Concepts/i)).toBeDefined();
    expect(screen.getAllByText(/2\. Binary Trees: Array & Linked Representations/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/4\. BST Deletion/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/5\. Tree Traversals/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /AI Tutor/i }));
    expect(screen.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeDefined();
  });
});
