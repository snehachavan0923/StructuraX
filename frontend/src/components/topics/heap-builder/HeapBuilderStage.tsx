import * as React from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Crown,
  GitBranch,
  Hammer,
  MousePointer2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import {
  ALL_HEAP_VARIANTS,
  deriveHeapArrayFromTree,
  heapVariantLabel,
  heapVariantShort,
  validateManualHeap,
  type HeapBuilderVariant,
  type HeapBuildIssue,
  type HeapSocketField,
  type HeapSortOrder,
  type HeapValidationResult,
  type ManualHeapNode,
} from "./heapBuilderCore";
import {
  buildBottomUpHeapSteps,
  buildHeapDeleteSteps,
  buildHeapExtractSteps,
  buildHeapInsertSteps,
  buildHeapSortSteps,
  buildHeapifyNodeSteps,
  searchHeapOp,
  type HeapOpOutcome,
  type HeapOpStep,
} from "./heapOperations";

export interface HeapBuilderStageProps {
  defaultVariant?: HeapBuilderVariant;
  onOperationExecuted?: (opName: string) => void;
}

const MIN_CANVAS_HEIGHT = 310;
const MAX_CANVAS_HEIGHT = 440;

interface NodeDragState {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
}

interface LinkDragState {
  sourceId: string;
  field: HeapSocketField;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

interface PaletteDragState {
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

interface SelectedSocket {
  nodeId: string;
  field: HeapSocketField;
}

interface HeapWire {
  id: string;
  sourceId: string;
  targetId: string;
  field: HeapSocketField;
  label: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function parseIntArray(raw: string): number[] {
  return raw
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => Number.parseInt(p, 10))
    .filter((n) => Number.isFinite(n));
}

function autoPosition(index: number, canvasWidth: number, size = 58): { x: number; y: number } {
  if (index === 0) {
    return { x: Math.max(24, Math.round((canvasWidth - size) / 2)), y: 26 };
  }
  const gapX = 56;
  const gapY = 54;
  const columns = Math.max(1, Math.min(4, Math.floor((canvasWidth - 40) / (size + gapX))));
  const slot = index - 1;
  const col = slot % columns;
  const row = 1 + Math.floor(slot / columns);
  return {
    x: 24 + col * (size + gapX),
    y: 26 + row * (size + gapY),
  };
}

function socketOrigin(node: ManualHeapNode, field: HeapSocketField): { x: number; y: number } {
  const size = 58;
  return field === "left"
    ? { x: node.x + size * 0.21, y: node.y + size * 0.88 }
    : { x: node.x + size * 0.79, y: node.y + size * 0.88 };
}

function socketTargetPoint(node: ManualHeapNode): { x: number; y: number } {
  return { x: node.x + 29, y: node.y };
}

function wirePath(sx: number, sy: number, tx: number, ty: number, selfLoop: boolean): string {
  if (selfLoop) {
    return `M ${sx} ${sy} C ${sx + 90} ${sy + 75}, ${tx + 90} ${ty - 55}, ${tx} ${ty}`;
  }
  const dy = Math.max(36, Math.abs(ty - sy) * 0.52);
  return `M ${sx} ${sy} C ${sx} ${sy + dy}, ${tx} ${ty - dy}, ${tx} ${ty}`;
}

function guidanceFor(variant: HeapBuilderVariant): string {
  if (variant === "max") {
    return "Build manually (create circular nodes + wire L/R pointers) or run Insert, Search, Delete, Extract Max, Build Heap, and Heapify on the live heap.";
  }
  if (variant === "min") {
    return "Build manually (parent <= children) or run Insert, Search, Delete, Extract Min, Build Heap, and Heapify. Tree and 0-indexed array stay synchronized.";
  }
  return "Heap Sort operates on the array/canvas: build a heap, extract root to the growing sorted suffix, and step through or play the full animation.";
}

function MiniHeapPaletteCard({ value }: { value: number }) {
  return (
    <div className="relative flex h-[58px] w-[58px] items-center justify-center rounded-full border-2 border-[var(--primary)]/45 bg-[var(--surface-panel)] shadow-sm">
      <span className="font-mono text-base font-bold text-[var(--text-primary)]">{value}</span>
      <span className="pointer-events-none absolute -bottom-1 left-[14%] flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] font-mono text-[8px] font-bold text-[var(--accent-cyan)]">
        L
      </span>
      <span className="pointer-events-none absolute -bottom-1 right-[14%] flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] font-mono text-[8px] font-bold text-[var(--primary)]">
        R
      </span>
    </div>
  );
}

export function HeapBuilderStage({
  defaultVariant = "max",
  onOperationExecuted,
}: HeapBuilderStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const nextIdRef = React.useRef(1);
  const ignoreClickRef = React.useRef(0);
  const ignorePaletteClickRef = React.useRef(0);
  const ignoreSocketClickRef = React.useRef(0);
  const cleanupDragRef = React.useRef<(() => void) | null>(null);
  const animRafRef = React.useRef<number | null>(null);

  const [variant, setVariant] = React.useState<HeapBuilderVariant>(defaultVariant);
  const [sortOrder, setSortOrder] = React.useState<HeapSortOrder>("ascending");
  const activeHeapMode: "max" | "min" =
    variant === "min" ? "min" : variant === "heapsort" && sortOrder === "descending" ? "min" : "max";

  const [nodes, setNodes] = React.useState<ManualHeapNode[]>([]);
  const [rootId, setRootId] = React.useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);

  // Playback frames from operations / Heap Sort
  const [opSteps, setOpSteps] = React.useState<HeapOpStep[]>([]);
  const [opStepIdx, setOpStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);

  // Smooth position tween between consecutive committed / replayed nodes
  const [tweenPos, setTweenPos] = React.useState<Record<string, { x: number; y: number }> | null>(
    null,
  );
  const [opHighlightIds, setOpHighlightIds] = React.useState<string[]>([]);
  const [actionBanner, setActionBanner] = React.useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  // Inputs
  const [customValue, setCustomValue] = React.useState<string>("");
  const [opValueInput, setOpValueInput] = React.useState<string>("");
  const [arrayInput, setArrayInput] = React.useState<string>("12, 35, 7, 42, 18");
  const [sortArrayInput, setSortArrayInput] = React.useState<string>("4, 10, 3, 5, 1");

  const [checked, setChecked] = React.useState<HeapValidationResult | null>(null);
  const [selectedSocket, setSelectedSocket] = React.useState<SelectedSocket | null>(null);
  const [hoverTargetId, setHoverTargetId] = React.useState<string | null>(null);
  const [canvasHeight, setCanvasHeight] = React.useState<number>(340);

  const [nodeDragId, setNodeDragId] = React.useState<string | null>(null);
  const nodeDragRef = React.useRef<NodeDragState | null>(null);
  const [linkDrag, setLinkDrag] = React.useState<LinkDragState | null>(null);
  const linkDragRef = React.useRef<LinkDragState | null>(null);
  const [paletteGhost, setPaletteGhost] = React.useState<PaletteDragState | null>(null);
  const paletteDragRef = React.useRef<PaletteDragState | null>(null);

  const stopTween = React.useCallback(() => {
    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
    setTweenPos(null);
  }, []);

  const animatePositionTransition = React.useCallback(
    (fromNodes: ManualHeapNode[], toNodes: ManualHeapNode[]) => {
      stopTween();
      const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 0;
      if (prefersReducedMotion || canvasW === 0 || typeof requestAnimationFrame !== "function") {
        return;
      }

      const fromById = new Map(fromNodes.map((n) => [n.id, { x: n.x, y: n.y }]));
      const hasMovement = toNodes.some((n) => {
        const old = fromById.get(n.id);
        return old && (Math.abs(old.x - n.x) > 1 || Math.abs(old.y - n.y) > 1);
      });
      if (!hasMovement) return;

      const durationMs = 320;
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const framePos: Record<string, { x: number; y: number }> = {};
        for (const n of toNodes) {
          const old = fromById.get(n.id) ?? { x: n.x, y: n.y };
          framePos[n.id] = {
            x: Math.round(old.x + (n.x - old.x) * eased),
            y: Math.round(old.y + (n.y - old.y) * eased),
          };
        }
        if (t < 1) {
          setTweenPos(framePos);
          animRafRef.current = requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
          setTweenPos(null);
        }
      };

      const initialPos: Record<string, { x: number; y: number }> = {};
      for (const n of toNodes) {
        initialPos[n.id] = fromById.get(n.id) ?? { x: n.x, y: n.y };
      }
      setTweenPos(initialPos);
      animRafRef.current = requestAnimationFrame(step);
    },
    [prefersReducedMotion, stopTween],
  );

  React.useEffect(() => () => stopTween(), [stopTween]);

  // Step auto-playback for Heap Sort or Replay
  React.useEffect(() => {
    if (!isPlaying || opSteps.length === 0) return;
    if (opStepIdx >= opSteps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => {
        const nextIdx = Math.min(opStepIdx + 1, opSteps.length - 1);
        animatePositionTransition(opSteps[opStepIdx].nodes, opSteps[nextIdx].nodes);
        setOpStepIdx(nextIdx);
      },
      prefersReducedMotion ? 160 : 520,
    );
    return () => window.clearTimeout(timer);
  }, [animatePositionTransition, isPlaying, opStepIdx, opSteps, prefersReducedMotion]);

  const activeOpStep: HeapOpStep | null =
    opSteps.length > 0 ? opSteps[Math.min(opStepIdx, opSteps.length - 1)] ?? null : null;

  const baseDisplayNodes = activeOpStep ? activeOpStep.nodes : nodes;
  const activeRootId = activeOpStep ? activeOpStep.rootId : rootId;

  const displayNodes = React.useMemo(() => {
    if (!tweenPos) return baseDisplayNodes;
    return baseDisplayNodes.map((n) => {
      const p = tweenPos[n.id];
      return p ? { ...n, x: p.x, y: p.y } : n;
    });
  }, [baseDisplayNodes, tweenPos]);

  const displayNodeById = React.useMemo(
    () => new Map(displayNodes.map((n) => [n.id, n])),
    [displayNodes],
  );
  const nodeById = React.useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const arrayMapping = React.useMemo(
    () => deriveHeapArrayFromTree(displayNodes, activeRootId),
    [activeRootId, displayNodes],
  );

  const nextAutoNumeric = React.useMemo(
    () => (nodes.length > 0 ? Math.max(...nodes.map((n) => n.value)) + 10 : 50),
    [nodes],
  );

  const parsedCustom = Number.parseInt(customValue.trim(), 10);
  const paletteValue = Number.isFinite(parsedCustom) ? parsedCustom : nextAutoNumeric;

  React.useLayoutEffect(() => {
    const measure = () => {
      const el = canvasRef.current;
      if (!el) return;
      const docTop = el.getBoundingClientRect().top + window.scrollY;
      const available = window.innerHeight - docTop - 160;
      setCanvasHeight(clamp(Math.round(available), MIN_CANVAS_HEIGHT, MAX_CANVAS_HEIGHT));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const resetCanvas = React.useCallback(
    (nextVariant: HeapBuilderVariant = variant) => {
      cleanupDragRef.current?.();
      stopTween();
      setIsPlaying(false);
      setOpSteps([]);
      setOpStepIdx(0);
      nodeDragRef.current = null;
      linkDragRef.current = null;
      paletteDragRef.current = null;
      setNodeDragId(null);
      setLinkDrag(null);
      setPaletteGhost(null);
      setHoverTargetId(null);
      setSelectedSocket(null);
      setSelectedNodeId(null);
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setCustomValue("");
      setOpValueInput("");
      nextIdRef.current = 1;
      setNodes([]);
      setRootId(null);
      setVariant(nextVariant);
    },
    [stopTween, variant],
  );

  const clearReplaySteps = () => {
    setIsPlaying(false);
    setOpSteps([]);
    setOpStepIdx(0);
  };

  const wires = React.useMemo<HeapWire[]>(() => {
    const out: HeapWire[] = [];
    for (const node of displayNodes) {
      if (node.leftId && displayNodeById.has(node.leftId)) {
        out.push({
          id: `${node.id}-left`,
          sourceId: node.id,
          targetId: node.leftId,
          field: "left",
          label: "L",
        });
      }
      if (node.rightId && displayNodeById.has(node.rightId)) {
        out.push({
          id: `${node.id}-right`,
          sourceId: node.id,
          targetId: node.rightId,
          field: "right",
          label: "R",
        });
      }
    }
    return out;
  }, [displayNodeById, displayNodes]);

  const issues: HeapBuildIssue[] = checked && !checked.valid ? checked.issues : [];
  const badSocketKeys = React.useMemo(
    () => new Set(issues.map((i) => `${i.nodeId}|${i.target}`)),
    [issues],
  );
  const badNodeIds = React.useMemo(
    () => new Set(issues.map((i) => i.nodeId).filter(Boolean)),
    [issues],
  );
  const opHighlightSet = React.useMemo(() => new Set(opHighlightIds), [opHighlightIds]);

  const addNode = React.useCallback(
    (position?: { x: number; y: number }) => {
      stopTween();
      clearReplaySteps();
      const id = `node-${nextIdRef.current++}`;
      const canvas = canvasRef.current;
      const width = canvas?.getBoundingClientRect().width ?? 680;
      const height = canvas?.getBoundingClientRect().height ?? 340;

      setNodes((prev) => {
        const nextAuto = prev.length > 0 ? Math.max(...prev.map((n) => n.value)) + 10 : 50;
        const val = Number.isFinite(parsedCustom) ? parsedCustom : nextAuto;
        const target = position ?? autoPosition(prev.length, width, 58);
        const created: ManualHeapNode = {
          id,
          x: clamp(target.x, 6, width - 64),
          y: clamp(target.y, 6, height - 64),
          value: val,
          leftId: null,
          rightId: null,
        };
        return [...prev, created];
      });

      setRootId((prev) => prev ?? id);
      setCustomValue("");
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setSelectedSocket(null);
      onOperationExecuted?.(`builder_add_heap_node_${variant}`);
    },
    [onOperationExecuted, parsedCustom, stopTween, variant],
  );

  const applyConnection = React.useCallback(
    (sourceId: string, field: HeapSocketField, targetId: string) => {
      stopTween();
      clearReplaySteps();
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== sourceId) return n;
          if (field === "left") {
            return {
              ...n,
              leftId: targetId,
              rightId: n.rightId === targetId ? null : n.rightId,
            };
          }
          return {
            ...n,
            rightId: targetId,
            leftId: n.leftId === targetId ? null : n.leftId,
          };
        }),
      );
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setSelectedSocket(null);
      onOperationExecuted?.(`builder_connect_heap_${field}`);
    },
    [onOperationExecuted, stopTween],
  );

  const removeConnection = React.useCallback((wire: HeapWire) => {
    clearReplaySteps();
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== wire.sourceId) return n;
        return wire.field === "left" ? { ...n, leftId: null } : { ...n, rightId: null };
      }),
    );
    setChecked(null);
    setOpHighlightIds([]);
    setSelectedSocket(null);
  }, []);

  const removeNode = React.useCallback(
    (id: string) => {
      stopTween();
      clearReplaySteps();
      setNodes((prev) => {
        const remaining = prev
          .filter((n) => n.id !== id)
          .map((n) => ({
            ...n,
            leftId: n.leftId === id ? null : n.leftId,
            rightId: n.rightId === id ? null : n.rightId,
          }));
        if (rootId === id) {
          setRootId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
      if (selectedNodeId === id) setSelectedNodeId(null);
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setSelectedSocket(null);
    },
    [rootId, selectedNodeId, stopTween],
  );

  const toggleSocket = React.useCallback((nodeId: string, field: HeapSocketField) => {
    setSelectedSocket((prev) =>
      prev && prev.nodeId === nodeId && prev.field === field ? null : { nodeId, field },
    );
  }, []);

  const handleNodeClick = React.useCallback(
    (nodeId: string) => {
      if (Date.now() < ignoreClickRef.current) return;
      if (selectedSocket) {
        applyConnection(selectedSocket.nodeId, selectedSocket.field, nodeId);
        return;
      }
      setSelectedNodeId(nodeId);
    },
    [applyConnection, selectedSocket],
  );

  const commitOperationOutcome = React.useCallback(
    (outcome: HeapOpOutcome, startAtStepZero = false) => {
      if (outcome.error) {
        setActionBanner({ tone: "error", text: outcome.error });
        setOpHighlightIds(outcome.highlightIds);
        return;
      }

      animatePositionTransition(nodes, outcome.finalNodes);
      setNodes(outcome.finalNodes);
      setRootId(outcome.finalRootId);
      setOpHighlightIds(outcome.highlightIds);
      setChecked(null);
      setActionBanner({ tone: "success", text: outcome.message });

      if (outcome.steps.length > 0) {
        setOpSteps(outcome.steps);
        const startIdx = startAtStepZero ? 0 : outcome.steps.length - 1;
        setOpStepIdx(startIdx);
        setIsPlaying(startAtStepZero && outcome.steps.length > 1 && !prefersReducedMotion);
      } else {
        setOpSteps([]);
        setOpStepIdx(0);
        setIsPlaying(false);
      }
    },
    [animatePositionTransition, nodes, prefersReducedMotion],
  );

  const handleCheck = React.useCallback(() => {
    if (
      variant === "heapsort" &&
      activeOpStep &&
      activeOpStep.sortedFrom === 0 &&
      activeOpStep.arrayValues.length > 0
    ) {
      const arr = activeOpStep.arrayValues;
      const sortedOk = arr.every(
        (v, idx) =>
          idx === 0 || (sortOrder === "ascending" ? arr[idx - 1] <= v : arr[idx - 1] >= v),
      );
      const res: HeapValidationResult = sortedOk
        ? {
            valid: true,
            summary: `Heap Sort (${sortOrder} via ${activeHeapMode === "min" ? "Min" : "Max"} Heap) Valid • Sorted: [${arr.join(", ")}]`,
            issues: [],
          }
        : {
            valid: false,
            summary: "",
            issues: [
              {
                nodeId: "",
                target: "canvas",
                code: "heap_order",
                message: `Array [${arr.join(", ")}] is not in ${sortOrder} sorted order.`,
              },
            ],
          };
      setChecked(res);
      if (res.valid) onOperationExecuted?.(`Check HEAP SORT`);
      return;
    }

    clearReplaySteps();
    const res = validateManualHeap({ mode: activeHeapMode, nodes, rootId });
    setChecked(res);
    setSelectedSocket(null);
    setOpHighlightIds([]);
    setActionBanner(null);
    if (res.valid) {
      onOperationExecuted?.(`Build ${heapVariantShort(variant)}`);
    }
  }, [activeHeapMode, activeOpStep, nodes, onOperationExecuted, rootId, sortOrder, variant]);

  const handleRestoreHeapCorrection = () => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const outcome = buildHeapifyNodeSteps({
      nodes,
      rootId,
      mode: activeHeapMode,
      direction: "restore",
      createId: () => `node-${nextIdRef.current++}`,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
    if (!outcome.error) {
      setChecked(
        validateManualHeap({
          mode: activeHeapMode,
          nodes: outcome.finalNodes,
          rootId: outcome.finalRootId,
        }),
      );
      onOperationExecuted?.(`Restore ${activeHeapMode} heap`);
    }
  };

  // --- Interactive Heap Operations -----------------------------------------
  const readOpNum = (allowAuto: boolean): number | null => {
    const parsed = Number.parseInt(opValueInput.trim(), 10);
    if (Number.isFinite(parsed)) return parsed;
    return allowAuto ? nextAutoNumeric : null;
  };

  const handleOpInsert = () => {
    const val = readOpNum(true);
    if (val === null) return;
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    setOpValueInput("");
    const outcome = buildHeapInsertSteps({
      nodes,
      rootId,
      mode: activeHeapMode,
      value: val,
      createId: () => `node-${nextIdRef.current++}`,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
    if (!outcome.error) onOperationExecuted?.(`builder_${activeHeapMode}_insert`);
  };

  const handleOpExtract = () => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const outcome = buildHeapExtractSteps({
      nodes,
      rootId,
      mode: activeHeapMode,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
    if (!outcome.error) onOperationExecuted?.(`builder_${activeHeapMode}_extract`);
  };

  const handleOpDelete = () => {
    const val = readOpNum(false);
    if (val === null) {
      setActionBanner({ tone: "error", text: "Enter a value to delete from the Heap." });
      return;
    }
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    setOpValueInput("");
    const outcome = buildHeapDeleteSteps({
      nodes,
      rootId,
      mode: activeHeapMode,
      value: val,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
    if (!outcome.error) onOperationExecuted?.(`builder_${activeHeapMode}_delete`);
  };

  const handleOpSearch = () => {
    const val = readOpNum(false);
    if (val === null) {
      setActionBanner({ tone: "error", text: "Enter a value to search." });
      return;
    }
    const res = searchHeapOp({ nodes, rootId, value: val });
    setOpHighlightIds(res.highlightIds);
    setActionBanner({ tone: res.found ? "success" : "error", text: res.message });
  };

  const handleOpBuildHeap = () => {
    const vals = parseIntArray(arrayInput);
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const outcome = buildBottomUpHeapSteps({
      values: vals,
      mode: activeHeapMode,
      createId: () => `node-${nextIdRef.current++}`,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
    if (!outcome.error) onOperationExecuted?.(`builder_${activeHeapMode}_build`);
  };

  const handleOpHeapify = (direction: "up" | "down") => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const outcome = buildHeapifyNodeSteps({
      nodes,
      rootId,
      mode: activeHeapMode,
      direction,
      nodeId: selectedNodeId,
      createId: () => `node-${nextIdRef.current++}`,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, false);
  };

  const handleStartHeapSort = (useCanvasIfComplete = false) => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const mapping = deriveHeapArrayFromTree(nodes, rootId);
    let values = parseIntArray(sortArrayInput);
    let existingIds: string[] | undefined;

    if (useCanvasIfComplete && mapping.isComplete && mapping.slots.length > 0) {
      values = mapping.slots.map((s) => s.node.value);
      existingIds = mapping.slots.map((s) => s.node.id);
    }

    const outcome = buildHeapSortSteps({
      values,
      existingIds,
      sortOrder,
      createId: () => `node-${nextIdRef.current++}`,
      canvasWidth: canvasW,
    });
    commitOperationOutcome(outcome, true);
    if (!outcome.error) onOperationExecuted?.(`builder_heapsort_${sortOrder}`);
  };

  // --- Node Dragging on Canvas ---------------------------------------------
  const startNodeDrag = (event: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0 || activeOpStep) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-socket-node]") || target.closest("[data-node-action]")) return;
    const canvas = canvasRef.current;
    const node = nodeById.get(id);
    if (!canvas || !node) return;
    stopTween();
    const rect = canvas.getBoundingClientRect();
    const drag: NodeDragState = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left - node.x,
      offsetY: event.clientY - rect.top - node.y,
      moved: false,
    };
    nodeDragRef.current = drag;
    setNodeDragId(id);
    event.preventDefault();

    cleanupDragRef.current?.();
    const onMove = (moveEvent: PointerEvent) => {
      const active = nodeDragRef.current;
      const liveCanvas = canvasRef.current;
      if (active !== drag || !liveCanvas) return;
      const liveRect = liveCanvas.getBoundingClientRect();
      if (
        Math.hypot(moveEvent.clientX - active.startX, moveEvent.clientY - active.startY) > 3
      ) {
        active.moved = true;
      }
      const x = moveEvent.clientX - liveRect.left - active.offsetX;
      const y = moveEvent.clientY - liveRect.top - active.offsetY;
      setNodes((prev) =>
        prev.map((item) =>
          item.id === active.id
            ? {
                ...item,
                x: clamp(x, 2, liveRect.width - 60),
                y: clamp(y, 2, liveRect.height - 60),
              }
            : item,
        ),
      );
    };
    const onUp = () => {
      if (nodeDragRef.current?.moved) {
        ignoreClickRef.current = Date.now() + 150;
      }
      nodeDragRef.current = null;
      setNodeDragId(null);
      cleanup();
    };
    const onCancel = onUp;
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

  // --- Socket Drag Wiring --------------------------------------------------
  const startLinkDrag = (
    event: React.PointerEvent<HTMLButtonElement>,
    sourceId: string,
    field: HeapSocketField,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    clearReplaySteps();
    const canvas = canvasRef.current;
    const node = nodeById.get(sourceId);
    if (!canvas || !node) return;
    const origin = socketOrigin(node, field);
    const drag: LinkDragState = {
      sourceId,
      field,
      startX: origin.x,
      startY: origin.y,
      x: origin.x,
      y: origin.y,
      moved: false,
    };
    linkDragRef.current = drag;
    setLinkDrag(drag);
    setSelectedSocket(null);
    setHoverTargetId(null);

    cleanupDragRef.current?.();
    const onMove = (moveEvent: PointerEvent) => {
      const active = linkDragRef.current;
      const liveCanvas = canvasRef.current;
      if (active !== drag || !liveCanvas) return;
      const liveRect = liveCanvas.getBoundingClientRect();
      const x = moveEvent.clientX - liveRect.left;
      const y = moveEvent.clientY - liveRect.top;
      if (
        !active.moved &&
        Math.hypot(
          moveEvent.clientX - (liveRect.left + active.startX),
          moveEvent.clientY - (liveRect.top + active.startY),
        ) > 8
      ) {
        active.moved = true;
      }
      active.x = x;
      active.y = y;
      setLinkDrag({ ...active });
      const element = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
      const host = element?.closest<HTMLElement>("[data-builder-node]");
      setHoverTargetId(host?.dataset.builderNode ?? null);
    };
    const finish = (endEvent: PointerEvent | null, cancelled: boolean) => {
      const active = linkDragRef.current;
      linkDragRef.current = null;
      setLinkDrag(null);
      setHoverTargetId(null);
      cleanup();
      if (!active || cancelled) return;
      if (!active.moved) {
        ignoreSocketClickRef.current = Date.now();
        toggleSocket(active.sourceId, active.field);
        return;
      }
      if (!endEvent) return;
      const element = document.elementFromPoint(endEvent.clientX, endEvent.clientY);
      const host = element?.closest<HTMLElement>("[data-builder-node]");
      const targetId = host?.dataset.builderNode;
      if (targetId) {
        applyConnection(active.sourceId, active.field, targetId);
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

  // --- Palette Drag-to-Canvas ----------------------------------------------
  const startPaletteDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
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
    };
    const finish = (endEvent: PointerEvent | null, cancelled: boolean) => {
      const active = paletteDragRef.current;
      paletteDragRef.current = null;
      setPaletteGhost(null);
      cleanup();
      if (!active || cancelled) return;
      ignorePaletteClickRef.current = Date.now() + 150;
      if (!active.moved) {
        addNode();
        return;
      }
      if (!endEvent) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const inside =
        endEvent.clientX >= rect.left &&
        endEvent.clientX <= rect.right &&
        endEvent.clientY >= rect.top &&
        endEvent.clientY <= rect.bottom;
      if (inside) {
        addNode({
          x: endEvent.clientX - rect.left - 29,
          y: endEvent.clientY - rect.top - 29,
        });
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
      setSelectedSocket(null);
      linkDragRef.current = null;
      setLinkDrag(null);
      nodeDragRef.current = null;
      setNodeDragId(null);
      paletteDragRef.current = null;
      setPaletteGhost(null);
      setHoverTargetId(null);
      cleanupDragRef.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      cleanupDragRef.current?.();
    };
  }, []);

  const selectedLabel = selectedSocket
    ? `${nodeById.get(selectedSocket.nodeId)?.value ?? ""}.${selectedSocket.field}`
    : null;

  const comparingSet = new Set(activeOpStep?.comparingIndices ?? []);
  const swappingSet = new Set(activeOpStep?.swappingIndices ?? []);
  const activeStepSet = new Set(activeOpStep?.activeIndices ?? []);
  const sortedFrom = activeOpStep?.sortedFrom ?? null;

  return (
    <div className="w-full space-y-2.5">
      {/* Compact Toolbar + Operations Bar */}
      <div className="w-full space-y-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Build It Yourself</h2>
            <Badge variant="cyan">{heapVariantShort(variant)}</Badge>
          </div>

          <div className="flex flex-wrap gap-1" role="group" aria-label="Heap implementation">
            {ALL_HEAP_VARIANTS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={variant === option}
                onClick={() => resetCanvas(option)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  variant === option
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                )}
              >
                {heapVariantLabel(option)}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => resetCanvas(variant)}>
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
          {selectedSocket ? (
            <>
              <MousePointer2
                className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>
                Connecting <span className="font-mono font-semibold">{selectedLabel}</span> — click
                a target node on the canvas (Esc cancels).
              </span>
            </>
          ) : (
            <>
              <GitBranch
                className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--accent-cyan)]"
                aria-hidden="true"
              />
              <span>{guidanceFor(variant)}</span>
            </>
          )}
        </p>

        {/* Heap Operations Row */}
        {variant === "heapsort" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-[11px]"
                role="group"
                aria-label="Heap sort order"
              >
                <button
                  type="button"
                  aria-pressed={sortOrder === "ascending"}
                  onClick={() => setSortOrder("ascending")}
                  className={cn(
                    "rounded px-2 py-0.5 font-medium transition-colors",
                    sortOrder === "ascending"
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "text-[var(--text-muted)]",
                  )}
                >
                  Ascending (Max Heap)
                </button>
                <button
                  type="button"
                  aria-pressed={sortOrder === "descending"}
                  onClick={() => setSortOrder("descending")}
                  className={cn(
                    "rounded px-2 py-0.5 font-medium transition-colors",
                    sortOrder === "descending"
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "text-[var(--text-muted)]",
                  )}
                >
                  Descending (Min Heap)
                </button>
              </div>

              <input
                type="text"
                aria-label="Heap sort array"
                value={sortArrayInput}
                onChange={(e) => setSortArrayInput(e.target.value)}
                className="h-7 w-40 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
              <Button size="sm" variant="secondary" onClick={() => handleStartHeapSort(false)}>
                Run Heap Sort
              </Button>
              {nodes.length > 0 && arrayMapping.isComplete && (
                <Button size="sm" variant="outline" onClick={() => handleStartHeapSort(true)}>
                  Sort Canvas Heap
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Operations:
              </span>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Heap operation value"
                placeholder={`Val (${nextAutoNumeric})`}
                value={opValueInput}
                onChange={(e) => setOpValueInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleOpInsert();
                  }
                }}
                className="h-7 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
              <Button size="sm" variant="secondary" onClick={handleOpInsert}>
                Insert
              </Button>
              <Button size="sm" variant="outline" onClick={handleOpSearch}>
                <Search className="h-3 w-3" aria-hidden="true" />
                Search
              </Button>
              <Button size="sm" variant="outline" onClick={handleOpDelete}>
                Delete
              </Button>
              <Button size="sm" variant="outline" onClick={handleOpExtract}>
                {variant === "min" ? "Extract Min" : "Extract Max"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleOpHeapify("up")}>
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                Heapify Up
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleOpHeapify("down")}>
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                Heapify Down
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <label htmlFor="heap-builder-array-input" className="text-[10px] font-mono text-[var(--text-muted)]">
                Array:
              </label>
              <input
                id="heap-builder-array-input"
                type="text"
                aria-label="Build heap array"
                value={arrayInput}
                onChange={(e) => setArrayInput(e.target.value)}
                className="h-7 min-w-[160px] flex-1 max-w-xs rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
              <Button size="sm" variant="outline" onClick={handleOpBuildHeap}>
                <Hammer className="h-3 w-3" aria-hidden="true" />
                {variant === "min" ? "Build Min Heap" : "Build Max Heap"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Operation Banner */}
      {actionBanner && (
        <div
          data-testid="heap-action-banner"
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs",
            actionBanner.tone === "error"
              ? "border-[var(--error)]/40 bg-[var(--error-subtle)]/30 text-[var(--error)]"
              : "border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/35 text-[var(--text-primary)]",
          )}
        >
          <Wand2
            className={cn(
              "h-3.5 w-3.5 flex-shrink-0",
              actionBanner.tone === "error" ? "text-[var(--error)]" : "text-[var(--accent-cyan)]",
            )}
            aria-hidden="true"
          />
          <span className="font-mono text-[11px]">{actionBanner.text}</span>
        </div>
      )}

      {/* Step Playback Strip when operation trace is active */}
      {opSteps.length > 0 && activeOpStep && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={opStepIdx === 0}
              aria-label="Previous heap step"
              onClick={() => {
                setIsPlaying(false);
                const prev = Math.max(0, opStepIdx - 1);
                animatePositionTransition(opSteps[opStepIdx].nodes, opSteps[prev].nodes);
                setOpStepIdx(prev);
              }}
            >
              <SkipBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={opSteps.length <= 1}
              aria-label={isPlaying ? "Pause heap steps" : "Play heap steps"}
              onClick={() => {
                if (opStepIdx >= opSteps.length - 1) setOpStepIdx(0);
                setIsPlaying((p) => !p);
              }}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={opStepIdx >= opSteps.length - 1}
              aria-label="Next heap step"
              onClick={() => {
                setIsPlaying(false);
                const next = Math.min(opSteps.length - 1, opStepIdx + 1);
                animatePositionTransition(opSteps[opStepIdx].nodes, opSteps[next].nodes);
                setOpStepIdx(next);
              }}
            >
              <SkipForward className="h-3.5 w-3.5" />
            </Button>
            <span className="ml-1 font-mono text-[11px] text-[var(--text-muted)]">
              Step {opStepIdx + 1}/{opSteps.length}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
            {activeOpStep.explanation}
          </span>
        </div>
      )}

      {/* Check Feedback Banner */}
      {checked && checked.valid && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/40 px-3 py-2"
        >
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--success)]">
              Correct! Your manually constructed {activeHeapMode === "min" ? "Min Heap" : "Max Heap"} is valid.
            </p>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">{checked.summary}</p>
          </div>
        </div>
      )}

      {checked && !checked.valid && (
        <div
          role="alert"
          className="space-y-1.5 rounded-xl border border-[var(--error)]/40 bg-[var(--error-subtle)]/30 px-3 py-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0 text-[var(--error)]" aria-hidden="true" />
              <p className="text-xs font-semibold text-[var(--error)]">
                Not quite yet — {checked.issues.length} issue
                {checked.issues.length === 1 ? "" : "s"} found in your constructed Heap.
              </p>
            </div>
            {checked.correction && (
              <Button size="sm" variant="primary" onClick={handleRestoreHeapCorrection}>
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                {checked.correction.buttonLabel}
              </Button>
            )}
          </div>
          <ul className="max-h-24 list-disc space-y-0.5 overflow-y-auto pl-6 text-[11px] text-[var(--text-secondary)]">
            {checked.issues.map((issue, idx) => (
              <li key={`${issue.code}-${issue.nodeId}-${idx}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Left Node Palette + Right Tree Canvas & Synchronized Array View */}
      <div className="grid items-start gap-2.5 lg:grid-cols-[204px_1fr]">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Node palette
          </p>

          <div className="space-y-1">
            <label
              htmlFor="heap-builder-custom-value"
              className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
            >
              <span>Custom value</span>
              <span className="opacity-70">numeric</span>
            </label>
            <input
              id="heap-builder-custom-value"
              type="number"
              inputMode="numeric"
              aria-label="Custom node value"
              placeholder={`Auto: ${nextAutoNumeric}`}
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addNode();
                }
              }}
              className="h-7 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
            />
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label={`Drag node ${paletteValue} into the canvas or click to create`}
            onPointerDown={startPaletteDrag}
            onClick={() => {
              if (Date.now() < ignorePaletteClickRef.current) return;
              addNode();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                addNode();
              }
            }}
            className="group cursor-grab touch-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] active:cursor-grabbing"
          >
            <div className="relative mx-auto w-fit">
              <MiniHeapPaletteCard value={paletteValue} />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
                <Plus className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-1 text-center text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
              Drag into canvas · or click
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="w-full justify-center"
            onClick={() => addNode()}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Node
          </Button>
        </div>

        <div className="space-y-2.5">
          {/* Interactive Tree Canvas */}
          <div
            ref={canvasRef}
            data-testid="heap-builder-canvas"
            onClick={() => {
              if (selectedSocket) setSelectedSocket(null);
              else if (Date.now() > ignoreClickRef.current) setSelectedNodeId(null);
            }}
            className="relative w-full overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-subtle)]"
            style={{
              height: canvasHeight,
              backgroundImage:
                "radial-gradient(circle at 1px 1px, var(--border-subtle) 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          >
            {displayNodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center">
                <p className="max-w-sm rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)]/70 px-4 py-3 text-xs text-[var(--text-muted)]">
                  Create circular nodes from the palette to build a Heap manually, or run Insert /
                  Build Heap above.
                </p>
              </div>
            )}

            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <marker id="hb-arrow-left" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--accent-cyan)" />
                </marker>
                <marker id="hb-arrow-right" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--primary)" />
                </marker>
                <marker id="hb-arrow-bad" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--error)" />
                </marker>
                <marker id="hb-arrow-valid" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--success)" />
                </marker>
              </defs>

              {wires.map((wire) => {
                const src = displayNodeById.get(wire.sourceId);
                const tgt = displayNodeById.get(wire.targetId);
                if (!src || !tgt) return null;
                const start = socketOrigin(src, wire.field);
                const end = socketTargetPoint(tgt);
                const d = wirePath(start.x, start.y, end.x, end.y, wire.sourceId === wire.targetId);
                const tgtIdx = arrayMapping.indexByNodeId[tgt.id];
                const isSortedEdge = sortedFrom !== null && tgtIdx !== undefined && tgtIdx >= sortedFrom;
                const bad =
                  badSocketKeys.has(`${wire.sourceId}|${wire.field}`) ||
                  badSocketKeys.has(`${wire.targetId}|node`);
                const validHeap = Boolean(checked?.valid);
                const stroke = bad
                  ? "var(--error)"
                  : validHeap
                    ? "var(--success)"
                    : wire.field === "right"
                      ? "var(--primary)"
                      : "var(--accent-cyan)";
                const markerId = bad
                  ? "hb-arrow-bad"
                  : validHeap
                    ? "hb-arrow-valid"
                    : wire.field === "right"
                      ? "hb-arrow-right"
                      : "hb-arrow-left";
                const mx = (start.x + end.x) / 2;
                const my = (start.y + end.y) / 2;

                return (
                  <g key={wire.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      style={{ pointerEvents: "stroke" }}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeConnection(wire);
                      }}
                      data-wire-id={wire.id}
                    >
                      <title>Click to remove this connection</title>
                    </path>
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={bad ? 3 : 2.25}
                      strokeDasharray={bad || isSortedEdge ? "5 4" : undefined}
                      opacity={isSortedEdge ? 0.45 : 1}
                      markerEnd={`url(#${markerId})`}
                    />
                    <text
                      x={mx + (wire.field === "left" ? -10 : 6)}
                      y={my}
                      className={cn(
                        "font-mono text-[10px] font-bold",
                        bad ? "fill-[var(--error)]" : "fill-[var(--accent-cyan)]",
                      )}
                    >
                      {wire.label}
                    </text>
                  </g>
                );
              })}

              {linkDrag && linkDrag.moved && (
                <path
                  d={wirePath(linkDrag.startX, linkDrag.startY, linkDrag.x, linkDrag.y, false)}
                  fill="none"
                  stroke="var(--accent-cyan)"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  markerEnd="url(#hb-arrow-left)"
                />
              )}
            </svg>

            {displayNodes.map((node) => {
              const isRoot = node.id === activeRootId;
              const bad = badNodeIds.has(node.id);
              const isConfirmedValid = Boolean(checked?.valid && !bad);
              const isHoverTarget = hoverTargetId === node.id && linkDrag !== null;
              const isSelected = selectedNodeId === node.id;
              const isOpHighlighted = opHighlightSet.has(node.id);
              const isDragging = nodeDragId === node.id;
              const arrIdx = arrayMapping.indexByNodeId[node.id];
              const isComparing = arrIdx !== undefined && comparingSet.has(arrIdx);
              const isSwapping = arrIdx !== undefined && swappingSet.has(arrIdx);
              const isActiveStep = arrIdx !== undefined && activeStepSet.has(arrIdx);
              const isSorted = sortedFrom !== null && arrIdx !== undefined && arrIdx >= sortedFrom;
              const valStr = String(node.value);

              return (
                <div
                  key={node.id}
                  data-builder-node={node.id}
                  className="group absolute touch-none select-none"
                  style={{
                    left: node.x,
                    top: node.y,
                    width: 58,
                    height: 58,
                    zIndex: isDragging ? 40 : isHoverTarget ? 35 : isSelected ? 28 : 20,
                  }}
                  onPointerDown={(e) => startNodeDrag(e, node.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNodeClick(node.id);
                  }}
                >
                  <div
                    className={cn(
                      "relative flex h-full w-full cursor-grab items-center justify-center rounded-full border-2 bg-[var(--surface-panel)] shadow-md transition-shadow duration-150",
                      isDragging
                        ? "scale-105 shadow-xl"
                        : "hover:border-[var(--primary)] hover:shadow-lg",
                      bad
                        ? "border-[var(--error)] ring-2 ring-[var(--error)]/40"
                        : isSwapping
                          ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 ring-2 ring-[var(--accent-cyan)]/55"
                          : isComparing
                            ? "border-[var(--warning)] bg-[var(--warning)]/15 ring-2 ring-[var(--warning)]/50"
                            : isSorted || isConfirmedValid
                              ? "border-[var(--success)] bg-[var(--success-subtle)]/20 ring-2 ring-[var(--success)]/35"
                              : isOpHighlighted || isActiveStep
                                ? "border-[var(--accent-cyan)] ring-2 ring-[var(--accent-cyan)]/50"
                                : isHoverTarget
                                  ? "border-[var(--success)] ring-2 ring-[var(--success)]/45"
                                  : isSelected || selectedSocket?.nodeId === node.id
                                    ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/45"
                                    : isRoot
                                      ? "border-[var(--accent-cyan)] ring-2 ring-[var(--accent-cyan)]/25"
                                      : "border-[var(--primary)]/45",
                    )}
                  >
                    {isRoot ? (
                      <span className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--primary)] px-1.5 py-0 text-[8px] font-bold uppercase tracking-wide text-white shadow-sm">
                        root
                      </span>
                    ) : (
                      !activeOpStep && (
                        <button
                          type="button"
                          data-node-action
                          aria-label={`Set node ${node.value} as root`}
                          title="Designate as Root"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRootId(node.id);
                            setChecked(null);
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute -left-1.5 -top-1.5 z-30 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] shadow-sm transition-colors hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]"
                        >
                          <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      )
                    )}

                    {!activeOpStep && (
                      <button
                        type="button"
                        data-node-action
                        aria-label={`Remove node ${node.value}`}
                        title={`Remove node ${node.value}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeNode(node.id);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute -right-1.5 -top-1.5 z-30 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] shadow-sm transition-colors hover:border-[var(--error)] hover:text-[var(--error)]"
                      >
                        <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    )}

                    <span
                      className={cn(
                        "font-mono font-bold leading-none text-[var(--text-primary)]",
                        valStr.length >= 4
                          ? "text-xs"
                          : valStr.length === 3
                            ? "text-sm"
                            : "text-base",
                      )}
                    >
                      {node.value}
                    </span>

                    {arrIdx !== undefined && (
                      <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 rounded bg-[var(--surface-panel)]/90 px-1 font-mono text-[9px] text-[var(--text-muted)]">
                        [{arrIdx}]
                      </span>
                    )}

                    {(["left", "right"] as const).map((field) => {
                      const connected = (field === "left" ? node.leftId : node.rightId) !== null;
                      const selected =
                        selectedSocket?.nodeId === node.id && selectedSocket.field === field;
                      const sockBad = badSocketKeys.has(`${node.id}|${field}`);
                      return (
                        <button
                          key={field}
                          type="button"
                          data-socket-node={node.id}
                          data-socket-field={field}
                          aria-label={`${field === "left" ? "Left" : "Right"} child pointer of node ${node.value}`}
                          aria-pressed={selected}
                          onPointerDown={(e) => startLinkDrag(e, node.id, field)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (Date.now() - ignoreSocketClickRef.current < 400) return;
                            toggleSocket(node.id, field);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleSocket(node.id, field);
                            }
                          }}
                          style={{
                            left: field === "left" ? "21%" : "79%",
                            top: "88%",
                          }}
                          className={cn(
                            "absolute z-30 flex h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-mono text-[9px] font-bold shadow-sm transition-transform hover:scale-115",
                            sockBad
                              ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                              : selected
                                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                                : connected
                                  ? field === "left"
                                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                    : "border-[var(--primary)] bg-[var(--primary)] text-white"
                                  : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                          )}
                        >
                          {field === "left" ? "L" : "R"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Synchronized 0-Indexed Array View */}
          <div
            data-testid="heap-builder-array-view"
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-muted)]">
              <span>
                Synchronized Array • parent = Math.floor((i - 1) / 2) • left = 2i + 1 • right = 2i + 2
              </span>
              <span>
                {arrayMapping.slots.length} mapped node{arrayMapping.slots.length === 1 ? "" : "s"}
                {!arrayMapping.isComplete && " (incomplete/disconnected)"}
                {sortedFrom !== null &&
                  ` • Active Heap [0..${Math.max(0, sortedFrom - 1)}] | Sorted [${sortedFrom}..${arrayMapping.slots.length - 1}]`}
              </span>
            </div>

            {arrayMapping.slots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-default)] px-3 py-2 text-center font-mono text-[11px] text-[var(--text-muted)]">
                [ ] — Empty Heap Array
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {arrayMapping.slots.map(({ index, node }) => {
                  const isComparing = comparingSet.has(index);
                  const isSwapping = swappingSet.has(index);
                  const isSorted = sortedFrom !== null && index >= sortedFrom;
                  const isBad = badNodeIds.has(node.id);
                  const isHi = opHighlightSet.has(node.id) || activeStepSet.has(index);
                  return (
                    <button
                      key={`${node.id}-${index}`}
                      type="button"
                      data-testid={`heap-builder-array-slot-${index}`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={cn(
                        "flex h-12 min-w-[46px] flex-col items-center justify-center rounded-xl border-2 px-2 font-mono transition-colors",
                        isBad
                          ? "border-[var(--error)] bg-[var(--error-subtle)]/30 text-[var(--error)]"
                          : isSwapping
                            ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                            : isComparing
                              ? "border-[var(--warning)] bg-[var(--warning)]/15 text-[var(--warning)]"
                              : isSorted
                                ? "border-[var(--success)] bg-[var(--success)]/15 text-[var(--success)]"
                                : isHi
                                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/50 text-[var(--text-primary)]"
                                  : index === 0
                                    ? "border-[var(--accent-cyan)]/70 bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                                    : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-primary)]",
                      )}
                    >
                      <span className="text-xs font-bold">{node.value}</span>
                      <span className="text-[9px] text-[var(--text-muted)]">
                        [{index}]{isSorted ? " ✓" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Palette Drag Ghost */}
      {paletteGhost && paletteGhost.moved && (
        <div
          className="pointer-events-none fixed z-[100] opacity-90 drop-shadow-xl"
          style={{
            left: paletteGhost.x,
            top: paletteGhost.y,
            transform: "translate(-50%, -50%)",
          }}
        >
          <MiniHeapPaletteCard value={paletteValue} />
        </div>
      )}
    </div>
  );
}
