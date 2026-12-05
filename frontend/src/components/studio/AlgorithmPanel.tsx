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

  return (
    <div
      data-ui="algorithm-panel"
      data-testid="algorithm-panel"
      className="w-full flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] shadow-sm overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <h3 className="text-xs font-bold text-[var(--text-primary)] font-mono">
            {algorithm.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-[var(--text-muted)]">Step</span>
          <Badge variant="cyan" className="text-[10px] px-1.5 py-0.2">
            {stepNumber} / {totalSteps}
          </Badge>
        </div>
      </div>

      {/* Code Display Area */}
      <div
        className="w-full overflow-x-auto p-3 font-mono text-xs bg-[var(--surface-panel)] space-y-0.5 select-text"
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
                "group flex items-center rounded-md px-2 py-1 transition-all duration-150 min-w-max",
                isActive
                  ? "bg-[var(--accent-cyan-subtle)]/40 border-l-2 border-[var(--accent-cyan)] font-semibold text-[var(--accent-cyan)] shadow-xs"
                  : isExecuted
                    ? "text-[var(--text-secondary)] opacity-85 hover:bg-[var(--surface-subtle)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]",
              )}
            >
              {/* Line Gutter: Indicator + Line Number */}
              <div className="flex items-center justify-end w-10 pr-3 shrink-0 select-none">
                {isActive ? (
                  <Play className="h-2.5 w-2.5 text-[var(--accent-cyan)] fill-[var(--accent-cyan)] mr-1 animate-pulse" />
                ) : isExecuted ? (
                  <Check className="h-2.5 w-2.5 text-[var(--success)] mr-1 opacity-75" />
                ) : (
                  <span className="w-2.5 mr-1" />
                )}
                <span className="text-[10px] text-[var(--text-muted)] font-mono">
                  {idx + 1}
                </span>
              </div>

              {/* Code Text with Indentation */}
              <div
                className="flex-1 font-mono text-xs whitespace-pre"
                style={{ paddingLeft: `${(line.indent ?? 0) * 16}px` }}
              >
                {line.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* Panel Footer: Line Explanation & Pointer State */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-2 text-xs">
        <div className="flex items-start gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono shrink-0 mt-0.5">
            Active Logic:
          </span>
          <p className="text-xs text-[var(--text-primary)] leading-snug">
            {stepExplanation || activeLine?.explanation || "Execution in progress..."}
          </p>
        </div>

        {pointerSummary && (
          <div className="flex items-center gap-2 pt-1 border-t border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)]">
            <span className="text-[10px] uppercase text-[var(--accent-cyan)] font-semibold shrink-0">
              Pointers:
            </span>
            <span className="truncate">{pointerSummary}</span>
          </div>
        )}
      </div>
    </div>
  );
}
