import * as React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Bot,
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
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { useTheme } from "../../hooks/use-theme";

export type LearningStageId =
  | "concept"
  | "animation"
  | "try_it"
  | "predict"
  | "debug"
  | "quiz"
  | "tutor"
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
  { id: "tutor", index: 7, label: "07 AI Tutor", shortLabel: "AI Tutor", icon: Bot },
  { id: "progress", index: 8, label: "08 Progress", shortLabel: "Progress", icon: Trophy },
];

export interface TopicWorkspaceLayoutProps {
  topicTitle: string;
  categoryTitle: string;
  currentStage: LearningStageId;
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
  const animateStageTransition = resolvedTheme === "light" && !prefersReducedMotion;
  const currentStageDef = LEARNING_STAGES.find((s) => s.id === currentStage) || LEARNING_STAGES[0];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      {/* 1. Master Workspace Header */}
      <div className="flex flex-shrink-0 flex-col border-b border-[var(--border-default)] bg-[var(--surface-panel)] select-none">
        {/* Top title and utility actions */}
        <div className="flex h-12 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {categoryTitle}
            </span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              {topicTitle}
            </h1>
            <Badge variant="cyan" className="text-[10px] hidden sm:inline-flex ml-1">
              8-Stage Studio
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {/* Prev / Next Stage navigation */}
            <div className="flex items-center gap-1">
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
              <span className="text-xs font-mono text-[var(--text-secondary)] px-1">
                {currentStageDef.index} / 8
              </span>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onNextStage}
                disabled={currentStageDef.index >= 8}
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

        {/* Eight-Stage Navigation Bar */}
        <div className="flex items-center overflow-x-auto px-3 py-1.5 gap-1.5 bg-[var(--surface-subtle)] no-scrollbar">
          {LEARNING_STAGES.map((st) => {
            const Icon = st.icon;
            const isActive = st.id === currentStage;

            return (
              <button
                key={st.id}
                data-ui="stage-tab"
                type="button"
                onClick={() => onSelectStage(st.id)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer",
                  isActive
                    ? "bg-[var(--surface-elevated)] text-[var(--primary)] shadow-xs border border-[var(--primary)]/30 font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]",
                )}
              >
                <Icon className={cn("h-3.5 w-3.5", isActive ? "text-[var(--primary)]" : "text-[var(--text-muted)]")} />
                <span className="hidden md:inline">{st.label}</span>
                <span className="md:hidden">{st.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Central Visual Experience (Canvas + Supporting Panel) */}
      <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
        {/* Central Visual Canvas (HERO OF THE EXPERIENCE) */}
        <div
          data-ui="workspace-canvas"
          className="relative flex flex-1 flex-col lg:min-h-0 lg:overflow-hidden bg-[var(--background)]"
        >
          {/* Subtle Canvas Dot Grid Pattern */}
          <div
            className="absolute inset-0 opacity-[0.035] pointer-events-none"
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
            <div className="flex-shrink-0 border-t border-[var(--border-default)] bg-[var(--surface-panel)]/95 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 select-none">
              {timelineControls}
            </div>
          )}
        </div>

        {/* 3. Supporting Contextual Panel (Collapsible, only rendered when provided) */}
        {hasSupportingPanel && panelOpen && (
          <aside
            aria-label="Supporting stage information"
            className="w-full lg:w-80 flex-shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--border-default)] bg-[var(--surface-panel)] flex flex-col lg:overflow-hidden transition-all duration-200"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3 bg-[var(--surface-subtle)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                Stage Guide
              </span>
              <Badge variant="default" className="text-[10px]">
                {currentStageDef.shortLabel}
              </Badge>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {supportingPanelContent}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
