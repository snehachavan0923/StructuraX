import * as React from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { checkPrediction } from "../../../lib/api";
import { cn } from "../../../lib/utils";
import { QUEUE_PREDICT_SCENARIOS } from "./queueData";

export interface QueuePredictStageProps {
  solvedIds: string[];
  onSolved: (scenarioId: string) => void;
}

export function QueuePredictStage({ solvedIds, onSolved }: QueuePredictStageProps) {
  const [selectedScenarioId, setSelectedScenarioId] = React.useState(QUEUE_PREDICT_SCENARIOS[0].id);
  const [selectedOption, setSelectedOption] = React.useState<string>("");
  const [result, setResult] = React.useState<{
    is_correct: boolean;
    explanation: string;
    expected_event_type: string;
  } | null>(null);
  const [loading, setLoading] = React.useState(false);

  const scenario =
    QUEUE_PREDICT_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? QUEUE_PREDICT_SCENARIOS[0];

  const handleSelectScenario = (id: string) => {
    setSelectedScenarioId(id);
    setSelectedOption("");
    setResult(null);
  };

  const handleCheck = async () => {
    if (!selectedOption) return;
    setLoading(true);
    try {
      const res = await checkPrediction(scenario.id, selectedOption, "queues");
      setResult(res);
      if (res.is_correct) {
        onSolved(scenario.id);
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
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 04: Predict Next Queue State
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Test your intuition on FIFO, false overflow, circular wraparound, linked pointers, and priority rank ({solvedIds.length} / {QUEUE_PREDICT_SCENARIOS.length} solved).
            </p>
          </div>
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="flex flex-wrap gap-2 w-full">
        {QUEUE_PREDICT_SCENARIOS.map((sc, i) => {
          const active = sc.id === scenario.id;
          const solved = solvedIds.includes(sc.id);
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs cursor-pointer transition-colors",
                active
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]"
              )}
            >
              <span>Scenario {i + 1}</span>
              {solved && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />}
            </button>
          );
        })}
      </div>

      {/* Active Scenario Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 space-y-5 text-left shadow-sm">
        <div className="space-y-1.5">
          <Badge variant="primary" className="text-[10px]">
            {scenario.queueType}
          </Badge>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">{scenario.title}</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{scenario.prompt}</p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 font-mono text-xs text-[var(--accent-cyan)]">
          {scenario.stateSummary}
        </div>

        <div className="space-y-2.5">
          {scenario.options.map((opt) => {
            const chosen = selectedOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedOption(opt.id);
                  setResult(null);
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

        <div className="flex items-center gap-3">
          <Button
            type="button"
            disabled={!selectedOption || loading}
            onClick={() => void handleCheck()}
          >
            {loading ? "Checking..." : "Check Prediction"}
          </Button>
        </div>

        {result && (
          <div
            className={cn(
              "rounded-xl border p-4 text-xs sm:text-sm flex items-start gap-2.5",
              result.is_correct
                ? "border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--success)]"
                : "border-[var(--error)]/40 bg-[var(--error)]/10 text-[var(--error)]"
            )}
          >
            {result.is_correct ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-[var(--text-primary)]">
              <div className="font-bold">
                {result.is_correct ? "Correct Prediction!" : "Not quite — inspect why:"}
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {result.explanation}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
