import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import {
  ALL_STACK_IMPLS,
  DEFAULT_STACK_CAPACITY,
  STACK_CAPACITY_OPTIONS,
  stackImplLabel,
  stackImplShort,
  validateStack,
  type StackBuilderItem,
  type StackImplKind,
  type StackOperationRecord,
  type StackValidationResult,
} from "./stackBuilderCore";

interface StackBuilderStageProps {
  defaultImpl?: StackImplKind;
  onOperationExecuted?: (opName: string) => void;
}

interface PaletteDragState {
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

interface FeedbackState {
  tone: "info" | "peek" | "error";
  text: string;
}

function parseCustomValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.trunc(parsed);
}

function formatAddress(seq: number): string {
  return `0x${(0x10 + (seq - 1) * 16).toString(16).toUpperCase()}`;
}

function describeStackOrder(impl: StackImplKind, items: StackBuilderItem[]): string {
  if (items.length === 0) {
    return impl === "array" ? "Empty Stack (top = -1)" : "top → NULL";
  }
  const topToBottom = [...items].reverse().map((item) => item.value);
  return impl === "array"
    ? `TOP → [${topToBottom.join(" | ")}] → Bottom`
    : `top → ${topToBottom.join(" → ")} → NULL`;
}

function MiniStackBlock({ value, impl }: { value: number; impl: StackImplKind }) {
  return (
    <div className="flex h-[64px] w-[156px] items-center justify-between overflow-hidden rounded-xl border-2 border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 shadow-sm">
      <div className="flex flex-col">
        <span className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">
          {impl === "array" ? "element" : "node"}
        </span>
        <span className="font-mono text-lg font-bold text-[var(--text-primary)]">{value}</span>
      </div>
      <span className="rounded-full border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[var(--accent-cyan)]">
        TOP
      </span>
    </div>
  );
}

export function StackBuilderStage({
  defaultImpl = "array",
  onOperationExecuted,
}: StackBuilderStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const cleanupDragRef = React.useRef<(() => void) | null>(null);
  const ignorePaletteClickRef = React.useRef<number>(0);
  const seqRef = React.useRef(1);

  const [impl, setImpl] = React.useState<StackImplKind>(defaultImpl);
  const [capacity, setCapacity] = React.useState<number>(DEFAULT_STACK_CAPACITY);
  const [items, setItems] = React.useState<StackBuilderItem[]>([]);
  const [operations, setOperations] = React.useState<StackOperationRecord[]>([]);
  const [customValue, setCustomValue] = React.useState<string>("");
  const [peekedId, setPeekedId] = React.useState<string | null>(null);
  const [lastPushedId, setLastPushedId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<FeedbackState | null>(null);
  const [checked, setChecked] = React.useState<StackValidationResult | null>(null);
  const [isOverCanvas, setIsOverCanvas] = React.useState<boolean>(false);
  const [paletteGhost, setPaletteGhost] = React.useState<PaletteDragState | null>(null);
  const paletteDragRef = React.useRef<PaletteDragState | null>(null);

  const nextAutoValue =
    items.length > 0 ? Math.max(...items.map((item) => item.value)) + 10 : 10;
  const customNumber = parseCustomValue(customValue);
  const paletteValue = customNumber ?? nextAutoValue;
  const topIndex = items.length - 1;
  const topItem = items[topIndex] ?? null;
  const topId = topItem?.id ?? null;

  const resetStack = React.useCallback(
    (nextImpl: StackImplKind, nextCap?: number, note?: string) => {
      cleanupDragRef.current?.();
      paletteDragRef.current = null;
      setPaletteGhost(null);
      setIsOverCanvas(false);
      seqRef.current = 1;
      setImpl(nextImpl);
      if (nextCap !== undefined) {
        setCapacity(nextCap);
      }
      setItems([]);
      setOperations([]);
      setCustomValue("");
      setPeekedId(null);
      setLastPushedId(null);
      setChecked(null);
      setFeedback(note ? { tone: "info", text: note } : null);
    },
    [],
  );

  React.useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

  const handleCapacityChange = (nextCap: number) => {
    setChecked(null);
    setPeekedId(null);
    if (items.length > nextCap) {
      resetStack(
        "array",
        nextCap,
        `Capacity set to ${nextCap} slots (stack cleared because ${items.length} elements exceeded ${nextCap}).`,
      );
      return;
    }
    setCapacity(nextCap);
    setFeedback({
      tone: "info",
      text: `Array Stack capacity updated to ${nextCap} slots.`,
    });
  };

  const handlePush = React.useCallback(
    (explicitValue?: number) => {
      const valueToPush = explicitValue ?? customNumber ?? nextAutoValue;
      setChecked(null);
      setPeekedId(null);

      if (impl === "array" && items.length >= capacity) {
        setOperations((prev) => [
          ...prev,
          { op: "push", value: valueToPush, impl, succeeded: false },
        ]);
        setFeedback({
          tone: "error",
          text: `Stack Overflow: Array Stack is full (size ${items.length}/${capacity}). Pop an element or increase capacity before pushing ${valueToPush}.`,
        });
        return;
      }

      const seq = seqRef.current++;
      const newId = `stack-item-${seq}`;
      const previousTopId = items.length > 0 ? items[items.length - 1].id : null;
      const newItem: StackBuilderItem = {
        id: newId,
        value: valueToPush,
        pushSeq: seq,
        address: formatAddress(seq),
        nextId: impl === "linked_list" ? previousTopId : null,
      };

      setItems((prev) => [...prev, newItem]);
      setOperations((prev) => [
        ...prev,
        { op: "push", value: valueToPush, impl, succeeded: true },
      ]);
      setLastPushedId(newId);
      setCustomValue("");
      setFeedback({
        tone: "info",
        text:
          impl === "array"
            ? `Pushed ${valueToPush} at stack[${items.length}] (top = ${items.length}).`
            : `Pushed node ${valueToPush} (${newItem.address}) onto TOP.`,
      });
      onOperationExecuted?.(`builder_push_${impl}`);
    },
    [capacity, customNumber, impl, items, nextAutoValue, onOperationExecuted],
  );

  const handlePop = React.useCallback(() => {
    setChecked(null);
    setPeekedId(null);

    if (items.length === 0) {
      setOperations((prev) => [...prev, { op: "pop", value: null, impl, succeeded: false }]);
      setFeedback({
        tone: "error",
        text:
          impl === "array"
            ? "Stack Underflow: Cannot pop from an empty Array Stack (top = -1)."
            : "Stack Underflow: Cannot pop from an empty Linked-List Stack (top → NULL).",
      });
      return;
    }

    const popped = items[items.length - 1];
    const remainingCount = items.length - 1;
    setItems((prev) => prev.slice(0, -1));
    setOperations((prev) => [
      ...prev,
      { op: "pop", value: popped.value, impl, succeeded: true },
    ]);
    setLastPushedId(null);
    setFeedback({
      tone: "info",
      text:
        remainingCount === 0
          ? `Popped ${popped.value} from TOP. Stack is now empty.`
          : `Popped ${popped.value} from TOP. New TOP is ${items[remainingCount - 1].value}.`,
    });
    onOperationExecuted?.(`builder_pop_${impl}`);
  }, [impl, items, onOperationExecuted]);

  const handlePeek = React.useCallback(() => {
    setChecked(null);
    if (items.length === 0) {
      setPeekedId(null);
      setOperations((prev) => [...prev, { op: "peek", value: null, impl, succeeded: false }]);
      setFeedback({
        tone: "error",
        text:
          impl === "array"
            ? "Empty Stack: Nothing to peek at TOP (top = -1)."
            : "Empty Stack: Nothing to peek because top points to NULL.",
      });
      return;
    }

    const currentTop = items[items.length - 1];
    setPeekedId(currentTop.id);
    setOperations((prev) => [
      ...prev,
      { op: "peek", value: currentTop.value, impl, succeeded: true },
    ]);
    setFeedback({
      tone: "peek",
      text: `Peek: TOP element is ${currentTop.value} (stack size unchanged at ${items.length}).`,
    });
    onOperationExecuted?.(`builder_peek_${impl}`);
  }, [impl, items, onOperationExecuted]);

  const handleCheck = React.useCallback(() => {
    const result = validateStack({
      impl,
      capacity,
      items,
      topIndex,
      topId,
      operations,
    });
    setChecked(result);
    if (result.valid) {
      onOperationExecuted?.(`Build ${stackImplShort(impl)} Stack`);
    }
  }, [capacity, impl, items, onOperationExecuted, operations, topId, topIndex]);

  // --- Palette Drag-to-Stack ------------------------------------------------
  const isPointInsideCanvas = (clientX: number, clientY: number): boolean => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  const startPaletteDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const chosen = customNumber ?? nextAutoValue;
    const drag: PaletteDragState = {
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    paletteDragRef.current = drag;
    setPaletteGhost(drag);
    event.preventDefault();

    cleanupDragRef.current?.();
    const onMove = (moveEvent: PointerEvent) => {
      const active = paletteDragRef.current;
      if (active !== drag) return;
      if (
        !active.moved &&
        Math.hypot(moveEvent.clientX - active.startX, moveEvent.clientY - active.startY) > 6
      ) {
        active.moved = true;
      }
      active.x = moveEvent.clientX;
      active.y = moveEvent.clientY;
      setPaletteGhost({ ...active });
      if (active.moved) {
        setIsOverCanvas(isPointInsideCanvas(moveEvent.clientX, moveEvent.clientY));
      }
    };
    const finish = (endEvent: PointerEvent | null, cancelled: boolean) => {
      const active = paletteDragRef.current;
      paletteDragRef.current = null;
      setPaletteGhost(null);
      setIsOverCanvas(false);
      cleanup();
      if (!active || cancelled) return;
      ignorePaletteClickRef.current = Date.now() + 150;
      if (!active.moved) {
        handlePush(chosen);
        return;
      }
      if (endEvent && isPointInsideCanvas(endEvent.clientX, endEvent.clientY)) {
        handlePush(chosen);
      }
    };
    const onUp = (upEvent: PointerEvent) => finish(upEvent, false);
    const onCancel = () => finish(null, true);
    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (cleanupDragRef.current === cleanup) cleanupDragRef.current = null;
    };
    cleanupDragRef.current = cleanup;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      paletteDragRef.current = null;
      setPaletteGhost(null);
      setIsOverCanvas(false);
      cleanupDragRef.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const guidance =
    impl === "array"
      ? "Enter a value and click Push (or drag the palette block onto the stack). Elements enter and leave strictly at TOP."
      : "Enter a value and click Push (or drag the palette node onto the stack). New nodes become TOP and point downward toward Bottom/NULL.";

  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 380, damping: 28 };

  return (
    <div className="w-full space-y-2.5">
      {/* Compact toolbar matching Linked List Build It Yourself */}
      <div className="w-full space-y-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Build It Yourself</h2>
            <Badge variant="cyan">{stackImplShort(impl)}</Badge>
          </div>

          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Stack implementation"
          >
            {ALL_STACK_IMPLS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={impl === option}
                onClick={() => resetStack(option)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  impl === option
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                )}
              >
                {stackImplLabel(option)}
              </button>
            ))}
          </div>

          {impl === "array" && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <label htmlFor="stack-builder-capacity" className="text-[var(--text-muted)] font-mono">
                Capacity:
              </label>
              <select
                id="stack-builder-capacity"
                aria-label="Stack capacity"
                value={capacity}
                onChange={(event) => handleCapacityChange(Number(event.target.value))}
                className="h-7 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-[11px] text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              >
                {STACK_CAPACITY_OPTIONS.map((cap) => (
                  <option key={cap} value={cap}>
                    {cap} slots
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => resetStack(impl)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={handleCheck}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Check
            </Button>
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
          <Layers
            className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--accent-cyan)]"
            aria-hidden="true"
          />
          <span>{guidance}</span>
        </p>
      </div>

      {/* Validation result banner */}
      {checked && checked.valid && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/40 px-3 py-2"
        >
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--success)]">
              Correct! Your {stackImplLabel(impl).toLowerCase()} follows valid LIFO behaviour.
            </p>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">
              {describeStackOrder(impl, items)}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              {impl === "array"
                ? `TOP points to index ${topIndex} within capacity ${capacity}, and elements preserve Last-In First-Out order.`
                : "TOP points to the newest node, each next link chains down cleanly to NULL, and LIFO order holds."}
            </p>
          </div>
        </div>
      )}

      {checked && !checked.valid && (
        <div
          role="alert"
          className="space-y-1 rounded-xl border border-[var(--error)]/40 bg-[var(--error-subtle)]/30 px-3 py-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-[var(--error)]" aria-hidden="true" />
            <p className="text-xs font-semibold text-[var(--error)]">
              Stack validation failed — {checked.issues.length} issue
              {checked.issues.length === 1 ? "" : "s"} detected.
            </p>
          </div>
          <ul className="max-h-20 list-disc space-y-0.5 overflow-y-auto pl-6 text-[11px] text-[var(--text-secondary)]">
            {checked.issues.map((issue, idx) => (
              <li key={`${issue.code}-${idx}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Palette + Vertical Stack Canvas */}
      <div className="grid items-start gap-2.5 lg:grid-cols-[204px_1fr]">
        {/* Left Panel: Value Palette & Manual Controls */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Element palette
          </p>

          <div className="space-y-1">
            <label
              htmlFor="stack-builder-custom-value"
              className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
            >
              <span>Custom value</span>
              <span className="opacity-70">optional</span>
            </label>
            <input
              id="stack-builder-custom-value"
              type="number"
              inputMode="numeric"
              aria-label="Custom stack value"
              placeholder={`Auto: ${nextAutoValue}`}
              value={customValue}
              onChange={(event) => setCustomValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handlePush();
                }
              }}
              className="h-8 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)] focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
            />
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label={`Drag block ${paletteValue} into stack or click to Push`}
            onPointerDown={startPaletteDrag}
            onClick={() => {
              if (Date.now() < ignorePaletteClickRef.current) return;
              handlePush(paletteValue);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handlePush(paletteValue);
              }
            }}
            className="group cursor-grab touch-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] active:cursor-grabbing"
          >
            <div className="relative mx-auto w-fit">
              <MiniStackBlock value={paletteValue} impl={impl} />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
                <Plus className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-1 text-center text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
              Drag onto TOP · or click
            </p>
          </div>

          {/* Stack Manual Operations */}
          <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
            <Button
              size="sm"
              variant="primary"
              className="w-full justify-center"
              onClick={() => handlePush()}
            >
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              Push {paletteValue}
            </Button>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                className="justify-center"
                onClick={handlePop}
              >
                <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                Pop
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-center"
                onClick={handlePeek}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Peek
              </Button>
            </div>
          </div>

          {/* Stack State Summary */}
          <div className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>Size</span>
              <strong className="text-[var(--text-primary)]">
                {impl === "array" ? `${items.length} / ${capacity}` : items.length}
              </strong>
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>TOP</span>
              <strong className="text-[var(--accent-cyan)]">
                {topItem
                  ? impl === "array"
                    ? `[${topIndex}] = ${topItem.value}`
                    : `${topItem.value}`
                  : impl === "array"
                    ? "-1 (empty)"
                    : "NULL"}
              </strong>
            </div>
          </div>
        </div>

        {/* Right Panel: Interactive Vertical Stack Canvas */}
        <div
          ref={canvasRef}
          data-stack-canvas
          className={cn(
            "relative flex min-h-[420px] w-full flex-col justify-between gap-3 rounded-2xl border bg-[var(--surface-subtle)] p-3.5 transition-colors",
            isOverCanvas
              ? "border-[var(--accent-cyan)] ring-2 ring-[var(--accent-cyan)]/30"
              : "border-[var(--border-default)]",
          )}
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, var(--border-subtle) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        >
          {/* Canvas Header + Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> TOP
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Newly Pushed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Peeked
              </span>
            </div>
            <Badge variant="default" className="font-mono text-[10px]">
              LIFO • Last In, First Out
            </Badge>
          </div>

          {/* Live Operation Feedback */}
          <div
            aria-live="polite"
            data-testid="stack-builder-feedback"
            className={cn(
              "rounded-xl border px-3 py-2 font-mono text-xs transition-colors",
              feedback?.tone === "error"
                ? "border-[var(--error)]/50 bg-[var(--error-subtle)]/25 text-[var(--error)]"
                : feedback?.tone === "peek"
                  ? "border-[var(--warning)]/50 bg-[var(--warning-subtle)]/20 text-[var(--warning)]"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)]/90 text-[var(--text-secondary)]",
            )}
          >
            {feedback
              ? feedback.text
              : impl === "array"
                ? `Empty Array Stack ready (capacity ${capacity}, top = -1). Push an element to begin.`
                : "Empty Linked-List Stack ready (top → NULL). Push a node to begin."}
          </div>

          {/* Drop Zone Callout during Palette Drag */}
          {isOverCanvas && (
            <div className="mx-auto w-full max-w-md rounded-xl border-2 border-dashed border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20 px-3 py-2 text-center font-mono text-xs font-semibold text-[var(--accent-cyan)]">
              Drop to Push {paletteValue} onto TOP
            </div>
          )}

          {/* Vertical Stack Visualization */}
          <div className="flex flex-1 flex-col items-center justify-center py-2">
            {impl === "array" ? (
              <div className="flex w-full max-w-md flex-col items-center gap-2">
                <div className="flex w-full items-center justify-between px-1 font-mono text-[11px] text-[var(--text-muted)]">
                  <span>Open Top (Push / Pop)</span>
                  <span
                    className={cn(
                      "font-semibold",
                      items.length >= capacity
                        ? "text-[var(--error)]"
                        : items.length === 0
                          ? "text-[var(--warning)]"
                          : "text-[var(--accent-cyan)]",
                    )}
                  >
                    top = {topIndex} / max {capacity - 1}
                  </span>
                </div>

                {/* Open-top, closed-bottom vertical Array Stack vessel */}
                <div
                  data-testid="array-stack-vessel"
                  className="flex w-full flex-col-reverse gap-2 rounded-b-2xl border-x-2 border-b-2 border-[var(--border-strong)]/70 bg-[var(--surface-panel)]/55 p-3 shadow-inner"
                >
                  {Array.from({ length: capacity }, (_, idx) => {
                    const item = items[idx] ?? null;
                    const isTopSlot = idx === topIndex;
                    const isBottomSlot = idx === 0;
                    const isPeeked = item !== null && item.id === peekedId;
                    const isRecentPush = item !== null && item.id === lastPushedId;

                    return (
                      <div
                        key={idx}
                        data-stack-slot={idx}
                        className={cn(
                          "relative flex min-h-[52px] items-center justify-between rounded-xl border px-3 py-1.5 font-mono transition-colors",
                          !item
                            ? "border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/60 text-[var(--text-muted)]"
                            : isPeeked
                              ? "border-2 border-[var(--warning)] bg-[var(--warning-subtle)]/25 ring-2 ring-[var(--warning)]/25"
                              : isRecentPush && isTopSlot
                                ? "border-2 border-[var(--primary)] bg-[var(--primary-subtle)]/25 ring-2 ring-[var(--primary)]/20"
                                : isTopSlot
                                  ? "border-2 border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20"
                                  : "border-2 border-[var(--border-strong)] bg-[var(--surface-elevated)]",
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            stack[{idx}]
                          </span>
                          {isBottomSlot && (
                            <span className="rounded bg-[var(--surface-panel)] px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-[var(--text-muted)]">
                              Bottom
                            </span>
                          )}
                        </div>

                        <AnimatePresence mode="popLayout" initial={false}>
                          {item ? (
                            <motion.span
                              key={item.id}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 1 }
                                  : { opacity: 0, y: -18, scale: 0.94 }
                              }
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: -20, scale: 0.94 }
                              }
                              transition={transition}
                              data-stack-value={item.value}
                              className="text-base font-bold text-[var(--text-primary)]"
                            >
                              {item.value}
                            </motion.span>
                          ) : (
                            <motion.span
                              key={`empty-${idx}`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.1 }}
                              className="text-xs italic text-[var(--text-muted)]"
                            >
                              — empty —
                            </motion.span>
                          )}
                        </AnimatePresence>

                        <div className="flex min-w-[104px] items-center justify-end gap-1">
                          {isPeeked && item && (
                            <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                              PEEK: {item.value}
                            </Badge>
                          )}
                          {isTopSlot && (
                            <Badge variant="cyan" className="px-1.5 py-0 text-[9px]">
                              &larr; TOP
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex w-full items-center justify-between px-2 font-mono text-[10px] text-[var(--text-muted)]">
                  <span>Bottom of Stack (index 0)</span>
                  {items.length === 0 && (
                    <span className="font-semibold text-[var(--warning)]">
                      Empty Stack (top = -1)
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Vertical Linked-List Stack: top -> newest -> ... -> Bottom -> NULL */
              <div className="flex w-full max-w-md flex-col items-center gap-2">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <Badge variant="cyan" className="px-2.5 py-0.5 text-[10px]">
                    {items.length === 0 ? "top → NULL" : "top pointer ↓"}
                  </Badge>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Dynamic capacity ({items.length} node{items.length === 1 ? "" : "s"})
                  </span>
                </div>

                <div
                  data-testid="linked-stack-vessel"
                  className="flex min-h-[210px] w-full flex-col items-center justify-center gap-1.5 rounded-b-2xl border-x-2 border-b-2 border-[var(--border-strong)]/70 bg-[var(--surface-panel)]/55 p-3 shadow-inner"
                >
                  {items.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-8 text-center font-mono">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/25 px-3 py-1.5 font-bold text-[var(--accent-cyan)]">
                          top
                        </span>
                        <span className="text-[var(--accent-cyan)]">&rarr;</span>
                        <span className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 font-bold text-[var(--text-muted)]">
                          NULL
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Empty Stack — push a node to allocate at TOP
                      </p>
                    </div>
                  ) : (
                    <div className="flex w-full max-w-sm flex-col items-center gap-1.5">
                      <AnimatePresence initial={false} mode="popLayout">
                        {[...items].reverse().map((node, revIdx, revArr) => {
                          const isTop = revIdx === 0;
                          const isBottom = revIdx === revArr.length - 1;
                          const isPeeked = node.id === peekedId;
                          const isRecentPush = node.id === lastPushedId;

                          return (
                            <motion.div
                              key={node.id}
                              layout={!prefersReducedMotion}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 1 }
                                  : { opacity: 0, y: -18, scale: 0.94 }
                              }
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: -20, scale: 0.94 }
                              }
                              transition={transition}
                              data-stack-node={node.id}
                              className="flex w-full flex-col items-center gap-1"
                            >
                              <div
                                className={cn(
                                  "flex w-full items-center justify-between rounded-xl border-2 bg-[var(--surface-elevated)] px-3.5 py-2 font-mono shadow-sm",
                                  isPeeked
                                    ? "border-[var(--warning)] ring-2 ring-[var(--warning)]/25"
                                    : isRecentPush && isTop
                                      ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                                      : isTop
                                        ? "border-[var(--accent-cyan)]"
                                        : "border-[var(--border-strong)]",
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-[var(--text-muted)]">
                                    {node.address}
                                  </span>
                                  {isBottom && (
                                    <span className="rounded bg-[var(--surface-panel)] px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-[var(--text-muted)]">
                                      Bottom
                                    </span>
                                  )}
                                </div>

                                <span
                                  data-stack-value={node.value}
                                  className="text-base font-bold text-[var(--text-primary)]"
                                >
                                  {node.value}
                                </span>

                                <div className="flex items-center gap-1">
                                  {isPeeked && (
                                    <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                                      PEEK: {node.value}
                                    </Badge>
                                  )}
                                  {isTop && (
                                    <Badge variant="cyan" className="px-1.5 py-0 text-[9px]">
                                      &larr; TOP
                                    </Badge>
                                  )}
                                  <span className="text-[10px] text-[var(--accent-cyan)]">
                                    {isBottom ? "NULL" : "next ↓"}
                                  </span>
                                </div>
                              </div>
                              {!isBottom && (
                                <ArrowDown
                                  className="h-3.5 w-3.5 text-[var(--accent-cyan)]"
                                  aria-hidden="true"
                                />
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                      <span className="rounded border border-dashed border-[var(--border-strong)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-muted)]">
                        NULL (Bottom of Stack)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom LIFO Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)]/60 bg-[var(--surface-panel)]/90 px-3 py-1.5 font-mono text-[11px]">
            <span className="text-[var(--text-secondary)]">
              {items.length > 0
                ? describeStackOrder(impl, items)
                : "Stack is empty • Push elements from the palette to begin"}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              {operations.filter((op) => op.succeeded).length} valid op
              {operations.filter((op) => op.succeeded).length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>

      {/* Drag Ghost */}
      {paletteGhost && paletteGhost.moved && (
        <div
          className="pointer-events-none fixed z-[100] opacity-90 drop-shadow-xl"
          style={{
            left: paletteGhost.x,
            top: paletteGhost.y,
            transform: "translate(-50%, -50%)",
          }}
        >
          <MiniStackBlock value={paletteValue} impl={impl} />
        </div>
      )}
    </div>
  );
}
