import { motion } from "framer-motion";
import { Cpu } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { SllAnimationFrame, SllVisualNode } from "./sllTracePlayer";

export interface SllVisualizerProps {
  frame: SllAnimationFrame;
  engineLabel?: string;
}

function getPointerTagsForNode(
  node: SllVisualNode,
  frame: SllAnimationFrame,
): { label: string; tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success" }[] {
  const tags: {
    label: string;
    tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success";
  }[] = [];

  if (frame.headId === node.id) tags.push({ label: "head", tone: "cyan" });
  if (frame.pointers.newNode === node.id) tags.push({ label: "new_node", tone: "primary" });
  if (frame.pointers.prev === node.id) tags.push({ label: "prev", tone: "secondary" });
  if (frame.pointers.curr === node.id) tags.push({ label: "curr", tone: "warning" });
  if (frame.pointers.next === node.id) tags.push({ label: "next", tone: "primary" });
  if (node.role === "found") tags.push({ label: "FOUND", tone: "success" });
  if (node.role === "detached") tags.push({ label: "unlinked", tone: "warning" });
  if (node.role === "freed") tags.push({ label: "freed()", tone: "error" });

  return tags;
}

export function SllVisualizer({
  frame,
  engineLabel = "Native C11 Engine Trace",
}: SllVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeMap = new Map(frame.nodes.map((n) => [n.id, n]));

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Linked List Diagram
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> Head / Linked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> New Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Visiting (curr)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--error)]" /> Removing / Freed
          </span>
        </div>
      </div>

      {/* Main Horizontal Linked List Canvas */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-5 sm:p-6">
        {frame.nodes.length === 0 ? (
          <div className="flex flex-wrap items-center justify-center gap-3 py-6 font-mono text-xs">
            <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 px-3 py-1.5 font-semibold text-[var(--accent-cyan)]">
              head
            </span>
            <svg width="36" height="20" viewBox="0 0 36 20" fill="none" aria-hidden="true">
              <path d="M 2 10 H 28" stroke="var(--accent-cyan)" strokeWidth="2" />
              <polygon points="26,6 34,10 26,14" fill="var(--accent-cyan)" />
            </svg>
            <span className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 py-1.5 font-bold text-[var(--text-muted)]">
              NULL (Empty List)
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-start sm:justify-center gap-2 min-w-max py-2">
            {/* External head pill when list has nodes */}
            {frame.headId === null && (
              <div className="flex items-center gap-1.5 mr-3 font-mono text-xs">
                <span className="rounded-md border border-[var(--warning)]/40 bg-[var(--warning-subtle)]/25 px-2.5 py-1 text-[var(--warning)] font-semibold">
                  head → NULL
                </span>
              </div>
            )}

            {frame.nodes.map((node, idx) => {
              const tags = getPointerTagsForNode(node, frame);
              const isVisiting = node.role === "visiting";
              const isHighlighted = frame.highlightedEdgeFromId === node.id;
              const isFreed = node.role === "freed";
              const isDetached = node.role === "detached";
              const isNew = node.role === "new";
              const isFound = node.role === "found";
              const nextVisualNode = idx + 1 < frame.nodes.length ? frame.nodes[idx + 1] : null;

              const pointsToNextVisual =
                nextVisualNode !== null && node.nextId === nextVisualNode.id;
              const nextVisualPointsBack =
                nextVisualNode !== null && nextVisualNode.nextId === node.id;
              const pointsToNull = node.nextId === null;
              const nextTargetNode = node.nextId ? nodeMap.get(node.nextId) : null;

              return (
                <div key={node.id} className="flex items-center gap-2">
                  {/* Show left NULL when first node in reverse points to NULL */}
                  {idx === 0 && frame.isReversedPreview && pointsToNull && (
                    <div className="flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                      <span className="rounded border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 font-bold">
                        NULL
                      </span>
                      <svg width="30" height="20" viewBox="0 0 30 20" fill="none" aria-hidden="true">
                        <path d="M 28 10 H 8" stroke="var(--secondary)" strokeWidth="2" />
                        <polygon points="10,6 2,10 10,14" fill="var(--secondary)" />
                      </svg>
                    </div>
                  )}

                  <motion.div
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
                    animate={{ opacity: isFreed ? 0.45 : 1, y: 0 }}
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }}
                    className="flex flex-col items-center"
                    data-testid={`sll-node-${node.id}`}
                    data-node-id={node.id}
                    data-node-value={node.value}
                    data-node-address={node.address}
                    data-next-address={
                      pointsToNull
                        ? "NULL"
                        : nextTargetNode
                          ? nextTargetNode.address
                          : "UNRESOLVED"
                    }
                  >
                    {/* Floating Pointer Badges */}
                    <div className="min-h-[26px] flex flex-wrap items-center justify-center gap-1 mb-1.5">
                      {tags.map((tag) => (
                        <Badge
                          key={`${node.id}-${tag.label}`}
                          variant={tag.tone}
                          className="text-[10px] font-mono px-1.5 py-0"
                        >
                          {tag.label} ↓
                        </Badge>
                      ))}
                    </div>

                    {/* Two-part Node Box [ Data | Next ] */}
                    <div
                      className={cn(
                        "flex items-center rounded-xl border-2 p-1 shadow-sm transition-colors",
                        isFreed
                          ? "border-dashed border-[var(--error)] bg-[var(--error-subtle)]/20"
                          : isDetached
                            ? "border-[var(--error)] bg-[var(--error-subtle)]/20"
                            : isFound
                              ? "border-[var(--success)] bg-[var(--success-subtle)]/25 ring-2 ring-[var(--success)]/35"
                              : isNew
                                ? "border-[var(--primary)] bg-[var(--primary-subtle)]/25 ring-2 ring-[var(--primary)]/35"
                                : isVisiting
                                  ? "border-[var(--warning)] bg-[var(--warning-subtle)]/20 ring-2 ring-[var(--warning)]/30"
                                  : isHighlighted
                                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20 ring-2 ring-[var(--accent-cyan)]/35"
                                    : "border-[var(--border-strong)] bg-[var(--surface-panel)]",
                      )}
                    >
                      <div className="flex h-12 min-w-[52px] px-2 flex-col items-center justify-center rounded-l-lg bg-[var(--surface-elevated)] font-mono">
                        <span className="text-[9px] uppercase text-[var(--text-muted)]">data</span>
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {node.value}
                        </span>
                      </div>
                      <div className="flex h-12 min-w-[44px] px-2 flex-col items-center justify-center border-l border-[var(--border-default)] rounded-r-lg font-mono">
                        <span className="text-[9px] uppercase text-[var(--text-muted)]">next</span>
                        <span
                          className={cn(
                            "text-[11px] font-bold",
                            pointsToNull ? "text-[var(--text-muted)]" : "text-[var(--accent-cyan)]",
                          )}
                        >
                          {pointsToNull
                            ? "NULL"
                            : nextTargetNode
                              ? nextTargetNode.address
                              : "•"}
                        </span>
                      </div>
                    </div>

                    {/* Symbolic Memory Address */}
                    <span className="mt-1.5 text-[10px] font-mono text-[var(--text-muted)]">
                      {node.address}
                    </span>
                  </motion.div>

                  {/* Connector Between Nodes */}
                  {nextVisualNode ? (
                    pointsToNextVisual ? (
                      <svg
                        width="38"
                        height="20"
                        viewBox="0 0 38 20"
                        fill="none"
                        aria-hidden="true"
                        data-testid={`sll-arrow-${node.id}-to-${nextVisualNode.id}`}
                        className="flex-shrink-0"
                      >
                        <path
                          d="M 2 10 H 30"
                          stroke={isHighlighted ? "var(--primary)" : "var(--accent-cyan)"}
                          strokeWidth={isHighlighted ? "2.8" : "2.2"}
                        />
                        <polygon
                          points="28,6 36,10 28,14"
                          fill={isHighlighted ? "var(--primary)" : "var(--accent-cyan)"}
                        />
                      </svg>
                    ) : nextVisualPointsBack ? (
                      <svg
                        width="38"
                        height="20"
                        viewBox="0 0 38 20"
                        fill="none"
                        aria-hidden="true"
                        data-testid={`sll-back-arrow-${nextVisualNode.id}-to-${node.id}`}
                        className="flex-shrink-0"
                      >
                        <path d="M 36 10 H 8" stroke="var(--secondary)" strokeWidth="2.2" />
                        <polygon points="10,6 2,10 10,14" fill="var(--secondary)" />
                      </svg>
                    ) : pointsToNull && !isFreed && !isDetached ? (
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <svg
                          width="28"
                          height="20"
                          viewBox="0 0 28 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path d="M 2 10 H 20" stroke="var(--text-muted)" strokeWidth="2" />
                          <polygon points="18,6 26,10 18,14" fill="var(--text-muted)" />
                        </svg>
                        <span
                          data-testid={`sll-null-after-${node.id}`}
                          className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 text-[11px] font-bold text-[var(--text-muted)]"
                        >
                          NULL
                        </span>
                        <span
                          aria-hidden="true"
                          className="ml-1 px-1 text-[10px] font-mono text-[var(--text-muted)]"
                        >
                          |
                        </span>
                      </div>
                    ) : nextTargetNode ? (
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-cyan)]">
                        <svg
                          width="28"
                          height="20"
                          viewBox="0 0 28 20"
                          fill="none"
                          aria-hidden="true"
                          data-testid={`sll-link-${node.id}-to-${nextTargetNode.id}`}
                        >
                          <path d="M 2 10 H 20" stroke="var(--accent-cyan)" strokeWidth="2" />
                          <polygon points="18,6 26,10 18,14" fill="var(--accent-cyan)" />
                        </svg>
                        <span className="rounded border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/25 px-1.5 py-0.5 font-semibold">
                          {nextTargetNode.address}
                        </span>
                      </div>
                    ) : (
                      <span
                        aria-hidden="true"
                        data-testid={`sll-gap-${node.id}`}
                        className="px-1.5 text-[10px] font-mono text-[var(--text-muted)] border-b border-dashed border-[var(--border-strong)]"
                      >
                        {isDetached || isFreed ? "unlinked" : "gap"}
                      </span>
                    )
                  ) : (
                    !frame.isReversedPreview && (
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        {pointsToNull && !isFreed && !isDetached ? (
                          <>
                            <svg
                              width="32"
                              height="20"
                              viewBox="0 0 32 20"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path d="M 2 10 H 24" stroke="var(--text-muted)" strokeWidth="2" />
                              <polygon points="22,6 30,10 22,14" fill="var(--text-muted)" />
                            </svg>
                            <span
                              data-testid="sll-null-terminal"
                              className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2.5 py-1 font-bold text-[var(--text-muted)]"
                            >
                              NULL
                            </span>
                          </>
                        ) : !pointsToNull && nextTargetNode && !isFreed && !isDetached ? (
                          <>
                            <svg
                              width="28"
                              height="20"
                              viewBox="0 0 28 20"
                              fill="none"
                              aria-hidden="true"
                              data-testid={`sll-link-${node.id}-to-${nextTargetNode.id}`}
                            >
                              <path d="M 2 10 H 20" stroke="var(--accent-cyan)" strokeWidth="2" />
                              <polygon points="18,6 26,10 18,14" fill="var(--accent-cyan)" />
                            </svg>
                            <span className="rounded border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/25 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-cyan)]">
                              {nextTargetNode.address}
                            </span>
                          </>
                        ) : !pointsToNull && !nextTargetNode ? (
                          <span
                            aria-hidden="true"
                            data-testid={`sll-gap-${node.id}`}
                            className="px-1.5 text-[10px] font-mono text-[var(--text-muted)] border-b border-dashed border-[var(--border-strong)]"
                          >
                            gap
                          </span>
                        ) : null}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plain-English What-Changed Banner (accessible live status) */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "rounded-xl border px-4 py-3 text-left space-y-1 transition-colors",
          frame.isError
            ? "border-[var(--error)]/50 bg-[var(--error-subtle)]/20"
            : "border-[var(--accent-cyan)]/30 bg-[var(--surface-subtle)]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              "text-xs font-bold uppercase tracking-wide",
              frame.isError ? "text-[var(--error)]" : "text-[var(--accent-cyan)]",
            )}
          >
            {frame.stepLabel}
          </span>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {frame.eventType}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
          {frame.explanation}
        </p>
      </div>

      {/* Live Pointer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-mono">
        <span className="text-[var(--text-secondary)]">{frame.pointerSummary}</span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {frame.nodes.length} node{frame.nodes.length === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}
