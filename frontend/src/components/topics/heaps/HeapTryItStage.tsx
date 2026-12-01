import * as React from "react";
import {
  AlertCircle,
  ArrowUpFromLine,
  Eye,
  Hammer,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Button } from "../../ui/button";
import { HeapOperationType, runExecution } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { HeapVisualizer } from "./HeapVisualizer";
import {
  buildHeapTraceFrames,
  type HeapAnimationFrame,
  type HeapImplMode,
} from "./heapTracePlayer";

export interface HeapTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const DEFAULT_MAX_HEAP = [50, 30, 40, 10, 20];
const DEFAULT_MIN_HEAP = [5, 10, 20, 30, 15];

function makeReadyFrame(
  items: number[],
  implMode: HeapImplMode,
  capacity: number,
  note?: string
): HeapAnimationFrame {
  return {
    stepIndex: 0,
    eventType: "READY",
    stepLabel: "Ready",
    explanation:
      note ??
      `${implMode === "min" ? "Min Heap" : "Max Heap"} ready (${items.length}/${capacity}). Choose an operation to run on the native C11 engine.`,
    pointerSummary: `mode = ${implMode.toUpperCase()} | root = ${items[0] ?? "empty"} | size = ${items.length}/${capacity}`,
    implMode,
    capacity,
    items,
    activeHeapSize: items.length,
    sortedFrom: null,
    highlightIndices: [],
    roleByIndex: {},
    beforeItems: items,
    afterItems: items,
    activeLineId: "check_full",
    isNativeEngine: true,
  };
}

export function HeapTryItStage({ executedOps, onOperationExecuted }: HeapTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [implMode, setImplMode] = React.useState<HeapImplMode>("max");
  const [capacity, setCapacity] = React.useState<number>(7);
  const [items, setItems] = React.useState<number[]>(DEFAULT_MAX_HEAP);
  const [inputValue, setInputValue] = React.useState<string>("60");
  const [buildInput, setBuildInput] = React.useState<string>("12, 35, 7, 42, 18");

  const [lastOp, setLastOp] = React.useState<number>(HeapOperationType.INSERT);
  const [frames, setFrames] = React.useState<HeapAnimationFrame[]>([
    makeReadyFrame(DEFAULT_MAX_HEAP, "max", 7),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const switchMode = (mode: HeapImplMode, nextCap = capacity) => {
    const seed = mode === "min" ? DEFAULT_MIN_HEAP : DEFAULT_MAX_HEAP;
    setImplMode(mode);
    setItems(seed);
    setIsPlaying(false);
    setErrorMsg(null);
    setLastOp(HeapOperationType.INSERT);
    setFrames([makeReadyFrame(seed, mode, nextCap)]);
    setStepIdx(0);
    setStatusMessage(`Switched to ${mode === "min" ? "Min Heap" : "Max Heap"}`);
  };

  React.useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setStepIdx((s) => Math.min(s + 1, frames.length - 1)),
      prefersReducedMotion ? 150 : 620
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, frames.length, prefersReducedMotion]);

  const executeOp = async (op: number, opLabel: string, overrideInputList?: number[]) => {
    const parsedVal = Number.parseInt(inputValue, 10);
    const val = Number.isNaN(parsedVal) ? 60 : parsedVal;
    const listToSend = overrideInputList ?? items;

    setLoading(true);
    setErrorMsg(null);
    setLastOp(op);
    try {
      const trace = await runExecution({
        topic: "heaps",
        impl_mode: implMode,
        capacity,
        operation: op,
        current_list: listToSend,
        value: val,
      });

      const built = buildHeapTraceFrames(trace);
      setFrames(built);
      setStepIdx(0);
      setIsPlaying(built.length > 1);
      onOperationExecuted(`${implMode}:${opLabel}`);
      setStatusMessage(trace.validation.message);

      if (trace.validation.valid && op !== HeapOperationType.HEAPSORT) {
        setItems(trace.final_state.nodes ?? listToSend);
      } else if (!trace.validation.valid) {
        setErrorMsg(trace.validation.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run native C11 Heap operation.");
    } finally {
      setLoading(false);
    }
  };

  const handleBuildFromInput = () => {
    const parsed = buildInput
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n))
      .slice(0, capacity);
    void executeOp(HeapOperationType.BUILD, "BUILD_HEAP", parsed);
  };

  const currentFrame = frames[Math.min(stepIdx, frames.length - 1)] ?? frames[0];

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Stage 03: Interactive Heap Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch Max/Min Heap, insert (sift-up), extract root (sift-down), build bottom-up O(n), and run Heap Sort ({executedOps.length} ops run).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Max / Min Toggle */}
            <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {(["max", "min"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={cn(
                    "rounded-md px-3 py-1 cursor-pointer transition-colors",
                    implMode === m
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {m === "max" ? "Max Heap" : "Min Heap"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 text-xs font-mono">
              <span className="text-[var(--text-muted)]">Cap:</span>
              {[5, 7, 10].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => {
                    setCapacity(cap);
                    switchMode(implMode, cap);
                  }}
                  className={cn(
                    "rounded-md border px-2 py-1 text-xs cursor-pointer",
                    capacity === cap
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "border-[var(--border-default)] text-[var(--text-secondary)]"
                  )}
                >
                  {cap}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Operations Row */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="heap-val-input" className="text-xs font-mono text-[var(--text-muted)]">
              Value:
            </label>
            <input
              id="heap-val-input"
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-20 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
            />
          </div>

          <Button
            type="button"
            size="sm"
            disabled={loading}
            onClick={() => void executeOp(HeapOperationType.INSERT, "INSERT")}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> Insert
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(HeapOperationType.EXTRACT, "EXTRACT")}
            className="gap-1"
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" /> Extract Root
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void executeOp(HeapOperationType.PEEK, "PEEK")}
            className="gap-1"
          >
            <Eye className="h-3.5 w-3.5" /> Peek Root
          </Button>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={loading}
            onClick={() => void executeOp(HeapOperationType.HEAPSORT, "HEAPSORT")}
          >
            Run Heap Sort
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => {
              setItems([]);
              void executeOp(HeapOperationType.CREATE, "CREATE", []);
            }}
          >
            Clear Empty
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => switchMode(implMode)}
            className="ml-auto gap-1 text-[var(--text-muted)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>

        {/* Bottom-Up Build Heap Input */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <label htmlFor="heap-build-input" className="text-xs font-mono text-[var(--text-muted)]">
            Custom Array:
          </label>
          <input
            id="heap-build-input"
            type="text"
            value={buildInput}
            onChange={(e) => setBuildInput(e.target.value)}
            className="flex-1 min-w-[180px] rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={handleBuildFromInput}
            className="gap-1"
          >
            <Hammer className="h-3.5 w-3.5" /> Build Heap Bottom-Up
          </Button>
        </div>

        {(statusMessage || errorMsg) && (
          <div
            role="status"
            className={cn(
              "rounded-lg border px-3 py-2 text-xs flex items-center gap-2",
              errorMsg
                ? "border-[var(--error)]/40 bg-[var(--error)]/10 text-[var(--error)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
            )}
          >
            {errorMsg && <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{errorMsg || statusMessage}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
        <div className="lg:col-span-7 w-full space-y-3">
          <HeapVisualizer frame={currentFrame} />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => Math.max(0, s - 1));
                }}
                disabled={stepIdx === 0}
                aria-label="Previous step"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={frames.length <= 1}
                aria-label={isPlaying ? "Pause trace" : "Play trace"}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => Math.min(frames.length - 1, s + 1));
                }}
                disabled={stepIdx >= frames.length - 1}
                aria-label="Next step"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
            </div>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              Trace Step {stepIdx + 1} / {frames.length}
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 w-full">
          <AlgorithmPanel
            topic="heaps"
            operation={lastOp}
            activeLineId={currentFrame.activeLineId}
            stepNumber={stepIdx + 1}
            totalSteps={frames.length}
            stepExplanation={currentFrame.explanation}
            pointerSummary={currentFrame.pointerSummary}
          />
        </div>
      </div>
    </div>
  );
}
