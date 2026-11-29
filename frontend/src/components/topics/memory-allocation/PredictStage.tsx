import * as React from "react";
import { ArrowRight, Brain, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { PREDICTION_CHALLENGES } from "./memoryData";

export interface PredictStageProps {
  solvedPredictions: string[];
  onSolvePrediction: (challengeId: string) => void;
}

export function PredictStage({
  solvedPredictions,
  onSolvePrediction,
}: PredictStageProps) {
  const [activeId, setActiveId] = React.useState<string>(PREDICTION_CHALLENGES[0].id);
  const [selectedByChallenge, setSelectedByChallenge] = React.useState<Record<string, string>>({});

  const challenge =
    PREDICTION_CHALLENGES.find((c) => c.id === activeId) ?? PREDICTION_CHALLENGES[0];
  const selectedOptionId = selectedByChallenge[challenge.id] ?? null;
  const selectedOption = challenge.options.find((o) => o.id === selectedOptionId) ?? null;
  const isRevealed = selectedOption !== null;
  const displayState = isRevealed ? challenge.postState : challenge.preState;

  const handleChoose = (optionId: string) => {
    setSelectedByChallenge((prev) => ({ ...prev, [challenge.id]: optionId }));
    onSolvePrediction(challenge.id);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--secondary-subtle)] text-[var(--secondary)]">
            <Brain className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Predict What Happens Next
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedPredictions.length} / {PREDICTION_CHALLENGES.length} predictions answered
            </p>
          </div>
        </div>
        <Badge variant="secondary">Deterministic Check</Badge>
      </div>

      {/* Challenge Selector Strip */}
      <div
        role="tablist"
        aria-label="Prediction challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {PREDICTION_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === challenge.id;
          const isSolved = solvedPredictions.includes(item.id);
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
              {isSolved && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Challenge Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 text-left">
        <div className="space-y-2">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {challenge.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {challenge.prompt}
          </p>
          <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs font-mono text-[var(--accent-cyan)]">
            <code>{challenge.codeContext}</code>
          </pre>
        </div>

        {/* Visual Memory Diagram (Initial -> Revealed Changed State) */}
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3 transition-colors",
            isRevealed
              ? "border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-subtle)]/10"
              : "border-[var(--border-default)] bg-[var(--surface-subtle)]",
          )}
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold text-[var(--text-muted)] uppercase">
              {isRevealed ? "Changed Memory Diagram" : "Initial Memory State"}
            </span>
            <Badge variant={isRevealed ? "cyan" : "default"} className="text-[10px]">
              {displayState.heapStatusLabel}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center font-mono text-xs">
            <div className="md:col-span-4 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3 space-y-1">
              <div className="text-[10px] text-[var(--text-muted)]">Stack ({displayState.stackAddr})</div>
              <div className="font-semibold text-[var(--primary)]">
                {displayState.stackVar} → {displayState.stackValue}
              </div>
            </div>

            <div className="hidden md:flex md:col-span-1 items-center justify-center text-[var(--accent-cyan)]">
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="md:col-span-6 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3 space-y-2">
              <div className="text-[10px] text-[var(--text-muted)]">Heap ({displayState.heapAddr})</div>
              <div className="flex flex-wrap gap-2">
                {displayState.heapCells.map((cell, idx) => (
                  <span
                    key={`${challenge.id}-${idx}`}
                    className={cn(
                      "rounded-md border px-2.5 py-1 font-bold",
                      cell === "?"
                        ? "border-[var(--warning)]/60 bg-[var(--warning-subtle)]/25 text-[var(--warning)]"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-primary)]",
                    )}
                  >
                    {cell}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Prediction Options */}
        <div className="space-y-2">
          {challenge.options.map((opt) => {
            const isPicked = selectedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChoose(opt.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left text-xs sm:text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer",
                  isPicked
                    ? opt.isCorrect
                      ? "border-[var(--success)] bg-[var(--success-subtle)]/40 text-[var(--success)]"
                      : "border-[var(--error)] bg-[var(--error-subtle)]/40 text-[var(--error)]"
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

        {/* Deterministic Feedback */}
        {selectedOption && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed",
              selectedOption.isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/25 text-[var(--text-primary)]"
                : "border-[var(--error)]/40 bg-[var(--error-subtle)]/25 text-[var(--text-primary)]",
            )}
          >
            {selectedOption.feedback}
          </div>
        )}

        {PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id) <
          PREDICTION_CHALLENGES.length - 1 && (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="subtle"
              onClick={() => {
                const idx = PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
                if (idx >= 0 && idx < PREDICTION_CHALLENGES.length - 1) {
                  setActiveId(PREDICTION_CHALLENGES[idx + 1].id);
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
