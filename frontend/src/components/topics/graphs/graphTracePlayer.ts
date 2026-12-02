import type {
  ExecutionTrace,
  GraphAdjListEntry,
  GraphAdjMatrix,
  GraphEdgeSnapshot,
  GraphVertexSnapshot,
} from "../../../lib/api";

export interface GraphAnimationFrame {
  stepIndex: number;
  operation: string;
  directed: boolean;
  weighted: boolean;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  vertices: GraphVertexSnapshot[];
  edges: GraphEdgeSnapshot[];
  adjMatrix: GraphAdjMatrix;
  adjList: GraphAdjListEntry[];
  currentVertex: number | null;
  activeEdgeId: string | null;
  relaxedEdgeIds: string[];
  visitedIds: number[];
  frontierIds: number[];
  settledIds: number[];
  queue: number[];
  stack: number[];
  traversalOrder: number[];
  hasCycle: boolean | null;
  cyclePath: number[];
  componentCount: number | null;
  components: number[][];
  vertexComponent: Record<number, number>;
  source: number | null;
  distances: Record<string, number | null>;
  predecessors: Record<string, number | null>;
  shortestPathEdges: string[];
  validationValid: boolean;
  activeLineId: string;
  isNativeEngine: boolean;
}

function parseVertexNum(nodeId: string | null | undefined): number | null {
  if (!nodeId || !nodeId.startsWith("v-")) return null;
  const n = Number.parseInt(nodeId.slice(2), 10);
  return Number.isNaN(n) ? null : n;
}

function mapActiveLineId(operation: string, eventType: string): string {
  const op = operation.toUpperCase();
  if (op === "CREATE") {
    return eventType === "OPERATION_COMPLETE" ? "done" : "init";
  }
  if (op === "ADD_VERTEX") {
    if (eventType === "OPERATION_ERROR") return "validate";
    if (eventType === "ADD_VERTEX") return "alloc";
    return "done";
  }
  if (op === "REMOVE_VERTEX") {
    if (eventType === "OPERATION_ERROR") return "validate";
    if (eventType === "REMOVE_VERTEX") return "clear_edges";
    return "done";
  }
  if (op === "ADD_EDGE") {
    if (eventType === "OPERATION_ERROR") return "validate";
    if (eventType === "ADD_EDGE") return "assign";
    return "done";
  }
  if (op === "REMOVE_EDGE") {
    if (eventType === "OPERATION_ERROR") return "validate";
    if (eventType === "REMOVE_EDGE") return "clear";
    return "done";
  }
  if (op === "BFS") {
    if (eventType === "ENQUEUE_FRONTIER") return "enqueue";
    if (eventType === "DEQUEUE_FRONTIER") return "dequeue";
    if (eventType === "CHECK_EDGE") return "check_edge";
    return "done";
  }
  if (op === "DFS") {
    if (eventType === "PUSH_STACK") return "push";
    if (eventType === "VISIT_VERTEX") return "visit";
    if (eventType === "CHECK_EDGE") return "check_edge";
    if (eventType === "POP_STACK") return "pop";
    return "done";
  }
  if (op === "CYCLE_DETECT") {
    if (eventType === "VISIT_VERTEX") return "visit";
    if (eventType === "CHECK_EDGE") return "check_edge";
    if (eventType === "DETECT_CYCLE") return "back_edge"; // cycle for undirected shares id mapping nicely
    return "done";
  }
  if (op === "CONNECTED_COMPONENTS") {
    if (eventType === "ASSIGN_COMPONENT") return "assign";
    if (eventType === "OPERATION_COMPLETE") return "done";
    return "sweep";
  }
  if (op === "DIJKSTRA") {
    if (eventType === "OPERATION_ERROR") return "check_neg";
    if (eventType === "VISIT_VERTEX") return "pick_min";
    if (eventType === "CHECK_EDGE") return "check_edge";
    if (eventType === "RELAX_EDGE") return "relax";
    return "done";
  }
  return "done";
}

function buildShortestPathEdgeIds(
  predecessors: Record<string, number | null>,
  directed: boolean
): string[] {
  const ids: string[] = [];
  for (const [vKey, pred] of Object.entries(predecessors)) {
    if (pred === null || pred === undefined) continue;
    const v = Number.parseInt(vKey.replace("v-", ""), 10);
    if (Number.isNaN(v)) continue;
    ids.push(`e-${pred}-${v}`);
    if (!directed) {
      ids.push(`e-${v}-${pred}`);
    }
  }
  return ids;
}

export function resolveGraphAlgoKey(operation: number | string, directed: boolean): string {
  const op = Number(operation);
  if (op === 7) return directed ? "cycle_directed" : "cycle_undirected";
  if (Number.isNaN(op)) return String(operation);
  return String(op);
}

export function buildGraphTraceFrames(trace: ExecutionTrace): GraphAnimationFrame[] {
  const init = trace.initial_state;
  const fin = trace.final_state;

  const directed = Boolean(fin.directed ?? init.directed ?? false);
  const weighted = Boolean(fin.weighted ?? init.weighted ?? false);

  const initVertices = init.vertices ?? [];
  const finalVertices = fin.vertices ?? initVertices;
  const initEdges = init.edges ?? [];
  const finalEdges = fin.edges ?? initEdges;
  const initMatrix: GraphAdjMatrix = init.adj_matrix ?? { labels: [], rows: [] };
  const finalMatrix: GraphAdjMatrix = fin.adj_matrix ?? initMatrix;
  const initList: GraphAdjListEntry[] = init.adj_list ?? [];
  const finalList: GraphAdjListEntry[] = fin.adj_list ?? initList;

  const isStructuralEdit =
    trace.operation === "CREATE" ||
    trace.operation === "ADD_VERTEX" ||
    trace.operation === "REMOVE_VERTEX" ||
    trace.operation === "ADD_EDGE" ||
    trace.operation === "REMOVE_EDGE";

  const events = trace.events ?? [];
  if (events.length === 0) {
    return [
      {
        stepIndex: 0,
        operation: trace.operation,
        directed,
        weighted,
        eventType: "OPERATION_COMPLETE",
        stepLabel: "Ready",
        explanation: trace.validation.message || "Graph loaded cleanly from native C11 engine.",
        pointerSummary: `V=${finalVertices.length} | E=${finalEdges.length} | ${
          directed ? "Directed" : "Undirected"
        }`,
        vertices: finalVertices,
        edges: finalEdges,
        adjMatrix: finalMatrix,
        adjList: finalList,
        currentVertex: null,
        activeEdgeId: null,
        relaxedEdgeIds: [],
        visitedIds: [],
        frontierIds: [],
        settledIds: [],
        queue: [],
        stack: [],
        traversalOrder: fin.traversal_order ?? [],
        hasCycle: fin.has_cycle ?? null,
        cyclePath: fin.cycle_path ?? [],
        componentCount: fin.component_count ?? null,
        components: fin.components ?? [],
        vertexComponent: {},
        source: fin.source ?? null,
        distances: fin.distances ?? {},
        predecessors: fin.predecessors ?? {},
        shortestPathEdges: [],
        validationValid: trace.validation.valid,
        activeLineId: "done",
        isNativeEngine: true,
      },
    ];
  }

  let runningQueue: number[] = [];
  let runningStack: number[] = [];
  let runningVisited: number[] = [];
  const runningSettled: number[] = [];
  const runningRelaxedEdges: string[] = [];
  let runningDist: Record<string, number | null> = {};
  let runningPred: Record<string, number | null> = {};
  const runningCompMap: Record<number, number> = {};
  let mutated = false;
  let detectedCyclePath: number[] = [];
  let detectedHasCycle: boolean | null = null;

  if (trace.operation === "DIJKSTRA") {
    const src = fin.source ?? 0;
    for (const v of finalVertices) {
      runningDist[v.id] = v.index === src ? 0 : null;
      runningPred[v.id] = null;
    }
  }

  return events.map((ev, idx) => {
    const pl = ev.payload ?? {};
    const ptrEdge = typeof ev.pointers?.edge === "string" ? ev.pointers.edge : null;
    let currentV: number | null =
      typeof pl.vertex === "number" ? pl.vertex : parseVertexNum(ev.node_id);
    let label = ev.event_type;
    let explanation = trace.validation.message || "Native C11 step";

    switch (ev.event_type) {
      case "ADD_VERTEX":
        mutated = true;
        label = `Add Vertex V${pl.vertex ?? "?"}`;
        explanation = `Allocated vertex V${pl.vertex ?? "?"} in Adjacency Matrix and Adjacency List.`;
        break;
      case "REMOVE_VERTEX":
        mutated = true;
        label = `Remove Vertex V${pl.vertex ?? "?"}`;
        explanation = `Removed vertex V${pl.vertex ?? "?"} and cleared all incident edges.`;
        break;
      case "ADD_EDGE":
        mutated = true;
        label = `Add Edge V${pl.from ?? "?"} ${directed ? "->" : "--"} V${pl.to ?? "?"}`;
        explanation = weighted
          ? `Recorded edge V${pl.from} ${directed ? "->" : "--"} V${pl.to} with weight ${pl.weight}.`
          : `Recorded ${directed ? "directed" : "undirected"} edge V${pl.from} ${directed ? "->" : "--"} V${pl.to}.`;
        break;
      case "REMOVE_EDGE":
        mutated = true;
        label = `Remove Edge V${pl.from ?? "?"} ${directed ? "->" : "--"} V${pl.to ?? "?"}`;
        explanation = `Cleared edge between V${pl.from} and V${pl.to} from Matrix and List.`;
        break;
      case "ENQUEUE_FRONTIER":
        if (Array.isArray(pl.queue)) runningQueue = pl.queue as number[];
        if (Array.isArray(pl.visited)) runningVisited = pl.visited as number[];
        label = `Enqueue V${pl.vertex ?? "?"}`;
        explanation = `Marked V${pl.vertex ?? "?"} visited and appended to BFS frontier Queue [${runningQueue
          .map((x) => `V${x}`)
          .join(", ")}].`;
        break;
      case "DEQUEUE_FRONTIER":
        if (Array.isArray(pl.queue)) runningQueue = pl.queue as number[];
        if (Array.isArray(pl.visited)) runningVisited = pl.visited as number[];
        label = `Dequeue V${pl.vertex ?? "?"}`;
        explanation = `Popped FRONT vertex V${pl.vertex ?? "?"} from Queue; expanding neighbors.`;
        break;
      case "PUSH_STACK":
        if (Array.isArray(pl.stack)) runningStack = pl.stack as number[];
        if (Array.isArray(pl.visited)) runningVisited = pl.visited as number[];
        label = `Push Call Stack V${pl.vertex ?? "?"}`;
        explanation = `Pushed V${pl.vertex ?? "?"} onto DFS call stack [${runningStack
          .map((x) => `V${x}`)
          .join(", ")}].`;
        break;
      case "POP_STACK":
        if (Array.isArray(pl.stack)) runningStack = pl.stack as number[];
        if (Array.isArray(pl.visited)) runningVisited = pl.visited as number[];
        label = `Backtrack Pop V${pl.vertex ?? "?"}`;
        explanation = `Finished all neighbors of V${pl.vertex ?? "?"} — popped V${pl.vertex ?? "?"} to backtrack.`;
        break;
      case "VISIT_VERTEX":
        if (typeof pl.vertex === "number" && !runningVisited.includes(pl.vertex)) {
          runningVisited = [...runningVisited, pl.vertex];
        }
        if (trace.operation === "DIJKSTRA") {
          if (typeof pl.vertex === "number" && !runningSettled.includes(pl.vertex)) {
            runningSettled.push(pl.vertex);
          }
          if (pl.distances && typeof pl.distances === "object") {
            runningDist = { ...(pl.distances as Record<string, number | null>) };
          }
          if (pl.predecessors && typeof pl.predecessors === "object") {
            runningPred = { ...(pl.predecessors as Record<string, number | null>) };
          }
          label = `Settle Min V${pl.vertex ?? "?"} (dist=${pl.dist ?? 0})`;
          explanation = `Settled closest unsettled vertex V${pl.vertex ?? "?"} at distance ${
            pl.dist ?? 0
          }.`;
        } else {
          label = `Visit V${pl.vertex ?? "?"}`;
          explanation = `Visiting V${pl.vertex ?? "?"} during ${trace.operation}.`;
        }
        break;
      case "CHECK_EDGE":
        currentV = typeof pl.from === "number" ? pl.from : currentV;
        label = `Check Edge V${pl.from ?? "?"} -> V${pl.to ?? "?"}`;
        explanation =
          trace.operation === "DIJKSTRA"
            ? `Checking edge V${pl.from}->V${pl.to} (weight ${pl.weight ?? 1}).`
            : pl.already_visited
            ? `Checked edge V${pl.from}->V${pl.to} (V${pl.to} already visited).`
            : `Checked edge V${pl.from}->V${pl.to} toward unvisited neighbor V${pl.to}.`;
        break;
      case "RELAX_EDGE":
        if (ptrEdge && !runningRelaxedEdges.includes(ptrEdge)) {
          runningRelaxedEdges.push(ptrEdge);
        }
        if (pl.distances && typeof pl.distances === "object") {
          runningDist = { ...(pl.distances as Record<string, number | null>) };
        }
        if (pl.predecessors && typeof pl.predecessors === "object") {
          runningPred = { ...(pl.predecessors as Record<string, number | null>) };
        }
        currentV = typeof pl.to === "number" ? pl.to : currentV;
        label = `Relax V${pl.from}->V${pl.to} (new dist=${pl.new_dist ?? "?"})`;
        explanation = `Shorter path! Updated dist[V${pl.to}] = ${pl.new_dist}, pred[V${pl.to}] = V${pl.from}.`;
        break;
      case "DETECT_CYCLE":
        detectedHasCycle = true;
        if (Array.isArray(pl.cycle)) detectedCyclePath = pl.cycle as number[];
        label = `Cycle Found (${String(pl.kind ?? "cycle")})`;
        explanation = `Detected ${String(pl.kind ?? "cycle")} along [${detectedCyclePath
          .map((x) => `V${x}`)
          .join(" -> ")}]!`;
        break;
      case "ASSIGN_COMPONENT":
        if (typeof pl.vertex === "number" && typeof pl.component === "number") {
          runningCompMap[pl.vertex] = pl.component;
          if (!runningVisited.includes(pl.vertex)) {
            runningVisited = [...runningVisited, pl.vertex];
          }
        }
        label = `V${pl.vertex ?? "?"} -> Comp #${(Number(pl.component) || 0) + 1}`;
        explanation = `Assigned V${pl.vertex ?? "?"} to Connected Component #${
          (Number(pl.component) || 0) + 1
        }.`;
        break;
      case "OPERATION_ERROR":
        label = "Validation Guard";
        explanation = trace.validation.message || `Error: ${String(pl.error ?? "invalid operation")}`;
        break;
      case "OPERATION_COMPLETE":
      default:
        mutated = true;
        if (trace.operation === "DIJKSTRA" && fin.distances) {
          runningDist = fin.distances;
          runningPred = fin.predecessors ?? {};
        }
        if (trace.operation === "CYCLE_DETECT") {
          detectedHasCycle = fin.has_cycle ?? false;
          detectedCyclePath = fin.cycle_path ?? [];
        }
        label = "Operation Complete";
        explanation = trace.validation.message || `${trace.operation} complete.`;
        break;
    }

    const useFinalGraph =
      !isStructuralEdit || mutated || trace.operation === "CREATE" || ev.event_type === "OPERATION_COMPLETE";

    const isDone = ev.event_type === "OPERATION_COMPLETE";
    const activeLine =
      !directed && trace.operation === "CYCLE_DETECT" && ev.event_type === "DETECT_CYCLE"
        ? "cycle"
        : mapActiveLineId(trace.operation, ev.event_type);

    const ptrParts = [
      directed ? "Directed" : "Undirected",
      weighted ? "Weighted" : "Unweighted",
      currentV !== null ? `curr=V${currentV}` : null,
      trace.operation === "BFS" ? `Q=[${runningQueue.map((x) => `V${x}`).join(",")}]` : null,
      trace.operation === "DFS" ? `Stack=[${runningStack.map((x) => `V${x}`).join(",")}]` : null,
      `steps=${ev.counters?.steps ?? idx + 1}`,
    ].filter(Boolean);

    return {
      stepIndex: idx,
      operation: trace.operation,
      directed,
      weighted,
      eventType: ev.event_type,
      stepLabel: label,
      explanation,
      pointerSummary: ptrParts.join(" | "),
      vertices: useFinalGraph ? finalVertices : initVertices,
      edges: useFinalGraph ? finalEdges : initEdges,
      adjMatrix: useFinalGraph ? finalMatrix : initMatrix,
      adjList: useFinalGraph ? finalList : initList,
      currentVertex: currentV,
      activeEdgeId: ptrEdge,
      relaxedEdgeIds: [...runningRelaxedEdges],
      visitedIds: [...runningVisited],
      frontierIds:
        trace.operation === "BFS"
          ? [...runningQueue]
          : trace.operation === "DFS"
          ? [...runningStack]
          : [],
      settledIds: [...runningSettled],
      queue: [...runningQueue],
      stack: [...runningStack],
      traversalOrder:
        isDone && fin.traversal_order ? fin.traversal_order : [...runningVisited],
      hasCycle: detectedHasCycle,
      cyclePath: detectedCyclePath,
      componentCount: isDone ? fin.component_count ?? null : null,
      components: isDone ? fin.components ?? [] : [],
      vertexComponent: { ...runningCompMap },
      source: fin.source ?? null,
      distances: { ...runningDist },
      predecessors: { ...runningPred },
      shortestPathEdges:
        trace.operation === "DIJKSTRA"
          ? buildShortestPathEdgeIds(runningPred, directed)
          : [],
      validationValid: trace.validation.valid,
      activeLineId: activeLine,
      isNativeEngine: true,
    };
  });
}
