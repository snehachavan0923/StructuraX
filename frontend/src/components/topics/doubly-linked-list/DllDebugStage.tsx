import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Wrench, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { DLL_DEBUG_CHALLENGES } from "./dllData";
import { DllVisualizer } from "./DllVisualizer";
import type { DllAnimationFrame, DllVisualNode } from "./dllTracePlayer";

export interface DllDebugStageProps {
  solvedBugs: string[];
  onSolveBug: (bugId: string) => void;
}

function makeDebugFrame(
  nodes: { id: string; value: number; address: string; prevId: string | null; nextId: string | null }[],
  headId: string | null,
  tailId: string | null,
  isBroken: boolean,
  summary: string,
): DllAnimationFrame {
  const visualNodes: DllVisualNode[] = nodes.map((n) => ({
    id: n.id,
    value: n.value,
    address: n.address,
    prevId: n.prevId,
    nextId: n.nextId,
    role: isBroken && (n.prevId === "garbage" || n.prevId === "orphaned-20") ? "detached" : "normal",
  }));

  return {
    stepIndex: 1,
    eventType: isBroken ? "POINTER_BUG_DETECTED" : "POINTERS_SYNCHRONIZED",
    stepLabel: isBroken ? "Faulty Pointer Topology" : "Repaired Doubly Linked List",
    explanation: summary,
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
    isError: isBroken,
  };
}

export function DllDebugStage({ solvedBugs, onSolveBug }: DllDebugStageProps) {
  const [activeId, setActiveId] = React.useState<string>(DLL_DEBUG_CHALLENGES[0].id);
  const [repairedMap, setRepairedMap] = React.useState<Record<string, boolean>>({});
  const [selectedMap, setSelectedMap] = React.useState<Record<string, string>>({});

  const lab = DLL_DEBUG_CHALLENGES.find((c) => c.id === activeId) ?? DLL_DEBUG_CHALLENGES[0];
  const isRepaired = Boolean(repairedMap[lab.id]);
  const pickedId = selectedMap[lab.id] ?? null;
  const pickedOption = lab.options.find((o) => o.id === pickedId) ?? null;

  const currentFrame = isRepaired
    ? makeDebugFrame(
        lab.fixedNodes,
        lab.fixedHead,
        lab.fixedTail,
        false,
        "All bidirectional pointers, head, tail, and NULL boundaries are synchronized!",
      )
    : makeDebugFrame(
        lab.brokenNodes,
        lab.brokenHead,
        lab.brokenTail,
        true,
        `Symptom: ${lab.symptom}`,
      );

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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--warning-subtle)] text-[var(--warning)]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Doubly Linked List Debugging Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {solvedBugs.length} / {DLL_DEBUG_CHALLENGES.length} pointer bugs repaired
            </p>
          </div>
        </div>
        <Badge variant="warning">8 Classic Pointer Scenarios</Badge>
      </div>

      {/* Lab Tabs */}
      <div
        role="tablist"
        aria-label="Doubly linked list debugging scenarios"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {DLL_DEBUG_CHALLENGES.map((item, idx) => {
          const isSelected = item.id === lab.id;
          const isDone = solvedBugs.includes(item.id);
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
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
              )}
              <span>0{idx + 1}</span>
              <span className="hidden sm:inline">{item.title.split(". ")[1]}</span>
            </button>
          );
        })}
      </div>

      {/* Lab Details Card */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 text-left space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">{lab.title}</h3>
          <Badge variant={isRepaired ? "success" : "error"} className="text-[10px]">
            {isRepaired ? "REPAIRED" : lab.bugCategory}
          </Badge>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Observed Symptom: </strong>
          {lab.symptom}
        </p>
      </div>

      {/* Visual Memory Canvas */}
      <DllVisualizer
        frame={currentFrame}
        engineLabel={isRepaired ? "Fixed State (Pointers Intact)" : "Broken State (Faulty Memory Link)"}
      />

      {/* Buggy C Code Snippet */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 text-left space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Buggy C Code Snippet
        </span>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 overflow-x-auto">
          <pre className="font-mono text-xs text-[var(--warning)] leading-relaxed">
            {lab.codeSnippet}
          </pre>
        </div>

        {/* Repair Action Options */}
        <div className="space-y-2 pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
            Select Pointer Repair Action:
          </span>

          <div className="space-y-2">
            {lab.options.map((opt) => {
              const isSelected = pickedId === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => handleSelectFix(opt.id)}
                  disabled={isRepaired}
                  className={cn(
                    "flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all",
                    isRepaired && opt.isCorrect
                      ? "border-[var(--success)] bg-[var(--success-subtle)]/25 text-[var(--text-primary)] ring-1 ring-[var(--success)]/40"
                      : isSelected && !opt.isCorrect
                        ? "border-[var(--error)] bg-[var(--error-subtle)]/25 text-[var(--text-primary)] ring-1 ring-[var(--error)]/40"
                        : "border-[var(--border-default)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]",
                  )}
                >
                  <span className="leading-snug">{opt.text}</span>
                  {isSelected && (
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
        </div>

        {/* Result Explanation */}
        {pickedOption && (
          <div
            className={cn(
              "rounded-xl border p-4 text-xs sm:text-sm space-y-1.5 transition-colors mt-3",
              pickedOption.isCorrect
                ? "border-[var(--success)]/40 bg-[var(--success-subtle)]/20 text-[var(--text-primary)]"
                : "border-[var(--error)]/40 bg-[var(--error-subtle)]/20 text-[var(--text-primary)]",
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold">
                {pickedOption.isCorrect ? (
                  <>
                    <ShieldCheck className="h-4 w-4 text-[var(--success)]" />
                    <span className="text-[var(--success)]">Bug Resolved!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-[var(--error)]" />
                    <span className="text-[var(--error)]">Fix Failed</span>
                  </>
                )}
              </div>
              {isRepaired && (
                <Button size="sm" variant="ghost" onClick={handleReopen} className="text-xs h-6 px-2">
                  <RotateCcw className="h-3 w-3 mr-1" /> Reopen Bug
                </Button>
              )}
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {pickedOption.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between w-full pt-1">
        <Button
          variant="outline"
          onClick={() => {
            const idx = DLL_DEBUG_CHALLENGES.findIndex((c) => c.id === lab.id);
            if (idx > 0) setActiveId(DLL_DEBUG_CHALLENGES[idx - 1].id);
          }}
          disabled={lab.id === DLL_DEBUG_CHALLENGES[0].id}
        >
          Previous Bug
        </Button>

        <Button
          onClick={() => {
            const idx = DLL_DEBUG_CHALLENGES.findIndex((c) => c.id === lab.id);
            if (idx < DLL_DEBUG_CHALLENGES.length - 1) {
              setActiveId(DLL_DEBUG_CHALLENGES[idx + 1].id);
            }
          }}
          disabled={lab.id === DLL_DEBUG_CHALLENGES[DLL_DEBUG_CHALLENGES.length - 1].id}
        >
          Next Bug <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
}
