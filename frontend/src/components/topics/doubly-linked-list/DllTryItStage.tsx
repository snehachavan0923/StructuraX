import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import {
  DllOperationType,
  runExecution,
  type ExecutionTrace,
} from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { DllVisualizer } from "./DllVisualizer";
import {
  buildDllTraceFrames,
  type DllAnimationFrame,
} from "./dllTracePlayer";

export interface DllTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

function makeDisplaySnapshot(values: number[]): DllAnimationFrame {
  const nodes = values.map((v, i) => ({
    id: `node-${i}`,
    value: v,
    address: `node-${i}`,
    prevId: i > 0 ? `node-${i - 1}` : null,
    nextId: i + 1 < values.length ? `node-${i + 1}` : null,
    role: "normal" as const,
  }));
  const headId = nodes.length > 0 ? nodes[0].id : null;
  const tailId = nodes.length > 0 ? nodes[nodes.length - 1].id : null;

  return {
    stepIndex: 0,
    eventType: "INITIAL_STATE",
    stepLabel: "Ready",
    explanation:
      values.length === 0
        ? "List is empty (both head and tail point to NULL). Select an operation below to run on the native C11 engine."
        : `Current list has ${values.length} node(s). Select an operation below to run on the native C11 engine.`,
    pointerSummary:
      nodes.length > 0
        ? `head → ${nodes[0].value} | tail → ${nodes[nodes.length - 1].value}`
        : "head → NULL | tail → NULL",
    headId,
    tailId,
    nodes,
    pointers: {},
    highlightedEdge: null,
    traversalDirection: null,
  };
}

export function DllTryItStage({
  executedOps,
  onOperationExecuted,
}: DllTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentList, setCurrentList] = React.useState<number[]>([10, 20, 30]);
  const [valueInput, setValueInput] = React.useState<string>("25");
  const [positionInput, setPositionInput] = React.useState<string>("1");
  const [targetInput, setTargetInput] = React.useState<string>("20");
  const [frames, setFrames] = React.useState<DllAnimationFrame[]>(() => [
    makeDisplaySnapshot([10, 20, 30]),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [lastTraceInfo, setLastTraceInfo] = React.useState<string>("Synced via C11 engine");

  // Initial verify sync via DISPLAY on mount
  const syncDisplay = React.useCallback(async (listValues: number[]) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const trace = await runExecution({
        topic: "doubly_linked_list",
        operation: DllOperationType.DISPLAY,
        current_list: listValues,
      });
      const built = buildDllTraceFrames(trace);
      setFrames(built);
      setStepIdx(built.length - 1);
      setLastTraceInfo(`C11 trace (${trace.events.length} events)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach backend C engine.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void syncDisplay([10, 20, 30]);
  }, [syncDisplay]);

  // Auto-advance frames when playing
  React.useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1200);
    return () => window.clearInterval(timer);
  }, [isPlaying, frames, prefersReducedMotion]);

  // Execute native operation
  const handleExecuteOperation = async (
    opType: DllOperationType,
    opName: string,
    overrideVal?: number,
    overridePos?: number,
    overrideTarget?: number,
  ) => {
    setIsPlaying(false);
    setErrorMsg(null);

    const val = overrideVal ?? (Number.parseInt(valueInput, 10) || 0);
    const pos = overridePos ?? (Number.parseInt(positionInput, 10) || 0);
    const target = overrideTarget ?? (Number.parseInt(targetInput, 10) || 0);

    const needsIntegerValue =
      opType === DllOperationType.INSERT_FRONT ||
      opType === DllOperationType.INSERT_BACK ||
      opType === DllOperationType.INSERT_AT ||
      opType === DllOperationType.INSERT_BEFORE ||
      opType === DllOperationType.INSERT_AFTER ||
      opType === DllOperationType.SEARCH ||
      opType === DllOperationType.MERGE;
    if (needsIntegerValue && !Number.isInteger(Number.parseInt(valueInput, 10))) {
      setErrorMsg("Please enter a valid integer value.");
      return;
    }

    const needsTarget =
      opType === DllOperationType.INSERT_BEFORE ||
      opType === DllOperationType.INSERT_AFTER ||
      opType === DllOperationType.DELETE_VALUE;
    if (needsTarget && !Number.isInteger(Number.parseInt(targetInput, 10))) {
      setErrorMsg("Please enter a valid integer target value.");
      return;
    }

    // Client-side quick boundary checks
    if (
      (opType === DllOperationType.DELETE_FRONT ||
        opType === DllOperationType.DELETE_BACK ||
        opType === DllOperationType.DELETE_AT ||
        opType === DllOperationType.DELETE_VALUE) &&
      currentList.length === 0
    ) {
      setErrorMsg("Cannot delete from an empty list. Insert a node first.");
      return;
    }

    if (
      (opType === DllOperationType.INSERT_BEFORE ||
        opType === DllOperationType.INSERT_AFTER) &&
      currentList.length === 0
    ) {
      setErrorMsg("Cannot insert relative to a target in an empty list. Insert a node first.");
      return;
    }

    if (opType === DllOperationType.DELETE_AT) {
      if (pos < 0 || pos >= currentList.length) {
        setErrorMsg(
          `Position ${pos} is invalid. Valid indices for deletion are 0 to ${currentList.length - 1}.`,
        );
        return;
      }
    }

    if (opType === DllOperationType.INSERT_AT) {
      if (pos < 0 || pos > currentList.length) {
        setErrorMsg(
          `Position ${pos} is invalid. Valid indices for insertion are 0 to ${currentList.length}.`,
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      const trace: ExecutionTrace = await runExecution({
        topic: "doubly_linked_list",
        operation: opType,
        current_list: currentList,
        value: val,
        position: pos,
        target_value: target,
      });

      if (!trace.validation.valid) {
        setErrorMsg(trace.validation.message || "Operation rejected by C engine.");
      }

      const built = buildDllTraceFrames(trace, {
        requestedValue: val,
        requestedPosition: pos,
      });
      setFrames(built);
      if (prefersReducedMotion) {
        setStepIdx(built.length - 1);
        setIsPlaying(false);
      } else {
        setStepIdx(built.length > 1 ? 1 : 0);
        setIsPlaying(built.length > 2);
      }

      if (trace.validation.valid && Array.isArray(trace.final_state.nodes)) {
        setCurrentList(trace.final_state.nodes);
      }
      setLastTraceInfo(
        `${opName} • ${trace.events.length} C trace events • ${trace.validation.valid ? "Valid" : "Blocked"}`,
      );
      onOperationExecuted(opName);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error executing native C DLL operation.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Preset loaders
  const handleLoadPreset = (presetValues: number[], presetLabel: string) => {
    setIsPlaying(false);
    setErrorMsg(null);
    setCurrentList(presetValues);
    void syncDisplay(presetValues);
    onOperationExecuted(`preset_${presetLabel}`);
  };

  const safeIdx = Math.min(Math.max(0, stepIdx), Math.max(0, frames.length - 1));
  const currentFrame = frames[safeIdx] ?? makeDisplaySnapshot(currentList);

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Top Header & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Interactive Doubly Linked List Workspace
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {executedOps.length} operations executed on native C11 engine
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)] mr-1">
            Presets:
          </span>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 px-2.5"
            onClick={() => handleLoadPreset([], "empty")}
          >
            Empty []
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 px-2.5"
            onClick={() => handleLoadPreset([42], "single")}
          >
            Single [42]
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 px-2.5"
            onClick={() => handleLoadPreset([10, 20, 30], "multi")}
          >
            Reset [10, 20, 30]
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 px-2.5"
            onClick={() => handleLoadPreset([15, 25, 15], "duplicates")}
          >
            Duplicates [15, 25, 15]
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 w-full rounded-xl border border-[var(--error)]/40 bg-[var(--error-subtle)]/25 p-3 text-xs text-[var(--error)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="flex-1">{errorMsg}</p>
          <Button
            size="sm"
            variant="ghost"
            className="text-xs h-6 px-2 text-[var(--error)]"
            onClick={() => setErrorMsg(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Central Interactive Visualizer */}
      <DllVisualizer
        frame={currentFrame}
        engineLabel={
          isLoading ? "Executing on C Engine..." : `Native C11 Engine • ${lastTraceInfo}`
        }
      />

      {/* Timeline Scrubber & Step Controls */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setStepIdx(0)}
            disabled={stepIdx <= 0 || isLoading}
            title="Jump to Start"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((p) => Math.max(0, p - 1));
            }}
            disabled={stepIdx <= 0 || isLoading}
            title="Step Backward"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant={isPlaying ? "subtle" : "outline"}
            onClick={() => {
              if (stepIdx >= frames.length - 1) setStepIdx(0);
              setIsPlaying((p) => !p);
            }}
            disabled={frames.length <= 1 || isLoading}
            title={isPlaying ? "Pause" : "Play Trace"}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((p) => Math.min(frames.length - 1, p + 1));
            }}
            disabled={stepIdx >= frames.length - 1 || isLoading}
            title="Step Forward"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setStepIdx(frames.length - 1)}
            disabled={stepIdx >= frames.length - 1 || isLoading}
            title="Jump to End"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Step Scrubber Slider */}
        <div className="flex items-center gap-3 flex-1 min-w-[160px] max-w-xs">
          <span className="text-[11px] font-mono text-[var(--text-muted)] whitespace-nowrap">
            Step {safeIdx + 1} / {frames.length}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={safeIdx}
            onChange={(e) => {
              setIsPlaying(false);
              setStepIdx(Number.parseInt(e.target.value, 10));
            }}
            className="w-full accent-[var(--accent-cyan)] cursor-pointer"
            aria-label="Animation step slider"
          />
        </div>

        <Badge variant="cyan" className="font-mono text-[10px]">
          {frames.length > 1 ? `${frames.length} Frame Timeline` : "1 Frame Ready"}
        </Badge>
      </div>

      {/* Operation Command Control Center */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 space-y-4 shadow-sm text-left">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            C11 Operations Control Center
          </span>
          {/* Inputs for Value & Position */}
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">Value:</span>
              <input
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="w-16 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-bold text-[var(--text-primary)]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">Position:</span>
              <input
                type="number"
                value={positionInput}
                onChange={(e) => setPositionInput(e.target.value)}
                className="w-14 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-bold text-[var(--text-primary)]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">Target:</span>
              <input
                type="number"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-14 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-bold text-[var(--text-primary)]"
              />
            </label>
          </div>
        </div>

        {/* Action Buttons Grouped */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Insertion Group */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2">
            <span className="text-[11px] font-bold text-[var(--accent-cyan)] block">
              1. Insertions
            </span>
            <div className="flex flex-col gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.INSERT_FRONT,
                    "Insert Front",
                  )
                }
              >
                Insert Front ({valueInput || 0})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.INSERT_BACK,
                    "Insert Back",
                  )
                }
              >
                Insert Back ({valueInput || 0})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.INSERT_AT,
                    "Insert at Position",
                  )
                }
              >
                Insert at Pos {positionInput || 0}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading || currentList.length === 0}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.INSERT_BEFORE,
                    "Insert Before Target",
                  )
                }
              >
                Insert Before {targetInput || 0}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading || currentList.length === 0}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.INSERT_AFTER,
                    "Insert After Target",
                  )
                }
              >
                Insert After {targetInput || 0}
              </Button>
            </div>
          </div>

          {/* Deletion Group */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2">
            <span className="text-[11px] font-bold text-[var(--error)] block">
              2. Deletions
            </span>
            <div className="flex flex-col gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8 text-[var(--error)] hover:bg-[var(--error-subtle)]/20"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.DELETE_FRONT,
                    "Delete Front",
                  )
                }
              >
                <Trash2 className="h-3 w-3 mr-1.5" /> Delete Front
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8 text-[var(--error)] hover:bg-[var(--error-subtle)]/20"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.DELETE_BACK,
                    "Delete Back",
                  )
                }
              >
                <Trash2 className="h-3 w-3 mr-1.5" /> Delete Back
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8 text-[var(--error)] hover:bg-[var(--error-subtle)]/20"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.DELETE_AT,
                    "Delete at Position",
                  )
                }
              >
                <Trash2 className="h-3 w-3 mr-1.5" /> Delete at Pos {positionInput || 0}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8 text-[var(--error)] hover:bg-[var(--error-subtle)]/20"
                disabled={isLoading || currentList.length === 0}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.DELETE_VALUE,
                    "Delete Value",
                  )
                }
              >
                <Trash2 className="h-3 w-3 mr-1.5" /> Delete Value {targetInput || 0}
              </Button>
            </div>
          </div>

          {/* Traversal & Search Group */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2">
            <span className="text-[11px] font-bold text-[var(--secondary)] block">
              3. Traversal & Search
            </span>
            <div className="flex flex-col gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.TRAVERSE_FORWARD,
                    "Traverse Forward",
                  )
                }
              >
                <ArrowRight className="h-3 w-3 mr-1.5 text-[var(--accent-cyan)]" /> Traverse Forward
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.TRAVERSE_BACKWARD,
                    "Traverse Backward",
                  )
                }
              >
                <ArrowLeft className="h-3 w-3 mr-1.5 text-[var(--secondary)]" /> Traverse Backward
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.SEARCH,
                    "Search Value",
                  )
                }
              >
                <Search className="h-3 w-3 mr-1.5" /> Search ({valueInput || 0})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() => {
                  void syncDisplay(currentList);
                  onOperationExecuted("Display List");
                }}
              >
                Display List
              </Button>
            </div>
          </div>

          {/* Transformation Group */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 space-y-2">
            <span className="text-[11px] font-bold text-[var(--warning)] block">
              4. Structure &amp; Reversal
            </span>
            <div className="flex flex-col gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.CREATE,
                    "Create Empty",
                    0,
                    0,
                    0,
                  )
                }
              >
                Create Empty
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.REVERSE,
                    "Reverse List",
                  )
                }
              >
                <RotateCcw className="h-3 w-3 mr-1.5 text-[var(--warning)]" /> Reverse DLL
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-start text-xs h-8"
                disabled={isLoading}
                onClick={() =>
                  handleExecuteOperation(
                    DllOperationType.MERGE,
                    "Merge Second List",
                  )
                }
              >
                Merge Second List ({valueInput || 0})
              </Button>
              <p className="text-[10px] text-[var(--text-muted)] pt-1 leading-snug">
                Inverts list by swapping `prev` and `next` pointers on every node.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
