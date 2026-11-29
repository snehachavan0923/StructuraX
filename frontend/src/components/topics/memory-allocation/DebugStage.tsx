import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { DEBUG_CHALLENGES } from "./memoryData";

export interface DebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

export function DebugStage({ solvedBugs, onSolveBug }: DebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(DEBUG_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [selectedOptionMap, setSelectedOptionMap] = React.useState<Record<string, string>>({});

  const lab = DEBUG_CHALLENGES.find((c) => c.id === activeId) ?? DEBUG_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);
  const selectedOptionId = selectedOptionMap[lab.id] ?? null;
  const selectedOption = lab.options.find((o) => o.id === selectedOptionId) ?? null;
  const diagram = isRepaired ? lab.fixedDiagram : lab.brokenDiagram;

  const handleSelectFix = (optionId: string) => {
    setSelectedOptionMap((prev) => ({ ...prev, [lab.id]: optionId }));
    const opt = lab.options.find((o) => o.id === optionId);
    if (opt?.isCorrect) {
      setRepairedMap((prev) => ({ ...prev, [lab.id]: true }));
      onSolveBug(lab.id);
    }
  };

  const handleResetBug = () => {
    setRepairedMap((prev) => ({ ...prev, [lab.id]: false }));
    setSelectedOptionMap((prev) => {
      const next = { ...prev };
      delete next[lab.id];
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--warning-subtle)] text-[var(--warning)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Memory Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {DEBUG_CHALLENGES.length} memory bugs repaired
            </p>
          </div>
        </div>
        <Badge variant="warning">5 Realistic Bugs</Badge>
      </div>

      {/* Bug Lab Tabs */}
      <div
        role="tablist"
        aria-label="Memory debugging labs"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {DEBUG_CHALLENGES.map((item) => {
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

      {/* Lab Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 text-left">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1.5">
            <Badge variant={isRepaired ? "success" : "error"} className="text-[10px]">
              {isRepaired ? "Repaired" : `${lab.severity}: ${lab.bugType}`}
            </Badge>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{lab.title}</h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {lab.symptom}
            </p>
          </div>

          {isRepaired && (
            <Button size="sm" variant="ghost" onClick={handleResetBug}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Re-open Bug
            </Button>
          )}
        </div>

        {/* Visual Broken vs Repaired Memory State */}
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3.5",
            isRepaired
              ? "border-[var(--success)]/45 bg-[var(--success-subtle)]/20"
              : "border-[var(--error)]/45 bg-[var(--error-subtle)]/20",
          )}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span
              className={cn(
                "font-semibold flex items-center gap-1.5",
                isRepaired ? "text-[var(--success)]" : "text-[var(--error)]",
              )}
            >
              {isRepaired ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              )}
              {isRepaired ? lab.fixedDiagram.resolvedLabel : lab.brokenDiagram.hazardLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center font-mono text-xs">
            <div
              className={cn(
                "md:col-span-4 rounded-lg border bg-[var(--surface-panel)] p-3 space-y-1",
                !isRepaired && diagram.stackStatus !== "valid"
                  ? "border-[var(--error)] ring-1 ring-[var(--error)]/40"
                  : "border-[var(--border-default)]",
              )}
            >
              <div className="text-[10px] text-[var(--text-muted)]">Stack Pointer</div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">
                  {diagram.stackLabel}
                </span>
                <span
                  className={cn(
                    "font-bold",
                    diagram.stackStatus === "dangling"
                      ? "text-[var(--error)]"
                      : diagram.stackStatus === "null"
                        ? "text-[var(--text-muted)]"
                        : "text-[var(--accent-cyan)]",
                  )}
                >
                  {diagram.stackValue}
                </span>
              </div>
            </div>

            <div className="hidden md:flex md:col-span-1 items-center justify-center">
              <ArrowRight
                className={cn(
                  "h-5 w-5",
                  isRepaired ? "text-[var(--success)]" : "text-[var(--error)]",
                )}
                aria-hidden="true"
              />
            </div>

            <div
              className={cn(
                "md:col-span-6 rounded-lg border bg-[var(--surface-panel)] p-3 space-y-2",
                !isRepaired && diagram.heapStatus === "leaked"
                  ? "border-[var(--error)] ring-1 ring-[var(--error)]/40"
                  : "border-[var(--border-default)]",
              )}
            >
              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span>Heap: {diagram.heapAddr}</span>
                <span>{diagram.heapStatus.toUpperCase()}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {diagram.heapCells.map((cell, idx) => (
                  <span
                    key={`${lab.id}-cell-${idx}`}
                    className={cn(
                      "rounded border px-2.5 py-1 font-bold",
                      cell === "OOB!" || cell === "!" || cell === "×"
                        ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-primary)]",
                    )}
                  >
                    {cell}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 text-xs font-mono text-[var(--text-primary)]">
            <code>{isRepaired ? lab.fixedCode : lab.brokenCode}</code>
          </pre>
        </div>

        {/* Repair Options */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--text-primary)]">
            How do you fix this problem?
          </div>
          {lab.options.map((opt) => {
            const isPicked = selectedOptionId === opt.id;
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
            {selectedOption.explanation}
          </div>
        )}
      </div>
    </div>
  );
}
