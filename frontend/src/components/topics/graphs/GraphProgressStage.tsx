import { ArrowRight, CheckCircle2, Eye, RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { LEARNING_STAGES, type LearningStageId } from "../../studio/TopicWorkspaceLayout";
import { EMPTY_TOPIC_DETAILS, type TopicMasteryDetails } from "../../../stores/progress-store";
import { cn } from "../../../lib/utils";
import {
  GRAPH_ANIMATION_PRESETS,
  GRAPH_CONCEPT_LESSONS,
  GRAPH_DEBUG_CHALLENGES,
  GRAPH_PREDICT_SCENARIOS,
  GRAPH_QUIZ_QUESTIONS,
} from "./graphData";

export interface GraphProgressStageProps {
  topicTitle: string;
  completedStageIds: string[];
  details: TopicMasteryDetails | undefined;
  onJumpToStage: (stage: LearningStageId) => void;
  onResetProgress: () => void;
}

const ACTIVE_STAGES = LEARNING_STAGES.filter((s) => s.id !== "progress");

export function GraphProgressStage({
  topicTitle,
  completedStageIds,
  details,
  onJumpToStage,
  onResetProgress,
}: GraphProgressStageProps) {
  const safe: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...details };
  const visitedStages = (safe.stagesVisited ?? []).filter((id) =>
    LEARNING_STAGES.some((st) => st.id === id),
  );
  const masteredCount = ACTIVE_STAGES.filter((s) => completedStageIds.includes(s.id)).length;

  const activityRows = [
    {
      label: "Concept Lessons Studied",
      value: `${safe.conceptsStudied.length} / ${GRAPH_CONCEPT_LESSONS.length}`,
      completed: completedStageIds.includes("concept"),
      stage: "concept" as LearningStageId,
    },
    {
      label: "Animations Watched to End",
      value: `${safe.animationsWatched.length} / ${GRAPH_ANIMATION_PRESETS.length}`,
      completed: completedStageIds.includes("animation"),
      stage: "animation" as LearningStageId,
    },
    {
      label: "Native Graph Ops Executed",
      value: `${safe.tryItOperations.length} ops`,
      completed: completedStageIds.includes("try_it"),
      stage: "try_it" as LearningStageId,
    },
    {
      label: "Predictions Answered",
      value: `${safe.predictionsSolved.length} / ${GRAPH_PREDICT_SCENARIOS.length}`,
      completed: completedStageIds.includes("predict"),
      stage: "predict" as LearningStageId,
    },
    {
      label: "Debugging Bugs Fixed",
      value: `${safe.debuggingSolved.length} / ${GRAPH_DEBUG_CHALLENGES.length}`,
      completed: completedStageIds.includes("debug"),
      stage: "debug" as LearningStageId,
    },
    {
      label: "Quiz Mastery Score",
      value:
        safe.quizScore !== null
          ? `${safe.quizScore} / ${safe.quizTotal || GRAPH_QUIZ_QUESTIONS.length}`
          : "Not taken",
      completed: completedStageIds.includes("quiz"),
      stage: "quiz" as LearningStageId,
    },
  ];

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {topicTitle} — Mastery Progress
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {masteredCount} of {ACTIVE_STAGES.length} learning stages completed • {visitedStages.length} visited
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetProgress}
          className="gap-1.5 text-[var(--text-muted)]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Progress
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
        {activityRows.map((row) => (
          <button
            key={row.label}
            type="button"
            onClick={() => onJumpToStage(row.stage)}
            className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 text-left hover:border-[var(--accent-cyan)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-[var(--text-primary)]">{row.label}</span>
              {row.completed ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" />
              ) : (
                <Eye className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              )}
            </div>
            <div className="flex items-center justify-between w-full pt-1">
              <Badge variant={row.completed ? "success" : "secondary"} className="font-mono text-[11px]">
                {row.value}
              </Badge>
              <span className="text-[11px] text-[var(--accent-cyan)] flex items-center gap-1">
                Open <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </button>
        ))}
      </div>

      <div className={cn("w-full flex justify-end gap-2")}>
        <Link
          to="/learn/advanced-trees"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
        >
          Compare with Advanced Trees <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
