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
import { STACK_ANIMATION_PRESETS } from "./stackData";
import { buildStackTraceFrames } from "./stackTracePlayer";
import {
  simulateInfixToPostfix,
  simulateInfixToPrefix,
  simulateParenthesisBalance,
  simulatePostfixEval,
  simulatePrefixEval,
  simulateTowerOfHanoi,
} from "./stackAppsSimulation";
import { StackConceptStage } from "./StackConceptStage";
import { StackAnimationStage, type StackAnyFrame } from "./StackAnimationStage";
import { StackTryItStage } from "./StackTryItStage";
import { StackTryItWrapper } from "../stack-builder/StackTryItWrapper";
import { StackPredictStage } from "./StackPredictStage";
import { StackDebugStage } from "./StackDebugStage";
import { StackQuizStage } from "./StackQuizStage";
import { StackTutorStage } from "./StackTutorStage";
import { StackProgressStage } from "./StackProgressStage";

export interface StacksStudioProps {
  topicId: string;
  topicTitle: string;
  categoryTitle: string;
  topicPath: string;
}

export function StacksStudio({
  topicId,
  topicTitle,
  categoryTitle,
  topicPath,
}: StacksStudioProps) {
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

  // Stage 02: Native C11 & Application Simulation Trace State
  const [presetId, setPresetId] = React.useState<string>(STACK_ANIMATION_PRESETS[0].id);
  const [traceCache, setTraceCache] = React.useState<Record<string, StackAnyFrame[]>>({});
  const [animStep, setAnimStep] = React.useState<number>(0);
  const [isAnimPlaying, setIsAnimPlaying] = React.useState<boolean>(false);
  const [animSpeed, setAnimSpeed] = React.useState<number>(1);
  const [animLoading, setAnimLoading] = React.useState<boolean>(false);
  const [animError, setAnimError] = React.useState<string | null>(null);

  const activePreset =
    STACK_ANIMATION_PRESETS.find((p) => p.id === presetId) ?? STACK_ANIMATION_PRESETS[0];
  const activeFrames = traceCache[activePreset.id] ?? null;

  const loadPresetTrace = React.useCallback(async (presetToLoad: typeof activePreset) => {
    setAnimLoading(true);
    setAnimError(null);
    try {
      if (presetToLoad.category === "core") {
        const trace = await runExecution({
          topic: "stacks",
          impl_mode: presetToLoad.implMode ?? "array",
          capacity: presetToLoad.capacity ?? 5,
          operation: Number(presetToLoad.operation),
          current_list: presetToLoad.initialStack ?? [],
          value: presetToLoad.value ?? 0,
        });
        const built = buildStackTraceFrames(trace);
        setTraceCache((prev) => ({ ...prev, [presetToLoad.id]: built }));
      } else {
        // Deterministic client simulation for Stack Applications
        let built: StackAnyFrame[] = [];
        switch (presetToLoad.appKind) {
          case "infix_postfix":
            built = simulateInfixToPostfix(presetToLoad.expression ?? "A + B * C");
            break;
          case "infix_prefix":
            built = simulateInfixToPrefix(presetToLoad.expression ?? "(A + B) * C");
            break;
          case "eval_postfix":
            built = simulatePostfixEval(presetToLoad.expression ?? "5 3 2 * + 4 -");
            break;
          case "eval_prefix":
            built = simulatePrefixEval(presetToLoad.expression ?? "- + 5 * 3 2 4");
            break;
          case "parentheses":
            built = simulateParenthesisBalance(presetToLoad.expression ?? "{[a+b]*(c-d)}");
            break;
          case "tower_of_hanoi":
            built = simulateTowerOfHanoi(presetToLoad.hanoiDisks ?? 3);
            break;
        }
        setTraceCache((prev) => ({ ...prev, [presetToLoad.id]: built }));
      }
    } catch (err) {
      setAnimError(
        err instanceof Error
          ? err.message
          : "Could not reach the native C engine at /api/v1/execution/run.",
      );
    } finally {
      setAnimLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (currentStage !== "animation") return;
    if (traceCache[activePreset.id]) return;
    void loadPresetTrace(activePreset);
  }, [currentStage, activePreset, traceCache, loadPresetTrace]);

  React.useEffect(() => {
    if (!isAnimPlaying || currentStage !== "animation" || !activeFrames || activeFrames.length <= 1) {
      return;
    }
    const delayMs = prefersReducedMotion ? 1800 / animSpeed : 1300 / animSpeed;
    const timer = window.setInterval(() => {
      setAnimStep((prev) => {
        if (prev >= activeFrames.length - 1) {
          setIsAnimPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, delayMs);
    return () => window.clearInterval(timer);
  }, [isAnimPlaying, animSpeed, currentStage, activeFrames, prefersReducedMotion]);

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
    animStep,
    activeFrames,
    activePreset.id,
    topicId,
    topicTitle,
    recordTopicActivity,
    recordStageComplete,
  ]);

  const handleSelectPreset = (nextId: string) => {
    setIsAnimPlaying(false);
    setPresetId(nextId);
    setAnimStep(0);
    setAnimError(null);
  };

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

  const handleStudyLesson = React.useCallback(
    (lessonId: string) => {
      recordTopicActivity(topicId, "conceptsStudied", lessonId);
      recordStageComplete(topicId, topicTitle, "concept", "01 Learn Concept");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const handleTryItOp = React.useCallback(
    (opName: string) => {
      recordTopicActivity(topicId, "tryItOperations", opName);
      recordStageComplete(topicId, topicTitle, "try_it", "03 Try It Yourself");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const handleSolvePrediction = React.useCallback(
    (challengeId: string) => {
      recordTopicActivity(topicId, "predictionsSolved", challengeId);
      recordStageComplete(topicId, topicTitle, "predict", "04 Predict Step");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const handleSolveBug = React.useCallback(
    (bugId: string) => {
      recordTopicActivity(topicId, "debuggingSolved", bugId);
      recordStageComplete(topicId, topicTitle, "debug", "05 Debugging");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const handleSubmitQuiz = React.useCallback(
    (score: number, total: number) => {
      recordTopicQuizScore(topicId, score, total);
      recordStageComplete(topicId, topicTitle, "quiz", "06 Topic Quiz");
    },
    [topicId, topicTitle, recordTopicQuizScore, recordStageComplete],
  );

  const handleExplorePrompt = React.useCallback(
    (promptId: string) => {
      recordTopicActivity(topicId, "tutorQuestionsAsked", promptId);
      recordStageComplete(topicId, topicTitle, "tutor", "07 AI Tutor");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const renderActiveCanvas = () => {
    switch (currentStage) {
      case "concept":
        return (
          <StackConceptStage
            studiedLessons={details?.conceptsStudied ?? []}
            onStudyLesson={handleStudyLesson}
            onAdvanceToAnimation={() => setCurrentStage("animation")}
          />
        );
      case "animation":
        return (
          <StackAnimationStage
            preset={activePreset}
            frames={activeFrames}
            stepIndex={animStep}
            loading={animLoading}
            error={animError}
            watchedPresets={details?.animationsWatched ?? []}
            onSelectPreset={handleSelectPreset}
            onRetryLoad={() => void loadPresetTrace(activePreset)}
          />
        );
      case "try_it":
        return (
          <StackTryItWrapper onOperationExecuted={handleTryItOp}>
            <StackTryItStage
              executedOps={details?.tryItOperations ?? []}
              onOperationExecuted={handleTryItOp}
            />
          </StackTryItWrapper>
        );
      case "predict":
        return (
          <StackPredictStage
            solvedIds={details?.predictionsSolved ?? []}
            onSolveChallenge={handleSolvePrediction}
          />
        );
      case "debug":
        return (
          <StackDebugStage
            solvedBugs={details?.debuggingSolved ?? []}
            onSolveBug={handleSolveBug}
          />
        );
      case "quiz":
        return (
          <StackQuizStage
            savedScore={details?.quizScore ?? null}
            onSubmitQuiz={handleSubmitQuiz}
          />
        );
      case "tutor":
        return (
          <StackTutorStage
            askedIds={details?.tutorQuestionsAsked ?? []}
            onExplorePrompt={handleExplorePrompt}
          />
        );
      case "progress":
        return (
          <StackProgressStage
            topicTitle={topicTitle}
            completedStageIds={currentCompleted}
            details={details}
            onJumpToStage={setCurrentStage}
            onResetProgress={() => resetTopicProgress(topicId)}
          />
        );
      default:
        return null;
    }
  };

  const totalSteps = activeFrames?.length ?? 1;

  const timelineControls =
    currentStage === "animation" ? (
      <>
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep(0);
            }}
            disabled={!activeFrames || activeFrames.length <= 1}
            title="Reset Animation"
            aria-label="Reset Animation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep((prev) => Math.max(prev - 1, 0));
            }}
            disabled={!activeFrames || animStep <= 0}
            title="Step Backward"
            aria-label="Step Backward"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="primary"
            size="iconSm"
            onClick={() => setIsAnimPlaying((p) => !p)}
            disabled={!activeFrames || activeFrames.length <= 1}
            aria-label={isAnimPlaying ? "Pause animation" : "Play animation"}
            className="h-8 w-8 rounded-full"
          >
            {isAnimPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 ml-0.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => {
              setIsAnimPlaying(false);
              setAnimStep((prev) => Math.min(prev + 1, totalSteps - 1));
            }}
            disabled={!activeFrames || animStep >= totalSteps - 1}
            title="Step Forward"
            aria-label="Step Forward"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex flex-1 items-center max-w-sm mx-4 sm:mx-6 gap-3">
          <span className="text-xs font-mono text-[var(--text-muted)]">
            {animStep + 1} / {totalSteps}
          </span>
          <input
            type="range"
            aria-label="Animation timeline"
            min={0}
            max={Math.max(0, totalSteps - 1)}
            value={animStep}
            disabled={!activeFrames || totalSteps <= 1}
            onChange={(event) => {
              setIsAnimPlaying(false);
              setAnimStep(Number(event.target.value));
            }}
            className="flex-1 accent-[var(--accent-cyan)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">Speed:</span>
          <div className="flex rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setAnimSpeed(s)}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer",
                  animSpeed === s
                    ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                )}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </>
    ) : null;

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
