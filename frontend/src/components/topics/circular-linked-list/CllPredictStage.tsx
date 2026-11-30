import * as React from "react";
import { ArrowRight, Brain, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { CLL_PREDICTION_CHALLENGES } from "./cllData";
import { CllVisualizer } from "./CllVisualizer";
import type { CllAnimationFrame } from "./cllTracePlayer";

export interface CllPredictStageProps {
  solvedIds: string[];
  onSolveChallenge: (challengeId: string) => void;
}

function makePredictionFrame(
  values: number[],
  stepLabel: string,
  explanation: string,
): CllAnimationFrame {
  const nodes = values.map((v, i) => ({
    id: `node-${i}`,
    value: v,
    address: `0x${((i + 1) * 16).toString(16).toUpperCase()}`,
    nextId:
      values.length === 1
        ? "node-0"
        : i + 1 < values.length
          ? `node-${i + 1}`
          : "node-0",
    role: "normal" as const,
  }));
  const headId = nodes.length > 0 ? nodes[0].id : null;
  const tailId = nodes.length > 0 ? nodes[nodes.length - 1].id : null;

  return {
    stepIndex: 1,
    eventType: "PREDICTION_SNAPSHOT",
    stepLabel,
    explanation,
    pointerSummary:
      nodes.length > 0
        ? `head → ${nodes[0].value} | tail → ${nodes[nodes.length - 1].value}`
        : "head → NULL | tail → NULL",
    headId,
    tailId,
    nodes,
    pointers: { tail: tailId },
    highlightedEdgeFromId: null,
    isSelfLoop: values.length === 1,
    cycleClosed: values.length > 0,
  };
}

export function CllPredictStage({
  solvedIds,
  onSolveChallenge,
}: CllPredictStageProps) {
  const [activeId, setActiveId] = React.useState<string>(CLL_PREDICTION_CHALLENGES[0].id);
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});

  const challenge =
    CLL_PREDICTION_CHALLENGES.find((c) => c.id === activeId) ?? CLL_PREDICTION_CHALLENGES[0];
  const pickedId = selectedMap[challenge.id] ?? null;
  const isRevealed = pickedId !== null;
  const isCorrect = pickedId === challenge.correctOptionId;

  const currentFrame = makePredictionFrame(
    challenge.currentList,
    `Scenario: ${challenge.operationName}`,
    challenge.scenario,
  );

  const handleChoose = (optionId: string) => {
    setSelectedMap((prev) => ({ ...prev, [challenge.id]: optionId }));
    onSolveChallenge(challenge.id);
  };

  const handleNextChallenge = () => {
    const currentIdx = CLL_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
    if (currentIdx < CLL_PREDICTION_CHALLENGES.length - 1) {
      setActiveId(CLL_PREDICTION_CHALLENGES[currentIdx + 1].id);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--secondary-subtle)] text-[var(--secondary)]">
            <Brain className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 04: Predict Next Pointer Step
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedIds.length} / {CLL_PREDICTION_CHALLENGES.length} pointer predictions answered
            </p>
          </div>
        </div>
        <Badge variant="secondary">Circular Invariant Logic</Badge>
      </div>

      {/* Challenge Selector Tabs */}
      <div
        role="tablist"
        aria-label="Circular linked list prediction challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {CLL_PREDICTION_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === challenge.id;
          const isSolved = solvedIds.includes(item.id);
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
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{idx + 1}. {item.title.split(":")[0]}</span>
              {isSolved && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Visualizer Snapshot for this Scenario */}
      <div className="w-full">
        <CllVisualizer
          frame={currentFrame}
          engineLabel={`Prediction Context • ${challenge.operationName}`}
        />
      </div>

      {/* Challenge Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge variant="cyan">{challenge.operationName}</Badge>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {challenge.title}
            </h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {challenge.scenario}
          </p>
          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 text-xs font-semibold text-[var(--text-primary)]">
            ❓ {challenge.question}
          </div>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {challenge.options.map((opt) => {
            const isPicked = pickedId === opt.id;
            const isThisCorrect = opt.id === challenge.correctOptionId;

            let cardStyle = "border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]";
            if (isRevealed) {
              if (isThisCorrect) {
                cardStyle = "border-[var(--success)] bg-[var(--success-subtle)]/25 text-[var(--success)]";
              } else if (isPicked) {
                cardStyle = "border-[var(--error)] bg-[var(--error-subtle)]/25 text-[var(--error)]";
              } else {
                cardStyle = "border-[var(--border-default)] bg-[var(--surface-subtle)] opacity-50";
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChoose(opt.id)}
                className={cn(
                  "flex flex-col text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer space-y-2",
                  cardStyle,
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold">{opt.text}</span>
                  {isRevealed && isThisCorrect && (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" />
                  )}
                  {isRevealed && isPicked && !isThisCorrect && (
                    <XCircle className="h-4 w-4 text-[var(--error)] shrink-0" />
                  )}
                </div>

                {opt.codePreview && (
                  <pre className="text-[11px] font-mono rounded bg-[var(--surface-panel)] border border-[var(--border-default)] p-2 overflow-x-auto text-[var(--text-primary)]">
                    {opt.codePreview}
                  </pre>
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback Section once answered */}
        {isRevealed && (
          <div
            role="alert"
            className={cn(
              "rounded-xl border p-4 space-y-2 text-xs",
              isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/20 text-[var(--text-primary)]"
                : "border-[var(--error)]/40 bg-[var(--error-subtle)]/20 text-[var(--text-primary)]",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold flex items-center gap-1.5">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                    <span className="text-[var(--success)]">Correct! Circular invariant upheld.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-[var(--error)]" />
                    <span className="text-[var(--error)]">Not quite. Circular links must remain continuous.</span>
                  </>
                )}
              </span>
              <Button size="sm" variant="primary" onClick={handleNextChallenge} className="h-7 text-xs">
                <span>Next Challenge</span>
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {challenge.explanation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
