import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { STACK_ANIMATION_PRESETS, type StackAnimationPreset } from "./stackData";
import { StackVisualizer } from "./StackVisualizer";
import { StackApplicationVisualizer } from "./StackApplicationVisualizer";
import type { StackCoreFrame } from "./stackTracePlayer";
import type { StackAppFrame } from "./stackAppsSimulation";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";

export type StackAnyFrame = StackCoreFrame | StackAppFrame;

export interface StackAnimationStageProps {
  preset: StackAnimationPreset;
  frames: StackAnyFrame[] | null;
  stepIndex: number;
  loading: boolean;
  error: string | null;
  watchedPresets: string[];
  onSelectPreset: (presetId: string) => void;
  onRetryLoad: () => void;
}

export function StackAnimationStage({
  preset,
  frames,
  stepIndex,
  loading,
  error,
  watchedPresets,
  onSelectPreset,
  onRetryLoad,
}: StackAnimationStageProps) {
  const safeFrames = frames ?? [];
  const safeIdx =
    safeFrames.length > 0 ? Math.min(Math.max(0, stepIndex), safeFrames.length - 1) : 0;
  const currentFrame = safeFrames[safeIdx] ?? null;

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      {/* Animation Scenario Tabs */}
      <div
        role="tablist"
        aria-label="Stack animation scenarios"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {STACK_ANIMATION_PRESETS.map((item) => {
          const isSelected = item.id === preset.id;
          const isWatched = watchedPresets.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectPreset(item.id)}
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

      {/* Scenario Summary Strip with Honest Native vs Simulated Disclosure */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--text-secondary)]">{preset.summary}</span>
        {preset.category === "core" ? (
          <Badge variant="cyan" className="text-[10px]">
            Native C11 Stack Trace
          </Badge>
        ) : (
          <Badge variant="secondary" className="text-[10px]">
            Deterministic Client Simulation
          </Badge>
        )}
      </div>

      {/* Visualizer + Synchronized Algorithm Panel */}
      {error ? (
        <div
          role="alert"
          className="w-full rounded-2xl border border-[var(--error)]/50 bg-[var(--error-subtle)]/20 p-6 text-center space-y-3"
        >
          <AlertCircle className="h-7 w-7 text-[var(--error)] mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Could Not Load Trace from Native C Engine
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">{error}</p>
          </div>
          <Button size="sm" variant="primary" onClick={onRetryLoad}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retry C Engine Call
          </Button>
        </div>
      ) : loading || !currentFrame ? (
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-10 text-center space-y-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent-cyan)] border-t-transparent mx-auto" />
          <p className="text-xs text-[var(--text-secondary)]">
            Generating execution trace from the native C11 Stack engine...
          </p>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="w-full lg:col-span-7">
            {currentFrame.kind === "core_stack" ? (
              <StackVisualizer
                frame={currentFrame}
                engineLabel={`Native C11 Engine • Step ${safeIdx + 1}/${safeFrames.length}`}
              />
            ) : (
              <StackApplicationVisualizer frame={currentFrame} />
            )}
          </div>
          <div className="w-full lg:col-span-5">
            <AlgorithmPanel
              topic="stacks"
              operation={preset.operation}
              presetId={preset.id}
              activeLineId={currentFrame.activeLineId}
              stepNumber={safeIdx + 1}
              totalSteps={safeFrames.length}
              stepExplanation={currentFrame.explanation}
              pointerSummary={currentFrame.pointerSummary}
            />
          </div>
        </div>
      )}
    </div>
  );
}
