import { ArrowRight, CheckCircle2, Eye, RotateCcw, Trophy } from "lucide-react";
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

const ACTIVE_LEARNING_STAGES = LEARNING_STAGES.filter((s) => s.id !== "progress");

export function ProgressStage({
  topicTitle,
  completedStageIds,
  details,
  onJumpToStage,
  onResetProgress,
}: ProgressStageProps) {
  const safeDetails: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...details };
  const visitedStages = safeDetails.stagesVisited ?? [];
  const masteredActiveCount = ACTIVE_LEARNING_STAGES.filter((s) =>
    completedStageIds.includes(s.id),
  ).length;

  const activityRows = [
    {
      label: "Concept Lessons Completed",
      value: `${safeDetails.conceptsStudied.length} / ${CONCEPT_MODULES.length}`,
      completed: completedStageIds.includes("concept"),
      stage: "concept" as LearningStageId,
    },
    {
      label: "Animations Watched to End",
      value: `${safeDetails.animationsWatched.length} / ${ANIMATION_SCENARIOS.length}`,
      completed: completedStageIds.includes("animation"),
      stage: "animation" as LearningStageId,
    },
    {
      label: "Try-It Memory Actions",
      value: `${safeDetails.tryItOperations.length} practiced`,
      completed: completedStageIds.includes("try_it"),
      stage: "try_it" as LearningStageId,
    },
    {
      label: "Predictions Answered",
      value: `${safeDetails.predictionsSolved.length} / ${PREDICTION_CHALLENGES.length}`,
      completed: completedStageIds.includes("predict"),
      stage: "predict" as LearningStageId,
    },
    {
      label: "Debugging Labs Fixed",
      value: `${safeDetails.debuggingSolved.length} / ${DEBUG_CHALLENGES.length}`,
      completed: completedStageIds.includes("debug"),
      stage: "debug" as LearningStageId,
    },
    {
      label: "Topic Quiz Score",
      value:
        safeDetails.quizScore !== null
          ? `${safeDetails.quizScore} / ${safeDetails.quizTotal || MEMORY_QUIZ_QUESTIONS.length}`
          : "Not submitted yet",
      completed: completedStageIds.includes("quiz"),
      stage: "quiz" as LearningStageId,
    },
    {
      label: "Tutor Questions Explored",
      value: `${safeDetails.tutorQuestionsAsked.length} / ${TUTOR_PROMPTS.length}`,
      completed: completedStageIds.includes("tutor"),
      stage: "tutor" as LearningStageId,
    },
  ];

  return (
    <div className="flex flex-col items-center w-full max-w-4xl text-center space-y-5">
      <div className="p-3.5 rounded-2xl bg-[var(--success-subtle)] text-[var(--success)]">
        <Trophy className="h-9 w-9" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <Badge variant="success">Authentic Progress</Badge>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          {topicTitle} Progress
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Stages only count as completed after you finish an activity—not just by opening a tab.
        </p>
      </div>

      {/* Separated Summary: Stages Visited vs Activities Completed */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
        {/* Card 1: Stages Visited */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-[var(--border-subtle)]">
            <span className="flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              Stages Visited
            </span>
            <span className="font-mono text-[var(--primary)]">
              {visitedStages.length} / {LEARNING_STAGES.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {LEARNING_STAGES.map((st) => {
              const wasVisited = visitedStages.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onJumpToStage(st.id)}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-left hover:border-[var(--primary)] transition-colors cursor-pointer"
                >
                  <Eye
                    className={cn(
                      "h-3.5 w-3.5 flex-shrink-0",
                      wasVisited ? "text-[var(--primary)]" : "text-[var(--text-muted)] opacity-35",
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "truncate",
                      wasVisited ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]",
                    )}
                  >
                    {st.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 2: Activities Completed */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-[var(--border-subtle)]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              Activities Completed
            </span>
            <span className="font-mono text-[var(--success)]">
              {masteredActiveCount} / {ACTIVE_LEARNING_STAGES.length} stages
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {activityRows.map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => onJumpToStage(row.stage)}
                className="w-full flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 hover:border-[var(--primary)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <CheckCircle2
                    className={cn(
                      "h-3.5 w-3.5 flex-shrink-0",
                      row.completed ? "text-[var(--success)]" : "text-[var(--text-muted)] opacity-30",
                    )}
                    aria-hidden="true"
                  />
                  {row.label}
                </span>
                <span className="font-mono font-semibold text-[var(--accent-cyan)]">
                  {row.value}
                </span>
              </button>
            ))}
          </div>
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
