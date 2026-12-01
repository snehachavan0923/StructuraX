import * as React from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { QueueOperationType, runExecution } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { QueueVisualizer } from "./QueueVisualizer";
import {
  buildQueueTraceFrames,
  type QueueAnimationFrame,
  type QueueImplMode,
} from "./queueTracePlayer";

export interface QueueTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const IMPL_TABS: { id: QueueImplMode; label: string; badge: string }[] = [
  { id: "linear_array", label: "Simple Linear", badge: "Array" },
  { id: "linked_list", label: "Linked List", badge: "Heap Nodes" },
  { id: "circular", label: "Circular Queue", badge: "Modulo %" },
  { id: "deque", label: "Deque", badge: "2-Ended" },
  { id: "priority", label: "Priority Queue", badge: "P1 First" },
];

type DequeRestriction = "full" | "input_restricted" | "output_restricted";

function makeReadyFrame(
  items: number[],
  prios: number[],
  implMode: QueueImplMode,
  capacity: number,
  frontIndex: number,
  rearIndex: number,
  slots: (number | null)[],
  note?: string
): QueueAnimationFrame {
  return {
    stepIndex: 0,
    eventType: "READY",
    stepLabel: "Ready",
    explanation:
      note ??
      `Queue ready in ${implMode.replace("_", " ")} mode. Select an operation below to run natively in C11.`,
    pointerSummary:
      implMode === "linked_list"
        ? `front -> ${items[0] ?? "NULL"} | rear -> ${items[items.length - 1] ?? "NULL"} | size = ${items.length}`
        : `front = ${frontIndex} | rear = ${rearIndex} | size = ${items.length}/${capacity}`,
    implMode,
    capacity,
    frontIndex,
    rearIndex,
    wraparound: false,
    slots: Array.from({ length: capacity }, (_, i) => {
      const val = implMode === "priority" ? (i < items.length ? items[i] : null) : slots[i] ?? null;
      const isOccupied = val !== null;
      const isVacated = implMode === "linear_array" && !isOccupied && frontIndex > 0 && i < frontIndex;
      return {
        index: i,
        value: val,
        priority: implMode === "priority" && isOccupied ? prios[i] ?? i + 1 : undefined,
        role: isOccupied ? "normal" : isVacated ? "vacated" : "empty",
        isFront: i === frontIndex && frontIndex >= 0 && isOccupied,
        isRear: i === rearIndex && rearIndex >= 0 && isOccupied,
      };
    }),
    linkedNodes: items.map((v, i) => ({
      id: `ready-${i}`,
      value: v,
      address: `0x${(0x20 + i * 16).toString(16).toUpperCase()}`,
      role: "normal",
    })),
    beforeItems: items,
    afterItems: items,
    afterFrontIndex: frontIndex,
    afterRearIndex: rearIndex,
    afterPriorities: prios,
    activeLineId: "check_full",
    isNativeEngine: true,
  };
}

export function QueueTryItStage({ executedOps, onOperationExecuted }: QueueTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [implMode, setImplMode] = React.useState<QueueImplMode>("linear_array");
  const [capacity, setCapacity] = React.useState<number>(5);
  const [dequeMode, setDequeMode] = React.useState<DequeRestriction>("full");

  const [items, setItems] = React.useState<number[]>([10, 20, 30]);
  const [prios, setPrios] = React.useState<number[]>([2, 3, 5]);
  const [frontIndex, setFrontIndex] = React.useState<number>(0);
  const [rearIndex, setRearIndex] = React.useState<number>(2);

  const [inputValue, setInputValue] = React.useState<string>("40");
  const [priorityInput, setPriorityInput] = React.useState<string>("1");

  const [lastOp, setLastOp] = React.useState<number>(QueueOperationType.ENQUEUE);
  const [frames, setFrames] = React.useState<QueueAnimationFrame[]>([
    makeReadyFrame([10, 20, 30], [2, 3, 5], "linear_array", 5, 0, 2, [10, 20, 30, null, null]),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const resetForImpl = (nextImpl: QueueImplMode, nextCap = capacity) => {
    setImplMode(nextImpl);
    setIsPlaying(false);
    setErrorMsg(null);
    const seedVals = [10, 20, 30];
    const seedPrios = [2, 3, 5];
    const nextSlots: (number | null)[] = Array.from({ length: nextCap }, (_, i) =>
      i < seedVals.length ? seedVals[i] : null
    );
    setItems(seedVals);
    setPrios(seedPrios);
    setFrontIndex(0);
    setRearIndex(2);
    setLastOp(QueueOperationType.ENQUEUE);
    setFrames([
      makeReadyFrame(
        seedVals,
        seedPrios,
        nextImpl,
        nextCap,
        0,
        2,
        nextSlots,
        `Switched to ${nextImpl.replace("_", " ")} queue initialized with [10, 20, 30].`
      ),
    ]);
    setStepIdx(0);
    setStatusMessage(`Active mode: ${nextImpl.replace("_", " ")}`);
  };

  React.useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setStepIdx((s) => Math.min(s + 1, frames.length - 1)),
      prefersReducedMotion ? 160 : 680
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, frames.length, prefersReducedMotion]);

  const executeOp = async (op: number, opLabel: string) => {
    const parsedVal = Number.parseInt(inputValue, 10);
    const val = Number.isNaN(parsedVal) ? 40 : parsedVal;
    const parsedPrio = Number.parseInt(priorityInput, 10);
    const prio = Number.isNaN(parsedPrio) ? 1 : Math.max(1, Math.min(9, parsedPrio));

    setLoading(true);
    setErrorMsg(null);
    setLastOp(op);
    try {
      const trace = await runExecution({
        topic: "queues",
        impl_mode: implMode,
        capacity,
        front_index: frontIndex,
        rear_index: rearIndex,
        operation: op,
        current_list: items,
        initial_priorities: prios,
        value: val,
        priority: prio,
      });

      const built = buildQueueTraceFrames(trace);
      setFrames(built);
      setStepIdx(0);
      setIsPlaying(built.length > 1);
      onOperationExecuted(`${implMode}:${opLabel}`);
      setStatusMessage(trace.validation.message);

      if (trace.validation.valid) {
        const nextItems = trace.final_state.nodes ?? items;
        const nextPrios = trace.final_state.priorities ?? prios;
        const nextFront = trace.final_state.front_index ?? -1;
        const nextRear = trace.final_state.rear_index ?? -1;
        setItems(nextItems);
        setPrios(nextPrios);
        setFrontIndex(nextFront);
        setRearIndex(nextRear);
      } else {
        setErrorMsg(trace.validation.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run native Queue operation.");
    } finally {
      setLoading(false);
    }
  };

  const currentFrame = frames[Math.min(stepIdx, frames.length - 1)] ?? frames[0];
  const algoOpKey =
    implMode === "linked_list"
      ? `linked_${lastOp}`
      : implMode === "priority"
        ? `priority_${lastOp}`
        : implMode === "circular"
          ? `circular_${lastOp}`
          : implMode === "deque"
            ? `deque_${lastOp}`
            : `${lastOp}`;

  const disableInsertFront = implMode === "deque" && dequeMode === "input_restricted";
  const disableDeleteRear = implMode === "deque" && dequeMode === "output_restricted";

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      {/* Header + Implementation Switcher */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Stage 03: Interactive Queue Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Test all 5 Queue implementations directly on the native C11 engine ({executedOps.length} ops executed).
            </p>
          </div>
          {implMode !== "linked_list" && (
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-[var(--text-muted)]">Capacity:</span>
              {[4, 5, 6].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => {
                    setCapacity(cap);
                    resetForImpl(implMode, cap);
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
          )}
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Queue implementation selector">
          {IMPL_TABS.map((tab) => {
            const active = tab.id === implMode;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => resetForImpl(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer",
                  active
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                    : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>{tab.label}</span>
                <Badge variant="secondary" className="text-[9px] px-1">
                  {tab.badge}
                </Badge>
              </button>
            );
          })}
        </div>

        {/* Deque restriction mode toggle */}
        {implMode === "deque" && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">Deque Variant:</span>
            {(
              [
                { id: "full", label: "Standard Deque (All 4 ends)" },
                { id: "input_restricted", label: "Input-Restricted (Insert Rear only)" },
                { id: "output_restricted", label: "Output-Restricted (Delete Front only)" },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setDequeMode(v.id)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] cursor-pointer",
                  dequeMode === v.id
                    ? "border-[var(--accent-violet)] bg-[var(--accent-violet-subtle)] text-[var(--accent-violet)] font-semibold"
                    : "border-[var(--border-default)] text-[var(--text-secondary)]"
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <label htmlFor="queue-val-input" className="text-xs font-mono text-[var(--text-muted)]">
              Value:
            </label>
            <input
              id="queue-val-input"
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-20 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
            />
          </div>

          {implMode === "priority" && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="queue-prio-input" className="text-xs font-mono text-[var(--text-muted)]">
                Priority (1=high):
              </label>
              <input
                id="queue-prio-input"
                type="number"
                min={1}
                max={9}
                value={priorityInput}
                onChange={(e) => setPriorityInput(e.target.value)}
                className="w-16 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
              />
            </div>
          )}

          <Button
            type="button"
            size="sm"
            disabled={loading}
            onClick={() => void executeOp(QueueOperationType.ENQUEUE, "ENQUEUE")}
            className="gap-1.5"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" /> Enqueue{implMode === "deque" ? " Rear" : ""}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void executeOp(QueueOperationType.DEQUEUE, "DEQUEUE")}
            className="gap-1.5"
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" /> Dequeue{implMode === "deque" ? " Front" : ""}
          </Button>

          {implMode === "deque" && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading || disableInsertFront}
                onClick={() => void executeOp(QueueOperationType.INSERT_FRONT, "INSERT_FRONT")}
              >
                Insert Front
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading || disableDeleteRear}
                onClick={() => void executeOp(QueueOperationType.DELETE_REAR, "DELETE_REAR")}
              >
                Delete Rear
              </Button>
            </>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void executeOp(QueueOperationType.PEEK_FRONT, "PEEK_FRONT")}
            className="gap-1"
          >
            <Eye className="h-3.5 w-3.5" /> Peek Front
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void executeOp(QueueOperationType.IS_FULL, "IS_FULL")}
          >
            isFull?
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void executeOp(QueueOperationType.DISPLAY, "DISPLAY")}
          >
            Display
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => resetForImpl(implMode)}
            className="ml-auto gap-1 text-[var(--text-muted)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>

        {(statusMessage || errorMsg) && (
          <div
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

      {/* Main Split View: Visualizer + Shared AlgorithmPanel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
        <div className="lg:col-span-7 w-full space-y-3">
          <QueueVisualizer frame={currentFrame} />

          {/* Inline Playback Scrubber */}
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
            topic="queues"
            operation={algoOpKey}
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
