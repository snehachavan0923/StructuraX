import { motion } from "framer-motion";
import { ArrowRight, Cpu, RotateCw } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { QueueAnimationFrame } from "./queueTracePlayer";

export interface QueueVisualizerProps {
  frame: QueueAnimationFrame;
  engineLabel?: string;
}

const IMPL_TITLES: Record<QueueAnimationFrame["implMode"], string> = {
  linear_array: "Simple Linear Array Queue",
  linked_list: "Linked-List Queue",
  circular: "Circular Queue (Modulo Wraparound)",
  deque: "Double-Ended Queue (Deque)",
  priority: "Priority Queue (Sorted by Priority #)",
};

export function QueueVisualizer({
  frame,
  engineLabel = "Native C11 Queue Engine",
}: QueueVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const isLinked = frame.implMode === "linked_list";
  const isCircular = frame.implMode === "circular" || frame.implMode === "deque";

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {IMPL_TITLES[frame.implMode]}
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> FRONT
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-violet)]" /> REAR
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Inserted
          </span>
          {frame.implMode === "linear_array" && (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Vacated (Unused)
            </span>
          )}
        </div>
      </div>

      {/* Before / Final State Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Before:{" "}
          <strong className="text-[var(--text-primary)]">
            [{frame.beforeItems.join(", ")}]
          </strong>
        </span>
        <span className="text-[var(--text-secondary)]">
          Final FIFO:{" "}
          <strong className="text-[var(--accent-cyan)]">
            [{frame.afterItems.join(", ")}]
          </strong>
        </span>
      </div>

      {/* Main Canvas Area */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-5 min-h-[240px] flex flex-col items-center justify-center gap-4">
        {frame.wraparound && (
          <div className="flex items-center gap-1.5 rounded-full border border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] px-3 py-1 text-[11px] font-mono font-semibold text-[var(--accent-cyan)]">
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Modulo Wraparound Active (% {frame.capacity})
          </div>
        )}

        {isLinked ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)] px-2.5 py-1 text-[11px] font-mono font-bold text-[var(--accent-cyan)]">
                front
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />

              {frame.linkedNodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-default)] px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                  NULL (Empty Linked Queue)
                </div>
              ) : (
                frame.linkedNodes.map((node, idx) => {
                  const isFront = idx === 0;
                  const isRear = idx === frame.linkedNodes.length - 1;
                  const isNew = node.role === "new";
                  const isDeq = node.role === "dequeuing";
                  const isVis = node.role === "visiting";

                  return (
                    <div key={node.id} className="flex items-center gap-2">
                      <motion.div
                        layout={!prefersReducedMotion}
                        className={cn(
                          "flex flex-col items-center rounded-xl border-2 px-3 py-2 min-w-[78px] font-mono shadow-xs",
                          isDeq
                            ? "border-[var(--error)] bg-[var(--error)]/10 text-[var(--error)]"
                            : isNew
                              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                              : isVis
                                ? "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]"
                                : isFront
                                  ? "border-[var(--accent-cyan)] bg-[var(--surface-panel)] text-[var(--accent-cyan)]"
                                  : isRear
                                    ? "border-[var(--accent-violet)] bg-[var(--surface-panel)] text-[var(--accent-violet)]"
                                    : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
                        )}
                      >
                        <div className="flex items-center gap-1 mb-0.5 text-[9px] font-bold">
                          {isFront && <span className="text-[var(--accent-cyan)]">FRONT</span>}
                          {isFront && isRear && <span>•</span>}
                          {isRear && <span className="text-[var(--accent-violet)]">REAR</span>}
                        </div>
                        <span className="text-base font-bold">{node.value}</span>
                        <span className="text-[9px] text-[var(--text-muted)]">{node.address}</span>
                      </motion.div>
                      <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                    </div>
                  );
                })
              )}

              {frame.linkedNodes.length > 0 && (
                <div className="rounded-lg border border-dashed border-[var(--border-default)] px-2.5 py-1 font-mono text-xs text-[var(--text-muted)]">
                  NULL
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="flex flex-wrap items-center justify-between w-full max-w-2xl text-xs font-mono text-[var(--text-muted)]">
              <span>
                {isCircular
                  ? `Circular Buffer [0..${frame.capacity - 1}]`
                  : frame.implMode === "priority"
                    ? `Priority Rank Array (Lower # = Higher Priority)`
                    : `Linear Array Slots [0..${frame.capacity - 1}]`}
              </span>
              <span className="text-[var(--accent-cyan)] font-semibold">
                front = {frame.frontIndex} | rear = {frame.rearIndex}
              </span>
            </div>

            {/* Indexed Physical Slot Strip */}
            <div className="flex flex-wrap items-end justify-center gap-2.5 w-full">
              {frame.slots.map((slot) => {
                const isNew = slot.role === "new";
                const isDeq = slot.role === "dequeuing";
                const isVis = slot.role === "visiting";
                const isCmp = slot.role === "comparing";
                const isVacated = slot.role === "vacated";
                const isEmpty = slot.value === null;

                return (
                  <motion.div
                    key={slot.index}
                    layout={!prefersReducedMotion}
                    className="flex flex-col items-center gap-1.5"
                  >
                    {/* FRONT / REAR pointer tags above */}
                    <div className="h-5 flex items-center gap-1 text-[10px] font-mono font-bold">
                      {slot.isFront && (
                        <Badge variant="cyan" className="text-[9px] px-1.5 py-0">
                          FRONT
                        </Badge>
                      )}
                      {slot.isRear && (
                        <Badge variant="primary" className="text-[9px] px-1.5 py-0">
                          REAR
                        </Badge>
                      )}
                    </div>

                    <div
                      data-testid={`queue-slot-${slot.index}`}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-xl border-2 w-16 h-16 font-mono transition-colors relative",
                        isDeq
                          ? "border-[var(--error)] bg-[var(--error)]/10 text-[var(--error)]"
                          : isNew
                            ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)] shadow-sm"
                            : isCmp
                              ? "border-[var(--accent-violet)] bg-[var(--accent-violet-subtle)] text-[var(--accent-violet)]"
                              : isVis
                                ? "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]"
                                : isVacated
                                  ? "border-dashed border-[var(--warning)]/60 bg-[var(--warning)]/5 text-[var(--warning)]"
                                  : isEmpty
                                    ? "border-dashed border-[var(--border-default)] bg-[var(--surface-base)] text-[var(--text-muted)] opacity-65"
                                    : slot.isFront
                                      ? "border-[var(--accent-cyan)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
                                      : slot.isRear
                                        ? "border-[var(--accent-violet)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
                                        : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]"
                      )}
                    >
                      {isEmpty ? (
                        <span className="text-[10px]">
                          {isVacated ? "VACATED" : "empty"}
                        </span>
                      ) : (
                        <>
                          <span className="text-base font-bold">{slot.value}</span>
                          {slot.priority !== undefined && (
                            <span className="text-[10px] font-bold text-[var(--accent-violet)]">
                              P{slot.priority}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      [{slot.index}]
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {isCircular && (
              <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                <RotateCw className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                <span>
                  Wraparound bridge: index {frame.capacity - 1} connects back to index 0
                </span>
              </div>
            )}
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

        {frame.resultValue !== undefined && frame.resultValue !== null && (
          <Badge variant="primary" className="font-mono text-xs px-2.5 py-1">
            Result: {frame.resultValue}
          </Badge>
        )}
      </div>
    </div>
  );
}
