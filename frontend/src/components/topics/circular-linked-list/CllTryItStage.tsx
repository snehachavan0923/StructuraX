import * as React from "react";
import {
  AlertCircle,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Repeat,
  Plus,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import {
  CllOperationType,
  runExecution,
  type ExecutionTrace,
} from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { CllVisualizer } from "./CllVisualizer";
import {
  buildCllTraceFrames,
  type CllAnimationFrame,
} from "./cllTracePlayer";

export interface CllTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

function makeDisplaySnapshot(values: number[]): CllAnimationFrame {
  const nodes = values.map((v, i) => ({
    id: `node-${i}`,
    value: v,
    address: `0x${((i + 1) * 16).toString(16).toUpperCase()}`,
    nextId:
      values.length === 1
        ? "node-0"
        : i + 1 < values.length
          ? `node-${i + 1}`
          : "node-0",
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
        ? "Circular list is empty (head = NULL, tail = NULL). Choose an operation below to run on the native C engine."
        : values.length === 1
          ? "Single-node circular list (node-0 points to node-0). Invariant verified."
          : `Circular linked list with ${values.length} nodes (tail points back to head). Ready for native C execution.`,
    pointerSummary:
      nodes.length > 0
        ? `head → ${nodes[0].value} | tail → ${nodes[nodes.length - 1].value}`
        : "head → NULL | tail → NULL",
    headId,
    tailId,
    nodes,
    pointers: { tail: tailId },
    highlightedEdgeFromId: null,
    isSelfLoop: values.length === 1,
    cycleClosed: values.length > 0,
  };
}

export function CllTryItStage({
  executedOps,
  onOperationExecuted,
}: CllTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentList, setCurrentList] = React.useState<number[]>([10, 20, 30]);
  const [valueInput, setValueInput] = React.useState<string>("25");
  const [positionInput, setPositionInput] = React.useState<string>("1");
  const [frames, setFrames] = React.useState<CllAnimationFrame[]>(() => [
    makeDisplaySnapshot([10, 20, 30]),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [lastTraceInfo, setLastTraceInfo] = React.useState<string>("Synced via C11 engine");

  const syncDisplay = React.useCallback(async (listValues: number[]) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const trace = await runExecution({
        topic: "circular_linked_list",
        operation: CllOperationType.DISPLAY,
        current_list: listValues,
      });
      const built = buildCllTraceFrames(trace);
      setFrames(built);
      setStepIdx(built.length - 1);
      setLastTraceInfo(`C11 trace (${trace.events.length} events)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to reach backend C engine.";
      setErrorMsg(msg);
      setFrames([makeDisplaySnapshot(listValues)]);
      setStepIdx(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial sync on mount
  React.useEffect(() => {
    void syncDisplay(currentList);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-play timer for current trace
  React.useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const interval = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, prefersReducedMotion ? 1600 : 1100);
    return () => window.clearInterval(interval);
  }, [isPlaying, frames.length, prefersReducedMotion]);

  const executeOp = async (
    opType: number,
    opName: string,
    val?: number,
    pos?: number,
  ) => {
    setIsPlaying(false);
    setIsLoading(true);
    setErrorMsg(null);

    const intVal = val ?? (parseInt(valueInput, 10) || 0);
    const intPos = pos ?? (parseInt(positionInput, 10) || 0);

    try {
      const trace: ExecutionTrace = await runExecution({
        topic: "circular_linked_list",
        operation: opType,
        current_list: currentList,
        value: intVal,
        position: intPos,
      });

      const built = buildCllTraceFrames(trace, {
        requestedValue: intVal,
        requestedPosition: intPos,
      });

      setFrames(built);
      setStepIdx(0);
      setIsPlaying(true);

      const nextList = trace.final_state.nodes ?? [];
      setCurrentList(nextList);
      setLastTraceInfo(`Executed ${opName} (${trace.events.length} C events)`);
      onOperationExecuted(opName);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to execute C operation.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetList = (vals: number[]) => {
    setIsPlaying(false);
    setCurrentList(vals);
    void syncDisplay(vals);
  };

  const currentFrame =
    frames.length > 0 ? frames[Math.min(stepIdx, frames.length - 1)] : makeDisplaySnapshot(currentList);

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-6">
      {/* Top Banner */}
      <div className="w-full flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-[var(--accent-cyan)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 03: Try It Yourself Sandbox
            </h2>
            <Badge variant="cyan">Native C11 Engine</Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Run real operations against the compiled C DSA engine. Every click executes CFFI and emits JSON trace events.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-muted)] hidden sm:inline">Presets:</span>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-xs font-mono"
            onClick={() => handleResetList([10, 20, 30])}
            disabled={isLoading}
          >
            [10, 20, 30]
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-xs font-mono"
            onClick={() => handleResetList([42])}
            disabled={isLoading}
            title="Single-node self-loop"
          >
            [42] (Self-Loop)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 text-xs font-mono text-[var(--error)] hover:text-[var(--error)]"
            onClick={() => handleResetList([])}
            disabled={isLoading}
          >
            Clear (Empty)
          </Button>
        </div>
      </div>

      {/* Visualizer Canvas */}
      <div className="w-full space-y-3">
        {errorMsg && (
          <div
            role="alert"
            className="w-full rounded-xl border border-[var(--error)]/50 bg-[var(--error-subtle)]/20 p-4 text-xs text-[var(--error)] flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <CllVisualizer
          frame={currentFrame}
          engineLabel={`${lastTraceInfo} • Frame ${stepIdx + 1}/${frames.length}`}
        />

        {/* Animation Playback Bar */}
        <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <Button
              size="iconSm"
              variant="ghost"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(0);
              }}
              disabled={frames.length <= 1}
              aria-label="Rewind to start"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="iconSm"
              variant="ghost"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.max(0, p - 1));
              }}
              disabled={stepIdx <= 0}
              aria-label="Previous step"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="iconSm"
              variant="primary"
              onClick={() => setIsPlaying((p) => !p)}
              disabled={frames.length <= 1}
              aria-label={isPlaying ? "Pause animation" : "Play animation"}
              className="h-7 w-7 rounded-full"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 ml-0.5" />
              )}
            </Button>
            <Button
              size="iconSm"
              variant="ghost"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((p) => Math.min(frames.length - 1, p + 1));
              }}
              disabled={stepIdx >= frames.length - 1}
              aria-label="Next step"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </Button>
            <span className="font-mono text-[11px] text-[var(--text-muted)] ml-2">
              Step {stepIdx + 1} / {frames.length}
            </span>
          </div>

          <div className="text-[11px] text-[var(--text-secondary)] font-mono">
            Current list: [{currentList.join(", ")}] ({currentList.length} nodes)
          </div>
        </div>
      </div>

      {/* Operation Controls Panel */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
            Native C Operations Controls
          </h3>
          <span className="text-xs text-[var(--text-muted)]">
            {executedOps.length} operations executed this session
          </span>
        </div>

        {/* Value and Position Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="cll-value-input" className="text-xs font-mono text-[var(--text-muted)] min-w-[50px]">
              Value:
            </label>
            <input
              id="cll-value-input"
              type="number"
              value={valueInput}
              onChange={(e) => setValueInput(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-cyan)]"
              placeholder="e.g. 25"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="cll-pos-input" className="text-xs font-mono text-[var(--text-muted)] min-w-[55px]">
              Position:
            </label>
            <input
              id="cll-pos-input"
              type="number"
              min="0"
              max={currentList.length}
              value={positionInput}
              onChange={(e) => setPositionInput(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-cyan)]"
              placeholder="0 to N"
            />
          </div>
        </div>

        {/* Buttons Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {/* Insert Front */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={() => executeOp(CllOperationType.INSERT_FRONT, "INSERT_FRONT")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            <span>Insert Front</span>
          </Button>

          {/* Insert Back */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={() => executeOp(CllOperationType.INSERT_BACK, "INSERT_BACK")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            <span>Insert Back</span>
          </Button>

          {/* Insert At Position */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={() => executeOp(CllOperationType.INSERT_AT, "INSERT_AT")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            <span>Insert at Pos</span>
          </Button>

          {/* Search */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading || currentList.length === 0}
            onClick={() => executeOp(CllOperationType.SEARCH, "SEARCH")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs"
          >
            <Search className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>Search Value</span>
          </Button>

          {/* Delete Front */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading || currentList.length === 0}
            onClick={() => executeOp(CllOperationType.DELETE_FRONT, "DELETE_FRONT")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs text-[var(--error)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Front</span>
          </Button>

          {/* Delete Back */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading || currentList.length === 0}
            onClick={() => executeOp(CllOperationType.DELETE_BACK, "DELETE_BACK")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs text-[var(--error)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Back</span>
          </Button>

          {/* Delete At Position */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading || currentList.length === 0}
            onClick={() => executeOp(CllOperationType.DELETE_AT, "DELETE_AT")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs text-[var(--error)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete at Pos</span>
          </Button>

          {/* Traverse Full Cycle */}
          <Button
            variant="primary"
            size="sm"
            disabled={isLoading || currentList.length === 0}
            onClick={() => executeOp(CllOperationType.TRAVERSE, "TRAVERSE")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs font-semibold"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Traverse Cycle</span>
          </Button>

          {/* Reverse Circular List */}
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading || currentList.length <= 1}
            onClick={() => executeOp(CllOperationType.REVERSE, "REVERSE")}
            className="flex items-center justify-center gap-1.5 h-9 text-xs col-span-2 sm:col-span-4"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--secondary)]" />
            <span>Reverse Circular List (Invert Invariants)</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
