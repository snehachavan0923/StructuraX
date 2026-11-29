import * as React from "react";
import {
  AlertCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import {
  SllOperationType,
  runExecution,
  type ExecutionTrace,
} from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { SllVisualizer } from "./SllVisualizer";
import {
  buildSllTraceFrames,
  type SllAnimationFrame,
} from "./sllTracePlayer";

export interface SllTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

function makeDisplaySnapshot(values: number[]): SllAnimationFrame {
  const nodes = values.map((v, i) => ({
    id: `node-${i}`,
    value: v,
    address: `0x${((i + 1) * 0x10).toString(16).toUpperCase()}`,
    nextId: i + 1 < values.length ? `node-${i + 1}` : null,
    role: "normal" as const,
  }));
  return {
    stepIndex: 0,
    eventType: "INITIAL_STATE",
    stepLabel: "Ready",
    explanation:
      values.length === 0
        ? "List is empty (head points to NULL). Choose an operation below to run on the native C engine."
        : `Current list has ${values.length} node(s). Choose any operation below to run on the native C engine.`,
    pointerSummary: values.length > 0 ? `head → ${values[0]}` : "head → NULL",
    headId: nodes.length > 0 ? nodes[0].id : null,
    nodes,
    pointers: {},
    highlightedEdgeFromId: null,
  };
}

export function SllTryItStage({
  executedOps,
  onOperationExecuted,
}: SllTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentList, setCurrentList] = React.useState<number[]>([10, 20, 30]);
  const [valueInput, setValueInput] = React.useState<string>("25");
  const [positionInput, setPositionInput] = React.useState<string>("1");
  const [frames, setFrames] = React.useState<SllAnimationFrame[]>(() => [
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
        topic: "singly_linked_list",
        operation: SllOperationType.DISPLAY,
        current_list: listValues,
      });
      const built = buildSllTraceFrames(trace);
      setFrames(built);
      setStepIdx(built.length - 1);
      setLastTraceInfo(`C11 trace (${trace.events.length} events)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach the backend C engine.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void syncDisplay([10, 20, 30]);
  }, [syncDisplay]);

  // Auto-advance animation frames after executing an operation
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
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, frames.length]);

  const executeNativeOp = async (
    operation: SllOperationType,
    opTag: string,
    opts?: { listOverride?: number[]; value?: number; position?: number },
  ) => {
    const listToSend = opts?.listOverride ?? currentList;
    const parsedValue = opts?.value ?? Number.parseInt(valueInput, 10);
    const parsedPosition = opts?.position ?? Number.parseInt(positionInput, 10);

    if (
      (operation === SllOperationType.INSERT_FRONT ||
        operation === SllOperationType.INSERT_BACK ||
        operation === SllOperationType.INSERT_AT ||
        operation === SllOperationType.SEARCH) &&
      !Number.isInteger(parsedValue)
    ) {
      setErrorMsg("Please enter a valid integer value.");
      return;
    }

    if (
      (operation === SllOperationType.INSERT_AT ||
        operation === SllOperationType.DELETE_AT) &&
      !Number.isInteger(parsedPosition)
    ) {
      setErrorMsg("Please enter a valid integer position (0 or greater).");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setIsPlaying(false);

    try {
      const trace: ExecutionTrace = await runExecution({
        topic: "singly_linked_list",
        operation,
        current_list: listToSend,
        value: Number.isInteger(parsedValue) ? parsedValue : 0,
        position: Number.isInteger(parsedPosition) ? parsedPosition : 0,
      });

      const built = buildSllTraceFrames(trace, {
        requestedValue: Number.isInteger(parsedValue) ? parsedValue : 0,
        requestedPosition: Number.isInteger(parsedPosition) ? parsedPosition : 0,
      });

      setFrames(built);
      if (trace.validation.valid && Array.isArray(trace.final_state?.nodes)) {
        setCurrentList(trace.final_state.nodes);
      }

      if (prefersReducedMotion) {
        setStepIdx(built.length - 1);
        setIsPlaying(false);
      } else {
        setStepIdx(built.length > 1 ? 1 : 0);
        setIsPlaying(built.length > 2);
      }

      setLastTraceInfo(
        `${trace.operation} • ${trace.events.length} C trace events • ${
          trace.validation.valid ? "Valid" : "Blocked"
        }`,
      );
      onOperationExecuted(opTag);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not connect to the FastAPI C engine.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const applyPreset = async (values: number[], tag: string) => {
    setCurrentList(values);
    setIsPlaying(false);
    await syncDisplay(values);
    onOperationExecuted(tag);
  };

  const activeFrame = frames[Math.min(stepIdx, frames.length - 1)] ?? makeDisplaySnapshot(currentList);

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-4">
      {/* Network Error Banner (if backend unreachable) */}
      {errorMsg && (
        <div
          role="alert"
          className="w-full rounded-xl border border-[var(--error)]/50 bg-[var(--error-subtle)]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 text-[var(--error)]">
            <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => void syncDisplay(currentList)}>
            Retry
          </Button>
        </div>
      )}

      {/* Central Native-Trace Visualizer */}
      <SllVisualizer
        frame={activeFrame}
        engineLabel={`Native C11 Engine • ${lastTraceInfo}`}
      />

      {/* Inline Step Scrubber for Operation Trace */}
      {frames.length > 1 && (
        <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <Button
              size="iconSm"
              variant="ghost"
              aria-label="Reset trace playback"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(0);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="iconSm"
              variant="ghost"
              aria-label="Previous trace step"
              disabled={stepIdx <= 0}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.max(0, p - 1));
              }}
            >
              <SkipBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="iconSm"
              variant="primary"
              aria-label={isPlaying ? "Pause trace playback" : "Play trace playback"}
              onClick={() => setIsPlaying((p) => !p)}
              className="h-7 w-7 rounded-full"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 ml-0.5" />
              )}
            </Button>
            <Button
              size="iconSm"
              variant="ghost"
              aria-label="Next trace step"
              disabled={stepIdx >= frames.length - 1}
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.min(frames.length - 1, p + 1));
              }}
            >
              <SkipForward className="h-3.5 w-3.5" />
            </Button>
          </div>

          <span className="text-xs font-mono text-[var(--text-secondary)]">
            Trace Step {stepIdx + 1} / {frames.length}
          </span>
        </div>
      )}

      {/* Interactive Operations Control Panel */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-4 text-left">
        {/* Top Inputs + Quick Presets */}
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="sll-val-input"
                className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1"
              >
                Node Value
              </label>
              <input
                id="sll-val-input"
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="h-8 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="sll-pos-input"
                className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1"
              >
                Position (0..{currentList.length})
              </label>
              <input
                id="sll-pos-input"
                type="number"
                value={positionInput}
                onChange={(e) => setPositionInput(e.target.value)}
                className="h-8 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--text-muted)] mr-1">List Presets:</span>
            <Button
              size="sm"
              variant="outline"
              disabled={isLoading}
              onClick={() => void executeNativeOp(SllOperationType.CREATE, "create")}
            >
              Create Empty
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={isLoading}
              onClick={() => void applyPreset([42], "preset_single")}
            >
              Single [42]
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={isLoading}
              onClick={() => void applyPreset([10, 20, 30], "preset_sample")}
            >
              Reset [10,20,30]
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={isLoading}
              onClick={() => void applyPreset([10, 20, 10], "preset_dups")}
            >
              Duplicates [10,20,10]
            </Button>
          </div>
        </div>

        {/* Operation Groups */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Insert */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              Insert
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="primary"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.INSERT_FRONT, "insert_front")}
              >
                Insert Front
              </Button>
              <Button
                size="sm"
                variant="subtle"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.INSERT_BACK, "insert_back")}
              >
                Insert End
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.INSERT_AT, "insert_at")}
              >
                Insert at Pos
              </Button>
            </div>
          </div>

          {/* Delete */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--error)]">
              Delete
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.DELETE_FRONT, "delete_front")}
              >
                Delete Front
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.DELETE_BACK, "delete_back")}
              >
                Delete End
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.DELETE_AT, "delete_at")}
              >
                Delete at Pos
              </Button>
            </div>
          </div>

          {/* Search, Traverse & Reverse */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
              Search, Traverse &amp; Reverse
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="subtle"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.SEARCH, "search")}
              >
                Search Value
              </Button>
              <Button
                size="sm"
                variant="subtle"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.TRAVERSE, "traverse")}
              >
                Traverse
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeNativeOp(SllOperationType.DISPLAY, "display")}
              >
                Display
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={isLoading}
                onClick={() =>
                  void executeNativeOp(SllOperationType.REVERSE_ITERATIVE, "reverse_iterative")
                }
              >
                Reverse (Iterative)
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() =>
                  void executeNativeOp(SllOperationType.REVERSE_RECURSIVE, "reverse_recursive")
                }
              >
                Reverse (Recursive)
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>
            Current list: <code className="font-mono text-[var(--text-primary)]">[{currentList.join(", ")}]</code> ({currentList.length} node{currentList.length === 1 ? "" : "s"})
          </span>
          <Badge variant="default" className="text-[10px]">
            {executedOps.length} operation{executedOps.length === 1 ? "" : "s"} practiced
          </Badge>
        </div>
      </div>
    </div>
  );
}
