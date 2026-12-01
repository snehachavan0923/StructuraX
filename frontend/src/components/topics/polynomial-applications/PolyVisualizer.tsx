import { motion } from "framer-motion";
import { ArrowRight, Cpu } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import {
  formatPolyExpression,
  type PolyAnimationFrame,
  type PolyVisualNode,
} from "./polyTracePlayer";

export interface PolyVisualizerProps {
  frame: PolyAnimationFrame;
  engineLabel?: string;
}

function PolyNodeChain({
  label,
  pointerLabel,
  pointerTone,
  nodes,
  activeIndex,
  prefersReducedMotion,
  emptyLabel = "NULL (0)",
}: {
  label: string;
  pointerLabel: string;
  pointerTone: "cyan" | "secondary" | "success";
  nodes: PolyVisualNode[];
  activeIndex?: number | null;
  prefersReducedMotion: boolean;
  emptyLabel?: string;
}) {
  const ptrColors =
    pointerTone === "cyan"
      ? "border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 text-[var(--accent-cyan)]"
      : pointerTone === "secondary"
        ? "border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/30 text-[var(--secondary)]"
        : "border-[var(--success)]/40 bg-[var(--success-subtle)]/30 text-[var(--success)]";

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="font-semibold text-[var(--text-primary)]">{label}</span>
        <span className="text-[var(--text-muted)]">
          Expression: <strong className="text-[var(--text-primary)]">{formatPolyExpression(nodes)}</strong>
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)]/70 p-3">
        {nodes.length === 0 ? (
          <div className="flex items-center gap-2 font-mono text-xs py-1">
            <span className={cn("rounded-md border px-2 py-0.5 font-semibold", ptrColors)}>
              {pointerLabel}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="rounded border border-dashed border-[var(--border-strong)] px-2.5 py-0.5 text-[var(--text-muted)] font-semibold">
              {emptyLabel}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-max py-1">
            <span className={cn("rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold", ptrColors)}>
              {pointerLabel}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-cyan)] shrink-0" />

            {nodes.map((node, idx) => {
              const isMatched = node.role === "matched";
              const isNew = node.role === "new";
              const isActive = node.role === "active" || activeIndex === idx;

              return (
                <div key={node.id} className="flex items-center gap-2">
                  <motion.div
                    layout={!prefersReducedMotion}
                    className={cn(
                      "relative rounded-xl border-2 bg-[var(--surface-panel)] px-2.5 py-1.5 shadow-xs font-mono transition-colors",
                      isMatched
                        ? "border-[var(--success)] ring-2 ring-[var(--success)]/20"
                        : isNew
                          ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                          : isActive
                            ? "border-[var(--warning)] ring-2 ring-[var(--warning)]/20"
                            : "border-[var(--border-strong)]",
                    )}
                  >
                    {/* Pointer pill above active/matched/new node */}
                    {(isMatched || isNew || isActive) && (
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.2 text-[9px] font-bold uppercase",
                            isMatched
                              ? "bg-[var(--success)] text-white"
                              : isNew
                                ? "bg-[var(--primary)] text-white"
                                : "bg-[var(--warning)] text-black",
                          )}
                        >
                          {isMatched ? "selected" : isNew ? "new node" : pointerLabel}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex flex-col items-center px-1.5">
                        <span className="text-[9px] uppercase text-[var(--text-muted)]">coeff</span>
                        <span className="font-bold text-sm text-[var(--text-primary)]">
                          {node.coeff}
                        </span>
                      </div>
                      <div className="h-6 w-px bg-[var(--border-subtle)]" />
                      <div className="flex flex-col items-center px-1.5">
                        <span className="text-[9px] uppercase text-[var(--text-muted)]">exp</span>
                        <span className="font-bold text-sm text-[var(--accent-cyan)]">
                          {node.exp}
                        </span>
                      </div>
                      <div className="h-6 w-px bg-[var(--border-subtle)]" />
                      <div className="flex flex-col items-center px-1">
                        <span className="text-[9px] uppercase text-[var(--text-muted)]">next</span>
                        <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                          {idx < nodes.length - 1 ? "ptr" : "NULL"}
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  <ArrowRight
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      idx < nodes.length - 1
                        ? "text-[var(--accent-cyan)]"
                        : "text-[var(--warning)]",
                    )}
                  />
                  {idx === nodes.length - 1 && (
                    <span className="rounded border border-dashed border-[var(--border-strong)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                      NULL
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PolyVisualizer({
  frame,
  engineLabel = "Native C11 Engine Trace",
}: PolyVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const showPoly2 =
    frame.operation === "ADD" ||
    frame.operation === "SUBTRACT" ||
    frame.operation === "MULTIPLY" ||
    frame.poly2Nodes.length > 0;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Polynomial Linked List Diagram
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Cursor
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--success)]" /> Selected / Match
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Result Node
          </span>
        </div>
      </div>

      {/* Main Polynomial Chains Canvas */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3.5">
        <PolyNodeChain
          label="P(x) Input List"
          pointerLabel={showPoly2 ? "p1" : "curr"}
          pointerTone="cyan"
          nodes={frame.poly1Nodes}
          activeIndex={frame.p1Index}
          prefersReducedMotion={prefersReducedMotion}
        />

        {showPoly2 && (
          <PolyNodeChain
            label="Q(x) Input List"
            pointerLabel="p2"
            pointerTone="secondary"
            nodes={frame.poly2Nodes}
            activeIndex={frame.p2Index}
            prefersReducedMotion={prefersReducedMotion}
          />
        )}

        {frame.comparisonFormula && (
          <div className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/25 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--accent-cyan)]">
              Term Step
            </span>
            <span className="font-bold text-[var(--text-primary)]">
              {frame.comparisonFormula}
            </span>
          </div>
        )}

        <PolyNodeChain
          label="R(x) Output Linked List"
          pointerLabel="result"
          pointerTone="success"
          nodes={frame.resultNodes}
          prefersReducedMotion={prefersReducedMotion}
          emptyLabel={
            frame.eventType === "OPERATION_COMPLETE"
              ? "NULL (0 — empty / cancelled)"
              : "NULL (building...)"
          }
        />
      </div>

      {/* Live Step Explanation + Pointer Readout */}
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
          <span className="font-semibold text-[var(--text-primary)]">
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
