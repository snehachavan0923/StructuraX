import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  MousePointer2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import {
  ALL_LL_KINDS,
  isCircularKind,
  isDoublyKind,
  kindLabel,
  kindPickerLabel,
  kindShort,
  pointerFields,
  validateList,
  type BuildIssue,
  type BuilderNode,
  type LLKind,
  type PointerField,
  type PointerState,
  type ValidationResult,
} from "./llBuilderCore";

const NODE_W = 156;
const NODE_H = 92;
const MIN_CANVAS_HEIGHT = 280;
const MAX_CANVAS_HEIGHT = 640;

interface LinkedListBuilderStageProps {
  defaultKind: LLKind;
  onOperationExecuted?: (opName: string) => void;
}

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
  field: PointerField;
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
  field: PointerField;
}

interface Wire {
  id: string;
  source: string;
  field: PointerField;
  target: string;
  /** Key in the canonical `links` map this wire came from. */
  linkSource: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function parseCustomValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return Math.trunc(parsed);
}

function starterNode(): BuilderNode {
  return { id: "node-1", data: 10, x: 20, y: 72 };
}

function autoPosition(index: number, canvasWidth: number): { x: number; y: number } {
  const columns = Math.max(1, Math.min(4, Math.floor((canvasWidth - 32) / (NODE_W + 60))));
  const col = index % columns;
  const row = Math.floor(index / columns);
  return { x: 20 + col * (NODE_W + 60), y: 72 + row * (NODE_H + 20) };
}

function socketPoint(node: BuilderNode, field: PointerField): { x: number; y: number } {
  if (field === "prev") {
    return { x: node.x, y: node.y + NODE_H / 2 };
  }
  return { x: node.x + NODE_W, y: node.y + NODE_H / 2 };
}

function entryPoint(node: BuilderNode, field: PointerField): { x: number; y: number } {
  if (field === "prev") {
    return { x: node.x + NODE_W, y: node.y + NODE_H / 2 };
  }
  return { x: node.x, y: node.y + NODE_H / 2 };
}

function edgePath(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  field: PointerField,
  selfLoop: boolean,
  maxY?: number,
): string {
  const clampY = (value: number) =>
    maxY !== undefined ? clamp(value, 18, maxY - 18) : value;
  if (selfLoop) {
    const lift = field === "prev" ? -130 : 130;
    return `M ${sx} ${sy} C ${sx + 80} ${clampY(sy + lift)}, ${tx + 80} ${clampY(ty + lift)}, ${tx} ${ty}`;
  }
  if (field === "next" && tx < sx - 60) {
    // Wrap-around / back edge: loop underneath the nodes.
    return `M ${sx} ${sy} C ${sx + 80} ${clampY(sy + 140)}, ${tx - 80} ${clampY(ty + 140)}, ${tx} ${ty}`;
  }
  if (field === "prev" && tx > sx + 60) {
    return `M ${sx} ${sy} C ${sx - 80} ${clampY(sy - 140)}, ${tx + 80} ${clampY(ty - 140)}, ${tx} ${ty}`;
  }
  const bend = Math.max(40, Math.min(150, Math.abs(tx - sx) * 0.5));
  const lift = field === "prev" ? -22 : 22;
  const dir = field === "prev" ? -1 : 1;
  return `M ${sx} ${sy} C ${sx + dir * bend} ${clampY(sy + lift)}, ${tx - dir * bend} ${clampY(ty + lift)}, ${tx} ${ty}`;
}

function guidanceFor(kind: LLKind): string {
  if (kind === "singly") {
    return "Drag the starter node's next socket onto the new node (or click the socket, then the node).";
  }
  if (kind === "doubly") {
    return "Drag the starter node's next socket onto the new node — the reverse prev pointer is wired automatically.";
  }
  if (kind === "circular") {
    return "Connect every node's next around, then drag the last node's next socket back to head to close the loop.";
  }
  return "Wire every node's next around the loop — prev pointers mirror automatically, so head.prev ends up pointing to the tail.";
}

function successDetail(kind: LLKind): string {
  if (kind === "singly") return "Every node is reachable from head and the tail points to NULL.";
  if (kind === "doubly") return "Every prev pointer mirrors a next link and head.prev is NULL.";
  if (kind === "circular") return "Every node is reachable and the last next pointer loops back to head.";
  return "The loop closes back to head and every prev mirrors its next link (head.prev points to the tail).";
}

function describeChain(
  kind: LLKind,
  nodes: BuilderNode[],
  links: Record<string, string>,
  headId: string,
): string {
  const dataOf = (id: string) => nodes.find((node) => node.id === id)?.data ?? "?";
  if (nodes.length === 0) return "empty";
  const parts: string[] = [];
  const seen = new Set<string>();
  let current: string | null = headId;
  let guard = 0;
  while (current && guard++ <= nodes.length + 1) {
    if (seen.has(current)) break;
    seen.add(current);
    parts.push(String(dataOf(current)));
    current = links[current] ?? null;
  }
  if (isCircularKind(kind)) {
    return parts.length > 0 ? `${parts.join(" → ")} → head` : "";
  }
  return parts.length > 0 ? `${parts.join(" → ")} → NULL` : "";
}

function MiniNode({ kind, data }: { kind: LLKind; data: number }) {
  const fields = pointerFields(kind);
  return (
    <div className="flex h-[70px] w-[140px] items-stretch overflow-hidden rounded-xl border-2 border-[var(--border-default)] bg-[var(--surface-elevated)] shadow-sm">
      {fields.includes("prev") && (
        <div className="flex w-8 flex-col items-center justify-center border-r border-[var(--border-subtle)] text-[var(--text-muted)]">
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          <span className="mt-0.5 text-[8px] uppercase tracking-wide">prev</span>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center">
        <span className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">data</span>
        <span className="max-w-full truncate px-1 font-mono text-lg font-bold text-[var(--text-primary)]">
          {data}
        </span>
      </div>
      <div className="flex w-8 flex-col items-center justify-center border-l border-[var(--border-subtle)] text-[var(--accent-cyan)]">
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
        <span className="mt-0.5 text-[8px] uppercase tracking-wide">next</span>
      </div>
    </div>
  );
}

export function LinkedListBuilderStage({
  defaultKind,
  onOperationExecuted,
}: LinkedListBuilderStageProps) {
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const nextIdRef = React.useRef(2);
  const ignoreClickRef = React.useRef(0);
  const cleanupDragRef = React.useRef<(() => void) | null>(null);

  const [kind, setKind] = React.useState<LLKind>(defaultKind);
  const [nodes, setNodes] = React.useState<BuilderNode[]>(() => [starterNode()]);
  const [links, setLinks] = React.useState<Record<string, string>>({});
  const [checked, setChecked] = React.useState<ValidationResult | null>(null);
  const [selectedSocket, setSelectedSocket] = React.useState<SelectedSocket | null>(null);
  const [hoverTargetId, setHoverTargetId] = React.useState<string | null>(null);
  const [customValue, setCustomValue] = React.useState("");
  const [canvasHeight, setCanvasHeight] = React.useState(380);

  const [nodeDragId, setNodeDragId] = React.useState<string | null>(null);
  const nodeDragRef = React.useRef<NodeDragState | null>(null);
  const [linkDrag, setLinkDrag] = React.useState<LinkDragState | null>(null);
  const linkDragRef = React.useRef<LinkDragState | null>(null);
  const [paletteGhost, setPaletteGhost] = React.useState<PaletteDragState | null>(null);
  const paletteDragRef = React.useRef<PaletteDragState | null>(null);

  const headId = nodes[0]?.id ?? "node-1";
  const fields = pointerFields(kind);
  const nextData = nodes.length > 0 ? Math.max(...nodes.map((node) => node.data)) + 10 : 10;
  const customNumber = parseCustomValue(customValue);
  const paletteValue = customNumber ?? nextData;

  // Size the canvas to fill the remaining viewport height so the toolbar,
  // palette, canvas and results all stay visible without extra scrolling.
  React.useLayoutEffect(() => {
    const measure = () => {
      const el = canvasRef.current;
      if (!el) return;
      const docTop = el.getBoundingClientRect().top + window.scrollY;
      const available = window.innerHeight - docTop - 14;
      setCanvasHeight(clamp(Math.round(available), MIN_CANVAS_HEIGHT, MAX_CANVAS_HEIGHT));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [checked, kind, selectedSocket]);

  // Keep nodes inside the canvas when the available height changes.
  React.useEffect(() => {
    setNodes((prev) => {
      let changed = false;
      const next = prev.map((node) => {
        const y = clamp(node.y, 2, canvasHeight - NODE_H - 2);
        if (y !== node.y) {
          changed = true;
          return { ...node, y };
        }
        return node;
      });
      return changed ? next : prev;
    });
  }, [canvasHeight]);

  const resetCanvas = React.useCallback((nextKind: LLKind) => {
    cleanupDragRef.current?.();
    nodeDragRef.current = null;
    setNodeDragId(null);
    nextIdRef.current = 2;
    setKind(nextKind);
    setNodes([starterNode()]);
    setLinks({});
    setChecked(null);
    setSelectedSocket(null);
    setHoverTargetId(null);
    setCustomValue("");
    setLinkDrag(null);
    linkDragRef.current = null;
    setPaletteGhost(null);
    paletteDragRef.current = null;
  }, []);

  React.useEffect(() => {
    resetCanvas(defaultKind);
  }, [defaultKind, resetCanvas]);

  const pointers = React.useMemo(() => {
    const result: Record<string, PointerState> = {};
    for (const node of nodes) {
      result[node.id] = { next: links[node.id] ?? null, prev: null };
    }
    if (isDoublyKind(kind)) {
      for (const [sourceId, targetId] of Object.entries(links)) {
        if (result[targetId]) {
          result[targetId].prev = sourceId;
        }
      }
    }
    return result;
  }, [kind, links, nodes]);

  const nodeById = React.useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const wires = React.useMemo<Wire[]>(() => {
    const result: Wire[] = [];
    for (const [sourceId, targetId] of Object.entries(links)) {
      if (!nodeById.has(targetId)) continue;
      result.push({
        id: `${sourceId}-next`,
        source: sourceId,
        field: "next",
        target: targetId,
        linkSource: sourceId,
      });
      if (isDoublyKind(kind)) {
        result.push({
          id: `${sourceId}-prev`,
          source: targetId,
          field: "prev",
          target: sourceId,
          linkSource: sourceId,
        });
      }
    }
    return result;
  }, [kind, links, nodeById]);

  const issues: BuildIssue[] = checked && !checked.valid ? checked.issues : [];
  const badKeys = React.useMemo(
    () => new Set(issues.map((issue) => `${issue.nodeId}|${issue.target}`)),
    [issues],
  );
  const badOrphans = React.useMemo(
    () => new Set(issues.filter((issue) => issue.target === "node").map((issue) => issue.nodeId)),
    [issues],
  );

  const isNodeBad = React.useCallback(
    (id: string) => issues.some((issue) => issue.nodeId === id),
    [issues],
  );
  const isSocketBad = React.useCallback(
    (id: string, field: PointerField) => badKeys.has(`${id}|${field}`),
    [badKeys],
  );
  const isWireBad = React.useCallback(
    (wire: Wire) => badKeys.has(`${wire.source}|${wire.field}`) || badOrphans.has(wire.target),
    [badKeys, badOrphans],
  );

  const dataOf = React.useCallback((id: string) => nodeById.get(id)?.data ?? "?", [nodeById]);

  const addNode = React.useCallback((position?: { x: number; y: number }, dataValue?: number) => {
    const id = `node-${nextIdRef.current++}`;
    setNodes((prev) => {
      const canvas = canvasRef.current;
      const width = canvas?.getBoundingClientRect().width ?? 900;
      const height = canvas?.getBoundingClientRect().height ?? 380;
      const data = dataValue ?? (prev.length > 0 ? Math.max(...prev.map((node) => node.data)) + 10 : 10);
      const target = position ?? autoPosition(prev.length, width);
      return [
        ...prev,
        {
          id,
          data,
          x: clamp(target.x, 6, width - NODE_W - 6),
          y: clamp(target.y, 6, height - NODE_H - 6),
        },
      ];
    });
    setCustomValue("");
    setChecked(null);
    setSelectedSocket(null);
  }, []);

  const applyConnection = React.useCallback(
    (sourceId: string, field: PointerField, targetId: string) => {
      setLinks((prev) => {
        const next = { ...prev };
        if (field === "next") {
          next[sourceId] = targetId;
        } else {
          // Dragging from a prev socket means "target is my predecessor".
          next[targetId] = sourceId;
        }
        return next;
      });
      setChecked(null);
      setSelectedSocket(null);
    },
    [],
  );

  const removeLink = React.useCallback((linkSource: string) => {
    setLinks((prev) => {
      if (!(linkSource in prev)) return prev;
      const next = { ...prev };
      delete next[linkSource];
      return next;
    });
    setChecked(null);
    setSelectedSocket(null);
  }, []);

  const removeNode = React.useCallback((id: string) => {
    setNodes((prev) => {
      if (prev.length <= 1 || prev[0]?.id === id) return prev;
      return prev.filter((node) => node.id !== id);
    });
    setLinks((prev) => {
      const next: Record<string, string> = {};
      for (const [sourceId, targetId] of Object.entries(prev)) {
        if (sourceId !== id && targetId !== id) next[sourceId] = targetId;
      }
      return next;
    });
    setChecked(null);
    setSelectedSocket(null);
  }, []);

  const toggleSocket = React.useCallback((nodeId: string, field: PointerField) => {
    setSelectedSocket((prev) =>
      prev && prev.nodeId === nodeId && prev.field === field ? null : { nodeId, field },
    );
  }, []);

  const handleNodeClick = React.useCallback(
    (nodeId: string) => {
      if (Date.now() < ignoreClickRef.current) return;
      if (!selectedSocket) return;
      applyConnection(selectedSocket.nodeId, selectedSocket.field, nodeId);
    },
    [applyConnection, selectedSocket],
  );

  const handleCheck = React.useCallback(() => {
    const result = validateList({ kind, nodes, pointers, headId });
    setChecked(result);
    setSelectedSocket(null);
    if (result.valid) {
      onOperationExecuted?.(`Build ${kindShort(kind)} List`);
    }
  }, [headId, kind, nodes, onOperationExecuted, pointers]);

  // --- Node dragging -------------------------------------------------------
  const startNodeDrag = (event: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-socket-node]") || target.closest("[data-node-action]")) return;
    const canvas = canvasRef.current;
    const node = nodeById.get(id);
    if (!canvas || !node) return;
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

    // Listeners attach immediately (not via an effect) so fast pointer moves
    // right after pointerdown are never missed.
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
                x: clamp(x, 2, liveRect.width - NODE_W - 2),
                y: clamp(y, 2, liveRect.height - NODE_H - 2),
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
    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (cleanupDragRef.current === cleanup) cleanupDragRef.current = null;
    };
    cleanupDragRef.current = cleanup;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // --- Pointer wiring ------------------------------------------------------
  const startLinkDrag = (
    event: React.PointerEvent<HTMLButtonElement>,
    sourceId: string,
    field: PointerField,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const canvas = canvasRef.current;
    const node = nodeById.get(sourceId);
    if (!canvas || !node) return;
    const origin = socketPoint(node, field);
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

  // --- Palette dragging ----------------------------------------------------
  const startPaletteDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const chosen = customNumber ?? undefined;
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
      if (!active.moved) {
        addNode(undefined, chosen);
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
        addNode(
          {
            x: endEvent.clientX - rect.left - NODE_W / 2,
            y: endEvent.clientY - rect.top - NODE_H / 2,
          },
          chosen,
        );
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

  // Escape cancels an in-progress selection / drag.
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
    ? `${dataOf(selectedSocket.nodeId)}.${selectedSocket.field}`
    : null;
  const successChain = checked?.valid ? describeChain(kind, nodes, links, headId) : "";

  const addFromPalette = () => addNode(undefined, customNumber ?? undefined);

  const paletteNode = (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Drag node ${paletteValue} into the canvas or click to add`}
      onPointerDown={startPaletteDrag}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          addFromPalette();
        }
      }}
      className="group cursor-grab touch-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] active:cursor-grabbing"
    >
      <div className="relative w-fit">
        <MiniNode kind={kind} data={paletteValue} />
        <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
          <Plus className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1 text-center text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
        Drag into canvas · or click
      </p>
    </div>
  );

  return (
    <div className="w-full space-y-2.5">
      {/* Compact toolbar: title, implementation picker, actions, guidance */}
      <div className="w-full space-y-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Build It Yourself</h2>
            <Badge variant="cyan">{kindShort(kind)}</Badge>
          </div>
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Linked list implementation"
          >
            {ALL_LL_KINDS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={kind === option}
                onClick={() => resetCanvas(option)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  kind === option
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                )}
              >
                {kindPickerLabel(option)}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => resetCanvas(kind)}>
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
                Connecting <span className="font-mono font-semibold">{selectedLabel}</span> — click a
                target node (Esc cancels).
              </span>
            </>
          ) : (
            <>
              <Link2
                className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--accent-cyan)]"
                aria-hidden="true"
              />
              <span>{guidanceFor(kind)}</span>
            </>
          )}
        </p>
      </div>

      {/* Result stays above the canvas and the canvas shrinks to keep it in view */}
      {checked && checked.valid && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/40 px-3 py-2"
        >
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--success)]">
              Correct! Your {kindLabel(kind).toLowerCase()} is wired properly.
            </p>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">{successChain}</p>
            <p className="text-[10px] text-[var(--text-muted)]">{successDetail(kind)}</p>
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
              Not quite yet — {checked.issues.length} connection
              {checked.issues.length === 1 ? "" : "s"} need fixing. Red wires and sockets show
              where.
            </p>
          </div>
          <ul className="max-h-20 list-disc space-y-0.5 overflow-y-auto pl-6 text-[11px] text-[var(--text-secondary)]">
            {checked.issues.map((issue, index) => (
              <li key={`${issue.nodeId}-${issue.target}-${index}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Palette + canvas */}
      <div className="grid items-start gap-2.5 lg:grid-cols-[168px_1fr]">
        <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Node palette
          </p>
          <div className="space-y-1">
            <label
              htmlFor="ll-custom-value"
              className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
            >
              <span>Custom value</span>
              <span className="opacity-70">optional</span>
            </label>
            <input
              id="ll-custom-value"
              type="number"
              inputMode="numeric"
              aria-label="Custom node value"
              placeholder={`Auto: ${nextData}`}
              value={customValue}
              onChange={(event) => setCustomValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addFromPalette();
                }
              }}
              className="h-7 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)] focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
            />
          </div>
          {paletteNode}
          <p className="text-[10px] leading-snug text-[var(--text-muted)]">
            Leave the value blank for continuous numbers (10, 20, 30…).
          </p>
        </div>

        <div
          ref={canvasRef}
          data-builder-canvas
          className="relative w-full overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-subtle)]"
          style={{
            height: canvasHeight,
            backgroundImage:
              "radial-gradient(circle at 1px 1px, var(--border-subtle) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <marker
                id="ll-arrow-next"
                markerWidth="9"
                markerHeight="9"
                refX="7"
                refY="4.5"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path d="M0,0 L9,4.5 L0,9 z" fill="var(--accent-cyan)" />
              </marker>
              <marker
                id="ll-arrow-prev"
                markerWidth="9"
                markerHeight="9"
                refX="7"
                refY="4.5"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path d="M0,0 L9,4.5 L0,9 z" fill="var(--primary)" />
              </marker>
              <marker
                id="ll-arrow-bad"
                markerWidth="9"
                markerHeight="9"
                refX="7"
                refY="4.5"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path d="M0,0 L9,4.5 L0,9 z" fill="var(--error)" />
              </marker>
            </defs>
            {wires.map((wire) => {
              const sourceNode = nodeById.get(wire.source);
              const targetNode = nodeById.get(wire.target);
              if (!sourceNode || !targetNode) return null;
              const start = socketPoint(sourceNode, wire.field);
              const end = entryPoint(targetNode, wire.field);
              const path = edgePath(
                start.x,
                start.y,
                end.x,
                end.y,
                wire.field,
                wire.source === wire.target,
                canvasHeight,
              );
              const bad = isWireBad(wire);
              const stroke = bad
                ? "var(--error)"
                : wire.field === "prev"
                  ? "var(--primary)"
                  : "var(--accent-cyan)";
              return (
                <g key={wire.id}>
                  <path
                    d={path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={18}
                    style={{ pointerEvents: "stroke" }}
                    className="cursor-pointer"
                    onClick={() => removeLink(wire.linkSource)}
                    data-wire-id={wire.id}
                  >
                    <title>Click to remove this {wire.field} connection</title>
                  </path>
                  <path
                    d={path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={bad ? 3 : 2.5}
                    strokeLinecap="round"
                    strokeDasharray={bad ? "5 4" : wire.field === "prev" ? "7 5" : undefined}
                    markerEnd={`url(#${
                      bad
                        ? "ll-arrow-bad"
                        : wire.field === "prev"
                          ? "ll-arrow-prev"
                          : "ll-arrow-next"
                    })`}
                  />
                </g>
              );
            })}
            {linkDrag && linkDrag.moved && (
              <path
                d={edgePath(
                  linkDrag.startX,
                  linkDrag.startY,
                  linkDrag.x,
                  linkDrag.y,
                  linkDrag.field,
                  false,
                  canvasHeight,
                )}
                fill="none"
                stroke="var(--accent-cyan)"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                markerEnd="url(#ll-arrow-next)"
              />
            )}
          </svg>

          {nodes.map((node) => {
            const bad = isNodeBad(node.id);
            const isHead = node.id === headId;
            const isHoverTarget = hoverTargetId === node.id && linkDrag !== null;
            const isDragging = nodeDragId === node.id;
            return (
              <div
                key={node.id}
                data-builder-node={node.id}
                className="absolute touch-none select-none"
                style={{
                  left: node.x,
                  top: node.y,
                  width: NODE_W,
                  height: NODE_H,
                  zIndex: isDragging ? 40 : isHoverTarget ? 35 : 20,
                }}
                onPointerDown={(event) => startNodeDrag(event, node.id)}
                onClick={() => handleNodeClick(node.id)}
              >
                <div
                  className={cn(
                    "relative flex h-full w-full cursor-grab flex-col rounded-xl border-2 bg-[var(--surface-elevated)] shadow-md transition-shadow",
                    isDragging && "shadow-xl",
                    bad
                      ? "border-[var(--error)] ring-2 ring-[var(--error)]/40"
                      : isHoverTarget
                        ? "border-[var(--success)] ring-2 ring-[var(--success)]/40"
                        : selectedSocket?.nodeId === node.id
                          ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/30"
                          : "border-[var(--border-default)]",
                  )}
                >
                  {isHead && (
                    <span className="absolute -top-2.5 left-2 rounded-full bg-[var(--primary)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                      head
                    </span>
                  )}
                  {!isHead && (
                    <button
                      type="button"
                      data-node-action
                      aria-label={`Remove node ${node.data}`}
                      title={`Remove node ${node.data}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeNode(node.id);
                      }}
                      onPointerDown={(event) => event.stopPropagation()}
                      className="absolute -right-2 -top-2 z-30 flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-muted)] shadow-sm transition-colors hover:border-[var(--error)] hover:text-[var(--error)]"
                    >
                      <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  )}

                  <div className="flex flex-1 items-center justify-center">
                    <span className="max-w-full truncate px-2 font-mono text-xl font-bold text-[var(--text-primary)]">
                      {node.data}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2 pb-1 text-[8px] uppercase tracking-wide text-[var(--text-muted)]">
                    <span>{fields.includes("prev") ? "prev" : ""}</span>
                    <span>next</span>
                  </div>

                  {fields.map((field) => {
                    const connected = pointers[node.id]?.[field] !== null;
                    const selected =
                      selectedSocket?.nodeId === node.id && selectedSocket.field === field;
                    const socketBad = isSocketBad(node.id, field);
                    return (
                      <button
                        key={field}
                        type="button"
                        data-socket-node={node.id}
                        data-socket-field={field}
                        aria-label={`${field} pointer of node ${node.data}`}
                        aria-pressed={selected}
                        title={`${field}: ${connected ? `→ ${dataOf(pointers[node.id]?.[field] ?? "")}` : "NULL"} — drag to connect`}
                        onPointerDown={(event) => startLinkDrag(event, node.id, field)}
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            event.stopPropagation();
                            toggleSocket(node.id, field);
                          }
                        }}
                        className={cn(
                          "absolute top-1/2 z-30 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[10px] font-bold shadow-sm transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
                          field === "next" ? "-right-3" : "-left-3",
                          socketBad
                            ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                            : selected
                              ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                              : connected
                                ? field === "next"
                                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                  : "border-[var(--primary)] bg-[var(--primary)] text-white"
                                : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                        )}
                      >
                        {field === "next" ? (
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Compact connections strip over the bottom of the canvas */}
          {wires.length > 0 && (
            <div className="absolute inset-x-2 bottom-2 z-40 flex max-h-[54px] flex-wrap gap-1 overflow-y-auto rounded-lg border border-[var(--border-default)]/60 bg-[var(--surface-panel)]/90 p-1.5 backdrop-blur-sm">
              {wires.map((wire) => {
                const bad = isWireBad(wire);
                return (
                  <span
                    key={wire.id}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                      bad
                        ? "border-[var(--error)]/50 bg-[var(--error-subtle)] text-[var(--error)]"
                        : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]",
                    )}
                  >
                    {dataOf(wire.source)}.{wire.field} → {dataOf(wire.target)}
                    <button
                      type="button"
                      aria-label={`Remove connection ${dataOf(wire.source)} ${wire.field} ${dataOf(wire.target)}`}
                      onClick={() => removeLink(wire.linkSource)}
                      className="text-[var(--text-muted)] transition-colors hover:text-[var(--error)]"
                    >
                      <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Drag ghost */}
      {paletteGhost && paletteGhost.moved && (
        <div
          className="pointer-events-none fixed z-[100] opacity-90 drop-shadow-xl"
          style={{ left: paletteGhost.x, top: paletteGhost.y, transform: "translate(-50%, -50%)" }}
        >
          <MiniNode kind={kind} data={paletteValue} />
        </div>
      )}
    </div>
  );
}
