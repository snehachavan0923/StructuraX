import * as React from "react";
import { ArrowRight, CheckCircle2, ChevronDown } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { ANIMATION_SCENARIOS, type AnimationScenario } from "./memoryData";
import { MemoryVisualizer } from "./MemoryVisualizer";

export interface AnimationStageProps {
  scenario: AnimationScenario;
  stepIndex: number;
  watchedScenarios: string[];
  onSelectScenario: (scenarioId: string) => void;
}

export function AnimationStage({
  scenario,
  stepIndex,
  watchedScenarios,
  onSelectScenario,
}: AnimationStageProps) {
  const [showOptionalNote, setShowOptionalNote] = React.useState(false);
  const safeIndex = Math.min(Math.max(0, stepIndex), scenario.steps.length - 1);
  const currentStep = scenario.steps[safeIndex];

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-4">
      {/* Scenario Selector Strip */}
      <div
        role="tablist"
        aria-label="Memory allocation animation scenarios"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {ANIMATION_SCENARIOS.map((item) => {
          const isSelected = item.id === scenario.id;
          const isWatched = watchedScenarios.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setShowOptionalNote(false);
                onSelectScenario(item.id);
              }}
              className={cn(
                "flex-none flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap",
                isSelected
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{item.title}</span>
              {isWatched && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Central Memory Diagram */}
      <MemoryVisualizer
        staticVars={currentStep.staticVars}
        stackFrames={currentStep.stackFrames}
        heapBlocks={currentStep.heapBlocks}
        simulationLabel="Deterministic Step Animation"
      />

      {/* Pointer Before -> After + Simple Step Explanation Below Animation */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-3.5 text-left space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan" className="font-mono text-[10px]">
              Step {safeIndex + 1} of {scenario.steps.length}: {currentStep.title}
            </Badge>
            <code className="rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-mono text-[var(--accent-cyan)]">
              {currentStep.codeLine}
            </code>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-mono">
            <span className="text-[var(--text-muted)]">Before:</span>
            <span className="text-[var(--text-secondary)]">{currentStep.pointerBefore}</span>
            <ArrowRight className="h-3 w-3 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span className="text-[var(--text-muted)]">Now:</span>
            <span className="font-semibold text-[var(--accent-cyan)]">
              {currentStep.pointerAfter}
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
          {currentStep.description}
        </p>

        {/* Visual malloc vs calloc reminder on relevant scenarios */}
        {(scenario.id === "anim-malloc" || scenario.id === "anim-calloc") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
            <div className="rounded-lg border border-[var(--warning)]/35 bg-[var(--warning-subtle)]/15 px-3 py-1.5">
              <strong className="text-[var(--warning)]">malloc():</strong> Leaves boxes uninitialized (<code>?</code>) until you write to them.
            </div>
            <div className="rounded-lg border border-[var(--accent-cyan)]/35 bg-[var(--accent-cyan-subtle)]/15 px-3 py-1.5">
              <strong className="text-[var(--accent-cyan)]">calloc():</strong> Initializes every box to <code>0</code> right away.
            </div>
          </div>
        )}

        <div>
          <button
            type="button"
            aria-expanded={showOptionalNote}
            onClick={() => setShowOptionalNote((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ChevronDown
              className={cn(
                "h-3 w-3 transition-transform",
                showOptionalNote && "rotate-180",
              )}
              aria-hidden="true"
            />
            Why this happens (Optional note)
          </button>
          {showOptionalNote && (
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {currentStep.optionalNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
