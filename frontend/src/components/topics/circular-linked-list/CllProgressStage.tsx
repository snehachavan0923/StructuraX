import { ArrowRight, CheckCircle2, Eye, RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { LEARNING_STAGES, type LearningStageId } from "../../studio/TopicWorkspaceLayout";
import { EMPTY_TOPIC_DETAILS, type TopicMasteryDetails } from "../../../stores/progress-store";
import { cn } from "../../../lib/utils";
import {
  CLL_ANIMATION_PRESETS,
  CLL_CONCEPT_LESSONS,
  CLL_DEBUGGING_CHALLENGES,
  CLL_PREDICTION_CHALLENGES,
  CLL_QUIZ_QUESTIONS,
  CLL_TUTOR_PROMPTS,
} from "./cllData";

export interface CllProgressStageProps {
  topicTitle: string;
  completedStageIds: string[];
  details: TopicMasteryDetails | undefined;
  onJumpToStage: (stage: LearningStageId) => void;
  onResetProgress: () => void;
}

const ACTIVE_STAGES = LEARNING_STAGES.filter((s) => s.id !== "progress");

export function CllProgressStage({
  topicTitle,
  completedStageIds,
  details,
  onJumpToStage,
  onResetProgress,
}: CllProgressStageProps) {
  const safe: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...details };
  const visitedStages = safe.stagesVisited ?? [];
  const masteredCount = ACTIVE_STAGES.filter((s) => completedStageIds.includes(s.id)).length;

  const activityRows = [
    {
      label: "Concept Lessons Completed",
      value: `${safe.conceptsStudied.length} / ${CLL_CONCEPT_LESSONS.length}`,
      completed: completedStageIds.includes("concept"),
      stage: "concept" as LearningStageId,
    },
    {
      label: "Animations Watched to End",
      value: `${safe.animationsWatched.length} / ${CLL_ANIMATION_PRESETS.length}`,
      completed: completedStageIds.includes("animation"),
      stage: "animation" as LearningStageId,
    },
    {
      label: "C-Engine Operations Practiced",
      value: `${safe.tryItOperations.length} ops`,
      completed: completedStageIds.includes("try_it"),
      stage: "try_it" as LearningStageId,
    },
    {
      label: "Predictions Answered",
      value: `${safe.predictionsSolved.length} / ${CLL_PREDICTION_CHALLENGES.length}`,
      completed: completedStageIds.includes("predict"),
      stage: "predict" as LearningStageId,
    },
    {
      label: "Debugging Labs Repaired",
      value: `${safe.debuggingSolved.length} / ${CLL_DEBUGGING_CHALLENGES.length}`,
      completed: completedStageIds.includes("debug"),
      stage: "debug" as LearningStageId,
    },
    {
      label: "Topic Quiz Score",
      value:
        safe.quizScore !== null
          ? `${safe.quizScore} / ${safe.quizTotal || CLL_QUIZ_QUESTIONS.length}`
          : "Not submitted yet",
      completed: completedStageIds.includes("quiz"),
      stage: "quiz" as LearningStageId,
    },
    {
      label: "Tutor Questions Explored",
      value: `${safe.tutorQuestionsAsked.length} / ${CLL_TUTOR_PROMPTS.length}`,
      completed: completedStageIds.includes("tutor"),
      stage: "tutor" as LearningStageId,
    },
  ];

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      {/* Top Mastery Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 shadow-sm w-full">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {topicTitle} Mastery
              </h2>
              <Badge variant="cyan">{masteredCount} / 7 Mastered</Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Stages marked completed when their core learning activity is solved or watched.
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onResetProgress}
          className="text-xs text-[var(--error)] hover:text-[var(--error)] hover:bg-[var(--error-subtle)]"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset Topic Progress
        </Button>
      </div>

      {/* 8-Stage Grid Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
        {LEARNING_STAGES.map((stg) => {
          const isDone = completedStageIds.includes(stg.id);
          const isVisited = visitedStages.includes(stg.id);

          return (
            <button
              key={stg.id}
              type="button"
              onClick={() => onJumpToStage(stg.id)}
              className={cn(
                "rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between min-h-[90px]",
                isDone
                  ? "border-[var(--success)] bg-[var(--success-subtle)]/20"
                  : isVisited
                    ? "border-[var(--accent-cyan)]/50 bg-[var(--surface-panel)]"
                    : "border-[var(--border-default)] bg-[var(--surface-panel)] hover:border-[var(--border-strong)]",
              )}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[10px] font-mono text-[var(--text-muted)]">0{stg.index}</span>
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                ) : isVisited ? (
                  <Eye className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                )}
              </div>
              <div className="text-xs font-semibold text-[var(--text-primary)] leading-tight mt-2">
                {stg.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Activity Breakdown Table */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
          Learning Activities Breakdown
        </h3>

        <div className="divide-y divide-[var(--border-subtle)]">
          {activityRows.map((row) => (
            <div
              key={row.label}
              className="py-3 flex items-center justify-between gap-4 text-xs"
            >
              <div className="flex items-center gap-2.5">
                {row.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" aria-hidden="true" />
                ) : (
                  <span className="h-4 w-4 rounded-full border border-[var(--border-strong)] shrink-0" />
                )}
                <span className="font-medium text-[var(--text-primary)]">{row.label}</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-[var(--text-secondary)]">{row.value}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onJumpToStage(row.stage)}
                  className="h-7 text-xs text-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]"
                >
                  <span>Open Stage</span>
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Back to Curriculum Link */}
      <div className="w-full flex justify-end">
        <Link
          to="/curriculum"
          className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-colors"
        >
          <span>Return to DSA Curriculum</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
