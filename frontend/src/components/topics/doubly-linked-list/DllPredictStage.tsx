import * as React from "react";
import { ArrowRight, Brain, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { DLL_PREDICTION_CHALLENGES } from "./dllData";
import { DllVisualizer } from "./DllVisualizer";
import type { DllAnimationFrame, DllVisualNode } from "./dllTracePlayer";

export interface DllPredictStageProps {
  solvedIds: string[];
  onSolveChallenge: (challengeId: string) => void;
}

function makePredictionFrame(
  nodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[],
  headId: string | null,
  tailId: string | null,
  label: string,
  explanation: string,
): DllAnimationFrame {
  const visualNodes: DllVisualNode[] = nodes.map((n) => ({
    id: n.id,
    value: n.value,
    address: n.address,
    prevId: n.prevId,
    nextId: n.nextId,
    role: "normal",
  }));

  return {
    stepIndex: 1,
    eventType: "PREDICTION_SNAPSHOT",
    stepLabel: label,
    explanation,
    pointerSummary:
      visualNodes.length > 0
        ? `head → ${headId ? visualNodes.find((n) => n.id === headId)?.value ?? "NULL" : "NULL"} | tail → ${tailId ? visualNodes.find((n) => n.id === tailId)?.value ?? "NULL" : "NULL"}`
        : "head → NULL | tail → NULL",
    headId,
    tailId,
    nodes: visualNodes,
    pointers: {},
    highlightedEdge: null,
    traversalDirection: null,
  };
}

export function DllPredictStage({
  solvedIds,
  onSolveChallenge,
}: DllPredictStageProps) {
  const [activeId, setActiveId] = React.useState<string>(DLL_PREDICTION_CHALLENGES[0].id);
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});

  const challenge =
    DLL_PREDICTION_CHALLENGES.find((c) => c.id === activeId) ?? DLL_PREDICTION_CHALLENGES[0];
  const pickedId = selectedMap[challenge.id] ?? null;
  const pickedOption = challenge.options.find((o) => o.id === pickedId) ?? null;
  const isRevealed = pickedOption !== null;

  const currentFrame = isRevealed
    ? makePredictionFrame(
        challenge.afterNodes,
        challenge.afterHead,
        challenge.afterTail,
        "Resulting Doubly Linked State (Revealed)",
        pickedOption.explanation,
      )
    : makePredictionFrame(
        challenge.beforeNodes,
        challenge.beforeHead,
        challenge.beforeTail,
        "Current Doubly Linked State (Before Operation)",
        challenge.description,
      );

  const handleChoose = (optionId: string) => {
    setSelectedMap((prev) => ({ ...prev, [challenge.id]: optionId }));
    onSolveChallenge(challenge.id);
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
              Predict the Next Pointer Change
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedIds.length} / {DLL_PREDICTION_CHALLENGES.length} pointer predictions answered
            </p>
          </div>
        </div>
        <Badge variant="secondary">Bidirectional Logic</Badge>
      </div>

      {/* Challenge Selector Tabs */}
      <div
        role="tablist"
        aria-label="Doubly linked list prediction challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {DLL_PREDICTION_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === challenge.id;
          const isDone = solvedIds.includes(item.id);
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveId(item.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border",
                isSelected
                  ? "bg-[var(--surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] shadow-sm"
                  : "bg-[var(--surface-subtle)] border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-panel)]",
              )}
            >
              {isDone ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
              )}
              <span>0{idx + 1}</span>
              <span className="hidden sm:inline">{item.title.split(". ")[1]}</span>
            </button>
          );
        })}
      </div>

      {/* Challenge Description */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-3 text-left">
        <h3 className="text-sm font-bold text-[var(--text-primary)]">{challenge.title}</h3>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">{challenge.description}</p>
      </div>

      {/* Visual Memory Canvas */}
      <DllVisualizer
        frame={currentFrame}
        engineLabel={isRevealed ? "State After Pointer Updates" : "Initial State Before Operation"}
      />

      {/* Prediction Options & Feedback Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 space-y-4 shadow-sm text-left">
        <h4 className="text-sm font-bold text-[var(--text-primary)]">
          Question: {challenge.question}
        </h4>

        <div className="space-y-2.5">
          {challenge.options.map((opt) => {
            const isPicked = pickedId === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => handleChoose(opt.id)}
                className={cn(
                  "flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all cursor-pointer",
                  isPicked
                    ? opt.isCorrect
                      ? "border-[var(--success)] bg-[var(--success-subtle)]/25 text-[var(--text-primary)] ring-1 ring-[var(--success)]/40"
                      : "border-[var(--error)] bg-[var(--error-subtle)]/25 text-[var(--text-primary)] ring-1 ring-[var(--error)]/40"
                    : isRevealed && opt.isCorrect
                      ? "border-[var(--success)]/60 bg-[var(--success-subtle)]/15 text-[var(--text-primary)]"
                      : "border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-[var(--text-muted)] mt-0.5">
                    {opt.id.slice(-1).toUpperCase()}.
                  </span>
                  <span className="leading-snug">{opt.text}</span>
                </div>
                {isPicked && (
                  <div className="shrink-0 mt-0.5">
                    {opt.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[var(--error)]" />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Revealed Detailed Explanation */}
        {pickedOption && (
          <div
            className={cn(
              "rounded-xl border p-4 text-xs sm:text-sm space-y-1.5 transition-colors",
              pickedOption.isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/20 text-[var(--text-primary)]"
                : "border-[var(--error)]/40 bg-[var(--error-subtle)]/20 text-[var(--text-primary)]",
            )}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {pickedOption.isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  <span className="text-[var(--success)]">Prediction Correct!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-[var(--error)]" />
                  <span className="text-[var(--error)]">Not Quite Right</span>
                </>
              )}
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {pickedOption.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Step Navigation */}
      <div className="flex items-center justify-between w-full pt-1">
        <Button
          variant="outline"
          onClick={() => {
            const idx = DLL_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
            if (idx > 0) setActiveId(DLL_PREDICTION_CHALLENGES[idx - 1].id);
          }}
          disabled={challenge.id === DLL_PREDICTION_CHALLENGES[0].id}
        >
          Previous Prediction
        </Button>

        <Button
          onClick={() => {
            const idx = DLL_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
            if (idx < DLL_PREDICTION_CHALLENGES.length - 1) {
              setActiveId(DLL_PREDICTION_CHALLENGES[idx + 1].id);
            }
          }}
          disabled={challenge.id === DLL_PREDICTION_CHALLENGES[DLL_PREDICTION_CHALLENGES.length - 1].id}
        >
          Next Prediction <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
}
