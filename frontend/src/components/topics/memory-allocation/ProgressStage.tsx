import { ArrowRight, CheckCircle2, RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { LEARNING_STAGES, type LearningStageId } from "../../studio/TopicWorkspaceLayout";
import { EMPTY_TOPIC_DETAILS, type TopicMasteryDetails } from "../../../stores/progress-store";
import { cn } from "../../../lib/utils";
import {
  ANIMATION_SCENARIOS,
  CONCEPT_MODULES,
  DEBUG_CHALLENGES,
  MEMORY_QUIZ_QUESTIONS,
  PREDICTION_CHALLENGES,
  TUTOR_PROMPTS,
} from "./memoryData";

export interface ProgressStageProps {
  topicTitle: string;
  completedStageIds: string[];
  details: TopicMasteryDetails | undefined;
  onJumpToStage: (stage: LearningStageId) => void;
  onResetProgress: () => void;
}

export function ProgressStage({
  topicTitle,
  completedStageIds,
  details,
  onJumpToStage,
  onResetProgress,
}: ProgressStageProps) {
  const safeDetails = details ?? EMPTY_TOPIC_DETAILS;

  const breakdown = [
    {
      label: "Concepts Explored",
      value: `${safeDetails.conceptsStudied.length} / ${CONCEPT_MODULES.length}`,
      stage: "concept" as LearningStageId,
    },
    {
      label: "Animations Watched",
      value: `${safeDetails.animationsWatched.length} / ${ANIMATION_SCENARIOS.length}`,
      stage: "animation" as LearningStageId,
    },
    {
      label: "Sandbox Operations Tried",
      value: `${safeDetails.tryItOperations.length} ops`,
      stage: "try_it" as LearningStageId,
    },
    {
      label: "Predictions Answered",
      value: `${safeDetails.predictionsSolved.length} / ${PREDICTION_CHALLENGES.length}`,
      stage: "predict" as LearningStageId,
    },
    {
      label: "Debugging Labs Repaired",
      value: `${safeDetails.debuggingSolved.length} / ${DEBUG_CHALLENGES.length}`,
      stage: "debug" as LearningStageId,
    },
    {
      label: "Topic Quiz Score",
      value:
        safeDetails.quizScore !== null
          ? `${safeDetails.quizScore} / ${safeDetails.quizTotal || MEMORY_QUIZ_QUESTIONS.length}`
          : "Not submitted",
      stage: "quiz" as LearningStageId,
    },
    {
      label: "Tutor Prompts Explored",
      value: `${safeDetails.tutorQuestionsAsked.length} / ${TUTOR_PROMPTS.length}`,
      stage: "tutor" as LearningStageId,
    },
  ];

  return (
    <div className="flex flex-col items-center w-full max-w-2xl text-center space-y-5">
      <div className="p-3.5 rounded-2xl bg-[var(--success-subtle)] text-[var(--success)]">
        <Trophy className="h-9 w-9" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <Badge variant="success">Authentic Topic Progress</Badge>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          {topicTitle} Mastery Record
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Tracked directly from completed lessons, sandbox actions, predictions, debugging repairs, and quiz submissions.
        </p>
      </div>

      {/* 8-Stage Checklist */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3 text-left">
        <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-[var(--border-subtle)]">
          <span>Completed Studio Stages</span>
          <span className="font-mono text-[var(--accent-cyan)]">
            {completedStageIds.length} / 8
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {LEARNING_STAGES.map((st) => {
            const isDone = completedStageIds.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onJumpToStage(st.id)}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-left hover:border-[var(--primary)] transition-colors cursor-pointer"
              >
                <CheckCircle2
                  className={cn(
                    "h-3.5 w-3.5 flex-shrink-0",
                    isDone ? "text-[var(--success)]" : "text-[var(--text-muted)] opacity-35",
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "truncate",
                    isDone ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]",
                  )}
                >
                  {st.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Granular Activity Breakdown */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-2.5 text-left">
        <div className="text-xs font-semibold text-[var(--text-primary)] pb-1 border-b border-[var(--border-subtle)]">
          Activity Breakdown
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {breakdown.map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={() => onJumpToStage(row.stage)}
              className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 hover:border-[var(--primary)] transition-colors cursor-pointer"
            >
              <span className="text-[var(--text-secondary)]">{row.label}</span>
              <span className="font-mono font-semibold text-[var(--accent-cyan)]">
                {row.value}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/learn/singly-linked-list">
          <Button variant="primary">
            Next Topic: Singly Linked List <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </Link>
        <Button variant="outline" onClick={() => onJumpToStage("concept")}>
          Review Concepts
        </Button>
        <Button variant="ghost" onClick={onResetProgress}>
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset Topic Progress
        </Button>
      </div>
    </div>
  );
}
