import * as React from "react";
import {
  AlertCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { HashOperationType, runExecution, type HashBucketSnapshot } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { HashingVisualizer } from "./HashingVisualizer";
import type { HashImplMode } from "./hashingData";
import { buildHashingTraceFrames, type HashingAnimationFrame } from "./hashingTracePlayer";

export interface HashingTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const MODE_OPTIONS: { id: HashImplMode; label: string }[] = [
  { id: "chaining", label: "Separate Chaining" },
  { id: "linear_probing", label: "Linear Probing" },
  { id: "quadratic_probing", label: "Quadratic Probing" },
  { id: "double_hashing", label: "Double Hashing" },
];

function getStarterSeed(mode: HashImplMode, cap: number): string {
  if (mode === "chaining") {
    if (cap === 5) return "M=0;C=5;B=0~5:50|4~9:90";
    return `M=0;C=${cap};B=0~7:70|2~9:90`;
  }
  const mNum = mode === "linear_probing" ? 1 : mode === "quadratic_probing" ? 2 : 3;
  const slots = Array.from({ length: cap }, (_, i) => {
    if (i === 0) return "O:7:70";
    if (i === 2) return "O:9:90";
    return "E";
  });
  return `M=${mNum};C=${cap};S=${slots.join(",")}`;
}

function makeReadyFrame(mode: HashImplMode, cap: number): HashingAnimationFrame {
  const buckets: HashBucketSnapshot[] = Array.from({ length: cap }, (_, idx) => {
    if (mode === "chaining") {
      if (idx === 0) return { index: 0, state: "occupied", key: 7, value: 70, chain: [{ key: 7, value: 70 }] };
      if (idx === 2) return { index: 2, state: "occupied", key: 9, value: 90, chain: [{ key: 9, value: 90 }] };
      return { index: idx, state: "empty", key: null, value: null, chain: [] };
    }
    if (idx === 0) return { index: 0, state: "occupied", key: 7, value: 70, chain: [] };
    if (idx === 2) return { index: 2, state: "occupied", key: 9, value: 90, chain: [] };
    return { index: idx, state: "empty", key: null, value: null, chain: [] };
  });

  return {
    stepIndex: 0,
    implMode: mode,
    operation: "CREATE",
    eventType: "READY",
    stepLabel: "Sample Ready",
    explanation: `Starter ${mode.replace("_", " ")} table ready (capacity ${cap}, 2 entries). Enter a colliding key like 14 to watch hash calculation and collision handling live in C11.`,
    pointerSummary: `mode=${mode} | cap=${cap} | alpha=${(2 / cap).toFixed(2)}`,
    capacity: cap,
    size: 2,
    tombstones: 0,
    loadFactor: 2 / cap,
    buckets,
    activeBucketIndex: null,
    collisionIndex: null,
    activeChainPos: null,
    probeSequence: [],
    wrapped: false,
    pipeline: {
      key: null,
      value: null,
      hash1: null,
      hash2: null,
      secondaryPrime: null,
      formula: `h(k) = ((k % ${cap}) + ${cap}) % ${cap}`,
      finalIndex: null,
      phase: "ready",
    },
    rehashMoves: [],
    found: null,
    validationValid: true,
    activeLineId: "done",
    isNativeEngine: true,
  };
}

export function HashingTryItStage({
  executedOps,
  onOperationExecuted,
}: HashingTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [implMode, setImplMode] = React.useState<HashImplMode>("linear_probing");
  const [capacity, setCapacity] = React.useState<number>(7);
  const [serializedState, setSerializedState] = React.useState<string>(() =>
    getStarterSeed("linear_probing", 7)
  );

  const [keyInput, setKeyInput] = React.useState<string>("14");
  const [valInput, setValInput] = React.useState<string>("140");

  const [lastOp, setLastOp] = React.useState<number>(HashOperationType.INSERT);
  const [frames, setFrames] = React.useState<HashingAnimationFrame[]>([
    makeReadyFrame("linear_probing", 7),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const resetTable = (nextMode: HashImplMode, nextCap = capacity) => {
    setImplMode(nextMode);
    setCapacity(nextCap);
    setSerializedState(getStarterSeed(nextMode, nextCap));
    setIsPlaying(false);
    setErrorMsg(null);
    setLastOp(HashOperationType.INSERT);
    setFrames([makeReadyFrame(nextMode, nextCap)]);
    setStepIdx(0);
    setStatusMessage(`Switched to ${nextMode.replace("_", " ")} (capacity ${nextCap})`);
  };

  React.useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setStepIdx((s) => Math.min(s + 1, frames.length - 1)),
      prefersReducedMotion ? 160 : 620
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, frames.length, prefersReducedMotion]);

  const executeOp = async (op: number, opLabel: string) => {
    const kParsed = Number.parseInt(keyInput, 10);
    const vParsed = Number.parseInt(valInput, 10);
    const k = Number.isNaN(kParsed) ? 14 : kParsed;
    const v = Number.isNaN(vParsed) ? k * 10 : vParsed;

    setLoading(true);
    setErrorMsg(null);
    setLastOp(op);
    try {
      const trace = await runExecution({
        topic: "hashing",
        impl_mode: implMode,
        capacity,
        operation: op,
        serialized_state: serializedState,
        key: k,
        value: v,
      });

      const built = buildHashingTraceFrames(trace);
      setFrames(built);
      setStepIdx(0);
      setIsPlaying(built.length > 1);
      onOperationExecuted(`${implMode}:${opLabel}`);
      setStatusMessage(trace.validation.message);

      if (typeof trace.final_state.serialized === "string") {
        setSerializedState(trace.final_state.serialized);
      }
      if (typeof trace.final_state.capacity === "number") {
        setCapacity(trace.final_state.capacity);
      }
      if (!trace.validation.valid) {
        setErrorMsg(trace.validation.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run native C11 Hash op.");
    } finally {
      setLoading(false);
    }
  };

  const currentFrame = frames[Math.min(stepIdx, frames.length - 1)] ?? frames[0];

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Stage 03: Interactive Hash Table Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch collision resolution modes, set prime capacity, insert/search/delete keys, watch tombstones &amp; wraparound, and resize/rehash ({executedOps.length} ops executed).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => resetTable(m.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 cursor-pointer transition-colors",
                    implMode === m.id
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs font-mono">
              <span className="px-1.5 text-[var(--text-muted)]">Cap:</span>
              {[5, 7, 11].map((capOpt) => (
                <button
                  key={capOpt}
                  type="button"
                  onClick={() => resetTable(implMode, capOpt)}
                  className={cn(
                    "rounded-md px-2 py-1 cursor-pointer transition-colors",
                    capacity === capOpt
                      ? "bg-[var(--primary-subtle)] text-[var(--primary)] font-bold"
                      : "text-[var(--text-muted)]"
                  )}
                >
                  {capOpt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Inputs + Operations */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono">key:</span>
            <input
              id="hash-key-input"
              type="number"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="w-20 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono">val:</span>
            <input
              id="hash-val-input"
              type="number"
              value={valInput}
              onChange={(e) => setValInput(e.target.value)}
              className="w-20 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>

          <Button
            type="button"
            size="sm"
            disabled={loading}
            onClick={() => void executeOp(HashOperationType.INSERT, "INSERT")}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> Insert
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(HashOperationType.SEARCH, "SEARCH")}
            className="gap-1"
          >
            <Search className="h-3.5 w-3.5" /> Search
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(HashOperationType.DELETE, "DELETE")}
            className="gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(HashOperationType.REHASH, "REHASH")}
            className="gap-1 border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Resize &amp; Rehash
          </Button>

          <div className="flex items-center gap-1.5 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => void executeOp(HashOperationType.CREATE, "CLEAR_EMPTY")}
            >
              Clear Empty
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => resetTable(implMode, capacity)}
              className="gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Sample
            </Button>
          </div>
        </div>

        {(statusMessage || errorMsg) && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            {errorMsg ? (
              <span className="flex items-center gap-1.5 text-[var(--error)] font-medium">
                <AlertCircle className="h-3.5 w-3.5" /> {errorMsg}
              </span>
            ) : (
              <span className="text-[var(--accent-cyan)] font-medium">{statusMessage}</span>
            )}
            <Badge variant="outline" className="font-mono text-[10px]">
              Step {stepIdx + 1} / {frames.length}
            </Badge>
          </div>
        )}
      </div>

      {/* Live Hash Table + Shared AlgorithmPanel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
        <div className="lg:col-span-7 w-full space-y-3">
          <HashingVisualizer frame={currentFrame} />
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2">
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
                aria-label="Sandbox previous step"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={frames.length <= 1}
                className="gap-1"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? "Pause" : "Play"}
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
                aria-label="Sandbox next step"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {currentFrame.stepLabel}
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 w-full">
          <AlgorithmPanel
            topic="hashing"
            operation={`${implMode}_${lastOp}`}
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
