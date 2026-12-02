import { GraphOperationType } from "../../../lib/api";

export interface GraphConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const GRAPH_CONCEPT_LESSONS: GraphConceptLesson[] = [
  {
    id: "graph-terminology-types",
    title: "1. Terminology, Degrees & Graph Types",
    badge: "Foundations",
    summary:
      "A Graph G = (V, E) models pairwise relationships between vertices V and edges E. Edges may be directed (one-way arcs u -> v) or undirected (symmetric u -- v), and weighted (carrying costs w >= 0) or unweighted.",
    analogy:
      "Think of a city road map: intersections are vertices, one-way streets are directed arcs, two-way avenues are undirected edges, and travel times in minutes are edge weights.",
    keyTakeaways: [
      "Undirected degree(v) counts edges touching v (each edge contributes 2 to total degree sum = 2|E|).",
      "Directed graphs split degree into out-degree (edges leaving v) and in-degree (edges entering v).",
      "A path is a sequence of vertices connected by edges; if start == end with >= 1 edge it forms a cycle.",
      "Disconnected graphs contain vertices unreachable from a given source — algorithms must check all components when inspecting global structure.",
    ],
    codeHighlight: "Directed: in_deg + out_deg  |  Undirected: sum(degree) == 2 * |E|",
  },
  {
    id: "graph-representations",
    title: "2. Adjacency Matrix vs Adjacency List",
    badge: "Matrix vs List",
    summary:
      "Graphs are stored in memory either as an Adjacency Matrix `adj[V][V]` (constant O(1) edge checks in O(V^2) space) or an Adjacency List `adjList[V]` (compact O(V + E) space enumerating only existing neighbors).",
    analogy:
      "An Adjacency Matrix is a full mileage table between every pair of cities (great for instant lookup, mostly empty for sparse networks); an Adjacency List is each city's direct-flight departure board.",
    keyTakeaways: [
      "Adjacency Matrix: O(1) to test or update edge (u, v), but consumes O(V^2) memory even when E is tiny.",
      "Undirected Adjacency Matrix is ALWAYS symmetric: updating (u, v) requires setting both adj[u][v] and adj[v][u].",
      "Adjacency List: O(V + E) memory and O(deg(u)) neighbor iteration — ideal for sparse graphs, BFS, DFS, and Dijkstra.",
      "Deleting vertex v clears row/column v in the matrix and strips all incident edges so no dangling arcs remain.",
    ],
    codeHighlight: "Matrix Lookup: O(1), Space: O(V^2)  |  List Neighbor Scan: O(deg(u)), Space: O(V + E)",
  },
  {
    id: "graph-bfs",
    title: "3. Breadth-First Search (BFS) & FIFO Queue",
    badge: "BFS • O(V + E)",
    summary:
      "BFS radiates outward from a source vertex layer by layer using a FIFO Queue. Every vertex is marked visited BEFORE being pushed into the queue so shared neighbors are never enqueued twice.",
    analogy:
      "Dropping a stone in still water creates expanding rings: distance-1 neighbors are processed completely from the front of the queue before any distance-2 vertex is dequeued.",
    keyTakeaways: [
      "FIFO Queue preserves level order: FRONT pops next to expand; newly discovered neighbors enqueue at REAR.",
      "Marking visited[nb] = 1 upon ENQUEUE prevents duplicate queue entries on cycles or diamonds.",
      "In unweighted graphs, BFS discovers every reachable vertex in minimum hop-count distance.",
      "If the graph is disconnected, single-source BFS stops after visiting only the source's connected component.",
    ],
    codeHighlight: "visited[src] = 1; enqueue(Q, src); while (!empty(Q)) { u = dequeue(Q); ... }",
  },
  {
    id: "graph-dfs-cycle-components",
    title: "4. DFS, Cycle Detection & Connected Components",
    badge: "DFS • Cycles & Islands",
    summary:
      "DFS dives down a path via recursion/call stack and backtracks (`POP_STACK`) when stuck. Extending DFS yields Connected Components and Directed (3-color) or Undirected (parent-aware) Cycle Detection.",
    analogy:
      "Exploring a maze with chalk and string: DFS walks forward down one corridor until hitting a dead end or marked junction, then rewinds step by step to try alternate turns.",
    keyTakeaways: [
      "DFS tracks recursion stack (`PUSH_STACK` on entry, `POP_STACK` on backtrack) and runs in O(V + E).",
      "Undirected Cycle Detection ignores the immediate `parent` edge and flags a cycle if another already-visited neighbor is seen.",
      "Directed Cycle Detection uses 3 states (UNVISITED=0, VISITING/in-stack=1, DONE=2); ONLY an edge to color 1 signals a cycle (cross edges to color 2 in a DAG are acyclic!).",
      "Connected Components sweeps every active vertex `0..V-1` so isolated components are cleanly discovered and labeled.",
    ],
    codeHighlight: "Directed: color[nb] == VISITING -> Cycle | Undirected: visited[nb] && nb != parent -> Cycle",
  },
  {
    id: "graph-dijkstra",
    title: "5. Dijkstra's Shortest Path (Non-Negative Weights)",
    badge: "Dijkstra • Weighted",
    summary:
      "Dijkstra computes minimum total edge weight from a source vertex to all reachable vertices by repeatedly settling the unsettled vertex with smallest `dist[u]` and relaxing each outgoing edge `(u, v, w)`.",
    analogy:
      "GPS routing expanding fastest cumulative drive times: once the closest unvisited intersection `u` is finalized, every road leaving `u` checks whether `dist[u] + road_time` beats `dist[v]`.",
    keyTakeaways: [
      "Requires NON-NEGATIVE edge weights (`w >= 0`); negative weights break the greedy settled-vertex guarantee.",
      "Relaxation rule: `if (!settled[v] && dist[u] + w < dist[v]) { dist[v] = dist[u] + w; pred[v] = u; }`.",
      "Predecessor array `pred[]` lets us reconstruct exact shortest paths backward from any reachable target to `source`.",
      "Unreachable vertices in disconnected components retain `dist[v] = INF` (`null`) cleanly.",
    ],
    codeHighlight: "if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; pred[v] = u; }",
  },
];

export interface GraphAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  directed: boolean;
  weighted: boolean;
  operation: number;
  serializedState: string;
  sourceVertex: number;
  opKey: string;
}

export const GRAPH_ANIMATION_PRESETS: GraphAnimationPreset[] = [
  {
    id: "bfs-undirected",
    label: "1. Undirected BFS (Queue)",
    shortDesc:
      "FIFO queue visits V0 -> [V1, V2] -> [V3, V4] layer by layer across an undirected graph.",
    directed: false,
    weighted: false,
    operation: GraphOperationType.BFS,
    serializedState: "D=0;W=0;V=0,1,2,3,4;E=0-1:1,0-2:1,1-3:1,2-4:1",
    sourceVertex: 0,
    opKey: "bfs",
  },
  {
    id: "dfs-directed",
    label: "2. Directed DFS (Stack)",
    shortDesc:
      "Recursive DFS plunges V0 -> V1 -> V3 -> V4, pops on dead-end backtracking, then visits V2.",
    directed: true,
    weighted: false,
    operation: GraphOperationType.DFS,
    serializedState: "D=1;W=0;V=0,1,2,3,4;E=0-1:1,0-2:1,1-3:1,3-4:1",
    sourceVertex: 0,
    opKey: "dfs",
  },
  {
    id: "cycle-directed",
    label: "3. Directed Cycle (Back Edge)",
    shortDesc:
      "3-color DFS detects back edge V2 -> V0 reaching VISITING ancestor on recursion stack.",
    directed: true,
    weighted: false,
    operation: GraphOperationType.CYCLE_DETECT,
    serializedState: "D=1;W=0;V=0,1,2,3;E=0-1:1,1-2:1,2-0:1,2-3:1",
    sourceVertex: 0,
    opKey: "cycle_directed",
  },
  {
    id: "cycle-undirected",
    label: "4. Undirected Cycle (Parent Check)",
    shortDesc:
      "Parent-aware DFS skips immediate parent and detects cycle along triangle V0 - V1 - V2 - V0.",
    directed: false,
    weighted: false,
    operation: GraphOperationType.CYCLE_DETECT,
    serializedState: "D=0;W=0;V=0,1,2,3;E=0-1:1,1-2:1,2-0:1,2-3:1",
    sourceVertex: 0,
    opKey: "cycle_undirected",
  },
  {
    id: "connected-components",
    label: "5. Connected Components",
    shortDesc:
      "Full sweep partitions {V0, V1}, {V2, V3, V4}, and isolated {V5} into 3 distinct components.",
    directed: false,
    weighted: false,
    operation: GraphOperationType.CONNECTED_COMPONENTS,
    serializedState: "D=0;W=0;V=0,1,2,3,4,5;E=0-1:1,2-3:1,3-4:1",
    sourceVertex: 0,
    opKey: "connected_components",
  },
  {
    id: "dijkstra-weighted",
    label: "6. Dijkstra Shortest Path",
    shortDesc:
      "Relaxes V0->V2 (1) then V2->V1 (1+2=3 < 4) and V1->V3 (4), updating dist[] & pred[] live.",
    directed: true,
    weighted: true,
    operation: GraphOperationType.DIJKSTRA,
    serializedState: "D=1;W=1;V=0,1,2,3,4;E=0-1:4,0-2:1,2-1:2,1-3:1,2-3:5",
    sourceVertex: 0,
    opKey: "dijkstra",
  },
];

export interface GraphPredictScenario {
  id: string;
  title: string;
  category: string;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
}

export const GRAPH_PREDICT_SCENARIOS: GraphPredictScenario[] = [
  {
    id: "pred_graph_bfs_order",
    title: "Scenario 1: BFS Queue Order From V0",
    category: "BFS • FIFO Queue",
    setup: "Undirected graph V={0,1,2,3} with edges 0-1, 0-2, 1-3. Queue starts with [0]; V0 dequeues.",
    question: "What enters the BFS queue next and determines level-1 expansion order?",
    options: [
      {
        id: "opt_bfs_enqueue_v1_v2",
        label: "Enqueue V1 and V2 into the FIFO queue before visiting deeper neighbor V3",
      },
      { id: "opt_bfs_jump_v3", label: "Jump immediately from V0 -> V1 -> V3 before touching V2" },
      { id: "opt_bfs_reverse_v2_only", label: "Push only V2 and discard V1" },
    ],
  },
  {
    id: "pred_graph_dfs_backtrack",
    title: "Scenario 2: DFS Dead-End Backtracking",
    category: "DFS • Recursion Stack",
    setup: "Call stack is [V0, V1, V3]. Vertex V3 has NO unvisited neighbors.",
    question: "What does recursive DFS emit next on V3?",
    options: [
      { id: "opt_dfs_clear_visited", label: "Reset visited[] and restart from V0" },
      {
        id: "opt_dfs_pop_to_v1",
        label: "POP_STACK(V3) to backtrack cleanly to caller V1 and resume remaining branches",
      },
      { id: "opt_dfs_enqueue_v2", label: "Switch to a FIFO queue mid-traversal" },
    ],
  },
  {
    id: "pred_graph_directed_cycle",
    title: "Scenario 3: Directed 3-Color Cycle Detection",
    category: "Directed Cycle Detection",
    setup: "Recursion path is V0 -> V1 -> V2 (all colored VISITING=1). Directed edge V2 -> V0 is inspected.",
    question: "Why does checking edge V2 -> V0 trigger DETECT_CYCLE?",
    options: [
      { id: "opt_cycle_done_black", label: "Because V0 has color DONE (2) as an unrelated cross-edge" },
      {
        id: "opt_cycle_back_edge_gray",
        label: "Because V0 is currently VISITING (1) inside the active recursion stack (back edge)",
      },
      { id: "opt_cycle_unvisited", label: "Because V0 has color UNVISITED (0)" },
    ],
  },
  {
    id: "pred_graph_components_count",
    title: "Scenario 4: Disconnected Connected Components",
    category: "Connected Components",
    setup: "Undirected vertices V={0,1,2,3,4} have ONLY edges 0-1 and 2-3 (V4 is isolated).",
    question: "How many connected components will the global component sweep find?",
    options: [
      { id: "opt_components_two", label: "2 components (ignoring isolated vertex V4)" },
      {
        id: "opt_components_three",
        label: "3 components: {0, 1}, {2, 3}, and isolated {4}",
      },
      { id: "opt_components_five", label: "5 separate singleton components" },
    ],
  },
  {
    id: "pred_graph_dijkstra_relax",
    title: "Scenario 5: Dijkstra Edge Relaxation Update",
    category: "Dijkstra Shortest Path",
    setup: "Directed weights: 0->1 (4), 0->2 (1), 2->1 (2). Currently dist[V1] = 4, dist[V2] = 1; V2 is settled.",
    question: "What happens when Dijkstra inspects edge V2 -> V1 (weight 2)?",
    options: [
      { id: "opt_dijkstra_ignore", label: "Skip update because V1 already received estimate 4" },
      {
        id: "opt_dijkstra_relax_to_3",
        label: "Relax V2->V1: 1 + 2 = 3 < 4, updating dist[V1] = 3 and pred[V1] = V2",
      },
      { id: "opt_dijkstra_set_inf", label: "Reset dist[V1] back to INF" },
    ],
  },
];

export interface GraphDebugChallenge {
  id: string;
  title: string;
  category: string;
  symptom: string;
  buggyCode: string;
  options: { action: string; label: string }[];
}

export const GRAPH_DEBUG_CHALLENGES: GraphDebugChallenge[] = [
  {
    id: "debug_graph_undirected_matrix",
    title: "Bug 1: Missing Symmetric Matrix Entry on Undirected Edge",
    category: "Representation Bug",
    symptom:
      "After inserting undirected edge (0, 1), BFS from V1 fails to see neighbor V0 because adj[1][0] stayed 0!",
    buggyCode: `void add_undirected_edge(int u, int v, int w) {
  // BUG: only updates u -> v row!
  adj[u][v] = w;
}`,
    options: [
      {
        action: "symmetrize_adj_u_v",
        label: "Update both adj[u][v] = w and symmetric adj[v][u] = w when !directed",
      },
      { action: "only_set_diagonal", label: "Set adj[u][u] = w instead of adj[v][u]" },
    ],
  },
  {
    id: "debug_graph_bfs_late_visited",
    title: "Bug 2: Marking BFS Visited Too Late (On Dequeue)",
    category: "BFS Frontier Bug",
    symptom:
      "In a diamond graph 0->1, 0->2, 1->3, 2->3, vertex V3 gets pushed onto the BFS queue TWICE!",
    buggyCode: `while (front < rear) {
  int u = queue[front++];
  visited[u] = 1; // BUG: too late!
  for (nb in adj[u]) if (!visited[nb]) queue[rear++] = nb;
}`,
    options: [
      {
        action: "mark_visited_on_enqueue",
        label: "Mark visited[nb] = 1 immediately BEFORE enqueuing nb (and on source enqueue)",
      },
      { action: "replace_queue_with_stack", label: "Replace FIFO queue with LIFO stack" },
    ],
  },
  {
    id: "debug_graph_undirected_no_parent",
    title: "Bug 3: Undirected Cycle Detection Treats Parent as Cycle",
    category: "Undirected Cycle Bug",
    symptom:
      "Even a simple 2-vertex tree edge 0 -- 1 reports HAS CYCLE because DFS sees V0 back from V1!",
    buggyCode: `bool dfs_cycle_undir(int u) {
  visited[u] = 1;
  for (nb in adj[u]) {
    // BUG: forgets parent parameter!
    if (visited[nb]) return true;
  }
  return false;
}`,
    options: [
      {
        action: "skip_immediate_parent",
        label: "Pass parent into DFS and check `else if (nb != parent || nb == u) return true;`",
      },
      { action: "disable_visited_array", label: "Remove visited[] checks completely" },
    ],
  },
  {
    id: "debug_graph_directed_cycle_color",
    title: "Bug 4: Directed DAG Cross-Edge Flagged as Cycle",
    category: "Directed Cycle Bug",
    symptom:
      "DAG 0->1, 0->2, 1->2 falsely reports a cycle when DFS traverses 0->2 and sees V2 was already visited!",
    buggyCode: `bool dfs_dir(int u) {
  visited[u] = 1; // BUG: 2-state boolean cannot distinguish in-stack vs DONE!
  for (nb in adj[u]) {
    if (visited[nb]) return true;
  }
  return false;
}`,
    options: [
      {
        action: "check_rec_stack_gray",
        label: "Use 3 colors (0 unvisited, 1 VISITING/in-stack, 2 DONE) and flag cycle iff color[nb] == 1",
      },
      { action: "treat_directed_as_undirected", label: "Mirror all directed arcs symmetrically first" },
    ],
  },
  {
    id: "debug_graph_dijkstra_negative",
    title: "Bug 5: Unchecked Negative Weights / Reversed Relaxation",
    category: "Dijkstra Shortest Path Bug",
    symptom:
      "Dijkstra silently accepts negative edge weights AND picks longer paths during edge relaxation!",
    buggyCode: `// BUG: no negative-weight check, wrong relaxation operator >
if (dist[u] + w > dist[v]) {
  dist[v] = dist[u] + w;
}`,
    options: [
      {
        action: "reject_negative_and_strict_lt",
        label: "Reject weights < 0 upfront and relax iff !settled[v] && dist[u] + w < dist[v]",
      },
      { action: "set_all_weights_zero", label: "Overwrite negative edges to weight 0 silently" },
    ],
  },
];

export interface GraphQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const GRAPH_QUIZ_QUESTIONS: GraphQuizQuestion[] = [
  {
    id: "q1",
    question: "How do vertex degrees behave differently in directed vs. undirected graphs?",
    options: [
      {
        id: "q1_opt_a",
        label:
          "Directed graphs split into in-degree and out-degree; undirected edges add 1 degree to each endpoint (total = 2|E|)",
      },
      { id: "q1_opt_b", label: "Undirected vertices can only ever have degree 2" },
      { id: "q1_opt_c", label: "Directed vertices have no in-degree metric" },
    ],
  },
  {
    id: "q2",
    question: "How do Adjacency Matrix and Adjacency List trade off time and space?",
    options: [
      { id: "q2_opt_a", label: "Adjacency List uses O(V^2) space and Matrix uses O(V + E) space" },
      { id: "q2_opt_b", label: "Neither representation can store weighted edges" },
      {
        id: "q2_opt_c",
        label:
          "Adjacency Matrix checks edges in O(1) at O(V^2) space; Adjacency List takes O(V + E) space and O(deg(u)) neighbor scan",
      },
    ],
  },
  {
    id: "q3",
    question: "Which data structure drives Breadth-First Search (BFS) and what property does it guarantee on unweighted graphs?",
    options: [
      { id: "q3_opt_a", label: "Min-heap finding maximum spanning forests" },
      {
        id: "q3_opt_b",
        label: "FIFO Queue expanding vertices level by level, finding shortest hop-count paths",
      },
      { id: "q3_opt_c", label: "LIFO Stack diving straight to dead ends" },
    ],
  },
  {
    id: "q4",
    question: "How does Depth-First Search (DFS) decide when to advance vs. backtrack?",
    options: [
      {
        id: "q4_opt_a",
        label:
          "Pushes onto recursion/call stack diving down unvisited neighbors and pops (`backtracks`) when no unvisited neighbors remain",
      },
      { id: "q4_opt_b", label: "Relaxes weighted edges around a FIFO frontier" },
      { id: "q4_opt_c", label: "Always picks the vertex with fewest global edges" },
    ],
  },
  {
    id: "q5",
    question: "How do Directed and Undirected Cycle Detection identify a genuine cycle in DFS?",
    options: [
      { id: "q5_opt_a", label: "Both trigger a cycle whenever any neighbor was ever visited" },
      {
        id: "q5_opt_b",
        label:
          "Directed flags an edge to a VISITING (in-stack) ancestor; undirected flags an edge to a visited neighbor != immediate parent",
      },
      { id: "q5_opt_c", label: "Connected components counts 1 whenever a cycle exists" },
    ],
  },
  {
    id: "q6",
    question: "What edge-weight requirement must hold for Dijkstra's Shortest Path algorithm?",
    options: [
      { id: "q6_opt_a", label: "Edges must all have identical negative weights" },
      { id: "q6_opt_b", label: "Graph must contain zero cycles" },
      {
        id: "q6_opt_c",
        label:
          "All edge weights must be non-negative (w >= 0) so settled minimum distances cannot decrease later",
      },
    ],
  },
];

export function getCuratedGraphTutorReply(prompt: string): {
  answer: string;
  keyRule: string;
} {
  const q = prompt.toLowerCase();
  if (q.includes("matrix") || q.includes("list") || q.includes("represent")) {
    return {
      answer:
        "Use an Adjacency Matrix `adj[V][V]` when O(1) edge membership tests matter and graphs are dense (`E ~ V^2`). Use an Adjacency List `adjList[V]` for sparse networks (`O(V + E)` space) where iterating neighbors in BFS, DFS, or Dijkstra dominates runtime.",
      keyRule: "Matrix: O(1) lookup, O(V^2) space | List: O(V + E) space, O(deg(u)) neighbor scan.",
    };
  }
  if (q.includes("bfs") || q.includes("queue")) {
    return {
      answer:
        "BFS maintains a FIFO Queue (`FRONT` dequeue, `REAR` enqueue). By setting `visited[nb] = 1` IMMEDIATELY when enqueuing rather than waiting until dequeue, no vertex enters the queue twice — guaranteeing O(V + E) runtime and shortest unweighted hop distances.",
      keyRule: "Mark visited ON ENQUEUE in BFS so frontier vertices are never duplicated.",
    };
  }
  if (q.includes("dfs") || q.includes("stack") || q.includes("backtrack")) {
    return {
      answer:
        "DFS places the current vertex onto the recursion/call stack (`PUSH_STACK`), visits the first unvisited neighbor recursively, and pops (`POP_STACK`) when all outgoing neighbors are already visited. Disconnected vertices require iterating over all unvisited roots for global sweeps.",
      keyRule: "DFS explores deep along one branch before backtracking via POP_STACK.",
    };
  }
  if (q.includes("cycle")) {
    return {
      answer:
        "Undirected Cycle Detection remembers `parent` in DFS so traversing back along the undirected edge you arrived from (`nb == parent`) is ignored. Directed Cycle Detection cannot rely on a 1-bit `visited` flag because DAG cross-edges hit DONE vertices safely; it uses 3 colors and flags a cycle iff `color[nb] == VISITING` (still active on the call stack).",
      keyRule: "Directed cycle -> back edge to VISITING (color=1) | Undirected cycle -> visited nb != parent.",
    };
  }
  if (q.includes("component")) {
    return {
      answer:
        "To find Connected Components in a potentially disconnected graph, loop through every vertex `0..V-1`; whenever an unvisited vertex `v` is encountered, start BFS/DFS from `v`, assign every reached vertex the same `component_id`, and increment `component_count`.",
      keyRule: "One BFS/DFS pass visits 1 component; sweeping all unvisited vertices partitions all islands.",
    };
  }
  if (q.includes("dijkstra") || q.includes("shortest") || q.includes("relax") || q.includes("negative")) {
    return {
      answer:
        "Dijkstra initializes `dist[source] = 0` and all other `dist[v] = INF` (`null`). Each round picks the unsettled vertex `u` with minimum `dist[u]`, settles it, and relaxes outgoing edges: `if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; pred[v] = u; }`. Negative weights violate this greedy choice, so StructuraX's C11 engine explicitly rejects weights < 0.",
      keyRule: "Greedy settle min(dist[u]) + relax dist[u]+w < dist[v]; non-negative weights required.",
    };
  }
  return {
    answer:
      "Topic 11 covers directed/undirected & weighted/unweighted Graphs, Adjacency Matrix & List representations, BFS (FIFO queue), DFS (call stack & backtracking), Directed/Undirected Cycle Detection, Connected Components, and Dijkstra's Shortest Path (non-negative weights).",
    keyRule: "All Graph operations execute natively in C11 with synchronized Matrix/List snapshots.",
  };
}
