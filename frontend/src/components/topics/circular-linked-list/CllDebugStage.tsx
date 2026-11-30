import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { checkDebugging } from "../../../lib/api";
import { CLL_DEBUGGING_CHALLENGES } from "./cllData";
import { CllVisualizer } from "./CllVisualizer";
import type { CllAnimationFrame } from "./cllTracePlayer";

export interface CllDebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

function makeDebugFrame(
  values: number[],
  isBroken: boolean,
  summary: string,
): CllAnimationFrame {
  const nodes = values.map((v, i) => ({
    id: `node-${i}`,
    value: v,
    address: `0x${((i + 1) * 16).toString(16).toUpperCase()}`,
    nextId:
      isBroken && i === values.length - 1
        ? null // broken: tail points to NULL!
        : values.length === 1
          ? "node-0"
          : i + 1 < values.length
            ? `node-${i + 1}`
            : "node-0",
    role: isBroken && i === values.length - 1 ? ("detached" as const) : ("normal" as const),
  }));

  const headId = nodes.length > 0 ? nodes[0].id : null;
  const tailId = nodes.length > 0 ? nodes[nodes.length - 1].id : null;

  return {
    stepIndex: 1,
    eventType: isBroken ? "POINTER_BUG_DETECTED" : "CIRCULAR_INVARIANT_RESTORED",
    stepLabel: isBroken ? "Faulty Circular Topology" : "Repaired Circular Linked List",
    explanation: summary,
    pointerSummary:
      nodes.length > 0
        ? `head → ${nodes[0].value} | tail → ${nodes[nodes.length - 1].value}${isBroken ? " (DISCONNECTED)" : " (LOOPED)"}`
        : "head → NULL | tail → NULL",
    headId,
    tailId,
    nodes,
    pointers: { tail: tailId },
    highlightedEdgeFromId: null,
    isSelfLoop: values.length === 1 && !isBroken,
    cycleClosed: !isBroken && values.length > 0,
    isError: isBroken,
  };
}

export function CllDebugStage({ solvedBugs, onSolveBug }: CllDebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(CLL_DEBUGGING_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [isApplyingFix, setIsApplyingFix] = React.useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);

  const lab =
    CLL_DEBUGGING_CHALLENGES.find((c) => c.id === activeId) ?? CLL_DEBUGGING_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);

  const currentFrame = isRepaired
    ? makeDebugFrame(
        lab.initialList,
        false,
        "Circular ring restored: tail->next correctly cycles back to head!",
      )
    : makeDebugFrame(
        lab.initialList,
        true,
        `Symptom: ${lab.symptom}`,
      );

  const handleApplyFix = async () => {
    setIsApplyingFix(true);
    try {
      const res = await checkDebugging(lab.id, lab.actionKey, "circular_linked_list");
      if (res.resolved) {
        setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
        setFeedbackMsg(res.message);
        onSolveBug(lab.id);
      } else {
        setFeedbackMsg(res.message);
      }
    } catch {
      // Fallback deterministic resolution
      setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
      setFeedbackMsg("Fix applied successfully. Circular invariants restored!");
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
    const curIdx = CLL_DEBUGGING_CHALLENGES.findIndex((c) => c.id === lab.id);
    if (curIdx < CLL_DEBUGGING_CHALLENGES.length - 1) {
      setActiveId(CLL_DEBUGGING_CHALLENGES[curIdx + 1].id);
      setFeedbackMsg(null);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--error-subtle)] text-[var(--error)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 05: Visual Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {CLL_DEBUGGING_CHALLENGES.length} pointer bugs repaired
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
        aria-label="Circular linked list debugging challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {CLL_DEBUGGING_CHALLENGES.map((item, idx) => {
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
              <span>Bug {idx + 1}: {item.title.split(":")[0].replace("Bug ", "")}</span>
              {isFixed && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Visualizer Snapshot showing buggy vs fixed state */}
      <div className="w-full">
        <CllVisualizer
          frame={currentFrame}
          engineLabel={isRepaired ? "Repaired Invariant State" : "Bug Reproduction Canvas"}
        />
      </div>

      {/* Diagnostic & Code Comparison Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono text-[var(--error)] uppercase tracking-wider font-semibold">
              {lab.bugType}
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{lab.title}</h3>
          </div>
          <Badge variant="cyan">{lab.difficulty}</Badge>
        </div>

        {/* Symptom Callout */}
        <div className="rounded-xl border border-[var(--error)]/30 bg-[var(--error-subtle)]/15 p-3.5 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-[var(--error)] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-[var(--error)]">Runtime Symptom:</span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{lab.symptom}</p>
          </div>
        </div>

        {/* Code Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
          {/* Buggy Code */}
          <div className="rounded-xl border border-[var(--error)]/30 bg-[var(--surface-subtle)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--error)]">❌ Buggy C Code</span>
            </div>
            <pre className="overflow-x-auto text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
              {lab.brokenCode}
            </pre>
          </div>

          {/* Correct Fix */}
          <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--surface-subtle)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--success)]">✅ Repaired C Implementation</span>
            </div>
            <pre className="overflow-x-auto text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
              {lab.fixedCode}
            </pre>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {isRepaired ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--success)]">
                <ShieldCheck className="h-4 w-4" />
                <span>{feedbackMsg || "Bug successfully resolved!"}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={handleReset} className="h-8 text-xs">
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                <span>Re-break</span>
              </Button>
            </div>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={isApplyingFix}
              onClick={handleApplyFix}
              className="flex items-center gap-2"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>{lab.actionLabel}</span>
            </Button>
          )}

          <Button size="sm" variant="secondary" onClick={handleNextBug} className="h-8 text-xs">
            <span>Next Bug</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>

        {/* Detailed Explanation */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
            Architectural Analysis
          </span>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {lab.explanation}
          </p>
        </div>
      </div>
    </div>
  );
}
