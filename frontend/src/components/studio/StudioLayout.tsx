import * as React from "react";
import {
  Code2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Terminal,
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";

export interface StudioLayoutProps {
  topicTitle: string;
  categoryTitle: string;
  badge?: string;
  canvasContent?: React.ReactNode;
  inspectorContent?: React.ReactNode;
  cCodeContent?: React.ReactNode;
  controlsContent?: React.ReactNode;
  currentStep?: number;
  totalSteps?: number;
  isPlaying?: boolean;
  onPlayToggle?: () => void;
  onStepForward?: () => void;
  onStepBackward?: () => void;
  onReset?: () => void;
  speed?: number;
  onSpeedChange?: (speed: number) => void;
}

export function StudioLayout({
  topicTitle,
  categoryTitle,
  badge = "Native Engine",
  canvasContent,
  inspectorContent,
  cCodeContent,
  controlsContent,
  currentStep = 0,
  totalSteps = 1,
  isPlaying = false,
  onPlayToggle,
  onStepForward,
  onStepBackward,
  onReset,
  speed = 1,
  onSpeedChange,
}: StudioLayoutProps) {
  const [inspectorOpen, setInspectorOpen] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"inspector" | "code">("inspector");

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      {/* 1. Stage Topbar */}
      <div className="flex h-12 items-center justify-between border-b border-[var(--border-default)] bg-[var(--surface-panel)] px-4 select-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] font-medium">
              {categoryTitle}
            </span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <h1 className="text-sm font-semibold text-[var(--text-primary)]">
              {topicTitle}
            </h1>
          </div>
          <Badge variant="cyan" className="font-mono text-[10px]">
            {badge}
          </Badge>
        </div>

        {/* Operation Controls Bar Slot */}
        <div className="flex items-center gap-2">
          {controlsContent}

          <Button
            variant="ghost"
            size="iconSm"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            title={inspectorOpen ? "Hide Inspector" : "Show Inspector"}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {inspectorOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* 2. Middle Area: Canvas + Inspector */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Canvas Area */}
        <div className="relative flex flex-1 flex-col overflow-hidden bg-[var(--background)]">
          {/* Subtle Canvas Dot Grid Pattern */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(var(--text-primary) 1px, transparent 1px)`,
              backgroundSize: "24px 24px",
            }}
          />

          {/* Actual Visualizer Content Slot */}
          <div className="relative flex flex-1 items-center justify-center p-6 overflow-auto">
            {canvasContent || (
              <div className="text-center space-y-3 max-w-md">
                <div className="inline-flex h-12 w-12 rounded-xl bg-[var(--primary-subtle)] border border-[var(--primary)]/20 items-center justify-center text-[var(--primary)] mb-1">
                  <Terminal className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {topicTitle} Studio
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  The visualizer canvas foundation is active. In subsequent phases, native C execution traces will render dynamic pointer mutations here.
                </p>
              </div>
            )}
          </div>

          {/* 3. Bottom Timeline Scrubber Deck */}
          <div className="h-14 border-t border-[var(--border-default)] bg-[var(--surface-panel)]/90 backdrop-blur-md px-4 flex items-center justify-between select-none">
            {/* Playback action buttons */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onReset}
                title="Reset animation"
                className="text-[var(--text-secondary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onStepBackward}
                disabled={currentStep <= 0}
                title="Step backward"
                className="text-[var(--text-secondary)]"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="primary"
                size="iconSm"
                onClick={onPlayToggle}
                title={isPlaying ? "Pause" : "Play"}
                className="h-8 w-8 rounded-full"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 ml-0.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={onStepForward}
                disabled={currentStep >= totalSteps - 1}
                title="Step forward"
                className="text-[var(--text-secondary)]"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Step Counter & Progress bar */}
            <div className="flex flex-1 items-center max-w-md mx-6 gap-3">
              <span className="text-xs font-mono text-[var(--text-muted)] w-12 text-right">
                {currentStep + 1} / {Math.max(totalSteps, 1)}
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-cyan)] transition-all duration-150"
                  style={{
                    width: `${totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
                Speed:
              </span>
              <div className="flex items-center rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5">
                {[0.5, 1, 2].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSpeedChange?.(s)}
                    className={cn(
                      "px-2 py-0.5 rounded text-[11px] font-mono transition-colors",
                      speed === s
                        ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Right Inspector Panel */}
        {inspectorOpen && (
          <div className="w-80 flex-shrink-0 border-l border-[var(--border-default)] bg-[var(--surface-panel)] flex flex-col overflow-hidden">
            {/* Inspector Tab Switcher */}
            <div className="flex border-b border-[var(--border-default)]">
              <button
                type="button"
                onClick={() => setActiveTab("inspector")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-medium border-b-2 transition-colors",
                  activeTab === "inspector"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                )}
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("code")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-medium border-b-2 transition-colors",
                  activeTab === "code"
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                )}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>C Code</span>
              </button>
            </div>

            {/* Inspector Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeTab === "inspector" ? (
                inspectorContent || (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                        Active Pointers
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] font-mono">
                        head: <span className="text-[var(--accent-cyan)]">0x0 (NULL)</span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                        Memory Metrics
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] space-y-1">
                        <div>Nodes allocated: 0</div>
                        <div>Heap bytes: 0 B</div>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                cCodeContent || (
                  <div className="rounded-lg border border-[var(--border-default)] bg-[#05080e] p-3 text-xs font-mono text-[var(--text-secondary)] overflow-x-auto">
                    <span className="text-[var(--text-muted)]">// Native C implementation</span>
                    <br />
                    <span className="text-[var(--secondary)]">#include</span>{" "}
                    <span className="text-[var(--success)]">&lt;structurax_engine.h&gt;</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
