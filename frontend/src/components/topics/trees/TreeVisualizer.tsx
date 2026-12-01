import * as React from "react";
import { Cpu, GitFork, Layers } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { TreeNodeSnapshot } from "../../../lib/api";
import type { TreeAnimationFrame, TreeVisualRole } from "./treeTracePlayer";

export interface TreeVisualizerProps {
  frame: TreeAnimationFrame;
  engineLabel?: string;
}

interface PositionedNode extends TreeNodeSnapshot {
  x: number;
  y: number;
}

function layoutNodes(nodes: TreeNodeSnapshot[]): PositionedNode[] {
  const width = 680;
  const rowGap = 78;
  const topPad = 42;

  return nodes.map((n) => {
    const levelStartIdx = Math.pow(2, n.depth) - 1;
    const posInLevel = Math.max(0, n.array_index - levelStartIdx);
    const totalInLevel = Math.pow(2, n.depth);
    const x = ((posInLevel + 0.5) / totalInLevel) * width;
    const y = topPad + n.depth * rowGap;
    return { ...n, x, y };
  });
}

function getNodeColors(role: TreeVisualRole | undefined, isRoot: boolean) {
  switch (role) {
    case "comparing":
      return "fill-[var(--warning)]/20 stroke-[var(--warning)] text-[var(--warning)]";
    case "allocated":
      return "fill-[var(--primary)]/20 stroke-[var(--primary)] text-[var(--primary)]";
    case "visiting":
      return "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)] text-[var(--accent-cyan)]";
    case "traversed":
      return "fill-[var(--success)]/15 stroke-[var(--success)] text-[var(--success)]";
    case "replaced":
      return "fill-[var(--primary)]/25 stroke-[var(--primary)] text-[var(--primary)]";
    case "deleting":
      return "fill-[var(--error)]/15 stroke-[var(--error)] text-[var(--error)]";
    default:
      return isRoot
        ? "fill-[var(--surface-panel)] stroke-[var(--accent-cyan)] text-[var(--text-primary)]"
        : "fill-[var(--surface-panel)] stroke-[var(--border-default)] text-[var(--text-primary)]";
  }
}

export function TreeVisualizer({
  frame,
  engineLabel = "Native C11 BST Engine",
}: TreeVisualizerProps) {
  const [viewMode, setViewMode] = React.useState<"linked" | "array">("linked");
  const positioned = React.useMemo(() => layoutNodes(frame.nodes), [frame.nodes]);
  const nodeById = React.useMemo(
    () => new Map(positioned.map((n) => [n.id, n])),
    [positioned]
  );

  const maxDepth = positioned.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const svgHeight = Math.max(220, 90 + maxDepth * 78);

  const maxArrayIdx = Math.min(
    30,
    positioned.reduce((acc, n) => Math.max(acc, n.array_index), -1)
  );
  const slotByIndex = new Map(positioned.map((n) => [n.array_index, n]));

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Representation Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Binary Search Tree Diagram
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setViewMode("linked")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors",
              viewMode === "linked"
                ? "bg-[var(--surface-elevated)] text-[var(--accent-cyan)] font-semibold"
                : "text-[var(--text-muted)]"
            )}
          >
            <GitFork className="h-3 w-3" /> Linked View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("array")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors",
              viewMode === "array"
                ? "bg-[var(--surface-elevated)] text-[var(--accent-cyan)] font-semibold"
                : "text-[var(--text-muted)]"
            )}
          >
            <Layers className="h-3 w-3" /> Array View (2i+1)
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Nodes: <strong className="text-[var(--text-primary)]">{frame.nodes.length}</strong> • Height (edges):{" "}
          <strong className="text-[var(--accent-cyan)]">{frame.height}</strong> • Levels:{" "}
          <strong className="text-[var(--text-primary)]">{frame.levels}</strong>
        </span>
        <span className="text-[var(--text-secondary)]">
          Sorted Inorder:{" "}
          <strong className="text-[var(--accent-cyan)]">
            [{frame.afterInorder.join(", ")}]
          </strong>
        </span>
      </div>

      {/* Canvas */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 min-h-[240px] flex flex-col items-center justify-center">
        {frame.nodes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-default)] px-6 py-8 font-mono text-xs text-[var(--text-muted)] text-center">
            NULL — Empty Binary Search Tree (root = NULL, height = -1)
          </div>
        ) : viewMode === "linked" ? (
          <svg
            viewBox={`0 0 680 ${svgHeight}`}
            className="w-full max-w-[680px] h-auto select-none"
            role="img"
            aria-label="Binary Search Tree visual diagram"
          >
            {/* Edges */}
            {positioned.map((node) => (
              <g key={`edges-${node.id}`}>
                {node.left_id && nodeById.has(node.left_id) && (
                  <g>
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={nodeById.get(node.left_id)!.x}
                      y2={nodeById.get(node.left_id)!.y}
                      stroke="var(--border-default)"
                      strokeWidth="2"
                    />
                    <text
                      x={(node.x + nodeById.get(node.left_id)!.x) / 2 - 8}
                      y={(node.y + nodeById.get(node.left_id)!.y) / 2}
                      className="fill-[var(--text-muted)] text-[10px] font-mono"
                    >
                      L
                    </text>
                  </g>
                )}
                {node.right_id && nodeById.has(node.right_id) && (
                  <g>
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={nodeById.get(node.right_id)!.x}
                      y2={nodeById.get(node.right_id)!.y}
                      stroke="var(--border-default)"
                      strokeWidth="2"
                    />
                    <text
                      x={(node.x + nodeById.get(node.right_id)!.x) / 2 + 4}
                      y={(node.y + nodeById.get(node.right_id)!.y) / 2}
                      className="fill-[var(--text-muted)] text-[10px] font-mono"
                    >
                      R
                    </text>
                  </g>
                )}
              </g>
            ))}

            {/* Nodes */}
            {positioned.map((node) => {
              const isRoot = node.id === frame.rootId;
              const role = frame.nodeRoles[node.id];
              const colorCls = getNodeColors(role, isRoot);
              return (
                <g
                  key={node.id}
                  data-testid={`tree-${node.id}`}
                  transform={`translate(${node.x}, ${node.y})`}
                >
                  {isRoot && (
                    <text
                      y={-28}
                      textAnchor="middle"
                      className="fill-[var(--accent-cyan)] text-[10px] font-mono font-bold"
                    >
                      ROOT
                    </text>
                  )}
                  <circle r="21" strokeWidth="2.5" className={colorCls} />
                  <text
                    dy="4"
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] text-xs font-mono font-bold"
                  >
                    {node.value}
                  </text>
                  <text
                    dy="33"
                    textAnchor="middle"
                    className="fill-[var(--text-muted)] text-[9px] font-mono"
                  >
                    {node.degree === 0 ? "leaf" : `deg:${node.degree}`} • d:{node.depth}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="w-full space-y-3">
            <div className="text-xs font-mono text-[var(--text-muted)] text-center">
              0-Indexed Array Mapping: left(i) = 2i + 1 • right(i) = 2i + 2 • parent(i) = (i - 1) / 2
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {Array.from({ length: maxArrayIdx + 1 }, (_, i) => {
                const slotNode = slotByIndex.get(i);
                const role = slotNode ? frame.nodeRoles[slotNode.id] : undefined;
                return (
                  <div
                    key={i}
                    data-testid={`tree-array-slot-${i}`}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border-2 w-14 h-14 font-mono",
                      !slotNode
                        ? "border-dashed border-[var(--border-default)] bg-[var(--surface-base)] text-[var(--text-muted)] opacity-60"
                        : role === "visiting" || role === "allocated"
                          ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                          : role === "comparing"
                            ? "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]"
                            : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
                    )}
                  >
                    <span className="text-xs font-bold">
                      {slotNode ? slotNode.value : "NULL"}
                    </span>
                    <span className="text-[9px] text-[var(--text-muted)]">[{i}]</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Traversal Order Output Strip */}
        {frame.visitedSequence.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan-subtle)]/30 px-3 py-2 text-xs font-mono">
            <span className="font-bold text-[var(--accent-cyan)]">Traversal Order:</span>
            {frame.visitedSequence.map((v, idx) => (
              <span
                key={`${v}-${idx}`}
                className="rounded-md bg-[var(--surface-panel)] border border-[var(--border-default)] px-2 py-0.5 text-[var(--text-primary)] font-bold"
              >
                {v}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Step Footer */}
      <div
        className={cn(
          "rounded-xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2",
          frame.isError
            ? "border-[var(--error)]/40 bg-[var(--error)]/10 text-[var(--error)]"
            : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
        )}
      >
        <div className="space-y-0.5">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-cyan)]">
            {frame.stepLabel}
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {frame.explanation}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {frame.deleteCase && (
            <Badge variant="primary" className="font-mono text-[10px]">
              Case: {frame.deleteCase}
            </Badge>
          )}
          {frame.found !== undefined && (
            <Badge variant={frame.found ? "success" : "error"} className="font-mono text-[10px]">
              {frame.found ? `Found ${frame.resultValue}` : "Not Found"}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
