import * as React from "react";
import { Check, Code2, Play } from "lucide-react";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";
import {
  getAlgorithmForOperation,
  type AlgorithmDefinition,
} from "./algorithmDefinitions";

export interface AlgorithmPanelProps {
  topic:
    | "singly_linked_list"
    | "doubly_linked_list"
    | "circular_linked_list"
    | "polynomial_applications"
    | "stacks"
    | "queues"
    | "trees"
    | "heaps"
    | "advanced_trees"
    | "graphs"
    | "hashing";
  operation: string | number;
  presetId?: string;
  activeLineId?: string | null;
  stepNumber: number;
  totalSteps: number;
  stepExplanation?: string;
  pointerSummary?: string;
}

export function AlgorithmPanel({
  topic,
  operation,
  presetId,
  activeLineId,
  stepNumber,
  totalSteps,
  stepExplanation,
  pointerSummary,
}: AlgorithmPanelProps) {
  const algorithm: AlgorithmDefinition = React.useMemo(() => {
    return getAlgorithmForOperation(topic, operation, presetId);
  }, [topic, operation, presetId]);

  // Track executed line IDs up to current step
  const activeLineIndex = algorithm.lines.findIndex((l) => l.id === activeLineId);
  const activeLine = activeLineIndex >= 0 ? algorithm.lines[activeLineIndex] : null;
  const progressPct = totalSteps > 0 ? Math.min(100, (stepNumber / totalSteps) * 100) : 0;

  return (
    <div
      data-ui="algorithm-panel"
      data-testid="algorithm-panel"
      className="flex w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] shadow-sm"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-gradient-to-r from-[var(--surface-subtle)] to-[var(--surface-panel)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <h3 className="font-mono text-xs font-bold text-[var(--text-primary)]">
            {algorithm.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-[var(--text-muted)]">Step</span>
          <Badge variant="cyan" className="px-1.5 py-0.2 text-[10px]">
            {stepNumber} / {totalSteps}
          </Badge>
        </div>
      </div>

      {/* Step progress */}
      <div className="h-0.5 w-full bg-[var(--surface-subtle)]">
        <div
          className="h-full bg-[var(--accent-cyan)] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Code Display Area */}
      <div
        className="w-full space-y-0.5 overflow-x-auto bg-[var(--surface-panel)] p-3 font-mono text-xs select-text"
        role="region"
        aria-label="Algorithm Pseudocode"
      >
        {algorithm.lines.map((line, idx) => {
          const isActive = line.id === activeLineId;
          const isExecuted = activeLineIndex >= 0 && idx < activeLineIndex;

          return (
            <div
              key={line.id}
              data-testid={`algo-line-${line.id}`}
              className={cn(
                "group flex min-w-max items-center rounded-md px-2 py-1 transition-all duration-150",
                isActive
                  ? "border-l-2 border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/50 font-semibold text-[var(--accent-cyan)] shadow-sm"
                  : isExecuted
                    ? "text-[var(--text-secondary)] opacity-85 hover:bg-[var(--surface-subtle)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]",
              )}
            >
              {/* Line Gutter: Indicator + Line Number */}
              <div className="flex w-10 shrink-0 select-none items-center justify-end pr-3">
                {isActive ? (
                  <Play className="mr-1 h-2.5 w-2.5 animate-pulse fill-[var(--accent-cyan)] text-[var(--accent-cyan)]" />
                ) : isExecuted ? (
                  <Check className="mr-1 h-2.5 w-2.5 text-[var(--success)] opacity-75" />
                ) : (
                  <span className="mr-1 w-2.5" />
                )}
                <span className="font-mono text-[10px] text-[var(--text-muted)]">{idx + 1}</span>
              </div>

              {/* Code Text with Indentation */}
              <div
                className="flex-1 whitespace-pre font-mono text-xs"
                style={{ paddingLeft: `${(line.indent ?? 0) * 16}px` }}
              >
                {line.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* Panel Footer: Line Explanation & Pointer State */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Active Logic:
          </span>
          <p className="text-xs leading-snug text-[var(--text-primary)]">
            {stepExplanation || activeLine?.explanation || "Execution in progress..."}
          </p>
        </div>

        {pointerSummary && (
          <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] pt-1 font-mono text-[11px] text-[var(--text-secondary)]">
            <span className="shrink-0 text-[10px] font-semibold uppercase text-[var(--accent-cyan)]">
              Pointers:
            </span>
            <span className="truncate">{pointerSummary}</span>
          </div>
        )}
      </div>
    </div>
  );
}
