import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { MemoryVisualizer } from "./MemoryVisualizer";
import {
  HEAP_BASE,
  HEAP_CAPACITY,
  createInitialArenaState,
  formatHex,
  simulateAllocate,
  simulateFree,
  simulateLeakPointer,
  simulateRealloc,
  simulateWriteSlot,
  type FeedbackTone,
  type MemoryArenaState,
  type PointerChangeNote,
  type SimulationOutcome,
} from "./memorySimulation";

export interface TryItStageProps {
  executedOps: string[];
  onOperationExecuted: (operationTag: string) => void;
}

const PRESET_BYTES = [4, 8, 12, 16, 24, 32];

export function TryItStage({
  executedOps,
  onOperationExecuted,
}: TryItStageProps) {
  const [arena, setArena] = React.useState<MemoryArenaState>(() => createInitialArenaState());
  const [sizeInput, setSizeInput] = React.useState<string>("12");
  const [sizeTouched, setSizeTouched] = React.useState<boolean>(false);
  const [selectedPtrName, setSelectedPtrName] = React.useState<string>("");
  const [resizeBytes, setResizeBytes] = React.useState<string>("16");
  const [slotIndexInput, setSlotIndexInput] = React.useState<string>("0");
  const [slotValueInput, setSlotValueInput] = React.useState<string>("42");
  const [feedback, setFeedback] = React.useState<{
    tone: FeedbackTone;
    title: string;
    message: string;
    pointerChange?: PointerChangeNote;
  }>({
    tone: "info",
    title: "Heap Ready (64B Simulation)",
    message: "Pick a size and click malloc() or calloc() to allocate memory and watch the pointer connect.",
  });
  const [highlightedAddress, setHighlightedAddress] = React.useState<number | null>(null);
  const [history, setHistory] = React.useState<string[]>([]);

  const applyOutcome = (outcome: SimulationOutcome) => {
    setArena(outcome.state);
    setFeedback({
      tone: outcome.tone,
      title: outcome.title,
      message: outcome.message,
      pointerChange: outcome.pointerChange,
    });
    setHighlightedAddress(outcome.highlightedAddress);
    setHistory((prev) => [outcome.title, ...prev.slice(0, 4)]);
    onOperationExecuted(outcome.operationTag);

    if (
      (outcome.operationTag === "malloc" || outcome.operationTag === "calloc") &&
      outcome.state.pointers.length > 0
    ) {
      setSelectedPtrName(outcome.state.pointers[outcome.state.pointers.length - 1].name);
    }
  };

  const parsedSize = Number.parseInt(sizeInput, 10);
  const isSizeValid =
    Number.isInteger(parsedSize) && parsedSize >= 4 && parsedSize <= HEAP_CAPACITY;

  const selectedPointer =
    arena.pointers.find((p) => p.name === selectedPtrName) ??
    arena.pointers[arena.pointers.length - 1] ??
    null;

  const selectedBlock =
    selectedPointer?.pointsTo != null
      ? arena.blocks.find(
          (b) => HEAP_BASE + b.startOffset === selectedPointer.pointsTo && b.status !== "freed",
        ) ?? null
      : null;

  const usedBytes = arena.blocks
    .filter((b) => b.status !== "freed")
    .reduce((acc, b) => acc + b.sizeBytes, 0);

  const visualStackFrames =
    arena.pointers.length > 0
      ? [
          {
            frameName: "main()",
            active: true,
            vars: arena.pointers.map((p) => ({
              name: p.name,
              address: p.stackAddress,
              value:
                p.pointsTo === null
                  ? "NULL"
                  : p.status === "dangling"
                    ? `${formatHex(p.pointsTo)} (!)`
                    : formatHex(p.pointsTo),
              pointsTo: p.pointsTo !== null ? formatHex(p.pointsTo) : null,
              status: p.status,
            })),
          },
        ]
      : [];

  const visualHeapBlocks = [...arena.blocks]
    .sort((a, b) => a.startOffset - b.startOffset)
    .map((b) => {
      const addrHex = formatHex(HEAP_BASE + b.startOffset);
      return {
        id: b.id,
        address: addrHex,
        sizeLabel: `${b.sizeBytes}B (${b.cells.length} box${b.cells.length > 1 ? "es" : ""}) • ${b.origin}`,
        cells: b.cells.map((c) => (b.status === "freed" ? "—" : c === null ? "?" : String(c))),
        status: b.status,
        highlighted: highlightedAddress === HEAP_BASE + b.startOffset,
        selectable: true,
      };
    });

  const handleAllocate = (kind: "malloc" | "calloc") => {
    setSizeTouched(true);
    applyOutcome(simulateAllocate(arena, kind, parsedSize));
  };

  const handleSelectBlockByAddress = (addressHex: string) => {
    const numeric = Number.parseInt(addressHex, 16);
    const matchingPtr = arena.pointers.find((p) => p.pointsTo === numeric);
    if (matchingPtr) {
      setSelectedPtrName(matchingPtr.name);
    }
    setHighlightedAddress(numeric);
  };

  const handleReset = () => {
    setArena(createInitialArenaState());
    setSelectedPtrName("");
    setHighlightedAddress(null);
    setSizeTouched(false);
    setHistory([]);
    setFeedback({
      tone: "info",
      title: "Memory Reset",
      message: "All Stack pointers and Heap blocks have been cleared.",
    });
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-4">
      {/* Live Feedback Banner */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "w-full rounded-xl border px-4 py-3 text-left flex flex-wrap items-start justify-between gap-3",
          feedback.tone === "success" &&
            "border-[var(--success)]/40 bg-[var(--success-subtle)]/35",
          feedback.tone === "warning" &&
            "border-[var(--warning)]/40 bg-[var(--warning-subtle)]/35",
          feedback.tone === "error" &&
            "border-[var(--error)]/40 bg-[var(--error-subtle)]/35",
          feedback.tone === "info" &&
            "border-[var(--primary)]/35 bg-[var(--primary-subtle)]/25",
        )}
      >
        <div className="flex items-start gap-3">
          {feedback.tone === "success" && (
            <CheckCircle2 className="h-4 w-4 text-[var(--success)] mt-0.5 flex-shrink-0" aria-hidden="true" />
          )}
          {feedback.tone === "warning" && (
            <AlertTriangle className="h-4 w-4 text-[var(--warning)] mt-0.5 flex-shrink-0" aria-hidden="true" />
          )}
          {feedback.tone === "error" && (
            <ShieldAlert className="h-4 w-4 text-[var(--error)] mt-0.5 flex-shrink-0" aria-hidden="true" />
          )}
          {feedback.tone === "info" && (
            <Info className="h-4 w-4 text-[var(--primary)] mt-0.5 flex-shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-[var(--text-primary)]">{feedback.title}</div>
            <div className="text-[var(--text-secondary)]">{feedback.message}</div>
          </div>
        </div>

        {feedback.pointerChange && (
          <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 py-1 text-[11px] font-mono">
            <span className="font-semibold text-[var(--text-primary)]">
              {feedback.pointerChange.name}:
            </span>
            <span className="text-[var(--text-muted)]">{feedback.pointerChange.before}</span>
            <ArrowRight className="h-3 w-3 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span className="font-semibold text-[var(--accent-cyan)]">
              {feedback.pointerChange.after}
            </span>
          </div>
        )}
      </div>

      {/* Central Memory Diagram */}
      <MemoryVisualizer
        staticVars={arena.staticVars}
        stackFrames={visualStackFrames}
        heapBlocks={visualHeapBlocks}
        selectedPointerName={selectedPointer?.name ?? null}
        selectedBlockAddress={
          selectedPointer?.pointsTo != null ? formatHex(selectedPointer.pointsTo) : null
        }
        onSelectPointer={setSelectedPtrName}
        onSelectBlock={handleSelectBlockByAddress}
        heapUsageText={`Heap Used: ${usedBytes}B / ${HEAP_CAPACITY}B (${HEAP_CAPACITY - usedBytes}B Free)`}
        simulationLabel="Deterministic Frontend Simulation"
      />

      {/* Interactive Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {/* Panel A: Allocate Memory Block */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3 text-left">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              1. Allocate Memory
            </h3>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset
            </Button>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_BYTES.map((bytes) => (
                <button
                  key={bytes}
                  type="button"
                  onClick={() => {
                    setSizeInput(String(bytes));
                    setSizeTouched(true);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md border text-xs font-mono cursor-pointer transition-colors",
                    sizeInput === String(bytes)
                      ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                      : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]",
                  )}
                >
                  {bytes}B ({bytes / 4} box{bytes > 4 ? "es" : ""})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-2 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="alloc-bytes-input"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Size (4–{HEAP_CAPACITY} bytes):
                </label>
                <input
                  id="alloc-bytes-input"
                  type="number"
                  min={4}
                  max={HEAP_CAPACITY}
                  step={4}
                  value={sizeInput}
                  aria-invalid={sizeTouched && !isSizeValid ? "true" : "false"}
                  aria-describedby={sizeTouched && !isSizeValid ? "alloc-size-error" : undefined}
                  onChange={(e) => setSizeInput(e.target.value)}
                  onBlur={() => setSizeTouched(true)}
                  className="h-8 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
                />
              </div>

              <Button variant="primary" size="sm" onClick={() => handleAllocate("malloc")}>
                + malloc({isSizeValid ? Math.ceil(parsedSize / 4) * 4 : "?"}B)
              </Button>
              <Button variant="subtle" size="sm" onClick={() => handleAllocate("calloc")}>
                + calloc({isSizeValid ? Math.ceil(parsedSize / 4) : "?"}, 4B)
              </Button>
            </div>

            {sizeTouched && !isSizeValid && (
              <p id="alloc-size-error" className="text-[11px] text-[var(--error)]">
                Enter a number between 4 and {HEAP_CAPACITY} bytes.
              </p>
            )}
          </div>
        </div>

        {/* Panel B: Write, Resize & Release Selected Pointer */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              2. Write, Resize &amp; Release
            </h3>
            {selectedPointer && (
              <Badge variant="cyan" className="font-mono text-[10px]">
                Selected: {selectedPointer.name}
              </Badge>
            )}
          </div>

          {!selectedPointer ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Allocate a memory block first, then click any pointer or block to write values, resize it with realloc(), or release it with free().
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-[11px] font-mono">
                <div className="flex items-center gap-2">
                  <label htmlFor="ptr-select" className="text-[var(--text-muted)]">
                    Pointer:
                  </label>
                  <select
                    id="ptr-select"
                    value={selectedPointer.name}
                    onChange={(e) => setSelectedPtrName(e.target.value)}
                    className="rounded border border-[var(--border-default)] bg-[var(--surface-panel)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                  >
                    {arena.pointers.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.pointsTo ? formatHex(p.pointsTo) : "NULL"})
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[var(--text-secondary)]">
                  {selectedBlock
                    ? `Points to ${formatHex(HEAP_BASE + selectedBlock.startOffset)} (${selectedBlock.cells.length} box${selectedBlock.cells.length > 1 ? "es" : ""})`
                    : `Status: ${selectedPointer.status.toUpperCase()}`}
                </span>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label htmlFor="slot-idx-input" className="block text-[10px] text-[var(--text-muted)]">
                    Box Index
                  </label>
                  <input
                    id="slot-idx-input"
                    type="number"
                    value={slotIndexInput}
                    onChange={(e) => setSlotIndexInput(e.target.value)}
                    className="h-8 w-16 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="slot-val-input" className="block text-[10px] text-[var(--text-muted)]">
                    Value
                  </label>
                  <input
                    id="slot-val-input"
                    type="number"
                    value={slotValueInput}
                    onChange={(e) => setSlotValueInput(e.target.value)}
                    className="h-8 w-20 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() =>
                    applyOutcome(
                      simulateWriteSlot(
                        arena,
                        selectedPointer.name,
                        Number.parseInt(slotIndexInput, 10),
                        Number.parseInt(slotValueInput, 10) || 0,
                      ),
                    )
                  }
                >
                  Write {selectedPointer.name}[i]
                </Button>

                <div>
                  <label htmlFor="realloc-bytes-input" className="block text-[10px] text-[var(--text-muted)]">
                    New Bytes
                  </label>
                  <input
                    id="realloc-bytes-input"
                    type="number"
                    min={4}
                    max={HEAP_CAPACITY}
                    step={4}
                    value={resizeBytes}
                    onChange={(e) => setResizeBytes(e.target.value)}
                    className="h-8 w-20 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    applyOutcome(
                      simulateRealloc(
                        arena,
                        selectedPointer.name,
                        Number.parseInt(resizeBytes, 10),
                      ),
                    )
                  }
                >
                  realloc()
                </Button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 border-t border-[var(--border-subtle)]">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => applyOutcome(simulateFree(arena, selectedPointer.name, true))}
                >
                  free({selectedPointer.name}) + NULL
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => applyOutcome(simulateFree(arena, selectedPointer.name, false))}
                >
                  free() Only (Dangling)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => applyOutcome(simulateLeakPointer(arena, selectedPointer.name))}
                >
                  Drop Pointer (Leak)
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2 text-left text-[11px] font-mono text-[var(--text-muted)]">
          Recent actions ({executedOps.length} unique): {history.slice(0, 3).join(" • ")}
        </div>
      )}
    </div>
  );
}
