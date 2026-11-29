import * as React from "react";
import { Compass, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../ui/button";
import {
  LEARNING_STAGES,
  TopicWorkspaceLayout,
  type LearningStageId,
} from "../../studio/TopicWorkspaceLayout";
import { useProgressStore } from "../../../stores/progress-store";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { ANIMATION_SCENARIOS } from "./memoryData";
import { ConceptStage } from "./ConceptStage";
import { AnimationStage } from "./AnimationStage";
import { TryItStage } from "./TryItStage";
import { PredictStage } from "./PredictStage";
import { DebugStage } from "./DebugStage";
import { QuizStage } from "./QuizStage";
import { TutorStage } from "./TutorStage";
import { ProgressStage } from "./ProgressStage";

export interface MemoryAllocationStudioProps {
  topicId: string;
  topicTitle: string;
  categoryTitle: string;
  topicPath: string;
}

export function MemoryAllocationStudio({
  topicId,
  topicTitle,
  categoryTitle,
  topicPath,
}: MemoryAllocationStudioProps) {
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

  // Record visit on mount
  React.useEffect(() => {
    recordVisit(topicId, topicTitle, topicPath);
  }, [topicId, topicTitle, topicPath, recordVisit]);

  // Mark progress stage viewed when user opens Stage 08
  React.useEffect(() => {
    if (currentStage === "progress") {
      recordStageComplete(topicId, topicTitle, "progress", "08 Progress");
    }
  }, [currentStage, topicId, topicTitle, recordStageComplete]);

  // Animation playback state (Stage 02)
  const [scenarioId, setScenarioId] = React.useState<string>(ANIMATION_SCENARIOS[0].id);
  const [animStep, setAnimStep] = React.useState<number>(0);
  const [isAnimPlaying, setIsAnimPlaying] = React.useState<boolean>(false);
  const [animSpeed, setAnimSpeed] = React.useState<number>(1);

  const activeScenario =
    ANIMATION_SCENARIOS.find((s) => s.id === scenarioId) ?? ANIMATION_SCENARIOS[0];

  React.useEffect(() => {
    if (!isAnimPlaying || currentStage !== "animation") return;
    const delayMs = prefersReducedMotion ? 2200 / animSpeed : 1800 / animSpeed;
    const timer = window.setInterval(() => {
      setAnimStep((prev) => {
        if (prev >= activeScenario.steps.length - 1) {
          setIsAnimPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [isAnimPlaying, animSpeed, currentStage, activeScenario.steps.length, prefersReducedMotion]);

  // Record animation scenario completion when user reaches final step
  React.useEffect(() => {
    if (
      currentStage === "animation" &&
      animStep >= activeScenario.steps.length - 1
    ) {
      recordTopicActivity(topicId, "animationsWatched", activeScenario.id);
      recordStageComplete(topicId, topicTitle, "animation", "02 Watch Animation");
    }
  }, [
    currentStage,
    animStep,
    activeScenario.id,
    activeScenario.steps.length,
    topicId,
    topicTitle,
    recordTopicActivity,
    recordStageComplete,
  ]);

  const handleSelectScenario = (nextId: string) => {
    setIsAnimPlaying(false);
    setScenarioId(nextId);
    setAnimStep(0);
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

  const handleStudyConcept = React.useCallback(
    (conceptId: string) => {
      recordTopicActivity(topicId, "conceptsStudied", conceptId);
      recordStageComplete(topicId, topicTitle, "concept", "01 Learn Concept");
    },
    [topicId, topicTitle, recordTopicActivity, recordStageComplete],
  );

  const handleTryItOp = React.useCallback(
    (operationTag: string) => {
      recordTopicActivity(topicId, "tryItOperations", operationTag);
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
          <ConceptStage
            studiedConcepts={details?.conceptsStudied ?? []}
            onStudyConcept={handleStudyConcept}
            onAdvanceToAnimation={() => setCurrentStage("animation")}
          />
        );
      case "animation":
        return (
          <AnimationStage
            scenario={activeScenario}
            stepIndex={animStep}
            watchedScenarios={details?.animationsWatched ?? []}
            onSelectScenario={handleSelectScenario}
          />
        );
      case "try_it":
        return (
          <TryItStage
            executedOps={details?.tryItOperations ?? []}
            onOperationExecuted={handleTryItOp}
          />
        );
      case "predict":
        return (
          <PredictStage
            solvedPredictions={details?.predictionsSolved ?? []}
            onSolvePrediction={handleSolvePrediction}
          />
        );
      case "debug":
        return (
          <DebugStage
            solvedBugs={details?.debuggingSolved ?? []}
            onSolveBug={handleSolveBug}
          />
        );
      case "quiz":
        return (
          <QuizStage
            savedScore={details?.quizScore ?? null}
            onSubmitQuiz={handleSubmitQuiz}
          />
        );
      case "tutor":
        return (
          <TutorStage
            askedIds={details?.tutorQuestionsAsked ?? []}
            onExplorePrompt={handleExplorePrompt}
          />
        );
      case "progress":
        return (
          <ProgressStage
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
            disabled={animStep <= 0}
            title="Step Backward"
            aria-label="Step Backward"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="primary"
            size="iconSm"
            onClick={() => setIsAnimPlaying((p) => !p)}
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
              setAnimStep((prev) =>
                Math.min(prev + 1, activeScenario.steps.length - 1),
              );
            }}
            disabled={animStep >= activeScenario.steps.length - 1}
            title="Step Forward"
            aria-label="Step Forward"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex flex-1 items-center max-w-sm mx-4 sm:mx-6 gap-3">
          <span className="text-xs font-mono text-[var(--text-muted)]">
            {animStep + 1} / {activeScenario.steps.length}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent-cyan)] transition-all duration-200"
              style={{
                width: `${((animStep + 1) / activeScenario.steps.length) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
            Speed:
          </span>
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

  const supportingPanelContent = (
    <div className="space-y-4 text-xs">
      {/* Memory Regions Reference Card */}
      <div className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-2">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Memory Segments
        </span>
        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Static (.data/.bss):</span>
            <span className="font-mono text-[var(--secondary)] font-semibold">Program Run</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Call Stack:</span>
            <span className="font-mono text-[var(--primary)] font-semibold">Auto (LIFO)</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Dynamic Heap:</span>
            <span className="font-mono text-[var(--accent-cyan)] font-semibold">Until free()</span>
          </div>
        </div>
      </div>

      {/* Allocator Primitives Quick Reference */}
      <div className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-2">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Allocator Primitives
        </span>
        <div className="space-y-1 font-mono text-[11px]">
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">malloc(bytes):</span>
            <span className="text-[var(--warning)] font-semibold">Raw (?)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">calloc(n, sz):</span>
            <span className="text-[var(--success)] font-semibold">Zeroed (0)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">realloc(p, sz):</span>
            <span className="text-[var(--accent-cyan)] font-semibold">Grow / Move</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">free(p):</span>
            <span className="text-[var(--text-primary)] font-semibold">Release + NULL</span>
          </div>
        </div>
      </div>

      {/* Stage Guideline */}
      <div className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-1.5">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Learning Stage Guideline
        </span>
        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {currentStage === "concept" &&
            "Compare Stack, Static, and Heap lifetimes before running animations."}
          {currentStage === "animation" &&
            "Watch symbolic hex addresses, indeterminate (?) bytes, and pointer arrows update step by step."}
          {currentStage === "try_it" &&
            "Try allocating two adjacent blocks, then call realloc() on the first to trigger relocation!"}
          {currentStage === "predict" &&
            "Forecast pointer addresses and byte states before revealing the outcome."}
          {currentStage === "debug" &&
            "Inspect each hazard diagram to repair leaks, dangling pointers, double-free, and out-of-bounds writes."}
          {currentStage === "quiz" &&
            "Answer all 6 questions to record your Memory Allocation quiz score."}
          {currentStage === "tutor" &&
            "Curated offline Memory Allocation guide (Gemini API integration ready)."}
          {currentStage === "progress" &&
            "All completed stages and sub-activities persist locally in your progress store."}
        </p>
      </div>

      {/* Honest Simulation Boundary Notice */}
      <div className="p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] space-y-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Simulation Engine
        </span>
        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          Memory operations run in a deterministic frontend allocator simulation. The native C11 engine handles Linked List traces.
        </p>
      </div>

      <div className="pt-1">
        <Link
          to="/curriculum"
          className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Return to Curriculum Map
        </Link>
      </div>
    </div>
  );

  return (
    <TopicWorkspaceLayout
      topicTitle={topicTitle}
      categoryTitle={categoryTitle}
      currentStage={currentStage}
      onSelectStage={(stage) => {
        setIsAnimPlaying(false);
        setCurrentStage(stage);
      }}
      canvasContent={renderActiveCanvas()}
      supportingPanelContent={supportingPanelContent}
      timelineControls={timelineControls}
      onNextStage={handleNextStage}
      onPrevStage={handlePrevStage}
    />
  );
}
