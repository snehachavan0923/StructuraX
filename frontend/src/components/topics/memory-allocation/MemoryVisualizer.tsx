import * as React from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Cpu, Database, Layers, ShieldAlert } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { BlockStatus, PointerStatus, StaticVariable } from "./memorySimulation";

export interface VisualStackFrame {
  frameName: string;
  active: boolean;
  vars: {
    name: string;
    address: string;
    value: string;
    pointsTo?: string | null;
    status: PointerStatus;
  }[];
}

export interface VisualHeapBlock {
  id: string;
  address: string;
  sizeLabel: string;
  cells: string[];
  status: BlockStatus;
  highlighted?: boolean;
  selectable?: boolean;
}

export interface MemoryVisualizerProps {
  staticVars: StaticVariable[];
  stackFrames: VisualStackFrame[];
  heapBlocks: VisualHeapBlock[];
  selectedPointerName?: string | null;
  selectedBlockAddress?: string | null;
  onSelectPointer?: (name: string) => void;
  onSelectBlock?: (address: string) => void;
  heapUsageText?: string;
  simulationLabel?: string;
}

interface ArrowSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  status: PointerStatus;
}

const BLOCK_STATUS_BADGE: Record<
  BlockStatus,
  { label: string; variant: "cyan" | "warning" | "error" | "default" }
> = {
  allocated: { label: "Initialized", variant: "cyan" },
  uninitialized: { label: "Uninitialized (?)", variant: "warning" },
  freed: { label: "Freed", variant: "default" },
  leaked: { label: "Leaked (No Pointer)", variant: "error" },
};

const POINTER_STATUS_LABEL: Record<PointerStatus, string> = {
  valid: "Points to Block",
  null: "NULL (Nowhere)",
  dangling: "Dangling!",
  uninitialized: "Uninitialized",
};

export function MemoryVisualizer({
  staticVars,
  stackFrames,
  heapBlocks,
  selectedPointerName,
  selectedBlockAddress,
  onSelectPointer,
  onSelectBlock,
  heapUsageText,
  simulationLabel = "Deterministic Frontend Simulation",
}: MemoryVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const pointerRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const blockRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const [arrows, setArrows] = React.useState<ArrowSegment[]>([]);

  const computeArrows = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const nextArrows: ArrowSegment[] = [];

    for (const frame of stackFrames) {
      for (const v of frame.vars) {
        if (!v.pointsTo) continue;
        const fromEl = pointerRefs.current[`${frame.frameName}:${v.name}`];
        const toEl = blockRefs.current[v.pointsTo];
        if (!fromEl || !toEl) continue;

        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();

        if (toRect.left > fromRect.right + 12) {
          nextArrows.push({
            id: `${frame.frameName}:${v.name}->${v.pointsTo}`,
            x1: fromRect.right - containerRect.left,
            y1: fromRect.top + fromRect.height / 2 - containerRect.top,
            x2: toRect.left - containerRect.left - 4,
            y2: toRect.top + toRect.height / 2 - containerRect.top,
            status: v.status,
          });
        }
      }
    }

    setArrows(nextArrows);
  }, [stackFrames]);

  React.useLayoutEffect(() => {
    computeArrows();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      computeArrows();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [computeArrows, heapBlocks]);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-3.5 sm:p-5 shadow-sm space-y-4"
    >
      {/* Header + Visual Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Memory Diagram
          </span>
          <Badge variant="default" className="text-[10px]">
            {simulationLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Uninitialized (?)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> Initialized / Active
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border border-dashed border-[var(--text-muted)]" /> Freed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--error)]" /> Hazard (Leak / Dangling)
          </span>
          {heapUsageText && (
            <span className="font-mono text-[var(--text-secondary)] border-l border-[var(--border-subtle)] pl-3">
              {heapUsageText}
            </span>
          )}
        </div>
      </div>

      {/* Responsive Desktop SVG Pointer Arrows Overlay */}
      {arrows.length > 0 && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full hidden md:block z-10 overflow-visible"
        >
          <defs>
            <marker
              id="mem-arrow-valid"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="var(--accent-cyan)" />
            </marker>
            <marker
              id="mem-arrow-dangling"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="var(--error)" />
            </marker>
          </defs>
          {arrows.map((arrow) => {
            const dx = Math.max(24, (arrow.x2 - arrow.x1) * 0.45);
            const pathData = `M ${arrow.x1} ${arrow.y1} C ${arrow.x1 + dx} ${arrow.y1}, ${arrow.x2 - dx} ${arrow.y2}, ${arrow.x2} ${arrow.y2}`;
            const isDangling = arrow.status === "dangling";

            return (
              <motion.path
                key={arrow.id}
                d={pathData}
                fill="none"
                stroke={isDangling ? "var(--error)" : "var(--accent-cyan)"}
                strokeWidth="2.25"
                strokeDasharray={isDangling ? "5 4" : undefined}
                markerEnd={isDangling ? "url(#mem-arrow-dangling)" : "url(#mem-arrow-valid)"}
                initial={prefersReducedMotion ? false : { opacity: 0.3 }}
                animate={{ opacity: 1 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25 }}
              />
            );
          })}
        </svg>
      )}

      {/* Static / Global Memory Strip */}
      {staticVars.length > 0 && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Static Memory
            </span>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              Lives for whole program
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {staticVars.map((sv) => (
              <div
                key={sv.name}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-mono"
              >
                <span className="font-semibold text-[var(--secondary)]">{sv.name}</span>
                <span className="text-[var(--text-muted)]">=</span>
                <span className="font-bold text-[var(--text-primary)]">{sv.value}</span>
                <span className="text-[10px] text-[var(--text-muted)]">({sv.address})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Stack & Heap Regions */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-10 items-start">
        {/* Stack Region */}
        <section aria-label="Stack region" className="md:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Stack (Variables &amp; Pointers)
              </h4>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">
              Auto cleanup
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2.5 min-h-[150px]">
            {stackFrames.length === 0 || stackFrames.every((f) => f.vars.length === 0) ? (
              <div className="flex h-32 items-center justify-center text-center text-xs text-[var(--text-muted)] px-3">
                No pointers created yet. Allocate memory below to create your first pointer.
              </div>
            ) : (
              stackFrames.map((frame) => (
                <div
                  key={frame.frameName}
                  className={cn(
                    "rounded-lg border p-2.5 space-y-2 transition-colors",
                    frame.active
                      ? "border-[var(--primary)]/40 bg-[var(--surface-panel)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-panel)]/60 opacity-85",
                  )}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-semibold text-[var(--primary)]">
                      {frame.frameName}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {frame.active ? "Running now" : "Waiting"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {frame.vars.map((v) => {
                      const isSelected = selectedPointerName === v.name;
                      const isDangling = v.status === "dangling";
                      const isNull = v.status === "null";
                      const interactive = Boolean(onSelectPointer);

                      return (
                        <motion.div
                          key={`${frame.frameName}:${v.name}`}
                          ref={(el) => {
                            pointerRefs.current[`${frame.frameName}:${v.name}`] = el;
                          }}
                          layout={!prefersReducedMotion}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
                          onClick={interactive ? () => onSelectPointer?.(v.name) : undefined}
                          role={interactive ? "button" : undefined}
                          tabIndex={interactive ? 0 : undefined}
                          onKeyDown={
                            interactive
                              ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onSelectPointer?.(v.name);
                                  }
                                }
                              : undefined
                          }
                          className={cn(
                            "rounded-lg border px-2.5 py-2 text-xs font-mono transition-colors",
                            interactive && "cursor-pointer hover:border-[var(--primary)]",
                            isSelected && "ring-2 ring-[var(--primary)]/40 border-[var(--primary)]",
                            isDangling
                              ? "border-[var(--error)] bg-[var(--error-subtle)]/40"
                              : isNull
                                ? "border-[var(--border-default)] bg-[var(--surface-elevated)]"
                                : "border-[var(--accent-cyan)]/40 bg-[var(--surface-elevated)]",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--text-primary)]">{v.name}</span>
                            <Badge
                              variant={
                                isDangling
                                  ? "error"
                                  : isNull
                                    ? "default"
                                    : "cyan"
                              }
                              className="text-[9px] px-1.5 py-0"
                            >
                              {POINTER_STATUS_LABEL[v.status]}
                            </Badge>
                          </div>

                          <div className="mt-1 flex items-center justify-between text-[11px]">
                            <span className="text-[var(--text-muted)]">points to:</span>
                            <span
                              className={cn(
                                "font-semibold flex items-center gap-1",
                                isDangling
                                  ? "text-[var(--error)]"
                                  : isNull
                                    ? "text-[var(--text-muted)]"
                                    : "text-[var(--accent-cyan)]",
                              )}
                            >
                              {isDangling && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                              {v.value}
                              {v.pointsTo && <span aria-hidden="true">→</span>}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Heap Region */}
        <section aria-label="Heap region" className="md:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Heap (Allocated Memory Blocks)
              </h4>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">
              Lives until free()
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2.5 min-h-[150px]">
            {heapBlocks.length === 0 ? (
              <div className="flex h-32 items-center justify-center text-center text-xs text-[var(--text-muted)] px-3">
                Heap is empty. Allocated blocks will appear here.
              </div>
            ) : (
              heapBlocks.map((block) => {
                const badgeCfg = BLOCK_STATUS_BADGE[block.status];
                const isSelected = selectedBlockAddress === block.address;
                const isFreed = block.status === "freed";
                const isLeaked = block.status === "leaked";
                const isUninit = block.status === "uninitialized";
                const interactive = Boolean(onSelectBlock) && !isFreed;

                return (
                  <motion.div
                    key={block.id}
                    ref={(el) => {
                      if (!isFreed || !blockRefs.current[block.address]) {
                        blockRefs.current[block.address] = el;
                      }
                    }}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: isFreed ? 0.6 : 1, scale: 1 }}
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }}
                    onClick={interactive ? () => onSelectBlock?.(block.address) : undefined}
                    role={interactive ? "button" : undefined}
                    tabIndex={interactive ? 0 : undefined}
                    onKeyDown={
                      interactive
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectBlock?.(block.address);
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      "rounded-lg border p-2.5 space-y-2 transition-colors",
                      interactive && "cursor-pointer hover:border-[var(--accent-cyan)]",
                      isSelected && "ring-2 ring-[var(--accent-cyan)]/45 border-[var(--accent-cyan)]",
                      block.highlighted && "ring-2 ring-[var(--accent-cyan)]/45",
                      isLeaked
                        ? "border-[var(--error)] bg-[var(--error-subtle)]/30"
                        : isFreed
                          ? "border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)]/40"
                          : isUninit
                            ? "border-[var(--warning)]/60 bg-[var(--warning-subtle)]/20"
                            : "border-[var(--accent-cyan)]/40 bg-[var(--surface-elevated)]",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--accent-cyan)]">
                          Block @ {block.address}
                        </span>
                        <span className="text-[var(--text-muted)]">• {block.sizeLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {block.highlighted && (
                          <Badge variant="primary" className="text-[9px] px-1.5 py-0">
                            Updated
                          </Badge>
                        )}
                        <Badge variant={badgeCfg.variant} className="text-[9px] px-1.5 py-0">
                          {isLeaked && <ShieldAlert className="h-2.5 w-2.5 mr-1 inline" aria-hidden="true" />}
                          {badgeCfg.label}
                        </Badge>
                      </div>
                    </div>

                    {/* Memory Slot Boxes */}
                    <div className="flex flex-wrap gap-1.5">
                      {block.cells.map((cell, idx) => (
                        <div
                          key={`${block.id}-cell-${idx}`}
                          className={cn(
                            "flex min-w-[48px] flex-col items-center justify-center rounded-md border px-2 py-1 font-mono",
                            isFreed
                              ? "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                              : cell === "?"
                                ? "border-[var(--warning)]/50 bg-[var(--warning-subtle)]/30 text-[var(--warning)]"
                                : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                          )}
                        >
                          <span className="text-[9px] text-[var(--text-muted)]">[{idx}]</span>
                          <span className="text-xs font-bold">{cell}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
