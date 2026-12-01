import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { checkDebugging } from "../../../lib/api";
import { POLY_DEBUG_CHALLENGES } from "./polyData";
import { PolyVisualizer } from "./PolyVisualizer";
import { formatPolyExpression, type PolyAnimationFrame } from "./polyTracePlayer";

export interface PolyDebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

function makeDebugFrame(
  poly1: { coefficient: number; exponent: number }[],
  poly2: { coefficient: number; exponent: number }[],
  resultTerms: { coefficient: number; exponent: number }[],
  isBroken: boolean,
  summary: string,
): PolyAnimationFrame {
  const p1Nodes = poly1.map((t, idx) => ({
    id: `p1-${idx}`,
    coeff: t.coefficient,
    exp: t.exponent,
    address: `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`,
    role: "normal" as const,
  }));
  const p2Nodes = poly2.map((t, idx) => ({
    id: `p2-${idx}`,
    coeff: t.coefficient,
    exp: t.exponent,
    address: `0x${(0x80 + idx * 16).toString(16).toUpperCase()}`,
    role: "normal" as const,
  }));
  const rNodes = resultTerms.map((t, idx) => ({
    id: `r-${idx}`,
    coeff: t.coefficient,
    exp: t.exponent,
    address: `0x${(0xc0 + idx * 16).toString(16).toUpperCase()}`,
    role: isBroken ? ("active" as const) : ("matched" as const),
  }));

  return {
    stepIndex: 1,
    eventType: isBroken ? "POLY_BUG_ACTIVE" : "POLY_BUG_FIXED",
    stepLabel: isBroken ? "Faulty Polynomial Result" : "Repaired Polynomial Linked List",
    explanation: summary,
    comparisonFormula: isBroken
      ? `Buggy output: ${formatPolyExpression(rNodes)}`
      : `Valid output: ${formatPolyExpression(rNodes)}`,
    pointerSummary: `Result terms: ${rNodes.length}`,
    operation: "ADD",
    poly1Nodes: p1Nodes,
    poly2Nodes: p2Nodes,
    resultNodes: rNodes,
    p1Index: null,
    p2Index: null,
    resultExpression: formatPolyExpression(rNodes),
    isError: isBroken,
  };
}

export function PolyDebugStage({ solvedBugs, onSolveBug }: PolyDebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(POLY_DEBUG_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [isApplyingFix, setIsApplyingFix] = React.useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);

  const lab = POLY_DEBUG_CHALLENGES.find((c) => c.id === activeId) ?? POLY_DEBUG_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);

  const currentFrame = isRepaired
    ? makeDebugFrame(
        lab.poly1Terms,
        lab.poly2Terms,
        lab.fixedResultTerms,
        false,
        lab.explanation,
      )
    : makeDebugFrame(
        lab.poly1Terms,
        lab.poly2Terms,
        lab.brokenResultTerms,
        true,
        `Symptom: ${lab.symptom}`,
      );

  const handleApplyFix = async () => {
    setIsApplyingFix(true);
    try {
      const res = await checkDebugging(lab.id, lab.actionKey, "polynomial_applications");
      if (res.resolved) {
        setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
        setFeedbackMsg(res.message);
        onSolveBug(lab.id);
      } else {
        setFeedbackMsg(res.message);
      }
    } catch {
      setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
      setFeedbackMsg(lab.explanation);
      onSolveBug(lab.id);
    } finally {
      setIsApplyingFix(false);
    }
  };

  const handleReset = () => {
    setRepairedMap((prev) => ({ ...prev, [lab.id]: false }));
    setFeedbackMsg(null);
  };

  const handleNextBug = () => {
    const idx = POLY_DEBUG_CHALLENGES.findIndex((c) => c.id === lab.id);
    if (idx < POLY_DEBUG_CHALLENGES.length - 1) {
      setActiveId(POLY_DEBUG_CHALLENGES[idx + 1].id);
      setFeedbackMsg(null);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--error-subtle)] text-[var(--error)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 05: Polynomial Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {POLY_DEBUG_CHALLENGES.length} polynomial bugs repaired
            </p>
          </div>
        </div>
        <Badge variant={isRepaired ? "success" : "error"}>
          {isRepaired ? "Bug Fixed" : "Fault Active"}
        </Badge>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Polynomial debugging challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {POLY_DEBUG_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === lab.id;
          const isFixed = Boolean(repairedMap[item.id]) || solvedBugs.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveId(item.id);
                setFeedbackMsg(null);
              }}
              className={cn(
                "flex-none flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap",
                isSelected
                  ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{idx + 1}. {item.title}</span>
              {isFixed && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="w-full">
        <PolyVisualizer
          frame={currentFrame}
          engineLabel={isRepaired ? "Repaired Polynomial Invariants" : "Faulty Polynomial State"}
        />
      </div>

      {/* Inspection & Fix Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-4 text-left">
        <div className="flex items-start gap-2.5">
          <AlertTriangle
            className={cn(
              "h-5 w-5 shrink-0 mt-0.5",
              isRepaired ? "text-[var(--success)]" : "text-[var(--error)]",
            )}
          />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[var(--text-primary)]">{lab.title}</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{lab.symptom}</p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2">
            {isRepaired ? "Repaired C Implementation" : "Faulty C Implementation"}
          </div>
          <pre
            className={cn(
              "font-mono text-xs leading-relaxed whitespace-pre",
              isRepaired ? "text-[var(--success)]" : "text-[var(--error)]",
            )}
          >
            {isRepaired ? lab.fixedCode : lab.brokenCode}
          </pre>
        </div>

        {feedbackMsg && (
          <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/20 px-4 py-3 text-xs text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--success)] shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {!isRepaired ? (
              <Button
                variant="primary"
                size="sm"
                disabled={isApplyingFix}
                onClick={() => void handleApplyFix()}
              >
                <Wrench className="h-3.5 w-3.5 mr-1.5" />
                {lab.actionLabel}
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Re-break Scenario
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={handleNextBug}>
            Next Bug <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
