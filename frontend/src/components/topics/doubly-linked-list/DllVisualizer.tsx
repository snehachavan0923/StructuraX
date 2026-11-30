import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Cpu } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { DllAnimationFrame, DllVisualNode } from "./dllTracePlayer";

export interface DllVisualizerProps {
  frame: DllAnimationFrame;
  engineLabel?: string;
}

function getPointerBadges(
  node: DllVisualNode,
  frame: DllAnimationFrame,
): { label: string; tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success" }[] {
  const badges: {
    label: string;
    tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success";
  }[] = [];

  if (frame.headId === node.id) badges.push({ label: "head", tone: "cyan" });
  if (frame.tailId === node.id) badges.push({ label: "tail", tone: "secondary" });
  if (frame.pointers.newNode === node.id) badges.push({ label: "new_node", tone: "primary" });
  if (frame.pointers.curr === node.id && frame.headId !== node.id && frame.tailId !== node.id) {
    badges.push({ label: "curr", tone: "warning" });
  }
  if (node.role === "found") badges.push({ label: "FOUND", tone: "success" });
  if (node.role === "detached") badges.push({ label: "unlinked", tone: "warning" });
  if (node.role === "freed") badges.push({ label: "freed()", tone: "error" });

  return badges;
}

export function DllVisualizer({
  frame,
  engineLabel = "Native C11 Engine Trace",
}: DllVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeMap = new Map(frame.nodes.map((node) => [node.id, node]));
  const headNode = frame.headId ? nodeMap.get(frame.headId) : undefined;
  const tailNode = frame.tailId ? nodeMap.get(frame.tailId) : undefined;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header & Visual Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Doubly Linked Memory Canvas
          </span>
          <Badge variant="cyan" className="font-mono text-[10px]">
            {engineLabel}
          </Badge>
          {frame.traversalDirection && (
            <Badge
              variant={frame.traversalDirection === "backward" ? "secondary" : "cyan"}
              className="font-mono text-[10px] flex items-center gap-1"
            >
              {frame.traversalDirection === "backward" ? (
                <>
                  <ArrowLeft className="h-3 w-3" /> Backward Traversal
                </>
              ) : (
                <>
                  <ArrowRight className="h-3 w-3" /> Forward Traversal
                </>
              )}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> Head (Front)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--secondary)]" /> Tail (Back)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> New Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Visiting (curr)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--error)]" /> Freed
          </span>
        </div>
      </div>

      {/* Main Horizontal Canvas */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-5 sm:p-6">
        {frame.nodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-4 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 px-3 py-1.5 font-semibold text-[var(--accent-cyan)]">
                head → NULL
              </span>
              <span className="rounded-lg border border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/30 px-3 py-1.5 font-semibold text-[var(--secondary)]">
                tail → NULL
              </span>
            </div>
            <span className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-4 py-2 font-bold text-[var(--text-muted)]">
              Empty List (size = 0)
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-start sm:justify-center gap-1.5 min-w-max py-2">
            {/* Left Boundary: NULL ← head */}
            {(!headNode || headNode.prevId === null) && (
              <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] mr-1">
                <span className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 font-bold">
                  NULL
                </span>
                <svg width="28" height="18" viewBox="0 0 28 18" fill="none" aria-hidden="true">
                  <path d="M 26 9 H 6" stroke="var(--accent-cyan)" strokeWidth="2" />
                  <polygon points="8,5 2,9 8,13" fill="var(--accent-cyan)" />
                </svg>
              </div>
            )}

            {/* Render Nodes with Bidirectional Connectors */}
            {frame.nodes.map((node, idx) => {
              const badges = getPointerBadges(node, frame);
              const isVisiting = node.role === "visiting";
              const isFreed = node.role === "freed";
              const isDetached = node.role === "detached";
              const isNew = node.role === "new";
              const isFound = node.role === "found";
              const isHead = frame.headId === node.id;
              const isTail = frame.tailId === node.id;

              const hasNext = idx < frame.nodes.length - 1;
              const nextNode = hasNext ? frame.nodes[idx + 1] : null;
              const prevTargetNode = node.prevId ? nodeMap.get(node.prevId) : null;
              const nextTargetNode = node.nextId ? nodeMap.get(node.nextId) : null;
              const pointsToNextVisual = nextNode !== null && node.nextId === nextNode.id;
              const prevFromNextVisual = nextNode !== null && nextNode.prevId === node.id;

              // Pointer highlight check
              const isNextHighlighted =
                frame.highlightedEdge?.fromId === node.id &&
                frame.highlightedEdge?.direction === "next";
              const isPrevHighlighted =
                nextNode !== null &&
                frame.highlightedEdge?.fromId === nextNode.id &&
                frame.highlightedEdge?.direction === "prev";

              return (
                <div key={node.id} className="flex items-center">
                  {/* Single 3-part Node: [ prev | data | next ] */}
                  <motion.div
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
                    animate={{ opacity: isFreed ? 0.45 : 1, scale: 1 }}
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
                    className="flex flex-col items-center"
                  >
                    {/* Floating Badges */}
                    <div className="min-h-[26px] flex flex-wrap items-center justify-center gap-1 mb-1.5">
                      {badges.map((b) => (
                        <Badge
                          key={`${node.id}-${b.label}`}
                          variant={b.tone}
                          className="text-[10px] font-mono px-1.5 py-0 shadow-sm"
                        >
                          {b.label} ↓
                        </Badge>
                      ))}
                    </div>

                    {/* Node Container: 3 Compartments [ prev | data | next ] */}
                    <div
                      className={cn(
                        "flex items-center rounded-xl border-2 p-1 shadow-sm transition-all",
                        isFreed
                          ? "border-dashed border-[var(--error)] bg-[var(--error-subtle)]/20"
                          : isDetached
                            ? "border-[var(--error)] bg-[var(--error-subtle)]/20"
                            : isFound
                              ? "border-[var(--success)] bg-[var(--success-subtle)]/30 ring-2 ring-[var(--success)]/40"
                              : isNew
                                ? "border-[var(--primary)] bg-[var(--primary-subtle)]/30 ring-2 ring-[var(--primary)]/40"
                                : isVisiting
                                  ? "border-[var(--warning)] bg-[var(--warning-subtle)]/30 ring-2 ring-[var(--warning)]/40"
                                  : isHead
                                    ? "border-[var(--accent-cyan)] bg-[var(--surface-panel)] ring-1 ring-[var(--accent-cyan)]/30"
                                    : isTail
                                      ? "border-[var(--secondary)] bg-[var(--surface-panel)] ring-1 ring-[var(--secondary)]/30"
                                      : "border-[var(--border-strong)] bg-[var(--surface-panel)]",
                      )}
                    >
                      {/* PREV compartment */}
                      <div
                        className={cn(
                          "flex h-12 w-11 flex-col items-center justify-center rounded-l-lg border-r border-[var(--border-subtle)] font-mono transition-colors",
                          node.prevId === null
                            ? "bg-[var(--surface-subtle)]/50 text-[var(--text-muted)]"
                            : "bg-[var(--secondary-subtle)]/15 text-[var(--secondary)]",
                        )}
                      >
                        <span className="text-[8px] font-semibold tracking-tighter uppercase text-[var(--text-muted)]">
                          prev
                        </span>
                        <span className="text-[9px] font-bold">
                          {node.prevId === null
                            ? "NULL"
                            : prevTargetNode
                              ? prevTargetNode.id
                              : "•"}
                        </span>
                      </div>

                      {/* DATA compartment */}
                      <div className="flex h-12 min-w-[56px] px-2.5 flex-col items-center justify-center bg-[var(--surface-elevated)] font-mono">
                        <span className="text-[8px] font-semibold tracking-tighter uppercase text-[var(--text-muted)]">
                          data
                        </span>
                        <span className="text-base font-bold text-[var(--text-primary)]">
                          {node.value}
                        </span>
                      </div>

                      {/* NEXT compartment */}
                      <div
                        className={cn(
                          "flex h-12 w-11 flex-col items-center justify-center rounded-r-lg border-l border-[var(--border-subtle)] font-mono transition-colors",
                          node.nextId === null
                            ? "bg-[var(--surface-subtle)]/50 text-[var(--text-muted)]"
                            : "bg-[var(--accent-cyan-subtle)]/15 text-[var(--accent-cyan)]",
                        )}
                      >
                        <span className="text-[8px] font-semibold tracking-tighter uppercase text-[var(--text-muted)]">
                          next
                        </span>
                        <span className="text-[9px] font-bold">
                          {node.nextId === null
                            ? "NULL"
                            : nextTargetNode
                              ? nextTargetNode.id
                              : "•"}
                        </span>
                      </div>
                    </div>

                    {/* Stable identity from the native execution trace */}
                    <div className="mt-1 font-mono text-[9px] text-[var(--text-muted)]">
                      {node.id}
                    </div>
                  </motion.div>

                  {/* Dual Bidirectional Connector Arrows between nodes */}
                  {hasNext && (
                    <div className="flex flex-col items-center justify-center px-1.5 py-2">
                      {/* Upper arrow: next (forward: left-to-right) */}
                      {pointsToNextVisual ? (
                        <div className="flex items-center gap-0.5">
                          <svg
                            width="44"
                            height="14"
                            viewBox="0 0 44 14"
                            fill="none"
                            className={cn(
                              "transition-all duration-200",
                              isNextHighlighted
                                ? "drop-shadow-[0_0_8px_var(--accent-cyan)]"
                                : "",
                            )}
                            aria-label="next pointer forward"
                          >
                            <path
                              d="M 2 7 H 36"
                              stroke="var(--accent-cyan)"
                              strokeWidth={isNextHighlighted ? "2.5" : "1.8"}
                            />
                            <polygon
                              points="34,3 42,7 34,11"
                              fill="var(--accent-cyan)"
                            />
                          </svg>
                          <span className="text-[9px] font-mono text-[var(--accent-cyan)] hidden sm:inline">
                            next
                          </span>
                        </div>
                      ) : (
                        <span className="text-[9px] font-mono text-[var(--text-muted)] border-b border-dashed border-[var(--border-strong)] px-1.5">
                          no next
                        </span>
                      )}

                      {/* Lower arrow: prev (backward: right-to-left) */}
                      {prevFromNextVisual ? (
                        <div className="flex items-center gap-0.5 mt-1">
                          <span className="text-[9px] font-mono text-[var(--secondary)] hidden sm:inline">
                            prev
                          </span>
                          <svg
                            width="44"
                            height="14"
                            viewBox="0 0 44 14"
                            fill="none"
                            className={cn(
                              "transition-all duration-200",
                              isPrevHighlighted
                                ? "drop-shadow-[0_0_8px_var(--secondary)]"
                                : "",
                            )}
                            aria-label="prev pointer backward"
                          >
                            <path
                              d="M 42 7 H 8"
                              stroke="var(--secondary)"
                              strokeWidth={isPrevHighlighted ? "2.5" : "1.8"}
                            />
                            <polygon
                              points="10,3 2,7 10,11"
                              fill="var(--secondary)"
                            />
                          </svg>
                        </div>
                      ) : (
                        <span className="text-[9px] font-mono text-[var(--text-muted)] border-b border-dashed border-[var(--border-strong)] px-1.5 mt-1">
                          no prev
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Right Boundary: tail → NULL */}
            {(!tailNode || tailNode.nextId === null) && (
              <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] ml-1">
                <svg width="28" height="18" viewBox="0 0 28 18" fill="none" aria-hidden="true">
                  <path d="M 2 9 H 22" stroke="var(--secondary)" strokeWidth="2" />
                  <polygon points="20,5 26,9 20,13" fill="var(--secondary)" />
                </svg>
                <span className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 font-bold">
                  NULL
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Beginner Explanation Banner */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "rounded-xl border p-3.5 sm:p-4 text-xs sm:text-sm shadow-sm transition-colors",
          frame.isError
            ? "border-[var(--error)]/40 bg-[var(--error-subtle)]/25 text-[var(--error)]"
            : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-primary)]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
              Step {frame.stepIndex}:
            </span>
            <span className="font-bold text-[var(--text-primary)]">{frame.stepLabel}</span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
            {frame.pointerSummary}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {frame.explanation}
        </p>
      </div>
    </div>
  );
}
