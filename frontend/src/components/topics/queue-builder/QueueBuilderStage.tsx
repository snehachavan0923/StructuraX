import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightFromLine,
  ArrowUpFromLine,
  Check,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import {
  ALL_QUEUE_IMPLS,
  DEFAULT_QUEUE_CAPACITY,
  QUEUE_CAPACITY_OPTIONS,
  queueImplLabel,
  queueImplShort,
  validateQueue,
  type DequeRestriction,
  type QueueBuilderItem,
  type QueueImplKind,
  type QueueOperationRecord,
  type QueueValidationResult,
} from "./queueBuilderCore";

interface QueueBuilderStageProps {
  defaultImpl?: QueueImplKind;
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

function parseCustomInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.trunc(parsed);
}

function formatAddress(seq: number): string {
  return `0x${(0x20 + (seq - 1) * 16).toString(16).toUpperCase()}`;
}

function describeQueueOrder(impl: QueueImplKind, items: QueueBuilderItem[]): string {
  if (items.length === 0) {
    return impl === "linked_list"
      ? "front → NULL | rear → NULL"
      : "Empty Queue (front = -1, rear = -1)";
  }
  if (impl === "priority") {
    return `FRONT (Next) → ${items.map((i) => `${i.value}(P${i.priority})`).join(" → ")} → REAR`;
  }
  if (impl === "linked_list") {
    return `front → ${items.map((i) => i.value).join(" → ")} → NULL`;
  }
  return `FRONT → [${items.map((i) => i.value).join(", ")}] → REAR`;
}

function MiniQueueBlock({
  value,
  priority,
  impl,
}: {
  value: number;
  priority: number;
  impl: QueueImplKind;
}) {
  return (
    <div className="flex h-[62px] w-[164px] items-center justify-between overflow-hidden rounded-xl border-2 border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 shadow-sm">
      <div className="flex flex-col">
        <span className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">
          {impl === "linked_list" ? "node" : "element"}
        </span>
        <span className="font-mono text-lg font-bold text-[var(--text-primary)]">{value}</span>
      </div>
      <div className="flex items-center gap-1">
        {impl === "priority" && (
          <Badge variant="primary" className="px-1.5 py-0 font-mono text-[9px]">
            P{priority}
          </Badge>
        )}
        <span className="rounded-full border border-[var(--accent-violet)]/40 bg-[var(--accent-violet-subtle)] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-[var(--accent-violet)]">
          {impl === "priority" ? "SORT" : "REAR"}
        </span>
      </div>
    </div>
  );
}

export function QueueBuilderStage({
  defaultImpl = "linear_array",
  onOperationExecuted,
}: QueueBuilderStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const cleanupDragRef = React.useRef<(() => void) | null>(null);
  const ignorePaletteClickRef = React.useRef<number>(0);
  const seqRef = React.useRef(1);

  const [impl, setImpl] = React.useState<QueueImplKind>(defaultImpl);
  const [capacity, setCapacity] = React.useState<number>(DEFAULT_QUEUE_CAPACITY);
  const [dequeMode, setDequeMode] = React.useState<DequeRestriction>("full");

  const [items, setItems] = React.useState<QueueBuilderItem[]>([]);
  const [slots, setSlots] = React.useState<(QueueBuilderItem | null)[]>(() =>
    Array.from({ length: DEFAULT_QUEUE_CAPACITY }, () => null),
  );
  const [frontIndex, setFrontIndex] = React.useState<number>(-1);
  const [rearIndex, setRearIndex] = React.useState<number>(-1);
  const [operations, setOperations] = React.useState<QueueOperationRecord[]>([]);

  const [customValue, setCustomValue] = React.useState<string>("");
  const [priorityInput, setPriorityInput] = React.useState<string>("1");
  const [peekedEnd, setPeekedEnd] = React.useState<"front" | "rear" | null>(null);
  const [lastInsertedId, setLastInsertedId] = React.useState<string | null>(null);
  const [wrapNotice, setWrapNotice] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<FeedbackState | null>(null);
  const [checked, setChecked] = React.useState<QueueValidationResult | null>(null);
  const [isOverCanvas, setIsOverCanvas] = React.useState<boolean>(false);
  const [paletteGhost, setPaletteGhost] = React.useState<PaletteDragState | null>(null);
  const paletteDragRef = React.useRef<PaletteDragState | null>(null);

  const nextAutoValue =
    items.length > 0 ? Math.max(...items.map((item) => item.value)) + 10 : 10;
  const customNumber = parseCustomInt(customValue);
  const paletteValue = customNumber ?? nextAutoValue;
  const parsedPrio = parseCustomInt(priorityInput);
  const palettePriority = parsedPrio === null ? 1 : Math.max(1, Math.min(9, parsedPrio));

  const frontItem = items[0] ?? null;
  const rearItem = items[items.length - 1] ?? null;
  const frontId = frontItem?.id ?? null;
  const rearId = rearItem?.id ?? null;

  const resetQueue = React.useCallback(
    (nextImpl: QueueImplKind, nextCap?: number, note?: string) => {
      const cap = nextCap ?? capacity;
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
      setSlots(Array.from({ length: cap }, () => null));
      setFrontIndex(-1);
      setRearIndex(-1);
      setOperations([]);
      setCustomValue("");
      setPeekedEnd(null);
      setLastInsertedId(null);
      setWrapNotice(null);
      setChecked(null);
      setFeedback(note ? { tone: "info", text: note } : null);
    },
    [capacity],
  );

  React.useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

  const handleCapacityChange = (nextCap: number) => {
    resetQueue(
      impl,
      nextCap,
      `Capacity updated to ${nextCap} slots (${queueImplLabel(impl)} reset to empty).`,
    );
  };

  const handleEnqueue = React.useCallback(
    (explicitValue?: number, explicitPriority?: number) => {
      const valueToAdd = explicitValue ?? customNumber ?? nextAutoValue;
      const prioToAdd = explicitPriority ?? palettePriority;
      setChecked(null);
      setPeekedEnd(null);
      setWrapNotice(null);

      if (impl === "linear_array") {
        if (rearIndex >= capacity - 1 && items.length > 0) {
          setOperations((prev) => [
            ...prev,
            { op: "enqueue", value: valueToAdd, impl, succeeded: false },
          ]);
          setFeedback({
            tone: "error",
            text:
              frontIndex > 0
                ? `False Overflow: rear (${rearIndex}) reached capacity - 1 (${capacity - 1}) despite ${frontIndex} vacated slot(s) at the front.`
                : `Linear Queue Overflow: rear (${rearIndex}) reached max index (${capacity - 1}). Dequeue before enqueuing ${valueToAdd}.`,
          });
          return;
        }
        const nextFront = frontIndex === -1 ? 0 : frontIndex;
        const nextRear = frontIndex === -1 ? 0 : rearIndex + 1;
        const seq = seqRef.current++;
        const newItem: QueueBuilderItem = {
          id: `queue-item-${seq}`,
          value: valueToAdd,
          priority: 1,
          insertSeq: seq,
          slotIndex: nextRear,
          address: formatAddress(seq),
          nextId: null,
        };
        setItems((prev) => [...prev, newItem]);
        setSlots((prev) => prev.map((s, idx) => (idx === nextRear ? newItem : s)));
        setFrontIndex(nextFront);
        setRearIndex(nextRear);
        setOperations((prev) => [
          ...prev,
          { op: "enqueue", value: valueToAdd, impl, succeeded: true },
        ]);
        setLastInsertedId(newItem.id);
        setCustomValue("");
        setFeedback({
          tone: "info",
          text: `Enqueued ${valueToAdd} at slot[${nextRear}] (front = ${nextFront}, rear = ${nextRear}).`,
        });
        onOperationExecuted?.("builder_enqueue_linear_array");
        return;
      }

      if (impl === "circular" || impl === "deque") {
        if (items.length >= capacity) {
          setOperations((prev) => [
            ...prev,
            { op: "enqueue", value: valueToAdd, impl, dequeMode, succeeded: false },
          ]);
          setFeedback({
            tone: "error",
            text: `${queueImplLabel(impl)} Overflow: all ${capacity} circular slots are occupied.`,
          });
          return;
        }
        const nextFront = frontIndex === -1 ? 0 : frontIndex;
        const nextRear = frontIndex === -1 ? 0 : (rearIndex + 1) % capacity;
        const wrapped = frontIndex !== -1 && nextRear <= rearIndex;
        const seq = seqRef.current++;
        const newItem: QueueBuilderItem = {
          id: `queue-item-${seq}`,
          value: valueToAdd,
          priority: 1,
          insertSeq: seq,
          slotIndex: nextRear,
          address: formatAddress(seq),
          nextId: null,
        };
        setItems((prev) => [...prev, newItem]);
        setSlots((prev) => prev.map((s, idx) => (idx === nextRear ? newItem : s)));
        setFrontIndex(nextFront);
        setRearIndex(nextRear);
        setOperations((prev) => [
          ...prev,
          { op: "enqueue", value: valueToAdd, impl, dequeMode, succeeded: true },
        ]);
        setLastInsertedId(newItem.id);
        setCustomValue("");
        if (wrapped) {
          setWrapNotice(`Modulo wraparound: rear wrapped from ${rearIndex} → ${nextRear} (% ${capacity})`);
        }
        setFeedback({
          tone: "info",
          text: wrapped
            ? `Wrapped rear around (% ${capacity}) to slot[${nextRear}] and enqueued ${valueToAdd}!`
            : `Enqueued ${valueToAdd} at rear slot[${nextRear}] (front = ${nextFront}, rear = ${nextRear}).`,
        });
        onOperationExecuted?.(`builder_enqueue_${impl}`);
        return;
      }

      if (impl === "priority") {
        if (items.length >= capacity) {
          setOperations((prev) => [
            ...prev,
            { op: "enqueue", value: valueToAdd, priority: prioToAdd, impl, succeeded: false },
          ]);
          setFeedback({
            tone: "error",
            text: `Priority Queue Overflow: capacity ${capacity} reached.`,
          });
          return;
        }
        const seq = seqRef.current++;
        const newItem: QueueBuilderItem = {
          id: `queue-item-${seq}`,
          value: valueToAdd,
          priority: prioToAdd,
          insertSeq: seq,
          slotIndex: 0,
          address: formatAddress(seq),
          nextId: null,
        };
        let insertAt = items.length;
        for (let i = 0; i < items.length; i += 1) {
          if (prioToAdd < items[i].priority) {
            insertAt = i;
            break;
          }
        }
        const nextItems = [...items];
        nextItems.splice(insertAt, 0, newItem);
        const reindexed = nextItems.map((it, idx) => ({ ...it, slotIndex: idx }));
        setItems(reindexed);
        setSlots(Array.from({ length: capacity }, (_, idx) => reindexed[idx] ?? null));
        setFrontIndex(0);
        setRearIndex(reindexed.length - 1);
        setOperations((prev) => [
          ...prev,
          { op: "enqueue", value: valueToAdd, priority: prioToAdd, impl, succeeded: true },
        ]);
        setLastInsertedId(newItem.id);
        setCustomValue("");
        setFeedback({
          tone: "info",
          text: `Inserted ${valueToAdd} (P${prioToAdd}) at sorted rank ${insertAt}${
            insertAt === 0 ? " (new FRONT / next to dequeue)" : ""
          }.`,
        });
        onOperationExecuted?.("builder_enqueue_priority");
        return;
      }

      // linked_list
      const seq = seqRef.current++;
      const newItem: QueueBuilderItem = {
        id: `queue-item-${seq}`,
        value: valueToAdd,
        priority: 1,
        insertSeq: seq,
        slotIndex: -1,
        address: formatAddress(seq),
        nextId: null,
      };
      const nextItems =
        items.length === 0
          ? [newItem]
          : items.map((node, idx) =>
              idx === items.length - 1 ? { ...node, nextId: newItem.id } : node,
            ).concat(newItem);
      setItems(nextItems);
      setFrontIndex(0);
      setRearIndex(nextItems.length - 1);
      setOperations((prev) => [
        ...prev,
        { op: "enqueue", value: valueToAdd, impl, succeeded: true },
      ]);
      setLastInsertedId(newItem.id);
      setCustomValue("");
      setFeedback({
        tone: "info",
        text:
          nextItems.length === 1
            ? `Allocated node ${valueToAdd} (${newItem.address}); front and rear both point here.`
            : `Linked node ${valueToAdd} (${newItem.address}) at rear; previous rear.next updated.`,
      });
      onOperationExecuted?.("builder_enqueue_linked_list");
    },
    [
      capacity,
      customNumber,
      dequeMode,
      frontIndex,
      impl,
      items,
      nextAutoValue,
      onOperationExecuted,
      palettePriority,
      rearIndex,
    ],
  );

  const handleInsertFront = React.useCallback(
    (explicitValue?: number) => {
      if (impl !== "deque") return;
      const valueToAdd = explicitValue ?? customNumber ?? nextAutoValue;
      setChecked(null);
      setPeekedEnd(null);
      setWrapNotice(null);

      if (dequeMode === "input_restricted") {
        setFeedback({
          tone: "error",
          text: "Input-Restricted Deque allows insertion only at REAR.",
        });
        return;
      }

      if (items.length >= capacity) {
        setOperations((prev) => [
          ...prev,
          { op: "insert_front", value: valueToAdd, impl, dequeMode, succeeded: false },
        ]);
        setFeedback({
          tone: "error",
          text: `Deque Overflow: all ${capacity} slots are full.`,
        });
        return;
      }

      const nextFront = frontIndex === -1 ? 0 : (frontIndex - 1 + capacity) % capacity;
      const nextRear = frontIndex === -1 ? 0 : rearIndex;
      const wrapped = frontIndex !== -1 && nextFront > frontIndex;
      const seq = seqRef.current++;
      const newItem: QueueBuilderItem = {
        id: `queue-item-${seq}`,
        value: valueToAdd,
        priority: 1,
        insertSeq: seq,
        slotIndex: nextFront,
        address: formatAddress(seq),
        nextId: null,
      };
      setItems((prev) => [newItem, ...prev]);
      setSlots((prev) => prev.map((s, idx) => (idx === nextFront ? newItem : s)));
      setFrontIndex(nextFront);
      setRearIndex(nextRear);
      setOperations((prev) => [
        ...prev,
        { op: "insert_front", value: valueToAdd, impl, dequeMode, succeeded: true },
      ]);
      setLastInsertedId(newItem.id);
      setCustomValue("");
      if (wrapped) {
        setWrapNotice(`Backward wraparound: front retreated from ${frontIndex} → ${nextFront} (% ${capacity})`);
      }
      setFeedback({
        tone: "info",
        text: wrapped
          ? `Wrapped front backward to slot[${nextFront}] and inserted ${valueToAdd} at FRONT.`
          : `Inserted ${valueToAdd} at FRONT slot[${nextFront}] (front = ${nextFront}, rear = ${nextRear}).`,
      });
      onOperationExecuted?.("builder_insert_front_deque");
    },
    [
      capacity,
      customNumber,
      dequeMode,
      frontIndex,
      impl,
      items.length,
      nextAutoValue,
      onOperationExecuted,
      rearIndex,
    ],
  );

  const handleDequeue = React.useCallback(() => {
    setChecked(null);
    setPeekedEnd(null);
    setWrapNotice(null);

    if (items.length === 0) {
      setOperations((prev) => [...prev, { op: "dequeue", value: null, impl, succeeded: false }]);
      setFeedback({
        tone: "error",
        text: `Queue Underflow: cannot dequeue from an empty ${queueImplLabel(impl)}.`,
      });
      return;
    }

    const removed = items[0];
    const remaining = items.slice(1);
    setLastInsertedId(null);

    if (impl === "linear_array") {
      const nextFront = remaining.length === 0 ? -1 : frontIndex + 1;
      const nextRear = remaining.length === 0 ? -1 : rearIndex;
      setItems(remaining);
      setSlots((prev) => prev.map((s, idx) => (idx === frontIndex ? null : s)));
      setFrontIndex(nextFront);
      setRearIndex(nextRear);
      setOperations((prev) => [
        ...prev,
        { op: "dequeue", value: removed.value, impl, succeeded: true },
      ]);
      setFeedback({
        tone: "info",
        text:
          remaining.length === 0
            ? `Dequeued ${removed.value} from FRONT. Queue is now empty (front = -1, rear = -1).`
            : `Dequeued ${removed.value} from slot[${frontIndex}]. Slot vacated; new front = ${nextFront}.`,
      });
      onOperationExecuted?.("builder_dequeue_linear_array");
      return;
    }

    if (impl === "circular" || impl === "deque") {
      const oldFront = frontIndex;
      const nextFront = remaining.length === 0 ? -1 : (oldFront + 1) % capacity;
      const nextRear = remaining.length === 0 ? -1 : rearIndex;
      const wrapped = remaining.length > 0 && nextFront < oldFront;
      setItems(remaining);
      setSlots((prev) => prev.map((s, idx) => (idx === oldFront ? null : s)));
      setFrontIndex(nextFront);
      setRearIndex(nextRear);
      setOperations((prev) => [
        ...prev,
        { op: "dequeue", value: removed.value, impl, dequeMode, succeeded: true },
      ]);
      if (wrapped) {
        setWrapNotice(`Front wrapped from ${oldFront} → ${nextFront} (% ${capacity})`);
      }
      setFeedback({
        tone: "info",
        text:
          remaining.length === 0
            ? `Dequeued ${removed.value}. ${queueImplLabel(impl)} is now empty (front = -1, rear = -1).`
            : `Dequeued ${removed.value} from slot[${oldFront}] (new front = ${nextFront}, rear = ${nextRear}).`,
      });
      onOperationExecuted?.(`builder_dequeue_${impl}`);
      return;
    }

    if (impl === "priority") {
      const reindexed = remaining.map((it, idx) => ({ ...it, slotIndex: idx }));
      setItems(reindexed);
      setSlots(Array.from({ length: capacity }, (_, idx) => reindexed[idx] ?? null));
      setFrontIndex(reindexed.length > 0 ? 0 : -1);
      setRearIndex(reindexed.length > 0 ? reindexed.length - 1 : -1);
      setOperations((prev) => [
        ...prev,
        { op: "dequeue", value: removed.value, priority: removed.priority, impl, succeeded: true },
      ]);
      setFeedback({
        tone: "info",
        text:
          reindexed.length === 0
            ? `Dequeued highest-priority ${removed.value} (P${removed.priority}). Queue is now empty.`
            : `Dequeued highest-priority ${removed.value} (P${removed.priority}). Next FRONT is ${reindexed[0].value} (P${reindexed[0].priority}).`,
      });
      onOperationExecuted?.("builder_dequeue_priority");
      return;
    }

    // linked_list
    setItems(remaining);
    setFrontIndex(remaining.length > 0 ? 0 : -1);
    setRearIndex(remaining.length > 0 ? remaining.length - 1 : -1);
    setOperations((prev) => [
      ...prev,
      { op: "dequeue", value: removed.value, impl, succeeded: true },
    ]);
    setFeedback({
      tone: "info",
      text:
        remaining.length === 0
          ? `Freed front node ${removed.value}. front and rear reset to NULL.`
          : `Advanced front to ${remaining[0].value} and freed dequeued node ${removed.value}.`,
    });
    onOperationExecuted?.("builder_dequeue_linked_list");
  }, [capacity, dequeMode, frontIndex, impl, items, onOperationExecuted, rearIndex]);

  const handleDeleteRear = React.useCallback(() => {
    if (impl !== "deque") return;
    setChecked(null);
    setPeekedEnd(null);
    setWrapNotice(null);

    if (dequeMode === "output_restricted") {
      setFeedback({
        tone: "error",
        text: "Output-Restricted Deque allows deletion only at FRONT.",
      });
      return;
    }

    if (items.length === 0) {
      setOperations((prev) => [
        ...prev,
        { op: "delete_rear", value: null, impl, dequeMode, succeeded: false },
      ]);
      setFeedback({
        tone: "error",
        text: "Deque Underflow: cannot delete rear from an empty Deque.",
      });
      return;
    }

    const removed = items[items.length - 1];
    const remaining = items.slice(0, -1);
    const oldRear = rearIndex;
    const nextFront = remaining.length === 0 ? -1 : frontIndex;
    const nextRear = remaining.length === 0 ? -1 : (oldRear - 1 + capacity) % capacity;
    const wrapped = remaining.length > 0 && nextRear > oldRear;

    setItems(remaining);
    setSlots((prev) => prev.map((s, idx) => (idx === oldRear ? null : s)));
    setFrontIndex(nextFront);
    setRearIndex(nextRear);
    setLastInsertedId(null);
    setOperations((prev) => [
      ...prev,
      { op: "delete_rear", value: removed.value, impl, dequeMode, succeeded: true },
    ]);
    if (wrapped) {
      setWrapNotice(`Rear retreated with modulo wraparound: ${oldRear} → ${nextRear}`);
    }
    setFeedback({
      tone: "info",
      text:
        remaining.length === 0
          ? `Deleted ${removed.value} from REAR. Deque is now empty (front = -1, rear = -1).`
          : `Deleted ${removed.value} from REAR slot[${oldRear}] (new front = ${nextFront}, rear = ${nextRear}).`,
    });
    onOperationExecuted?.("builder_delete_rear_deque");
  }, [capacity, dequeMode, frontIndex, impl, items, onOperationExecuted, rearIndex]);

  const handlePeek = React.useCallback(
    (end: "front" | "rear") => {
      setChecked(null);
      if (items.length === 0) {
        setPeekedEnd(null);
        setOperations((prev) => [
          ...prev,
          { op: end === "front" ? "peek_front" : "peek_rear", value: null, impl, succeeded: false },
        ]);
        setFeedback({
          tone: "error",
          text: `Empty Queue: nothing at ${end.toUpperCase()} to peek.`,
        });
        return;
      }

      const target = end === "front" ? items[0] : items[items.length - 1];
      setPeekedEnd(end);
      setOperations((prev) => [
        ...prev,
        {
          op: end === "front" ? "peek_front" : "peek_rear",
          value: target.value,
          impl,
          succeeded: true,
        },
      ]);
      const prioSuffix = impl === "priority" ? ` (P${target.priority})` : "";
      setFeedback({
        tone: "peek",
        text: `Peek ${end === "front" ? "Front" : "Rear"}: ${target.value}${prioSuffix} (size unchanged at ${items.length}).`,
      });
      onOperationExecuted?.(`builder_peek_${end}_${impl}`);
    },
    [impl, items, onOperationExecuted],
  );

  const handleCheck = React.useCallback(() => {
    const result = validateQueue({
      impl,
      capacity,
      items,
      slots,
      frontIndex,
      rearIndex,
      frontId,
      rearId,
      operations,
    });
    setChecked(result);
    if (result.valid) {
      onOperationExecuted?.(`Build ${queueImplShort(impl)} Queue`);
    }
  }, [capacity, frontId, frontIndex, impl, items, onOperationExecuted, operations, rearId, rearIndex, slots]);

  // --- Palette Drag-to-Queue -----------------------------------------------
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
    const chosenVal = customNumber ?? nextAutoValue;
    const chosenPrio = palettePriority;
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
        handleEnqueue(chosenVal, chosenPrio);
        return;
      }
      if (endEvent && isPointInsideCanvas(endEvent.clientX, endEvent.clientY)) {
        handleEnqueue(chosenVal, chosenPrio);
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

  const guidanceByImpl: Record<QueueImplKind, string> = {
    linear_array:
      "Enqueue inserts at REAR (index increments) and Dequeue removes from FRONT. Notice how dequeuing vacates low slots.",
    circular:
      "Modulo indexing (% capacity) wraps REAR and FRONT from the last slot back to 0 so vacated slots are reused.",
    priority:
      "Lower priority number = higher urgency (P1 beats P2). Equal priorities preserve FIFO arrival order.",
    linked_list:
      "Nodes allocate dynamically at REAR and free at FRONT with next pointers chained down to NULL.",
    deque:
      "Double-ended circular buffer: insert and delete from either FRONT or REAR (respecting optional end restrictions).",
  };

  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 380, damping: 28 };

  const disableInsertFront = impl === "deque" && dequeMode === "input_restricted";
  const disableDeleteRear = impl === "deque" && dequeMode === "output_restricted";

  return (
    <div className="w-full space-y-2.5">
      {/* Compact Toolbar matching Linked List & Stack Build It Yourself */}
      <div className="w-full space-y-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Build It Yourself</h2>
            <Badge variant="cyan">{queueImplShort(impl)}</Badge>
          </div>

          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Queue implementation"
          >
            {ALL_QUEUE_IMPLS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={impl === option}
                onClick={() => resetQueue(option)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  impl === option
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                )}
              >
                {queueImplLabel(option)}
              </button>
            ))}
          </div>

          {impl !== "linked_list" && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <label htmlFor="queue-builder-capacity" className="font-mono text-[var(--text-muted)]">
                Capacity:
              </label>
              <select
                id="queue-builder-capacity"
                aria-label="Queue capacity"
                value={capacity}
                onChange={(event) => handleCapacityChange(Number(event.target.value))}
                className="h-7 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-[11px] text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              >
                {QUEUE_CAPACITY_OPTIONS.map((cap) => (
                  <option key={cap} value={cap}>
                    {cap} slots
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => resetQueue(impl)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={handleCheck}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Check
            </Button>
          </div>
        </div>

        {impl === "deque" && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">Deque Mode:</span>
            {(
              [
                { id: "full", label: "Standard (Both Ends)" },
                { id: "input_restricted", label: "Input-Restricted (Rear Insert Only)" },
                { id: "output_restricted", label: "Output-Restricted (Front Delete Only)" },
              ] as const
            ).map((modeOption) => (
              <button
                key={modeOption.id}
                type="button"
                aria-pressed={dequeMode === modeOption.id}
                onClick={() => setDequeMode(modeOption.id)}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                  dequeMode === modeOption.id
                    ? "border-[var(--accent-violet)] bg-[var(--accent-violet-subtle)] font-semibold text-[var(--accent-violet)]"
                    : "border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {modeOption.label}
              </button>
            ))}
          </div>
        )}

        <p className="flex items-start gap-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
          <Layers
            className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--accent-cyan)]"
            aria-hidden="true"
          />
          <span>{guidanceByImpl[impl]}</span>
        </p>
      </div>

      {/* Validation Result Banner */}
      {checked && checked.valid && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/40 px-3 py-2"
        >
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--success)]">
              Correct! Your {queueImplLabel(impl).toLowerCase()} maintains valid invariants.
            </p>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">
              {describeQueueOrder(impl, items)}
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
              Queue validation failed — {checked.issues.length} issue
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

      {/* Palette + Queue Visualization Canvas */}
      <div className="grid items-start gap-2.5 lg:grid-cols-[216px_1fr]">
        {/* Left Panel: Value Palette & Variant Operations */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Element palette
          </p>

          <div className="space-y-1">
            <label
              htmlFor="queue-builder-custom-value"
              className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
            >
              <span>Custom value</span>
              <span className="opacity-70">optional</span>
            </label>
            <input
              id="queue-builder-custom-value"
              type="number"
              inputMode="numeric"
              aria-label="Custom queue value"
              placeholder={`Auto: ${nextAutoValue}`}
              value={customValue}
              onChange={(event) => setCustomValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleEnqueue();
                }
              }}
              className="h-8 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)] focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
            />
          </div>

          {impl === "priority" && (
            <div className="space-y-1">
              <label
                htmlFor="queue-builder-priority"
                className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
              >
                <span>Priority (1 = highest)</span>
                <span className="font-mono text-[var(--accent-cyan)]">1–9</span>
              </label>
              <input
                id="queue-builder-priority"
                type="number"
                min={1}
                max={9}
                aria-label="Element priority"
                value={priorityInput}
                onChange={(event) => setPriorityInput(event.target.value)}
                className="h-8 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)] focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
              />
            </div>
          )}

          <div
            role="button"
            tabIndex={0}
            aria-label={`Drag block ${paletteValue} into queue or click to Enqueue`}
            onPointerDown={startPaletteDrag}
            onClick={() => {
              if (Date.now() < ignorePaletteClickRef.current) return;
              handleEnqueue(paletteValue, palettePriority);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleEnqueue(paletteValue, palettePriority);
              }
            }}
            className="group cursor-grab touch-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] active:cursor-grabbing"
          >
            <div className="relative mx-auto w-fit">
              <MiniQueueBlock value={paletteValue} priority={palettePriority} impl={impl} />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
                <Plus className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-1 text-center text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
              Drag onto queue · or click
            </p>
          </div>

          {/* Queue Variant Operations */}
          <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
            {impl === "deque" ? (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={disableInsertFront}
                    className="justify-center px-2"
                    onClick={() => handleInsertFront()}
                  >
                    <ArrowLeftToLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Insert Front
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    className="justify-center px-2"
                    onClick={() => handleEnqueue()}
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Insert Rear
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="justify-center px-2"
                    onClick={handleDequeue}
                  >
                    <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Front
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={disableDeleteRear}
                    className="justify-center px-2"
                    onClick={handleDeleteRear}
                  >
                    <ArrowRightFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Rear
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full justify-center"
                  onClick={() => handleEnqueue()}
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                  Enqueue {paletteValue}
                  {impl === "priority" ? ` (P${palettePriority})` : ""}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full justify-center"
                  onClick={handleDequeue}
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                  Dequeue
                </Button>
              </>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="justify-center px-2"
                onClick={() => handlePeek("front")}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Peek Front
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="justify-center px-2"
                onClick={() => handlePeek("rear")}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Peek Rear
              </Button>
            </div>
          </div>

          {/* Live Pointers Readout */}
          <div className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>Size</span>
              <strong className="text-[var(--text-primary)]">
                {impl === "linked_list" ? `${items.length} (dynamic)` : `${items.length} / ${capacity}`}
              </strong>
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>FRONT</span>
              <strong className="text-[var(--accent-cyan)]">
                {frontItem
                  ? impl === "linked_list"
                    ? `${frontItem.value}`
                    : `[${frontIndex}] = ${frontItem.value}`
                  : impl === "linked_list"
                    ? "NULL"
                    : "-1"}
              </strong>
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>REAR</span>
              <strong className="text-[var(--accent-violet)]">
                {rearItem
                  ? impl === "linked_list"
                    ? `${rearItem.value}`
                    : `[${rearIndex}] = ${rearItem.value}`
                  : impl === "linked_list"
                    ? "NULL"
                    : "-1"}
              </strong>
            </div>
          </div>
        </div>

        {/* Right Panel: Interactive Queue Visualization Canvas */}
        <div
          ref={canvasRef}
          data-queue-canvas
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
          {/* Legend Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> FRONT
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-violet)]" /> REAR
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Inserted
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Peeked
              </span>
            </div>
            <Badge variant="default" className="font-mono text-[10px]">
              {impl === "priority"
                ? "Lower P# = Urgent"
                : impl === "circular"
                  ? `Modulo % ${capacity}`
                  : impl === "deque"
                    ? "Double-Ended Queue"
                    : impl === "linked_list"
                      ? "Dynamic Linked Nodes"
                      : "FIFO • First In, First Out"}
            </Badge>
          </div>

          {/* Live Operation Feedback */}
          <div
            aria-live="polite"
            data-testid="queue-builder-feedback"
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
              : impl === "linked_list"
                ? "Empty Linked Queue ready (front → NULL, rear → NULL). Enqueue a node to begin."
                : `Empty ${queueImplLabel(impl)} ready (capacity ${capacity}, front = -1, rear = -1). Enqueue an element to begin.`}
          </div>

          {wrapNotice && (
            <div className="mx-auto flex items-center gap-1.5 rounded-full border border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent-cyan)]">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {wrapNotice}
            </div>
          )}

          {isOverCanvas && (
            <div className="mx-auto w-full max-w-md rounded-xl border-2 border-dashed border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20 px-3 py-2 text-center font-mono text-xs font-semibold text-[var(--accent-cyan)]">
              Drop to {impl === "deque" ? "Insert Rear" : "Enqueue"} {paletteValue}
              {impl === "priority" ? ` (P${palettePriority})` : ""}
            </div>
          )}

          {/* Variant-Specific Queue Visualization */}
          <div className="flex flex-1 flex-col items-center justify-center overflow-x-auto py-2">
            {impl === "circular" ? (
              /* CIRCULAR QUEUE: True Ring + Modulo Wraparound Bridge */
              <div
                data-testid="circular-queue-ring"
                className="flex w-full flex-col items-center gap-3"
              >
                <div className="relative aspect-square w-full max-w-[304px] rounded-full">
                  <svg
                    viewBox="0 0 320 320"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <circle
                      cx="160"
                      cy="160"
                      r="106"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="2"
                      strokeDasharray="6 6"
                    />
                    <path
                      d="M 160 54 A 106 106 0 0 1 266 160"
                      fill="none"
                      stroke="var(--accent-cyan)"
                      strokeOpacity="0.45"
                      strokeWidth="2.5"
                    />
                  </svg>

                  {/* Center Modulo Hub */}
                  <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-panel)] text-center font-mono shadow-sm">
                    <RotateCw className="mb-0.5 h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                    <span className="text-[10px] font-bold text-[var(--text-primary)]">
                      mod {capacity}
                    </span>
                    <span className="text-[9px] text-[var(--text-muted)]">
                      {items.length === 0
                        ? "empty"
                        : items.length >= capacity
                          ? "FULL"
                          : `F:${frontIndex} R:${rearIndex}`}
                    </span>
                  </div>

                  {slots.map((slotItem, idx) => {
                    const angle = -Math.PI / 2 + (idx / capacity) * 2 * Math.PI;
                    const leftPct = 50 + 34 * Math.cos(angle);
                    const topPct = 50 + 34 * Math.sin(angle);
                    const isFront = idx === frontIndex && slotItem !== null;
                    const isRear = idx === rearIndex && slotItem !== null;
                    const isPeeked =
                      (peekedEnd === "front" && isFront) || (peekedEnd === "rear" && isRear);
                    const isRecent = slotItem !== null && slotItem.id === lastInsertedId;

                    return (
                      <div
                        key={idx}
                        data-queue-slot={idx}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          transform: "translate(-50%, -50%)",
                        }}
                        className="absolute flex flex-col items-center"
                      >
                        <div
                          className={cn(
                            "relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 font-mono shadow-sm transition-colors",
                            !slotItem
                              ? "border-dashed border-[var(--border-default)] bg-[var(--surface-panel)]/70 text-[var(--text-muted)]"
                              : isPeeked
                                ? "border-[var(--warning)] bg-[var(--warning-subtle)]/25 ring-2 ring-[var(--warning)]/25"
                                : isRecent
                                  ? "border-[var(--primary)] bg-[var(--primary-subtle)]/25 ring-2 ring-[var(--primary)]/20"
                                  : isFront
                                    ? "border-[var(--accent-cyan)] bg-[var(--surface-elevated)]"
                                    : isRear
                                      ? "border-[var(--accent-violet)] bg-[var(--surface-elevated)]"
                                      : "border-[var(--border-strong)] bg-[var(--surface-elevated)]",
                          )}
                        >
                          <span className="text-[9px] text-[var(--text-muted)]">[{idx}]</span>
                          <AnimatePresence mode="popLayout" initial={false}>
                            {slotItem ? (
                              <motion.span
                                key={slotItem.id}
                                initial={
                                  prefersReducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 0, scale: 0.7 }
                                }
                                animate={{ opacity: 1, scale: 1 }}
                                exit={
                                  prefersReducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.7 }
                                }
                                transition={transition}
                                className="text-sm font-bold text-[var(--text-primary)]"
                              >
                                {slotItem.value}
                              </motion.span>
                            ) : (
                              <span className="text-[10px] italic">—</span>
                            )}
                          </AnimatePresence>
                          {(isFront || isRear || isPeeked) && (
                            <div className="absolute -bottom-2.5 flex gap-0.5 whitespace-nowrap">
                              {isFront && (
                                <Badge variant="cyan" className="px-1 py-0 text-[8px]">
                                  F
                                </Badge>
                              )}
                              {isRear && (
                                <Badge variant="primary" className="px-1 py-0 text-[8px]">
                                  R
                                </Badge>
                              )}
                              {isPeeked && (
                                <Badge variant="warning" className="px-1 py-0 text-[8px]">
                                  PEEK
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="font-mono text-[10px] text-[var(--text-muted)]">
                  Wraparound bridge: index {capacity - 1} advances back to index 0
                </p>
              </div>
            ) : impl === "linked_list" ? (
              /* LINKED QUEUE: Horizontal nodes front -> ... -> rear -> NULL */
              <div
                data-testid="linked-queue-vessel"
                className="flex w-full flex-col items-center gap-3 px-2"
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--accent-cyan)]">
                    front
                  </span>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />

                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                      NULL (Empty Linked Queue)
                    </div>
                  ) : (
                    <AnimatePresence initial={false} mode="popLayout">
                      {items.map((node, idx) => {
                        const isFront = idx === 0;
                        const isRear = idx === items.length - 1;
                        const isPeeked =
                          (peekedEnd === "front" && isFront) || (peekedEnd === "rear" && isRear);
                        const isRecent = node.id === lastInsertedId;

                        return (
                          <motion.div
                            key={node.id}
                            layout={!prefersReducedMotion}
                            initial={
                              prefersReducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, x: 18, scale: 0.94 }
                            }
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: -18, scale: 0.94 }
                            }
                            transition={transition}
                            data-queue-node={node.id}
                            className="flex items-center gap-2"
                          >
                            <div
                              className={cn(
                                "flex min-w-[88px] flex-col items-center rounded-xl border-2 bg-[var(--surface-elevated)] px-3 py-2 font-mono shadow-sm",
                                isPeeked
                                  ? "border-[var(--warning)] ring-2 ring-[var(--warning)]/25"
                                  : isRecent
                                    ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                                    : isFront
                                      ? "border-[var(--accent-cyan)]"
                                      : isRear
                                        ? "border-[var(--accent-violet)]"
                                        : "border-[var(--border-strong)]",
                              )}
                            >
                              <div className="mb-0.5 flex items-center gap-1 text-[9px] font-bold">
                                {isFront && <span className="text-[var(--accent-cyan)]">FRONT</span>}
                                {isFront && isRear && <span className="text-[var(--text-muted)]">•</span>}
                                {isRear && <span className="text-[var(--accent-violet)]">REAR</span>}
                                {isPeeked && (
                                  <Badge variant="warning" className="px-1 py-0 text-[8px]">
                                    PEEK
                                  </Badge>
                                )}
                              </div>
                              <span className="text-base font-bold text-[var(--text-primary)]">
                                {node.value}
                              </span>
                              <span className="text-[9px] text-[var(--text-muted)]">
                                {node.address}
                              </span>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 text-[var(--accent-cyan)]"
                              aria-hidden="true"
                            />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}

                  {items.length > 0 && (
                    <span className="rounded-lg border border-dashed border-[var(--border-strong)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-muted)]">
                      NULL
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* LINEAR QUEUE, PRIORITY QUEUE, or DEQUE: Horizontal Indexed Slots */
              <div
                data-testid={
                  impl === "priority"
                    ? "priority-queue-vessel"
                    : impl === "deque"
                      ? "deque-vessel"
                      : "linear-queue-vessel"
                }
                className="flex w-full max-w-2xl flex-col items-center gap-3"
              >
                <div className="flex w-full items-center justify-between px-1 font-mono text-[11px] text-[var(--text-muted)]">
                  <span>
                    {impl === "deque"
                      ? "← FRONT End (Insert / Delete)"
                      : impl === "priority"
                        ? "Sorted by Urgency (Lower P# = Served First)"
                        : `Linear Array [0..${capacity - 1}]`}
                  </span>
                  <span>
                    {impl === "deque"
                      ? "REAR End (Insert / Delete) →"
                      : `front = ${frontIndex} | rear = ${rearIndex}`}
                  </span>
                </div>

                <div className="flex w-full flex-wrap items-end justify-center gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)]/55 p-3.5 shadow-inner">
                  {slots.map((slotItem, idx) => {
                    const isFront = idx === frontIndex && slotItem !== null;
                    const isRear = idx === rearIndex && slotItem !== null;
                    const isVacated =
                      impl === "linear_array" &&
                      slotItem === null &&
                      frontIndex > 0 &&
                      idx < frontIndex;
                    const isPeeked =
                      (peekedEnd === "front" && isFront) || (peekedEnd === "rear" && isRear);
                    const isRecent = slotItem !== null && slotItem.id === lastInsertedId;

                    return (
                      <div key={idx} data-queue-slot={idx} className="flex flex-col items-center gap-1">
                        <div className="flex min-h-[20px] items-center gap-1">
                          {isFront && (
                            <Badge variant="cyan" className="px-1.5 py-0 text-[9px]">
                              {impl === "priority" ? "NEXT / FRONT" : "FRONT"}
                            </Badge>
                          )}
                          {isRear && (
                            <Badge variant="primary" className="px-1.5 py-0 text-[9px]">
                              REAR
                            </Badge>
                          )}
                          {isPeeked && (
                            <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                              PEEK
                            </Badge>
                          )}
                        </div>

                        <div
                          className={cn(
                            "flex h-[68px] w-[74px] flex-col items-center justify-center rounded-xl border-2 font-mono transition-colors",
                            !slotItem
                              ? isVacated
                                ? "border-dashed border-[var(--warning)]/60 bg-[var(--warning-subtle)]/15 text-[var(--warning)]"
                                : "border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/60 text-[var(--text-muted)]"
                              : isPeeked
                                ? "border-[var(--warning)] bg-[var(--warning-subtle)]/25 ring-2 ring-[var(--warning)]/25"
                                : isRecent
                                  ? "border-[var(--primary)] bg-[var(--primary-subtle)]/25 ring-2 ring-[var(--primary)]/20"
                                  : isFront
                                    ? "border-[var(--accent-cyan)] bg-[var(--surface-elevated)]"
                                    : isRear
                                      ? "border-[var(--accent-violet)] bg-[var(--surface-elevated)]"
                                      : "border-[var(--border-strong)] bg-[var(--surface-elevated)]",
                          )}
                        >
                          <AnimatePresence mode="popLayout" initial={false}>
                            {slotItem ? (
                              <motion.div
                                key={slotItem.id}
                                initial={
                                  prefersReducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 0, y: -12, scale: 0.9 }
                                }
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={
                                  prefersReducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, y: 12, scale: 0.9 }
                                }
                                transition={transition}
                                className="flex flex-col items-center"
                              >
                                <span className="text-base font-bold text-[var(--text-primary)]">
                                  {slotItem.value}
                                </span>
                                {impl === "priority" && (
                                  <span className="text-[10px] font-bold text-[var(--accent-violet)]">
                                    P{slotItem.priority}
                                  </span>
                                )}
                              </motion.div>
                            ) : (
                              <span className="text-[10px]">
                                {isVacated ? "VACATED" : "empty"}
                              </span>
                            )}
                          </AnimatePresence>
                        </div>

                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          [{idx}]
                        </span>
                      </div>
                    );
                  })}
                </div>

                {impl === "deque" && (
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">
                    Circular buffer wraparound enabled at both FRONT and REAR (% {capacity})
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bottom Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)]/60 bg-[var(--surface-panel)]/90 px-3 py-1.5 font-mono text-[11px]">
            <span className="text-[var(--text-secondary)]">
              {items.length > 0
                ? describeQueueOrder(impl, items)
                : "Queue is empty • Enqueue elements from the palette to begin"}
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
          <MiniQueueBlock value={paletteValue} priority={palettePriority} impl={impl} />
        </div>
      )}
    </div>
  );
}
