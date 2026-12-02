import * as React from "react";
import { Cpu, Grid, ListTree, Network, Route } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { GraphEdgeSnapshot, GraphVertexSnapshot } from "../../../lib/api";
import type { GraphAnimationFrame } from "./graphTracePlayer";

export interface GraphVisualizerProps {
  frame: GraphAnimationFrame;
}

interface PositionedVertex extends GraphVertexSnapshot {
  x: number;
  y: number;
}

const COMP_RING_CLASSES = [
  "stroke-[var(--accent-cyan)] fill-[var(--accent-cyan-subtle)]",
  "stroke-[var(--primary)] fill-[var(--primary-subtle)]",
  "stroke-[var(--success)] fill-[var(--success)]/15",
  "stroke-[var(--warning)] fill-[var(--warning)]/15",
  "stroke-[var(--secondary)] fill-[var(--secondary)]/15",
];

function layoutVertices(vertices: GraphVertexSnapshot[]): PositionedVertex[] {
  const cx = 340;
  const cy = 152;
  const n = vertices.length;
  if (n === 0) return [];
  if (n === 1) return [{ ...vertices[0], x: cx, y: cy }];
  const rx = n <= 4 ? 145 : 195;
  const ry = n <= 4 ? 95 : 110;
  return vertices.map((v, idx) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return {
      ...v,
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  });
}

function edgeMatchesPair(edge: GraphEdgeSnapshot, a: number, b: number, directed: boolean): boolean {
  if (edge.from === a && edge.to === b) return true;
  if (!directed && edge.from === b && edge.to === a) return true;
  return false;
}

export function GraphVisualizer({ frame }: GraphVisualizerProps) {
  const [reprMode, setReprMode] = React.useState<"matrix" | "list">("matrix");
  const positioned = React.useMemo(() => layoutVertices(frame.vertices), [frame.vertices]);
  const posByIndex = React.useMemo(
    () => new Map(positioned.map((v) => [v.index, v])),
    [positioned]
  );

  const edgeSet = React.useMemo(
    () => new Set(frame.edges.map((e) => `${e.from}-${e.to}`)),
    [frame.edges]
  );

  const cycleEdgeMatch = (e: GraphEdgeSnapshot) => {
    if (frame.cyclePath.length < 2) return false;
    for (let i = 0; i < frame.cyclePath.length - 1; i++) {
      if (edgeMatchesPair(e, frame.cyclePath[i], frame.cyclePath[i + 1], frame.directed)) {
        return true;
      }
    }
    return false;
  };

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Network className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {frame.directed ? "Directed" : "Undirected"} {frame.weighted ? "Weighted" : "Unweighted"} Graph
          </span>
          <Badge variant="cyan" className="text-[10px]">
            Native C11 Trace
          </Badge>
        </div>
        <Badge variant="outline" className="font-mono text-[10px]">
          {frame.stepLabel}
        </Badge>
      </div>

      {/* Interactive / Trace SVG Graph Canvas */}
      {positioned.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)] p-10 text-center text-xs text-[var(--text-muted)]">
          Empty Graph (0 vertices). Add a vertex to start building.
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2 overflow-x-auto">
          <svg
            viewBox="0 0 680 305"
            className="w-full h-auto min-w-[440px]"
            aria-label="Graph vertex and edge diagram"
          >
            <defs>
              <marker
                id="graph-arrow-default"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="var(--border-strong)" />
              </marker>
              <marker
                id="graph-arrow-active"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="var(--accent-cyan)" />
              </marker>
              <marker
                id="graph-arrow-success"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="var(--success)" />
              </marker>
              <marker
                id="graph-arrow-cycle"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="var(--error)" />
              </marker>
            </defs>

            {/* Edges */}
            {frame.edges.map((edge) => {
              const p1 = posByIndex.get(edge.from);
              const p2 = posByIndex.get(edge.to);
              if (!p1 || !p2) return null;

              const isSelf = edge.from === edge.to;
              const isActive =
                frame.activeEdgeId === edge.id ||
                (!frame.directed && frame.activeEdgeId === `e-${edge.to}-${edge.from}`);
              const isCycle = cycleEdgeMatch(edge);
              const isShortest =
                frame.shortestPathEdges.includes(edge.id) ||
                frame.relaxedEdgeIds.includes(edge.id);

              const strokeColor = isCycle
                ? "var(--error)"
                : isActive
                ? "var(--accent-cyan)"
                : isShortest
                ? "var(--success)"
                : "var(--border-strong)";

              const markerEnd = !frame.directed
                ? undefined
                : isCycle
                ? "url(#graph-arrow-cycle)"
                : isActive
                ? "url(#graph-arrow-active)"
                : isShortest
                ? "url(#graph-arrow-success)"
                : "url(#graph-arrow-default)";

              if (isSelf) {
                const lx = p1.x;
                const ly = p1.y - 36;
                return (
                  <g key={edge.id}>
                    <circle
                      cx={lx}
                      cy={ly + 8}
                      r={18}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isActive || isCycle ? 2.8 : 2}
                    />
                    {frame.weighted && (
                      <text
                        x={lx}
                        y={ly - 14}
                        textAnchor="middle"
                        className="fill-[var(--accent-cyan)] font-mono text-[10px] font-bold"
                      >
                        {edge.weight}
                      </text>
                    )}
                  </g>
                );
              }

              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;
              const r = 23;
              const hasReverse = frame.directed && edgeSet.has(`${edge.to}-${edge.from}`);
              const perpOffset = hasReverse ? 10 : 0;
              const nx = -uy * perpOffset;
              const ny = ux * perpOffset;

              const x1 = p1.x + ux * r + nx;
              const y1 = p1.y + uy * r + ny;
              const x2 = p2.x - ux * (frame.directed ? r + 4 : r) + nx;
              const y2 = p2.y - uy * (frame.directed ? r + 4 : r) + ny;
              const mx = (x1 + x2) / 2 + nx * 0.6;
              const my = (y1 + y2) / 2 + ny * 0.6;

              return (
                <g key={edge.id} data-testid={`graph-edge-${edge.from}-${edge.to}`}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={strokeColor}
                    strokeWidth={isActive || isCycle || isShortest ? 3 : 2}
                    markerEnd={markerEnd}
                  />
                  {frame.weighted && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x={-11}
                        y={-9}
                        width={22}
                        height={18}
                        rx={5}
                        className="fill-[var(--surface-panel)] stroke-[var(--border-default)]"
                        strokeWidth={1.2}
                      />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        className="fill-[var(--accent-cyan)] font-mono text-[10px] font-bold"
                      >
                        {edge.weight}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Vertices */}
            {positioned.map((v) => {
              const isCurrent = frame.currentVertex === v.index;
              const inCycle = frame.cyclePath.includes(v.index);
              const isFrontier = frame.frontierIds.includes(v.index);
              const isSettled =
                frame.settledIds.includes(v.index) || frame.visitedIds.includes(v.index);
              const compIdx = frame.vertexComponent[v.index];
              const dVal = frame.distances[v.id];

              let styleCls = "fill-[var(--surface-panel)] stroke-[var(--border-default)]";
              if (inCycle) {
                styleCls = "fill-[var(--error)]/20 stroke-[var(--error)]";
              } else if (isCurrent) {
                styleCls = "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)]";
              } else if (isFrontier) {
                styleCls = "fill-[var(--warning)]/20 stroke-[var(--warning)]";
              } else if (typeof compIdx === "number") {
                styleCls = COMP_RING_CLASSES[compIdx % COMP_RING_CLASSES.length];
              } else if (isSettled) {
                styleCls = "fill-[var(--success)]/15 stroke-[var(--success)]";
              }

              return (
                <g key={v.id} data-testid={`graph-vertex-${v.index}`}>
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={22}
                    className={styleCls}
                    strokeWidth={isCurrent || inCycle ? 3 : 2.2}
                  />
                  <text
                    x={v.x}
                    y={v.y + 4}
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] font-mono text-xs font-bold"
                  >
                    {v.label}
                  </text>
                  {frame.operation === "DIJKSTRA" ? (
                    <text
                      x={v.x}
                      y={v.y - 27}
                      textAnchor="middle"
                      className="fill-[var(--accent-cyan)] font-mono text-[10px] font-bold"
                    >
                      d={dVal === null || dVal === undefined ? "∞" : dVal}
                    </text>
                  ) : (
                    <text
                      x={v.x}
                      y={v.y + 34}
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] font-mono text-[9px]"
                    >
                      {frame.directed
                        ? `in:${v.in_degree} out:${v.out_degree}`
                        : `deg:${v.degree}`}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Algorithm-Specific Frontier / State Visualization */}
      {frame.operation === "BFS" && (
        <div
          data-testid="bfs-queue-strip"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2 text-left"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--accent-cyan)]">
            <span>BFS FIFO Queue State (FRONT -&gt; REAR)</span>
            <span className="font-mono text-[var(--text-muted)]">
              Order: [{frame.traversalOrder.map((x) => `V${x}`).join(", ")}]
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {frame.queue.length === 0 ? (
              <span className="font-mono text-xs text-[var(--text-muted)]">Queue Empty</span>
            ) : (
              frame.queue.map((qv, idx) => (
                <div
                  key={`q-${qv}-${idx}`}
                  className="rounded-lg border border-[var(--warning)]/60 bg-[var(--warning)]/10 px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)]"
                >
                  {idx === 0 ? "FRONT " : ""}V{qv}
                  {idx === frame.queue.length - 1 ? " REAR" : ""}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {frame.operation === "DFS" && (
        <div
          data-testid="dfs-stack-strip"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2 text-left"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--primary)]">
            <span>DFS Recursion / Call Stack (Bottom -&gt; Top)</span>
            <span className="font-mono text-[var(--text-muted)]">
              Visited: [{frame.traversalOrder.map((x) => `V${x}`).join(", ")}]
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {frame.stack.length === 0 ? (
              <span className="font-mono text-xs text-[var(--text-muted)]">Call Stack Empty</span>
            ) : (
              frame.stack.map((sv, idx) => (
                <div
                  key={`st-${sv}-${idx}`}
                  className="rounded-lg border border-[var(--accent-cyan)]/60 bg-[var(--accent-cyan-subtle)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)]"
                >
                  V{sv}
                  {idx === frame.stack.length - 1 ? " (TOP)" : ""}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {frame.operation === "CYCLE_DETECT" && frame.hasCycle !== null && (
        <div
          data-testid="cycle-status-strip"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="font-semibold text-[var(--text-primary)]">
            Cycle Status:{" "}
            <strong className={frame.hasCycle ? "text-[var(--error)]" : "text-[var(--success)]"}>
              {frame.hasCycle ? "Cycle Detected" : "Acyclic (No Cycle)"}
            </strong>
          </span>
          {frame.cyclePath.length > 0 && (
            <span className="font-mono text-[var(--error)]">
              Cycle Path: {frame.cyclePath.map((x) => `V${x}`).join(" -> ")}
            </span>
          )}
        </div>
      )}

      {frame.operation === "CONNECTED_COMPONENTS" && (
        <div
          data-testid="components-strip"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-1.5 text-left text-xs"
        >
          <div className="font-semibold text-[var(--accent-cyan)]">
            Connected Components{" "}
            {frame.componentCount !== null ? `(${frame.componentCount} total)` : "(Discovering...)"}
          </div>
          <div className="flex flex-wrap gap-2">
            {frame.components.map((comp, idx) => (
              <Badge key={`comp-${idx}`} variant="outline" className="font-mono text-[11px]">
                Comp #{idx + 1}: [{comp.map((x) => `V${x}`).join(", ")}]
              </Badge>
            ))}
          </div>
        </div>
      )}

      {frame.operation === "DIJKSTRA" && frame.vertices.length > 0 && (
        <div
          data-testid="dijkstra-table"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2 text-left"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--success)]">
            <Route className="h-3.5 w-3.5" /> Shortest Distances &amp; Predecessors (Source V
            {frame.source ?? 0})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)]">
                  <th className="py-1 px-2 text-left">Vertex</th>
                  {frame.vertices.map((v) => (
                    <th key={`dh-${v.id}`} className="py-1 px-2 text-center">
                      {v.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[var(--border-subtle)]">
                  <td className="py-1 px-2 font-semibold text-[var(--accent-cyan)]">dist[]</td>
                  {frame.vertices.map((v) => {
                    const d = frame.distances[v.id];
                    return (
                      <td key={`dd-${v.id}`} className="py-1 px-2 text-center text-[var(--text-primary)]">
                        {d === null || d === undefined ? "∞" : d}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-1 px-2 font-semibold text-[var(--primary)]">pred[]</td>
                  {frame.vertices.map((v) => {
                    const p = frame.predecessors[v.id];
                    return (
                      <td key={`dp-${v.id}`} className="py-1 px-2 text-center text-[var(--text-secondary)]">
                        {p === null || p === undefined ? "-" : `V${p}`}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Synchronized Adjacency Matrix & Adjacency List */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2.5 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent-cyan)]" /> Synchronized Native C11 Representations
          </div>
          <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setReprMode("matrix")}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors",
                reprMode === "matrix"
                  ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                  : "text-[var(--text-muted)]"
              )}
            >
              <Grid className="h-3 w-3" /> Adjacency Matrix
            </button>
            <button
              type="button"
              onClick={() => setReprMode("list")}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors",
                reprMode === "list"
                  ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                  : "text-[var(--text-muted)]"
              )}
            >
              <ListTree className="h-3 w-3" /> Adjacency List
            </button>
          </div>
        </div>

        {reprMode === "matrix" ? (
          frame.adjMatrix.labels.length === 0 ? (
            <div className="font-mono text-xs text-[var(--text-muted)]">Matrix empty</div>
          ) : (
            <div className="overflow-x-auto" data-testid="graph-adj-matrix">
              <table className="font-mono text-[11px] border-collapse">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-[var(--text-muted)]">u\v</th>
                    {frame.adjMatrix.labels.map((lbl) => (
                      <th key={`mc-${lbl}`} className="px-2 py-1 text-[var(--accent-cyan)]">
                        V{lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {frame.adjMatrix.rows.map((row, rIdx) => (
                    <tr key={`mr-${rIdx}`} className="border-t border-[var(--border-subtle)]">
                      <td className="px-2 py-1 font-bold text-[var(--accent-cyan)]">
                        V{frame.adjMatrix.labels[rIdx]}
                      </td>
                      {row.map((cell, cIdx) => (
                        <td
                          key={`mcell-${rIdx}-${cIdx}`}
                          className={cn(
                            "px-2 py-1 text-center",
                            cell !== null && cell !== 0
                              ? "font-bold text-[var(--text-primary)] bg-[var(--primary-subtle)]/40"
                              : "text-[var(--text-muted)]"
                          )}
                        >
                          {cell === null ? "-" : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="space-y-1 font-mono text-xs" data-testid="graph-adj-list">
            {frame.adjList.map((entry) => (
              <div
                key={`alist-${entry.vertex}`}
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-1"
              >
                <span className="font-bold text-[var(--accent-cyan)]">V{entry.vertex} -&gt;</span>
                {entry.neighbors.length === 0 ? (
                  <span className="text-[var(--text-muted)]">NULL</span>
                ) : (
                  entry.neighbors.map((nb, nIdx) => (
                    <span
                      key={`nb-${entry.vertex}-${nb.to}`}
                      className="text-[var(--text-primary)]"
                    >
                      {frame.weighted ? `(V${nb.to}, w=${nb.weight})` : `V${nb.to}`}
                      {nIdx < entry.neighbors.length - 1 ? " ->" : ""}
                    </span>
                  ))
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Trace Status Explanation */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-1 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">{frame.stepLabel}</span>
          <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
            {frame.pointerSummary}
          </span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{frame.explanation}</p>
      </div>
    </div>
  );
}
