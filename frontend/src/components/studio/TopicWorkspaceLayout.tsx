import * as React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Sparkles,
  Trophy,
  Wrench,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { useTheme } from "../../hooks/use-theme";
import { useFocusStore } from "../../stores/focus-store";

export type LearningStageId =
  | "concept"
  | "animation"
  | "try_it"
  | "predict"
  | "debug"
  | "quiz"
  | "progress";

export interface LearningStageDef {
  id: LearningStageId;
  index: number;
  label: string;
  shortLabel: string;
  icon: typeof BookOpen;
}

export const LEARNING_STAGES: LearningStageDef[] = [
  { id: "concept", index: 1, label: "01 Learn Concept", shortLabel: "Concept", icon: BookOpen },
  { id: "animation", index: 2, label: "02 Watch Animation", shortLabel: "Animation", icon: Play },
  { id: "try_it", index: 3, label: "03 Try It Yourself", shortLabel: "Try It", icon: Zap },
  { id: "predict", index: 4, label: "04 Predict Step", shortLabel: "Predict", icon: Brain },
  { id: "debug", index: 5, label: "05 Debugging", shortLabel: "Debug", icon: Wrench },
  { id: "quiz", index: 6, label: "06 Topic Quiz", shortLabel: "Quiz", icon: HelpCircle },
  { id: "progress", index: 7, label: "07 Progress", shortLabel: "Progress", icon: Trophy },
];

export interface TopicWorkspaceLayoutProps {
  topicTitle: string;
  categoryTitle: string;
  currentStage: LearningStageId;
  completedStageIds?: string[];
  onSelectStage: (stage: LearningStageId) => void;
  canvasContent: React.ReactNode;
  supportingPanelContent?: React.ReactNode;
  timelineControls?: React.ReactNode;
  onNextStage?: () => void;
  onPrevStage?: () => void;
}

export function TopicWorkspaceLayout({
  topicTitle,
  categoryTitle,
  currentStage,
  completedStageIds = [],
  onSelectStage,
  canvasContent,
  supportingPanelContent,
  timelineControls,
  onNextStage,
  onPrevStage,
}: TopicWorkspaceLayoutProps) {
  const [panelOpen, setPanelOpen] = React.useState(true);
  const hasSupportingPanel = Boolean(supportingPanelContent);
  const prefersReducedMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const focusMode = useFocusStore((s) => s.focusMode);
  const animateStageTransition = resolvedTheme === "light" && !prefersReducedMotion;
  const currentStageDef = LEARNING_STAGES.find((s) => s.id === currentStage) || LEARNING_STAGES[0];
  const stageProgress = (currentStageDef.index / LEARNING_STAGES.length) * 100;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      {/* 1. Master Workspace Header */}
      <div className="flex flex-shrink-0 select-none flex-col border-b border-[var(--border-default)] bg-[var(--surface-panel)]">
        {/* Top title and utility actions (compacted in focus mode) */}
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4",
            focusMode ? "h-9" : "h-14",
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {!focusMode && (
              <>
                <span className="hidden rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:inline-flex">
                  {categoryTitle}
                </span>
                <span className="hidden text-xs text-[var(--text-muted)] sm:inline">/</span>
              </>
            )}
            <h1 className="truncate font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              {topicTitle}
            </h1>
            {!focusMode && (
              <Badge variant="cyan" className="ml-1 hidden text-[10px] sm:inline-flex">
                7-Stage Studio
              </Badge>
            )}
          </div>

          <div className="flex flex-shrink-0 items-center gap-2">
            {/* Prev / Next Stage navigation */}
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5">
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onPrevStage}
                disabled={currentStageDef.index <= 1}
                title="Previous Learning Stage"
                aria-label="Previous learning stage"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-1 font-mono text-xs text-[var(--text-secondary)]">
                {currentStageDef.index} / {LEARNING_STAGES.length}
              </span>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onNextStage}
                disabled={currentStageDef.index >= LEARNING_STAGES.length}
                title="Next Learning Stage"
                aria-label="Next learning stage"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {hasSupportingPanel && (
              <>
                <div className="h-4 w-px bg-[var(--border-subtle)]" />

                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={() => setPanelOpen(!panelOpen)}
                  title={panelOpen ? "Collapse Supporting Panel" : "Expand Supporting Panel"}
                  aria-label={panelOpen ? "Collapse supporting panel" : "Expand supporting panel"}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {panelOpen ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Stage Navigation Bar */}
        <div
          data-ui="stage-navigation"
          className={cn(
            "no-scrollbar flex items-center gap-1.5 overflow-x-auto bg-[var(--surface-subtle)] px-3",
            focusMode ? "py-1" : "py-2",
          )}
        >
          {LEARNING_STAGES.map((st) => {
            const Icon = st.icon;
            const isActive = st.id === currentStage;
            const isCompleted = completedStageIds.includes(st.id);
            const showCompletedIndicator = resolvedTheme === "light" && isCompleted;

            return (
              <button
                key={st.id}
                data-ui="stage-tab"
                data-completed={isCompleted}
                type="button"
                onClick={() => onSelectStage(st.id)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
                  isActive
                    ? "border border-[var(--primary)]/30 bg-[var(--surface-panel)] font-semibold text-[var(--primary)] shadow-sm"
                    : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-md transition-colors",
                    isActive
                      ? "bg-[var(--primary-subtle)] text-[var(--primary)]"
                      : "text-[var(--text-muted)]",
                  )}
                >
                  {showCompletedIndicator ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
                <span className="hidden md:inline">{st.label}</span>
                <span className="md:hidden">{st.shortLabel}</span>
                {isCompleted && <span className="sr-only">Completed</span>}
              </button>
            );
          })}
        </div>

        {/* Stage progress rail */}
        <div className="h-0.5 w-full bg-[var(--border-subtle)]">
          <div
            className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent-cyan)] transition-all duration-500 ease-out"
            style={{ width: `${stageProgress}%` }}
          />
        </div>
      </div>

      {/* 2. Central Visual Experience (Canvas + Supporting Panel) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Central Visual Canvas */}
        <div
          data-ui="workspace-canvas"
          className="relative flex flex-1 flex-col bg-[var(--background)] lg:min-h-0 lg:overflow-hidden"
        >
          {/* Subtle Canvas Dot Grid Pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage: "radial-gradient(var(--text-primary) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          {/* Central Active Stage Canvas */}
          <div
            className={cn(
              "relative flex flex-1 flex-col items-center lg:overflow-y-auto",
              hasSupportingPanel ? "p-4 sm:p-6" : "p-4 sm:p-6 lg:px-10 lg:py-6",
            )}
          >
            <motion.div
              key={currentStage}
              initial={animateStageTransition ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: animateStageTransition ? 0.18 : 0, ease: "easeOut" }}
              className="my-auto flex w-full flex-col items-center"
            >
              {canvasContent}
            </motion.div>
          </div>

          {/* Bottom Timeline Controls (if current stage uses it) */}
          {timelineControls && (
            <div
              data-ui="timeline-controls"
              className="flex flex-shrink-0 select-none flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] bg-[var(--surface-panel)]/95 px-4 py-2.5 backdrop-blur-md"
            >
              {timelineControls}
            </div>
          )}
        </div>

        {/* 3. Supporting Contextual Panel */}
        {hasSupportingPanel && panelOpen && (
          <aside
            aria-label="Supporting stage information"
            className="flex w-full flex-shrink-0 flex-col border-t border-[var(--border-default)] bg-[var(--surface-panel)] transition-all duration-200 lg:w-80 lg:overflow-hidden lg:border-l lg:border-t-0"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--surface-subtle)] px-4 py-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                Stage Guide
              </span>
              <Badge variant="default" className="text-[10px]">
                {currentStageDef.shortLabel}
              </Badge>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">{supportingPanelContent}</div>
          </aside>
        )}
      </div>
    </div>
  );
}
