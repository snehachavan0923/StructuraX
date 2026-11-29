import { CheckCircle2 } from "lucide-react";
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
  const safeIndex = Math.min(Math.max(0, stepIndex), scenario.steps.length - 1);
  const currentStep = scenario.steps[safeIndex];

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-4">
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
              onClick={() => onSelectScenario(item.id)}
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

      {/* Step Narrative Banner */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-3 text-center space-y-1.5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="cyan" className="font-mono text-[10px]">
            Step {safeIndex + 1} of {scenario.steps.length}: {currentStep.title}
          </Badge>
          <Badge variant="default" className="font-mono text-[10px]">
            {scenario.badge}
          </Badge>
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-primary)] max-w-2xl mx-auto">
          {currentStep.description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <code className="rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-mono text-[var(--accent-cyan)]">
            {currentStep.codeLine}
          </code>
          <span className="text-[11px] text-[var(--text-muted)]">
            {currentStep.technicalNote}
          </span>
        </div>
      </div>

      {/* Central Stack + Heap Memory Visualizer */}
      <MemoryVisualizer
        staticVars={currentStep.staticVars}
        stackFrames={currentStep.stackFrames}
        heapBlocks={currentStep.heapBlocks}
        simulationLabel="Deterministic Step Animation"
      />
    </div>
  );
}
