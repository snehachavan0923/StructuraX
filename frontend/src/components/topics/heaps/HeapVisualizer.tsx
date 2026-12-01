import * as React from "react";
import { Cpu } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { HeapAnimationFrame, HeapCellRole } from "./heapTracePlayer";

export interface HeapVisualizerProps {
  frame: HeapAnimationFrame;
  engineLabel?: string;
}

interface HeapTreePos {
  index: number;
  value: number;
  x: number;
  y: number;
  depth: number;
}

function layoutHeapTree(items: number[]): HeapTreePos[] {
  const width = 660;
  const rowGap = 74;
  const topPad = 40;

  return items.map((val, idx) => {
    const depth = Math.floor(Math.log2(idx + 1));
    const levelStart = Math.pow(2, depth) - 1;
    const posInLevel = idx - levelStart;
    const countInLevel = Math.pow(2, depth);
    const x = ((posInLevel + 0.5) / countInLevel) * width;
    const y = topPad + depth * rowGap;
    return { index: idx, value: val, x, y, depth };
  });
}

function getSvgRoleClass(role: HeapCellRole | undefined, isRoot: boolean) {
  switch (role) {
    case "comparing":
      return "fill-[var(--warning)]/20 stroke-[var(--warning)] text-[var(--warning)]";
    case "swapping":
      return "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)] text-[var(--accent-cyan)]";
    case "allocated":
      return "fill-[var(--primary)]/20 stroke-[var(--primary)] text-[var(--primary)]";
    case "root_action":
      return "fill-[var(--primary)]/25 stroke-[var(--primary)] text-[var(--primary)]";
    case "sorted":
      return "fill-[var(--success)]/15 stroke-[var(--success)] text-[var(--success)]";
    case "visiting":
      return "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)] text-[var(--accent-cyan)]";
    default:
      return isRoot
        ? "fill-[var(--surface-panel)] stroke-[var(--accent-cyan)] text-[var(--text-primary)]"
        : "fill-[var(--surface-panel)] stroke-[var(--border-default)] text-[var(--text-primary)]";
  }
}

function getArrayCellClass(role: HeapCellRole | undefined, isRoot: boolean) {
  switch (role) {
    case "comparing":
      return "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]";
    case "swapping":
      return "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]";
    case "allocated":
    case "root_action":
      return "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]";
    case "sorted":
      return "border-[var(--success)] bg-[var(--success)]/10 text-[var(--success)]";
    case "visiting":
      return "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/60 text-[var(--accent-cyan)]";
    default:
      return isRoot
        ? "border-[var(--accent-cyan)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
        : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]";
  }
}

export function HeapVisualizer({
  frame,
  engineLabel = "Native C11 Heap Engine",
}: HeapVisualizerProps) {
  const positioned = React.useMemo(() => layoutHeapTree(frame.items), [frame.items]);
  const maxDepth = positioned.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const svgHeight = Math.max(200, 86 + maxDepth * 74);

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {frame.implMode === "min" ? "Min Heap" : "Max Heap"} — Tree &amp; Array Synchronized
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Comparing
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> Swapping
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Inserted / Root
          </span>
          {frame.sortedFrom !== null && (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" /> Sorted Suffix
            </span>
          )}
        </div>
      </div>

      {/* Before / After Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Before:{" "}
          <strong className="text-[var(--text-primary)]">[{frame.beforeItems.join(", ")}]</strong>
        </span>
        <span className="text-[var(--text-secondary)]">
          Final:{" "}
          <strong className="text-[var(--accent-cyan)]">[{frame.afterItems.join(", ")}]</strong>
        </span>
      </div>

      {/* Dual View: Complete Binary Tree + Synchronized 0-Indexed Array */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-4">
        {frame.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-default)] px-6 py-8 font-mono text-xs text-[var(--text-muted)] text-center">
            Empty Heap (size = 0 / capacity = {frame.capacity})
          </div>
        ) : (
          <>
            {/* Complete Binary Tree Diagram */}
            <svg
              viewBox={`0 0 660 ${svgHeight}`}
              className="w-full max-w-[660px] mx-auto h-auto select-none"
              role="img"
              aria-label="Binary Heap Complete Tree Diagram"
            >
              {positioned.map((node) => {
                const leftIdx = 2 * node.index + 1;
                const rightIdx = 2 * node.index + 2;
                const leftNode = positioned[leftIdx];
                const rightNode = positioned[rightIdx];
                return (
                  <g key={`edges-${node.index}`}>
                    {leftNode && (
                      <line
                        x1={node.x}
                        y1={node.y}
                        x2={leftNode.x}
                        y2={leftNode.y}
                        stroke="var(--border-default)"
                        strokeWidth="2"
                        strokeDasharray={
                          frame.sortedFrom !== null && leftIdx >= frame.sortedFrom ? "4 3" : undefined
                        }
                      />
                    )}
                    {rightNode && (
                      <line
                        x1={node.x}
                        y1={node.y}
                        x2={rightNode.x}
                        y2={rightNode.y}
                        stroke="var(--border-default)"
                        strokeWidth="2"
                        strokeDasharray={
                          frame.sortedFrom !== null && rightIdx >= frame.sortedFrom ? "4 3" : undefined
                        }
                      />
                    )}
                  </g>
                );
              })}

              {positioned.map((node) => {
                const role = frame.roleByIndex[node.index];
                const isRoot = node.index === 0;
                return (
                  <g
                    key={node.index}
                    data-testid={`heap-tree-node-${node.index}`}
                    transform={`translate(${node.x}, ${node.y})`}
                  >
                    {isRoot && (
                      <text
                        y={-26}
                        textAnchor="middle"
                        className="fill-[var(--accent-cyan)] text-[10px] font-mono font-bold"
                      >
                        {frame.implMode === "min" ? "MIN ROOT" : "MAX ROOT"}
                      </text>
                    )}
                    <circle r="20" strokeWidth="2.5" className={getSvgRoleClass(role, isRoot)} />
                    <text
                      dy="4"
                      textAnchor="middle"
                      className="fill-[var(--text-primary)] text-xs font-mono font-bold"
                    >
                      {node.value}
                    </text>
                    <text
                      dy="32"
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] text-[9px] font-mono"
                    >
                      [{node.index}]
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Synchronized 0-Indexed Array Bar */}
            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                <span>0-Indexed Heap Array (parent=(i-1)/2 • left=2i+1 • right=2i+2)</span>
                <span>
                  {frame.items.length} / {frame.capacity} slots
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {frame.items.map((val, idx) => {
                  const role = frame.roleByIndex[idx];
                  return (
                    <div
                      key={`${idx}-${val}`}
                      data-testid={`heap-array-slot-${idx}`}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-xl border-2 w-13 h-13 font-mono transition-colors",
                        getArrayCellClass(role, idx === 0)
                      )}
                    >
                      <span className="text-sm font-bold">{val}</span>
                      <span className="text-[9px] text-[var(--text-muted)]">[{idx}]</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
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

        {frame.resultValue !== undefined && frame.resultValue !== null && (
          <Badge variant="primary" className="font-mono text-xs px-2.5 py-1">
            Root Value: {frame.resultValue}
          </Badge>
        )}
      </div>
    </div>
  );
}
