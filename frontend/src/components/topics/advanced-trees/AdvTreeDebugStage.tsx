import * as React from "react";
import { Bug, CheckCircle2, Wrench, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { checkDebugging } from "../../../lib/api";
import { cn } from "../../../lib/utils";
import { ADV_TREE_DEBUG_CHALLENGES } from "./advancedTreeData";

export interface AdvTreeDebugStageProps {
  solvedIds: string[];
  onSolved: (challengeId: string) => void;
}

export function AdvTreeDebugStage({ solvedIds, onSolved }: AdvTreeDebugStageProps) {
  const [selectedId, setSelectedId] = React.useState(ADV_TREE_DEBUG_CHALLENGES[0].id);
  const [selectedAction, setSelectedAction] = React.useState<string>("");
  const [feedback, setFeedback] = React.useState<{
    resolved: boolean;
    message: string;
    fixed_state: number[];
  } | null>(null);
  const [loading, setLoading] = React.useState(false);

  const challenge =
    ADV_TREE_DEBUG_CHALLENGES.find((c) => c.id === selectedId) ?? ADV_TREE_DEBUG_CHALLENGES[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setSelectedAction("");
    setFeedback(null);
  };

  const handleApplyFix = async () => {
    if (!selectedAction) return;
    setLoading(true);
    try {
      const res = await checkDebugging(challenge.id, selectedAction, "advanced-trees");
      setFeedback(res);
      if (res.resolved) {
        onSolved(challenge.id);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <Bug className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 05: Debug Balanced &amp; Prefix Tree Bugs
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Repair reversed AVL BF signs, unsorted B-Tree inserts, broken B+ leaf links, shallow Splay loops, and aggressive Trie deletion ({solvedIds.length} / {ADV_TREE_DEBUG_CHALLENGES.length} fixed).
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 w-full">
        {ADV_TREE_DEBUG_CHALLENGES.map((item, idx) => {
          const active = item.id === challenge.id;
          const solved = solvedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs cursor-pointer transition-colors",
                active
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]"
              )}
            >
              <span>Bug {idx + 1}</span>
              {solved && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />}
            </button>
          );
        })}
      </div>

      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 space-y-5 text-left shadow-sm">
        <div className="space-y-1.5">
          <Badge variant="error" className="text-[10px]">
            Faulty {challenge.structureLabel} Logic
          </Badge>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">{challenge.title}</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{challenge.bugSummary}</p>
        </div>

        <pre className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 font-mono text-xs text-[var(--text-primary)] overflow-x-auto">
          {challenge.buggyCode}
        </pre>

        <div className="space-y-2.5">
          {challenge.fixes.map((opt) => {
            const chosen = selectedAction === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedAction(opt.id);
                  setFeedback(null);
                }}
                className={cn(
                  "w-full rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition-colors cursor-pointer",
                  chosen
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/40 text-[var(--text-primary)] font-semibold"
                    : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-panel)]"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          disabled={!selectedAction || loading}
          onClick={() => void handleApplyFix()}
          className="gap-1.5"
        >
          <Wrench className="h-4 w-4" />
          {loading ? "Verifying Fix..." : "Apply Repair"}
        </Button>

        {feedback && (
          <div
            className={cn(
              "rounded-xl border p-4 text-xs sm:text-sm flex items-start gap-2.5",
              feedback.resolved
                ? "border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--success)]"
                : "border-[var(--error)]/40 bg-[var(--error)]/10 text-[var(--error)]"
            )}
          >
            {feedback.resolved ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-[var(--text-primary)]">
              <div className="font-bold">
                {feedback.resolved ? "Bug Fixed!" : "Still Failing"}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{feedback.message}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
