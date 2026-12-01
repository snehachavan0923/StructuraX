import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { checkDebugging } from "../../../lib/api";
import { STACK_DEBUG_CHALLENGES } from "./stackData";
import { StackVisualizer } from "./StackVisualizer";
import type { StackCoreFrame } from "./stackTracePlayer";

export interface StackDebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

function makeDebugFrame(
  values: number[],
  implMode: "array" | "linked_list",
  capacity: number,
  isBroken: boolean,
  summary: string,
): StackCoreFrame {
  const safeCap = Math.max(capacity, values.length || 4);
  return {
    kind: "core_stack",
    stepIndex: 1,
    eventType: isBroken ? "STACK_BUG_ACTIVE" : "STACK_BUG_FIXED",
    stepLabel: isBroken ? "Faulty Stack State" : "Repaired Stack State",
    explanation: summary,
    pointerSummary: `size = ${values.length}`,
    implMode,
    capacity: implMode === "array" ? safeCap : 0,
    topIndex: values.length - 1,
    items: values.map((val, idx) => ({
      id: `dbg-${idx}`,
      value: val,
      address: `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`,
      role: isBroken ? "popping" : idx === values.length - 1 ? "top" : "normal",
    })),
    beforeItems: values,
    afterItems: values,
    isError: isBroken,
    isNativeEngine: true,
  };
}

export function StackDebugStage({ solvedBugs, onSolveBug }: StackDebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(STACK_DEBUG_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [isApplyingFix, setIsApplyingFix] = React.useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);

  const lab = STACK_DEBUG_CHALLENGES.find((c) => c.id === activeId) ?? STACK_DEBUG_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);

  const currentFrame = isRepaired
    ? makeDebugFrame(lab.fixedStack, lab.implMode, lab.capacity, false, lab.explanation)
    : makeDebugFrame(lab.brokenStack, lab.implMode, lab.capacity, true, `Symptom: ${lab.symptom}`);

  const handleApplyFix = async () => {
    setIsApplyingFix(true);
    try {
      const res = await checkDebugging(lab.id, lab.actionKey, "stacks");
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

  const handleNext = () => {
    const idx = STACK_DEBUG_CHALLENGES.findIndex((c) => c.id === lab.id);
    if (idx < STACK_DEBUG_CHALLENGES.length - 1) {
      setActiveId(STACK_DEBUG_CHALLENGES[idx + 1].id);
      setFeedbackMsg(null);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--error-subtle)] text-[var(--error)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 05: Stack Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {STACK_DEBUG_CHALLENGES.length} stack bugs repaired
            </p>
          </div>
        </div>
        <Badge variant={isRepaired ? "success" : "error"}>
          {isRepaired ? "Bug Fixed" : "Fault Active"}
        </Badge>
      </div>

      <div
        role="tablist"
        aria-label="Stack debugging challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {STACK_DEBUG_CHALLENGES.map((item, idx) => {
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
        <StackVisualizer
          frame={currentFrame}
          engineLabel={isRepaired ? "Repaired Stack Behavior" : "Faulty Stack State"}
        />
      </div>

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
            <p className="text-xs text-[var(--text-secondary)]">{lab.symptom}</p>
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
          <Button variant="outline" size="sm" onClick={handleNext}>
            Next Bug <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
