import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { SLL_DEBUG_CHALLENGES } from "./sllData";

export interface SllDebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

export function SllDebugStage({ solvedBugs, onSolveBug }: SllDebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(SLL_DEBUG_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});

  const lab = SLL_DEBUG_CHALLENGES.find((c) => c.id === activeId) ?? SLL_DEBUG_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);
  const pickedId = selectedMap[lab.id] ?? null;
  const pickedOption = lab.options.find((o) => o.id === pickedId) ?? null;

  const nodesToShow = isRepaired ? lab.fixedNodes : lab.brokenNodes;
  const headToShow = isRepaired ? lab.fixedHead : lab.brokenHead;

  const handleSelectFix = (optionId: string) => {
    setSelectedMap((prev) => ({ ...prev, [lab.id]: optionId }));
    const opt = lab.options.find((o) => o.id === optionId);
    if (opt?.isCorrect) {
      setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
      onSolveBug(lab.id);
    }
  };

  const handleReopen = () => {
    setRepairedMap((prev) => ({ ...prev, [lab.id]: false }));
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[lab.id];
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--warning-subtle)] text-[var(--warning)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Linked List Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {SLL_DEBUG_CHALLENGES.length} pointer bugs repaired
            </p>
          </div>
        </div>
        <Badge variant="warning">7 Classic Pointer Bugs</Badge>
      </div>

      {/* Bug Lab Tabs */}
      <div
        role="tablist"
        aria-label="Singly linked list debugging challenges"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {SLL_DEBUG_CHALLENGES.map((item) => {
          const isSelected = item.id === lab.id;
          const isSolved = solvedBugs.includes(item.id);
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
                  ? "border-[var(--warning)] bg-[var(--warning-subtle)] text-[var(--warning)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
              )}
            >
              <span>{item.bugType}</span>
              {isSolved && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Bug Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 text-left">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1.5">
            <Badge variant={isRepaired ? "success" : "error"} className="text-[10px]">
              {isRepaired ? "Repaired" : lab.bugType}
            </Badge>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{lab.title}</h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {lab.symptom}
            </p>
          </div>

          {isRepaired && (
            <Button size="sm" variant="ghost" onClick={handleReopen}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Re-open Bug
            </Button>
          )}
        </div>

        {/* Visual Broken / Repaired Linked List Diagram */}
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3.5",
            isRepaired
              ? "border-[var(--success)]/45 bg-[var(--success-subtle)]/20"
              : "border-[var(--error)]/45 bg-[var(--error-subtle)]/20",
          )}
        >
          <div className="flex items-center gap-2 text-xs font-mono">
            {isRepaired ? (
              <ShieldCheck className="h-4 w-4 text-[var(--success)] flex-shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[var(--error)] flex-shrink-0" aria-hidden="true" />
            )}
            <span className={cn("font-semibold", isRepaired ? "text-[var(--success)]" : "text-[var(--error)]")}>
              {isRepaired ? lab.fixedNote : lab.brokenNote}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto py-2 font-mono text-xs">
            <span
              className={cn(
                "rounded border px-2.5 py-1 font-bold flex-shrink-0",
                !isRepaired && lab.id === "dbg-sll-wrong-head"
                  ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                  : "border-[var(--accent-cyan)]/40 bg-[var(--surface-panel)] text-[var(--accent-cyan)]",
              )}
            >
              head → {headToShow}
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--text-muted)] flex-shrink-0" aria-hidden="true" />

            {nodesToShow.map((node, idx) => {
              const faulty = "isFaulty" in node && Boolean(node.isFaulty);
              return (
                <div key={`${lab.id}-${node.label}-${idx}`} className="flex items-center gap-2 flex-shrink-0">
                  <div
                    className={cn(
                      "flex items-center rounded-lg border p-1 bg-[var(--surface-panel)]",
                      faulty
                        ? "border-[var(--error)] ring-1 ring-[var(--error)]/45"
                        : "border-[var(--border-strong)]",
                    )}
                  >
                    <span className="px-2.5 py-1 font-bold text-[var(--text-primary)]">
                      {node.label}
                    </span>
                    <span
                      className={cn(
                        "border-l border-[var(--border-default)] px-2 py-1 text-[10px] font-semibold",
                        faulty ? "text-[var(--error)]" : "text-[var(--accent-cyan)]",
                      )}
                    >
                      {node.nextLabel}
                    </span>
                  </div>
                  {idx < nodesToShow.length - 1 && (
                    <ArrowRight
                      className={cn(
                        "h-4 w-4",
                        faulty ? "text-[var(--error)]" : "text-[var(--accent-cyan)]",
                      )}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 text-xs font-mono text-[var(--text-primary)]">
            <code>{isRepaired ? lab.fixedCode : lab.brokenCode}</code>
          </pre>
        </div>

        {/* Repair Choices */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--text-primary)]">
            Choose the repair that fixes the pointer structure:
          </div>
          {lab.options.map((opt) => {
            const isPicked = pickedId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectFix(opt.id)}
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
            {pickedOption.explanation}
          </div>
        )}
      </div>
    </div>
  );
}
