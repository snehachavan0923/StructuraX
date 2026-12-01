import * as React from "react";
import { ArrowRight, Brain, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { checkPrediction } from "../../../lib/api";
import { POLY_PREDICTION_CHALLENGES } from "./polyData";
import { PolyVisualizer } from "./PolyVisualizer";
import { formatPolyExpression, type PolyAnimationFrame } from "./polyTracePlayer";

export interface PolyPredictStageProps {
  solvedIds: string[];
  onSolveChallenge: (challengeId: string) => void;
}

function makePredictFrame(
  poly1: { coefficient: number; exponent: number }[],
  poly2: { coefficient: number; exponent: number }[],
  opName: string,
  scenario: string,
): PolyAnimationFrame {
  const p1Nodes = poly1.map((t, idx) => ({
    id: `p1-${idx}`,
    coeff: t.coefficient,
    exp: t.exponent,
    address: `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`,
    role: idx === 0 ? ("active" as const) : ("normal" as const),
  }));
  const p2Nodes = poly2.map((t, idx) => ({
    id: `p2-${idx}`,
    coeff: t.coefficient,
    exp: t.exponent,
    address: `0x${(0x80 + idx * 16).toString(16).toUpperCase()}`,
    role: idx === 0 ? ("active" as const) : ("normal" as const),
  }));

  return {
    stepIndex: 1,
    eventType: "PREDICTION_CONTEXT",
    stepLabel: `Prediction Scenario • ${opName}`,
    explanation: scenario,
    comparisonFormula: null,
    pointerSummary: `P(x) = ${formatPolyExpression(p1Nodes)}  •  Q(x) = ${formatPolyExpression(p2Nodes)}`,
    operation: opName,
    poly1Nodes: p1Nodes,
    poly2Nodes: p2Nodes,
    resultNodes: [],
    p1Index: p1Nodes.length > 0 ? 0 : null,
    p2Index: p2Nodes.length > 0 ? 0 : null,
    resultExpression: "0",
  };
}

export function PolyPredictStage({
  solvedIds,
  onSolveChallenge,
}: PolyPredictStageProps) {
  const [activeId, setActiveId] = React.useState<string>(POLY_PREDICTION_CHALLENGES[0].id);
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});
  const [explanationMap, setExplanationMap] = React.useState<Record<string, string>>({});

  const challenge =
    POLY_PREDICTION_CHALLENGES.find((c) => c.id === activeId) ?? POLY_PREDICTION_CHALLENGES[0];
  const pickedId = selectedMap[challenge.id] ?? null;
  const isRevealed = pickedId !== null;
  const isCorrect = pickedId === challenge.correctOptionId;

  const frame = makePredictFrame(
    challenge.poly1Terms,
    challenge.poly2Terms,
    challenge.operationName,
    challenge.scenario,
  );

  const handleChoose = async (optionId: string) => {
    setSelectedMap((prev) => ({ ...prev, [challenge.id]: optionId }));
    try {
      const res = await checkPrediction(challenge.id, optionId, "polynomial_applications");
      setExplanationMap((prev) => ({ ...prev, [challenge.id]: res.explanation }));
      if (res.is_correct) {
        onSolveChallenge(challenge.id);
      }
    } catch {
      setExplanationMap((prev) => ({ ...prev, [challenge.id]: challenge.explanation }));
      if (optionId === challenge.correctOptionId) {
        onSolveChallenge(challenge.id);
      }
    }
  };

  const handleNextChallenge = () => {
    const idx = POLY_PREDICTION_CHALLENGES.findIndex((c) => c.id === challenge.id);
    if (idx < POLY_PREDICTION_CHALLENGES.length - 1) {
      setActiveId(POLY_PREDICTION_CHALLENGES[idx + 1].id);
    }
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
              Stage 04: Predict Next Polynomial Step
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedIds.length} / {POLY_PREDICTION_CHALLENGES.length} polynomial predictions solved
            </p>
          </div>
        </div>
        <Badge variant="secondary">Deterministic Check</Badge>
      </div>

      {/* Challenge Selector Tabs */}
      <div
        role="tablist"
        aria-label="Polynomial prediction challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {POLY_PREDICTION_CHALLENGES.map((item, idx) => {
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
              <span>{idx + 1}. {item.title.replace(/^\d+\.\s*/, "")}</span>
              {isSolved && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="w-full">
        <PolyVisualizer
          frame={frame}
          engineLabel={`Prediction Context • ${challenge.operationName}`}
        />
      </div>

      {/* Question Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5 text-left">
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
            {challenge.question}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {challenge.options.map((opt) => {
            const chosen = pickedId === opt.id;
            const correctOpt = opt.id === challenge.correctOptionId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleChoose(opt.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer",
                  isRevealed
                    ? correctOpt
                      ? "border-[var(--success)] bg-[var(--success-subtle)]/30 text-[var(--success)] font-medium"
                      : chosen
                        ? "border-[var(--error)] bg-[var(--error-subtle)]/30 text-[var(--error)]"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-muted)]"
                    : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span>{opt.text}</span>
                {isRevealed && correctOpt && (
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" aria-hidden="true" />
                )}
                {isRevealed && chosen && !correctOpt && (
                  <XCircle className="h-4 w-4 text-[var(--error)] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {isRevealed && (
          <div
            className={cn(
              "rounded-xl border p-4 text-xs space-y-2",
              isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/20"
                : "border-[var(--warning)]/40 bg-[var(--warning-subtle)]/20",
            )}
          >
            <div className="font-bold text-[var(--text-primary)]">
              {isCorrect ? "Correct prediction!" : "Not quite — review why:"}
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {explanationMap[challenge.id] ?? challenge.explanation}
            </p>
            <div className="pt-1">
              <Button size="sm" variant="primary" onClick={handleNextChallenge}>
                Next Scenario <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
