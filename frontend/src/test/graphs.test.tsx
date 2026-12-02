import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GraphsStudio } from "../components/topics/graphs/GraphsStudio";
import { buildGraphTraceFrames } from "../components/topics/graphs/graphTracePlayer";
import { GraphVisualizer } from "../components/topics/graphs/GraphVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Graph Trace Player & Multi-Representation Visualizer", () => {
  it("renders BFS queue frontier and toggles synchronized Adjacency Matrix & List", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "graph-BFS-4",
      operation: "BFS",
      initial_state: {
        size: 3,
        directed: false,
        weighted: false,
        vertices: [
          { id: "v-0", index: 0, label: "V0", in_degree: 2, out_degree: 2, degree: 2, component: -1, dist: null, pred: null },
          { id: "v-1", index: 1, label: "V1", in_degree: 1, out_degree: 1, degree: 1, component: -1, dist: null, pred: null },
          { id: "v-2", index: 2, label: "V2", in_degree: 1, out_degree: 1, degree: 1, component: -1, dist: null, pred: null },
        ],
        edges: [
          { id: "e-0-1", from: 0, to: 1, weight: 1 },
          { id: "e-0-2", from: 0, to: 2, weight: 1 },
        ],
        adj_matrix: { labels: [0, 1, 2], rows: [[0, 1, 1], [1, 0, 0], [1, 0, 0]] },
        adj_list: [
          { vertex: 0, neighbors: [{ to: 1, weight: 1 }, { to: 2, weight: 1 }] },
          { vertex: 1, neighbors: [{ to: 0, weight: 1 }] },
          { vertex: 2, neighbors: [{ to: 0, weight: 1 }] },
        ],
      },
      final_state: {
        size: 3,
        directed: false,
        weighted: false,
        traversal_order: [0, 1, 2],
        vertices: [
          { id: "v-0", index: 0, label: "V0", in_degree: 2, out_degree: 2, degree: 2, component: -1, dist: null, pred: null },
          { id: "v-1", index: 1, label: "V1", in_degree: 1, out_degree: 1, degree: 1, component: -1, dist: null, pred: null },
          { id: "v-2", index: 2, label: "V2", in_degree: 1, out_degree: 1, degree: 1, component: -1, dist: null, pred: null },
        ],
        edges: [
          { id: "e-0-1", from: 0, to: 1, weight: 1 },
          { id: "e-0-2", from: 0, to: 2, weight: 1 },
        ],
        adj_matrix: { labels: [0, 1, 2], rows: [[0, 1, 1], [1, 0, 0], [1, 0, 0]] },
        adj_list: [
          { vertex: 0, neighbors: [{ to: 1, weight: 1 }, { to: 2, weight: 1 }] },
          { vertex: 1, neighbors: [{ to: 0, weight: 1 }] },
          { vertex: 2, neighbors: [{ to: 0, weight: 1 }] },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "ENQUEUE_FRONTIER",
          node_id: "v-0",
          payload: { vertex: 0, queue: [0], visited: [] },
          pointers: {},
          counters: { visits: 0, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "DEQUEUE_FRONTIER",
          node_id: "v-0",
          payload: { vertex: 0, queue: [1, 2], visited: [0] },
          pointers: {},
          counters: { visits: 1, allocations: 0, steps: 2 },
        },
      ],
      validation: { valid: true, message: "BFS complete" },
      counters: { visits: 1, allocations: 0, steps: 2 },
    };

    const frames = buildGraphTraceFrames(trace);
    expect(frames.length).toBe(2);
    expect(frames[0].activeLineId).toBe("enqueue");
    expect(frames[1].activeLineId).toBe("dequeue");

    render(<GraphVisualizer frame={frames[1]} />);
    expect(screen.getByTestId("bfs-queue-strip")).toBeDefined();
    expect(screen.getByTestId("graph-adj-matrix")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Adjacency List/i }));
    expect(screen.getByTestId("graph-adj-list")).toBeDefined();
  });

  it("renders Dijkstra distance & predecessor tables with unreachable INF symbol", () => {
    const dijkTrace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "graph-DIJKSTRA-3",
      operation: "DIJKSTRA",
      initial_state: { size: 3, directed: true, weighted: true },
      final_state: {
        size: 3,
        directed: true,
        weighted: true,
        source: 0,
        distances: { "v-0": 0, "v-1": 2, "v-2": null },
        predecessors: { "v-0": null, "v-1": 0, "v-2": null },
        vertices: [
          { id: "v-0", index: 0, label: "V0", in_degree: 0, out_degree: 1, degree: 1, component: -1, dist: 0, pred: null },
          { id: "v-1", index: 1, label: "V1", in_degree: 1, out_degree: 0, degree: 1, component: -1, dist: 2, pred: 0 },
          { id: "v-2", index: 2, label: "V2", in_degree: 0, out_degree: 0, degree: 0, component: -1, dist: null, pred: null },
        ],
        edges: [{ id: "e-0-1", from: 0, to: 1, weight: 2 }],
        adj_matrix: { labels: [0, 1, 2], rows: [[null, 2, null], [null, null, null], [null, null, null]] },
        adj_list: [
          { vertex: 0, neighbors: [{ to: 1, weight: 2 }] },
          { vertex: 1, neighbors: [] },
          { vertex: 2, neighbors: [] },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "RELAX_EDGE",
          node_id: "v-1",
          payload: {
            from: 0,
            to: 1,
            weight: 2,
            new_dist: 2,
            distances: { "v-0": 0, "v-1": 2, "v-2": null },
            predecessors: { "v-0": null, "v-1": 0, "v-2": null },
          },
          pointers: { edge: "e-0-1" },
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
      validation: { valid: true, message: "Dijkstra finished" },
      counters: { visits: 2, allocations: 0, steps: 2 },
    };

    const frames = buildGraphTraceFrames(dijkTrace);
    expect(frames[0].activeLineId).toBe("relax");
    render(<GraphVisualizer frame={frames[1]} />);
    expect(screen.getByTestId("dijkstra-table")).toBeDefined();
    expect(screen.getByText("∞")).toBeDefined();
  });
});

describe("GraphsStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("graph-traversals");
  });

  it("renders Concept lessons, Try It Directed/Weighted toggles, and offline AI Tutor", () => {
    render(
      <MemoryRouter>
        <GraphsStudio
          topicId="graph-traversals"
          topicTitle="Graphs"
          categoryTitle="Graphs"
          topicPath="/learn/graphs"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Graph Concepts/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Interactive Graph Sandbox/i)).toBeDefined();
    expect(screen.getByRole("button", { name: "Directed" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Run Dijkstra" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /07 AI Tutor/i }));
    expect(screen.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeDefined();
  });
});
