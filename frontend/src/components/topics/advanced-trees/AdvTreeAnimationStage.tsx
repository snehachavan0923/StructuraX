import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import {
  ADV_TREE_ANIMATION_PRESETS,
  type AdvancedTreeAnimationPreset,
} from "./advancedTreeData";
import type { AdvancedTreeAnimationFrame } from "./advancedTreeTracePlayer";
import { AdvancedTreeVisualizer } from "./AdvancedTreeVisualizer";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";

export interface AdvTreeAnimationStageProps {
  preset: AdvancedTreeAnimationPreset;
  frames: AdvancedTreeAnimationFrame[] | null;
  stepIndex: number;
  loading: boolean;
  error: string | null;
  watchedPresets: string[];
  onSelectPreset: (presetId: string) => void;
  onRetryLoad: () => void;
}

export function AdvTreeAnimationStage({
  preset,
  frames,
  stepIndex,
  loading,
  error,
  watchedPresets,
  onSelectPreset,
  onRetryLoad,
}: AdvTreeAnimationStageProps) {
  const safeFrames = frames ?? [];
  const safeIdx =
    safeFrames.length > 0 ? Math.min(Math.max(0, stepIndex), safeFrames.length - 1) : 0;
  const currentFrame = safeFrames[safeIdx] ?? null;

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      <div
        role="tablist"
        aria-label="Advanced tree animation scenarios"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {ADV_TREE_ANIMATION_PRESETS.map((item) => {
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
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              )}
            >
              <span>{item.label}</span>
              {isWatched && <CheckCircle2 className="h-3 w-3 text-[var(--success)]" />}
            </button>
          );
        })}
      </div>

      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--text-primary)] font-medium">{preset.shortDesc}</span>
        <Badge variant="cyan" className="font-mono text-[10px]">
          {preset.implMode.toUpperCase()}
          {preset.order ? ` (Order ${preset.order})` : ""} • Native C11 Trace
        </Badge>
      </div>

      {loading && (
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-12 text-center text-sm text-[var(--text-secondary)]">
          Executing {preset.implMode.toUpperCase()} trace in native C11 engine...
        </div>
      )}

      {error && !loading && (
        <div className="w-full rounded-2xl border border-[var(--error)]/40 bg-[var(--error)]/10 p-6 flex flex-col items-center gap-3 text-center">
          <AlertCircle className="h-6 w-6 text-[var(--error)]" />
          <p className="text-sm text-[var(--error)] font-medium">{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetryLoad} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Retry Native Trace
          </Button>
        </div>
      )}

      {!loading && !error && currentFrame && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
          <div className="lg:col-span-7 w-full">
            <AdvancedTreeVisualizer frame={currentFrame} />
          </div>
          <div className="lg:col-span-5 w-full">
            <AlgorithmPanel
              topic="advanced_trees"
              operation={`${preset.implMode}_${preset.operation}`}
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
