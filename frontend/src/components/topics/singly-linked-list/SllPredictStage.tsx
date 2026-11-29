import * as React from "react";
import { ArrowRight, Brain, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { SLL_PREDICTION_CHALLENGES } from "./sllData";

export interface SllPredictStageProps {
  solvedIds: string[];
  onSolveChallenge: (challengeId: string) => void;
}

export function SllPredictStage({
  solvedIds,
  onSolveChallenge,
}: SllPredictStageProps) {
  const [activeId, setActiveId] = React.useState<string>(SLL_PREDICTION_CHALLENGES[0].id);
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});

  const challenge =
    SLL_PREDICTION_CHALLENGES.find((c) => c.id === activeId) ?? SLL_PREDICTION_CHALLENGES[0];
  const pickedId = selectedMap[challenge.id] ?? null;
  const pickedOption = challenge.options.find((o) => o.id === pickedId) ?? null;
  const isRevealed = pickedOption !== null;

  const nodesToShow = isRevealed ? challenge.afterNodes : challenge.beforeNodes;
  const headToShow = isRevealed ? challenge.afterHead : challenge.beforeHead;

  const handleChoose = (optionId: string) => {
    setSelectedMap((prev) => ({ ...prev, [challenge.id]: optionId }));
    onSolveChallenge(challenge.id);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--secondary-subtle)] text-[var(--secondary)]">
            <Brain className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Predict the Next Pointer Change
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedIds.length} / {SLL_PREDICTION_CHALLENGES.length} predictions answered
            </p>
          </div>
        </div>
        <Badge variant="secondary">Deterministic Validation</Badge>
      </div>

      {/* Challenge Selector Tabs */}
      <div
        role="tablist"
        aria-label="Linked list prediction challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {SLL_PREDICTION_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === challenge.id;
          const isDone = solvedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveId(item.id)}
              className={cn(
                "flex-none flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap",
                isSelected
                  ? "border-[var(--secondary)] bg-[var(--secondary-subtle)] text-[var(--secondary)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
              )}
            >
              <span className="font-mono text-[10px]">0{idx + 1}</span>
              <span>{item.title}</span>
              {isDone && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Challenge Body */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 text-left">
        <div className="space-y-2">
          <h3 className="text-base font-bold text-[var(--text-primary)]">{challenge.title}</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {challenge.prompt}
          </p>
          <code className="block rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-mono text-[var(--accent-cyan)]">
            {challenge.codeHint}
          </code>
        </div>

        {/* Before / Revealed After Linked List Diagram */}
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3 transition-colors",
            isRevealed
              ? "border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-subtle)]/10"
              : "border-[var(--border-default)] bg-[var(--surface-subtle)]",
          )}
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="uppercase font-semibold text-[var(--text-muted)]">
              {isRevealed ? "Revealed After-Operation State" : "Before-Operation State"}
            </span>
            <Badge variant={isRevealed ? "cyan" : "default"} className="text-[10px]">
              head → {headToShow}
            </Badge>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto py-1 font-mono text-xs">
            <span className="rounded border border-[var(--accent-cyan)]/40 bg-[var(--surface-panel)] px-2.5 py-1 font-bold text-[var(--accent-cyan)]">
              head
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)] flex-shrink-0" aria-hidden="true" />
            {nodesToShow.map((n, idx) => (
              <div key={`${challenge.id}-${n.label}-${idx}`} className="flex items-center gap-2 flex-shrink-0">
                <div
                  className={cn(
                    "rounded-lg border px-3 py-1.5 font-bold",
                    "highlight" in n && n.highlight
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 text-[var(--accent-cyan)]"
                      : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                  )}
                >
                  {n.label} | {n.nextLabel}
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              </div>
            ))}
            <span className="rounded border border-dashed border-[var(--warning)]/60 bg-[var(--warning-subtle)]/20 px-2.5 py-1 font-bold text-[var(--warning)]">
              NULL
            </span>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-2">
          {challenge.options.map((opt) => {
            const isPicked = pickedId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChoose(opt.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left text-xs sm:text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer",
                  isPicked
                    ? opt.isCorrect
                      ? "border-[var(--success)] bg-[var(--success-subtle)]/35 text-[var(--success)]"
                      : "border-[var(--error)] bg-[var(--error-subtle)]/35 text-[var(--error)]"
                    : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--primary)]",
                )}
              >
                <span>{opt.label}</span>
                {isPicked &&
                  (opt.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  ))}
              </button>
            );
          })}
        </div>

        {pickedOption && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed",
              pickedOption.isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/25 text-[var(--text-primary)]"
                : "border-[var(--error)]/40 bg-[var(--error-subtle)]/25 text-[var(--text-primary)]",
            )}
          >
            {pickedOption.feedback}
          </div>
        )}

        {SLL_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id) <
          SLL_PREDICTION_CHALLENGES.length - 1 && (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="subtle"
              onClick={() => {
                const idx = SLL_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
                if (idx >= 0 && idx < SLL_PREDICTION_CHALLENGES.length - 1) {
                  setActiveId(SLL_PREDICTION_CHALLENGES[idx + 1].id);
                }
              }}
            >
              Next Prediction <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
