import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Cpu, Layers } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { StackCoreFrame } from "./stackTracePlayer";

export interface StackVisualizerProps {
  frame: StackCoreFrame;
  engineLabel?: string;
}

export function StackVisualizer({
  frame,
  engineLabel = "Native C11 Stack Engine",
}: StackVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const isArray = frame.implMode === "array";

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {isArray ? "Array Stack Diagram" : "Linked-List Stack Diagram"}
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> TOP
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Pushed / New
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Visiting / Pop
          </span>
        </div>
      </div>

      {/* Before / After State Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Before: <strong className="text-[var(--text-primary)]">[{frame.beforeItems.join(", ")}]</strong>
        </span>
        <span className="text-[var(--text-secondary)]">
          Final State: <strong className="text-[var(--accent-cyan)]">[{frame.afterItems.join(", ")}]</strong>
        </span>
      </div>

      {/* Main Canvas Area */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-5 min-h-[240px] flex flex-col items-center justify-center">
        {isArray ? (
          <div className="flex flex-col items-center gap-3 w-full max-w-md">
            <div className="flex items-center justify-between w-full text-xs font-mono text-[var(--text-muted)]">
              <span>LIFO Vertical Slots (cap = {frame.capacity})</span>
              <span
                className={cn(
                  "font-semibold",
                  frame.topIndex >= frame.capacity - 1
                    ? "text-[var(--error)]"
                    : frame.topIndex === -1
                      ? "text-[var(--warning)]"
                      : "text-[var(--accent-cyan)]",
                )}
              >
                top = {frame.topIndex}
              </span>
            </div>

            <div className="flex flex-col-reverse gap-2 w-full">
              {Array.from({ length: frame.capacity }, (_, idx) => {
                const item = frame.items[idx] ?? null;
                const isTopSlot = idx === frame.topIndex;
                const isNew = item?.role === "new";
                const isVisiting = item?.role === "visiting" || item?.role === "popping";

                return (
                  <motion.div
                    key={idx}
                    layout={!prefersReducedMotion}
                    className={cn(
                      "flex items-center justify-between rounded-xl border-2 px-3.5 py-2 font-mono text-xs transition-colors",
                      !item
                        ? "border-dashed border-[var(--border-default)] bg-[var(--surface-panel)]/40 text-[var(--text-muted)]"
                        : isNew
                          ? "border-[var(--primary)] bg-[var(--primary-subtle)]/25 ring-2 ring-[var(--primary)]/20"
                          : isVisiting
                            ? "border-[var(--warning)] bg-[var(--warning-subtle)]/25 ring-2 ring-[var(--warning)]/20"
                            : isTopSlot
                              ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20"
                              : "border-[var(--border-strong)] bg-[var(--surface-panel)]",
                    )}
                  >
                    <span className="text-[11px] text-[var(--text-muted)] w-16">
                      stack[{idx}]
                    </span>
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {item ? item.value : "— empty —"}
                    </span>
                    <div className="w-24 flex justify-end">
                      {isTopSlot && (
                        <Badge variant="cyan" className="text-[9px] px-1.5 py-0">
                          &larr; TOP
                        </Badge>
                      )}
                      {frame.topIndex === -1 && idx === 0 && (
                        <span className="text-[10px] text-[var(--warning)]">top = -1</span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Linked-List Stack: top pointer downward from newest node to oldest -> NULL */
          <div className="flex flex-col items-center gap-2 w-full">
            {frame.items.length === 0 ? (
              <div className="flex items-center gap-2 font-mono text-xs py-6">
                <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/25 px-3 py-1.5 font-bold text-[var(--accent-cyan)]">
                  top
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" />
                <span className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 py-1.5 font-bold text-[var(--text-muted)]">
                  NULL (Empty Stack)
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5 w-full max-w-xs">
                <Badge variant="cyan" className="text-[10px] font-mono mb-1">
                  top pointer &darr;
                </Badge>
                {[...frame.items].reverse().map((node, revIdx, revArr) => {
                  const isTop = revIdx === 0;
                  const isNew = node.role === "new";
                  const isPopping = node.role === "popping" || node.role === "visiting";

                  return (
                    <div key={node.id} className="flex flex-col items-center gap-1.5 w-full">
                      <motion.div
                        layout={!prefersReducedMotion}
                        className={cn(
                          "w-full rounded-xl border-2 bg-[var(--surface-panel)] px-3.5 py-2 font-mono flex items-center justify-between shadow-xs",
                          isNew
                            ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/25"
                            : isPopping
                              ? "border-[var(--warning)] ring-2 ring-[var(--warning)]/25"
                              : isTop
                                ? "border-[var(--accent-cyan)]"
                                : "border-[var(--border-strong)]",
                        )}
                      >
                        <span className="text-[10px] text-[var(--text-muted)]">{node.address}</span>
                        <span className="text-base font-bold text-[var(--text-primary)]">{node.value}</span>
                        <span className="text-[10px] text-[var(--accent-cyan)]">
                          {revIdx < revArr.length - 1 ? "next ↓" : "NULL"}
                        </span>
                      </motion.div>
                      {revIdx < revArr.length - 1 ? (
                        <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                      ) : (
                        <span className="rounded border border-dashed border-[var(--border-strong)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-muted)]">
                          NULL
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Status / Explanation */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "rounded-xl border px-4 py-3 text-xs space-y-1.5",
          frame.isError
            ? "border-[var(--error)]/50 bg-[var(--error-subtle)]/20"
            : "border-[var(--border-default)] bg-[var(--surface-subtle)]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            {frame.stepLabel}
          </span>
          <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
            {frame.pointerSummary}
          </span>
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          {frame.explanation}
        </p>
      </div>
    </div>
  );
}
