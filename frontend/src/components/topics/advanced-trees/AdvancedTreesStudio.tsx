import * as React from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { Button } from "../../ui/button";
import {
  LEARNING_STAGES,
  TopicWorkspaceLayout,
  type LearningStageId,
} from "../../studio/TopicWorkspaceLayout";
import { runExecution } from "../../../lib/api";
import { useProgressStore } from "../../../stores/progress-store";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { ADV_TREE_ANIMATION_PRESETS } from "./advancedTreeData";
import {
  buildAdvancedTreeTraceFrames,
  type AdvancedTreeAnimationFrame,
} from "./advancedTreeTracePlayer";
import { AdvTreeConceptStage } from "./AdvTreeConceptStage";
import { AdvTreeAnimationStage } from "./AdvTreeAnimationStage";
import { AdvTreeTryItStage } from "./AdvTreeTryItStage";
import { TreeTryItWrapper } from "../tree-builder/TreeTryItWrapper";
import { ADVANCED_TREE_IMPLS } from "../tree-builder/treeBuilderCore";
import { AdvTreePredictStage } from "./AdvTreePredictStage";
import { AdvTreeDebugStage } from "./AdvTreeDebugStage";
import { AdvTreeQuizStage } from "./AdvTreeQuizStage";
import { AdvTreeTutorStage } from "./AdvTreeTutorStage";
import { AdvTreeProgressStage } from "./AdvTreeProgressStage";

export interface AdvancedTreesStudioProps {
  topicId: string;
  topicTitle: string;
  categoryTitle: string;
  topicPath: string;
}

export function AdvancedTreesStudio({
  topicId,
  topicTitle,
  categoryTitle,
  topicPath,
}: AdvancedTreesStudioProps) {
  const [currentStage, setCurrentStage] = React.useState<LearningStageId>("concept");
  const prefersReducedMotion = useReducedMotion();

  const {
    completedStages,
    topicDetails,
    recordVisit,
    recordStageComplete,
    recordTopicActivity,
    recordTopicQuizScore,
    resetTopicProgress,
  } = useProgressStore();

  const details = topicDetails?.[topicId];
  const currentCompleted = completedStages[topicId] || [];

  React.useEffect(() => {
    recordVisit(topicId, topicTitle, topicPath);
  }, [topicId, topicTitle, topicPath, recordVisit]);

  React.useEffect(() => {
    recordTopicActivity(topicId, "stagesVisited", currentStage);
  }, [currentStage, topicId, recordTopicActivity]);

  // Stage 02: Native C11 Advanced Trees Animation State
  const [presetId, setPresetId] = React.useState<string>(ADV_TREE_ANIMATION_PRESETS[0].id);
  const [traceCache, setTraceCache] = React.useState<
    Record<string, AdvancedTreeAnimationFrame[]>
  >({});
  const [animStep, setAnimStep] = React.useState<number>(0);
  const [isAnimPlaying, setIsAnimPlaying] = React.useState<boolean>(false);
  const [animLoading, setAnimLoading] = React.useState<boolean>(false);
  const [animError, setAnimError] = React.useState<string | null>(null);

  const activePreset =
    ADV_TREE_ANIMATION_PRESETS.find((p) => p.id === presetId) ?? ADV_TREE_ANIMATION_PRESETS[0];
  const activeFrames = traceCache[activePreset.id] ?? null;

  const loadPresetTrace = React.useCallback(async (presetToLoad: typeof activePreset) => {
    setAnimLoading(true);
    setAnimError(null);
    try {
      const trace = await runExecution({
        topic: "advanced-trees",
        impl_mode: presetToLoad.implMode,
        order: presetToLoad.order ?? 3,
        operation: presetToLoad.operation,
        current_list: presetToLoad.initialValues,
        initial_words: presetToLoad.initialWords ?? "",
        value: presetToLoad.value ?? 0,
        position: presetToLoad.position ?? 0,
        word: presetToLoad.word ?? "",
      });
      const built = buildAdvancedTreeTraceFrames(trace);
      setTraceCache((prev) => ({ ...prev, [presetToLoad.id]: built }));
      setAnimStep(0);
    } catch (err) {
      setAnimError(
        err instanceof Error
          ? err.message
          : "Unable to load Advanced Tree animation trace from native C11 backend."
      );
    } finally {
      setAnimLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (currentStage === "animation" && !activeFrames && !animLoading && !animError) {
      void loadPresetTrace(activePreset);
    }
  }, [currentStage, activePreset, activeFrames, animLoading, animError, loadPresetTrace]);

  React.useEffect(() => {
    if (currentStage !== "animation" || !isAnimPlaying || !activeFrames) return;
    if (animStep >= activeFrames.length - 1) {
      setIsAnimPlaying(false);
      return;
    }
    const baseMs = prefersReducedMotion ? 200 : 850;
    const timer = window.setTimeout(
      () => setAnimStep((s) => Math.min(s + 1, activeFrames.length - 1)),
      baseMs / animSpeed
    );
    return () => window.clearTimeout(timer);
  }, [currentStage, isAnimPlaying, animStep, activeFrames, prefersReducedMotion]);

  const [animSpeed, setAnimSpeed] = React.useState<number>(1);

  React.useEffect(() => {
    if (
      currentStage === "animation" &&
      activeFrames &&
      activeFrames.length > 0 &&
      animStep >= activeFrames.length - 1
    ) {
      recordTopicActivity(topicId, "animationsWatched", activePreset.id);
      recordStageComplete(topicId, topicTitle, "animation", "02 Watch Animation");
    }
  }, [
    currentStage,
    activeFrames,
    animStep,
    activePreset.id,
    topicId,
    topicTitle,
    recordTopicActivity,
    recordStageComplete,
  ]);

  const handleNextStage = () => {
    const idx = LEARNING_STAGES.findIndex((s) => s.id === currentStage);
    if (idx < LEARNING_STAGES.length - 1) {
      setIsAnimPlaying(false);
      setCurrentStage(LEARNING_STAGES[idx + 1].id);
    }
  };

  const handlePrevStage = () => {
    const idx = LEARNING_STAGES.findIndex((s) => s.id === currentStage);
    if (idx > 0) {
      setIsAnimPlaying(false);
      setCurrentStage(LEARNING_STAGES[idx - 1].id);
    }
  };

  const animTotalSteps = activeFrames?.length ?? 1;

  const timelineControls =
    currentStage === "animation" ? (
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep(0);
            }}
            disabled={!activeFrames || animStep === 0}
            aria-label="Reset animation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep((s) => Math.max(0, s - 1));
            }}
            disabled={!activeFrames || animStep === 0}
            aria-label="Previous step"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsAnimPlaying((p) => !p)}
            disabled={!activeFrames || activeFrames.length <= 1}
            className="gap-1.5"
          >
            {isAnimPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Play
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep((s) => Math.min(animTotalSteps - 1, s + 1));
            }}
            disabled={!activeFrames || animStep >= animTotalSteps - 1}
            aria-label="Next step"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[var(--text-muted)]">
            Step {animStep + 1} / {animTotalSteps}
          </span>
          <input
            type="range"
            aria-label="Animation timeline"
            min={0}
            max={Math.max(0, animTotalSteps - 1)}
            value={animStep}
            disabled={!activeFrames || animTotalSteps <= 1}
            onChange={(event) => {
              setIsAnimPlaying(false);
              setAnimStep(Number(event.target.value));
            }}
            className="w-32 accent-[var(--accent-cyan)]"
          />
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-0.5">
            {[0.5, 1, 2].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setAnimSpeed(spd)}
                className={cn(
                  "rounded-md px-2 py-0.5 font-mono text-[11px] cursor-pointer transition-colors",
                  animSpeed === spd
                    ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>
    ) : null;

  const renderActiveCanvas = () => {
    switch (currentStage) {
      case "concept":
        return (
          <AdvTreeConceptStage
            studiedIds={details?.conceptsStudied ?? []}
            onMarkStudied={(lessonId) => {
              recordTopicActivity(topicId, "conceptsStudied", lessonId);
              recordStageComplete(topicId, topicTitle, "concept", "01 Learn Concept");
            }}
            onCompleteStage={() => {
              recordStageComplete(topicId, topicTitle, "concept", "01 Learn Concept");
              setCurrentStage("animation");
            }}
          />
        );
      case "animation":
        return (
          <AdvTreeAnimationStage
            preset={activePreset}
            frames={activeFrames}
            stepIndex={animStep}
            loading={animLoading}
            error={animError}
            watchedPresets={details?.animationsWatched ?? []}
            onSelectPreset={(id) => {
              setIsAnimPlaying(false);
              setAnimError(null);
              setPresetId(id);
              setAnimStep(0);
            }}
            onRetryLoad={() => void loadPresetTrace(activePreset)}
          />
        );
      case "try_it":
        return (
          <TreeTryItWrapper
            defaultImpl="avl"
            allowedImpls={ADVANCED_TREE_IMPLS}
            onOperationExecuted={(opName) => {
              recordTopicActivity(topicId, "tryItOperations", opName);
              recordStageComplete(topicId, topicTitle, "try_it", "03 Try It Yourself");
            }}
          >
            <AdvTreeTryItStage
              executedOps={details?.tryItOperations ?? []}
              onOperationExecuted={(opName) => {
                recordTopicActivity(topicId, "tryItOperations", opName);
                recordStageComplete(topicId, topicTitle, "try_it", "03 Try It Yourself");
              }}
            />
          </TreeTryItWrapper>
        );
      case "predict":
        return (
          <AdvTreePredictStage
            solvedIds={details?.predictionsSolved ?? []}
            onSolved={(scenarioId) => {
              recordTopicActivity(topicId, "predictionsSolved", scenarioId);
              recordStageComplete(topicId, topicTitle, "predict", "04 Predict Step");
            }}
          />
        );
      case "debug":
        return (
          <AdvTreeDebugStage
            solvedIds={details?.debuggingSolved ?? []}
            onSolved={(challengeId) => {
              recordTopicActivity(topicId, "debuggingSolved", challengeId);
              recordStageComplete(topicId, topicTitle, "debug", "05 Debugging");
            }}
          />
        );
      case "quiz":
        return (
          <AdvTreeQuizStage
            bestScore={details?.quizScore ?? null}
            onQuizSubmitted={(score, total) => {
              recordTopicQuizScore(topicId, score, total);
              recordStageComplete(topicId, topicTitle, "quiz", "06 Topic Quiz");
            }}
          />
        );
      case "tutor":
        return (
          <AdvTreeTutorStage
            askedQuestions={details?.tutorQuestionsAsked ?? []}
            onQuestionAsked={(qKey) => {
              recordTopicActivity(topicId, "tutorQuestionsAsked", qKey);
              recordStageComplete(topicId, topicTitle, "tutor", "07 AI Tutor");
            }}
          />
        );
      case "progress":
        return (
          <AdvTreeProgressStage
            topicTitle={topicTitle}
            completedStageIds={currentCompleted}
            details={details}
            onJumpToStage={(stage) => setCurrentStage(stage)}
            onResetProgress={() => resetTopicProgress(topicId)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <TopicWorkspaceLayout
      topicTitle={topicTitle}
      categoryTitle={categoryTitle}
      currentStage={currentStage}
      completedStageIds={currentCompleted}
      onSelectStage={(stage) => {
        setIsAnimPlaying(false);
        setCurrentStage(stage);
      }}
      canvasContent={renderActiveCanvas()}
      timelineControls={timelineControls}
      onNextStage={handleNextStage}
      onPrevStage={handlePrevStage}
    />
  );
}
