import * as React from "react";
import {
  AlertCircle,
  GitBranch,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  SkipBack,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { GraphOperationType, runExecution } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { GraphVisualizer } from "./GraphVisualizer";
import { buildGraphTraceFrames, type GraphAnimationFrame } from "./graphTracePlayer";

export interface GraphTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

function getStarterSeed(directed: boolean, weighted: boolean): string {
  if (directed && weighted) return "D=1;W=1;V=0,1,2,3;E=0-1:4,0-2:1,2-1:2,1-3:1";
  if (directed && !weighted) return "D=1;W=0;V=0,1,2,3;E=0-1:1,0-2:1,1-3:1";
  if (!directed && weighted) return "D=0;W=1;V=0,1,2,3;E=0-1:4,0-2:1,2-1:2,1-3:1";
  return "D=0;W=0;V=0,1,2,3;E=0-1:1,0-2:1,1-3:1";
}

function makeInitialReadyFrame(directed: boolean, weighted: boolean): GraphAnimationFrame {
  const weights = weighted ? { a: 4, b: 1, c: 2, d: 1 } : { a: 1, b: 1, c: 1, d: 1 };
  const vertices = [0, 1, 2, 3].map((idx) => ({
    id: `v-${idx}`,
    index: idx,
    label: `V${idx}`,
    in_degree: idx === 0 ? 0 : idx === 1 ? 2 : 1,
    out_degree: idx === 0 ? 2 : idx === 3 ? 0 : 1,
    degree: idx === 0 || idx === 1 || idx === 2 ? (idx === 2 ? 2 : 2) : 1,
    component: -1,
    dist: null,
    pred: null,
  }));
  const baseEdges = weighted
    ? [
        { id: "e-0-1", from: 0, to: 1, weight: weights.a },
        { id: "e-0-2", from: 0, to: 2, weight: weights.b },
        { id: "e-2-1", from: 2, to: 1, weight: weights.c },
        { id: "e-1-3", from: 1, to: 3, weight: weights.d },
      ]
    : [
        { id: "e-0-1", from: 0, to: 1, weight: 1 },
        { id: "e-0-2", from: 0, to: 2, weight: 1 },
        { id: "e-1-3", from: 1, to: 3, weight: 1 },
      ];
  const emptyCell = weighted ? null : 0;
  const rows: (number | null)[][] = [0, 1, 2, 3].map(() => [emptyCell, emptyCell, emptyCell, emptyCell]);
  const listMap: Record<number, { to: number; weight: number }[]> = { 0: [], 1: [], 2: [], 3: [] };
  for (const e of baseEdges) {
    rows[e.from][e.to] = e.weight;
    listMap[e.from].push({ to: e.to, weight: e.weight });
    if (!directed) {
      rows[e.to][e.from] = e.weight;
      listMap[e.to].push({ to: e.from, weight: e.weight });
    }
  }
  return {
    stepIndex: 0,
    operation: "CREATE",
    directed,
    weighted,
    eventType: "READY",
    stepLabel: "Sample Ready",
    explanation: `Starter ${directed ? "Directed" : "Undirected"} ${
      weighted ? "Weighted" : "Unweighted"
    } graph ready. Add/remove vertices or edges, or run BFS, DFS, Cycle Detection, Components, or Dijkstra natively in C11.`,
    pointerSummary: `V=4 | E=${baseEdges.length} | ${directed ? "Directed" : "Undirected"}`,
    vertices,
    edges: baseEdges,
    adjMatrix: { labels: [0, 1, 2, 3], rows },
    adjList: [0, 1, 2, 3].map((v) => ({
      vertex: v,
      neighbors: [...listMap[v]].sort((a, b) => a.to - b.to),
    })),
    currentVertex: null,
    activeEdgeId: null,
    relaxedEdgeIds: [],
    visitedIds: [],
    frontierIds: [],
    settledIds: [],
    queue: [],
    stack: [],
    traversalOrder: [],
    hasCycle: null,
    cyclePath: [],
    componentCount: null,
    components: [],
    vertexComponent: {},
    source: null,
    distances: {},
    predecessors: {},
    shortestPathEdges: [],
    validationValid: true,
    activeLineId: "done",
    isNativeEngine: true,
  };
}

export function GraphTryItStage({
  executedOps,
  onOperationExecuted,
}: GraphTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [directed, setDirected] = React.useState<boolean>(false);
  const [weighted, setWeighted] = React.useState<boolean>(false);
  const [serializedState, setSerializedState] = React.useState<string>(() =>
    getStarterSeed(false, false)
  );

  const [uInput, setUInput] = React.useState<string>("0");
  const [vInput, setVInput] = React.useState<string>("3");
  const [wInput, setWInput] = React.useState<string>("2");

  const [lastOp, setLastOp] = React.useState<number>(GraphOperationType.BFS);
  const [frames, setFrames] = React.useState<GraphAnimationFrame[]>([
    makeInitialReadyFrame(false, false),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const resetConfig = (nextDir: boolean, nextWeighted: boolean) => {
    const seed = getStarterSeed(nextDir, nextWeighted);
    setDirected(nextDir);
    setWeighted(nextWeighted);
    setSerializedState(seed);
    setIsPlaying(false);
    setErrorMsg(null);
    setFrames([makeInitialReadyFrame(nextDir, nextWeighted)]);
    setStepIdx(0);
    setStatusMessage(
      `Switched to ${nextDir ? "Directed" : "Undirected"} ${
        nextWeighted ? "Weighted" : "Unweighted"
      } sample graph`
    );
  };

  React.useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setStepIdx((s) => Math.min(s + 1, frames.length - 1)),
      prefersReducedMotion ? 160 : 620
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, frames.length, prefersReducedMotion]);

  const executeOp = async (op: number, opLabel: string) => {
    const u = Number.parseInt(uInput, 10);
    const v = Number.parseInt(vInput, 10);
    const w = Number.parseInt(wInput, 10);

    setLoading(true);
    setErrorMsg(null);
    setLastOp(op);
    try {
      const trace = await runExecution({
        topic: "graphs",
        serialized_state: serializedState,
        directed,
        weighted,
        operation: op,
        source_vertex: Number.isNaN(u) ? 0 : u,
        target_vertex: Number.isNaN(v) ? 0 : v,
        weight: Number.isNaN(w) ? 1 : w,
      });

      const built = buildGraphTraceFrames(trace);
      setFrames(built);
      setStepIdx(0);
      setIsPlaying(built.length > 1);
      onOperationExecuted(`${directed ? "dir" : "undir"}:${opLabel}`);
      setStatusMessage(trace.validation.message);

      if (typeof trace.final_state.serialized === "string") {
        setSerializedState(trace.final_state.serialized);
      }
      if (!trace.validation.valid) {
        setErrorMsg(trace.validation.message);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to run native C11 Graph operation."
      );
    } finally {
      setLoading(false);
    }
  };

  const currentFrame = frames[Math.min(stepIdx, frames.length - 1)] ?? frames[0];
  const panelOp =
    lastOp === GraphOperationType.CYCLE_DETECT
      ? directed
        ? "cycle_directed"
        : "cycle_undirected"
      : lastOp;

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Stage 03: Interactive Graph Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Edit vertices &amp; edges, toggle directed/weighted mode, inspect synchronized Adjacency Matrix &amp; List, and run BFS/DFS/Cycle/Components/Dijkstra ({executedOps.length} ops executed).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {[
                { val: false, lbl: "Undirected" },
                { val: true, lbl: "Directed" },
              ].map((opt) => (
                <button
                  key={opt.lbl}
                  type="button"
                  onClick={() => resetConfig(opt.val, weighted)}
                  className={cn(
                    "rounded-md px-2.5 py-1 cursor-pointer transition-colors",
                    directed === opt.val
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {opt.lbl}
                </button>
              ))}
            </div>

            <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {[
                { val: false, lbl: "Unweighted" },
                { val: true, lbl: "Weighted" },
              ].map((opt) => (
                <button
                  key={opt.lbl}
                  type="button"
                  onClick={() => resetConfig(directed, opt.val)}
                  className={cn(
                    "rounded-md px-2.5 py-1 cursor-pointer transition-colors",
                    weighted === opt.val
                      ? "bg-[var(--primary-subtle)] text-[var(--primary)] font-bold"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {opt.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono">u/src:</span>
            <input
              id="graph-u-input"
              type="number"
              value={uInput}
              onChange={(e) => setUInput(e.target.value)}
              className="w-16 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono">v/dst:</span>
            <input
              id="graph-v-input"
              type="number"
              value={vInput}
              onChange={(e) => setVInput(e.target.value)}
              className="w-16 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>
          {weighted && (
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <span className="font-mono">w:</span>
              <input
                id="graph-w-input"
                type="number"
                aria-label="Edge weight"
                value={wInput}
                onChange={(e) => setWInput(e.target.value)}
                className="w-16 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
              />
            </label>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.ADD_VERTEX, "ADD_VERTEX")}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> Add Vertex
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.REMOVE_VERTEX, "REMOVE_VERTEX")}
            className="gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove Vertex
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.ADD_EDGE, "ADD_EDGE")}
            className="gap-1"
          >
            <GitBranch className="h-3.5 w-3.5" /> Add Edge
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.REMOVE_EDGE, "REMOVE_EDGE")}
            className="gap-1"
          >
            <Minus className="h-3.5 w-3.5" /> Remove Edge
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.BFS, "BFS")}
          >
            Run BFS
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.DFS, "DFS")}
          >
            Run DFS
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.CYCLE_DETECT, "CYCLE_DETECT")}
          >
            Detect Cycle
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() =>
              void executeOp(GraphOperationType.CONNECTED_COMPONENTS, "CONNECTED_COMPONENTS")
            }
          >
            Connected Components
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(GraphOperationType.DIJKSTRA, "DIJKSTRA")}
            className="gap-1 border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)]"
          >
            <Route className="h-3.5 w-3.5" /> Run Dijkstra
          </Button>

          <div className="flex items-center gap-1.5 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => void executeOp(GraphOperationType.CREATE, "CREATE_EMPTY")}
            >
              Clear Empty
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => resetConfig(directed, weighted)}
              className="gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Sample
            </Button>
          </div>
        </div>

        {(statusMessage || errorMsg) && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            {errorMsg ? (
              <span className="flex items-center gap-1.5 text-[var(--error)] font-medium">
                <AlertCircle className="h-3.5 w-3.5" /> {errorMsg}
              </span>
            ) : (
              <span className="text-[var(--accent-cyan)] font-medium">{statusMessage}</span>
            )}
            <Badge variant="outline" className="font-mono text-[10px]">
              Step {stepIdx + 1} / {frames.length}
            </Badge>
          </div>
        )}
      </div>

      {/* Synchronized Visualizer + AlgorithmPanel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
        <div className="lg:col-span-7 w-full space-y-3">
          <GraphVisualizer frame={currentFrame} />
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => Math.max(0, s - 1));
                }}
                disabled={stepIdx === 0}
                aria-label="Sandbox previous step"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={frames.length <= 1}
                className="gap-1"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? "Pause" : "Play"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => Math.min(frames.length - 1, s + 1));
                }}
                disabled={stepIdx >= frames.length - 1}
                aria-label="Sandbox next step"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {currentFrame.stepLabel}
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 w-full">
          <AlgorithmPanel
            topic="graphs"
            operation={panelOp}
            activeLineId={currentFrame.activeLineId}
            stepNumber={stepIdx + 1}
            totalSteps={frames.length}
            stepExplanation={currentFrame.explanation}
            pointerSummary={currentFrame.pointerSummary}
          />
        </div>
      </div>
    </div>
  );
}
