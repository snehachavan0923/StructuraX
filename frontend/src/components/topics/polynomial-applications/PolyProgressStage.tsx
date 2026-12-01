import { ArrowRight, CheckCircle2, Eye, RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { LEARNING_STAGES, type LearningStageId } from "../../studio/TopicWorkspaceLayout";
import { EMPTY_TOPIC_DETAILS, type TopicMasteryDetails } from "../../../stores/progress-store";
import { cn } from "../../../lib/utils";
import {
  POLY_ANIMATION_PRESETS,
  POLY_CONCEPT_LESSONS,
  POLY_DEBUG_CHALLENGES,
  POLY_PREDICTION_CHALLENGES,
  POLY_QUIZ_QUESTIONS,
  POLY_TUTOR_PROMPTS,
} from "./polyData";

export interface PolyProgressStageProps {
  topicTitle: string;
  completedStageIds: string[];
  details: TopicMasteryDetails | undefined;
  onJumpToStage: (stage: LearningStageId) => void;
  onResetProgress: () => void;
}

const ACTIVE_STAGES = LEARNING_STAGES.filter((s) => s.id !== "progress");

export function PolyProgressStage({
  topicTitle,
  completedStageIds,
  details,
  onJumpToStage,
  onResetProgress,
}: PolyProgressStageProps) {
  const safe: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...details };
  const visitedStages = safe.stagesVisited ?? [];
  const masteredCount = ACTIVE_STAGES.filter((s) => completedStageIds.includes(s.id)).length;

  const activityRows = [
    {
      label: "Concept Lessons Completed",
      value: `${safe.conceptsStudied.length} / ${POLY_CONCEPT_LESSONS.length}`,
      completed: completedStageIds.includes("concept"),
      stage: "concept" as LearningStageId,
    },
    {
      label: "Animations Watched to End",
      value: `${safe.animationsWatched.length} / ${POLY_ANIMATION_PRESETS.length}`,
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
      value: `${safe.predictionsSolved.length} / ${POLY_PREDICTION_CHALLENGES.length}`,
      completed: completedStageIds.includes("predict"),
      stage: "predict" as LearningStageId,
    },
    {
      label: "Debugging Labs Repaired",
      value: `${safe.debuggingSolved.length} / ${POLY_DEBUG_CHALLENGES.length}`,
      completed: completedStageIds.includes("debug"),
      stage: "debug" as LearningStageId,
    },
    {
      label: "Topic Quiz Score",
      value:
        safe.quizScore !== null
          ? `${safe.quizScore} / ${safe.quizTotal || POLY_QUIZ_QUESTIONS.length}`
          : "Not submitted yet",
      completed: completedStageIds.includes("quiz"),
      stage: "quiz" as LearningStageId,
    },
    {
      label: "Tutor Questions Explored",
      value: `${safe.tutorQuestionsAsked.length} / ${POLY_TUTOR_PROMPTS.length}`,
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
        <h2 className="text-xl font-bold text-[var(--text-primary)]">{topicTitle} Progress</h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Visited tabs and completed activities are tracked separately.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
        {/* Stages Visited */}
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

        {/* Activities Completed */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-[var(--border-subtle)]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              Activities Completed
            </span>
            <span className="font-mono text-[var(--success)]">
              {masteredCount} / {ACTIVE_STAGES.length} stages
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
        <Link to="/curriculum">
          <Button variant="primary">
            Back to Curriculum <ArrowRight className="h-4 w-4 ml-1.5" />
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
