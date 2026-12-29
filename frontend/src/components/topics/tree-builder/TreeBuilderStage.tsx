import * as React from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Check,
  Crown,
  GitBranch,
  Layers,
  MousePointer2,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import {
  ALL_TREE_IMPLS,
  MULTI_WAY_ORDERS,
  applyAvlRotation,
  applySplayStep,
  applySplayToRoot,
  computeBinaryMetrics,
  detectAvlImbalance,
  getTriePathWord,
  inspectSplayNode,
  isBinaryTreeImpl,
  isMultiWayImpl,
  linkBPlusLeavesInOrder,
  multiChildRangeLabel,
  sortMultiNodeKeys,
  treeImplLabel,
  treeImplShort,
  validateManualTree,
  type ManualTreeNode,
  type TreeBuildIssue,
  type TreeImplKind,
  type TreeSocketField,
  type TreeValidationResult,
} from "./treeBuilderCore";
import {
  applyMultiWayBorrowOp,
  applyMultiWayMergeOp,
  applySplitMultiWayOp,
  deleteAvlOp,
  deleteBstOp,
  deleteMultiWayOp,
  deleteSplayOp,
  deleteTrieWordOp,
  insertAvlOp,
  insertBinaryOp,
  insertMultiWayOp,
  insertSplayOp,
  insertTrieWordOp,
  searchBinaryOp,
  searchMultiWayOp,
  searchSplayOp,
  searchTrieWordOp,
  traverseBPlusLeavesOp,
  traverseBinaryOp,
  type TreeOperationOutcome,
} from "./treeOperations";

export interface TreeBuilderStageProps {
  defaultImpl?: TreeImplKind;
  allowedImpls?: TreeImplKind[];
  onOperationExecuted?: (opName: string) => void;
}

const MIN_CANVAS_HEIGHT = 360;
const MAX_CANVAS_HEIGHT = 560;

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
  field: TreeSocketField;
  childIndex?: number;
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
  field: TreeSocketField;
  childIndex?: number;
}

interface TreeWire {
  id: string;
  sourceId: string;
  targetId: string;
  field: TreeSocketField;
  label: string;
  childIndex?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function nodeSize(impl: TreeImplKind, node?: ManualTreeNode): { w: number; h: number } {
  if (isMultiWayImpl(impl)) {
    const keyCount = Math.max(1, node?.keys.length ?? 1);
    return { w: Math.max(176, 86 + keyCount * 44), h: 86 };
  }
  if (impl === "trie") {
    return { w: 56, h: 56 };
  }
  return { w: 58, h: 58 };
}

function parseIntList(raw: string): number[] {
  return raw
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => Number.parseInt(part, 10))
    .filter((num) => Number.isFinite(num));
}

function autoPosition(
  index: number,
  canvasWidth: number,
  nodeW: number,
  nodeH: number,
): { x: number; y: number } {
  if (index === 0) {
    return { x: Math.max(24, Math.round((canvasWidth - nodeW) / 2)), y: 26 };
  }
  const gapX = nodeW <= 64 ? 56 : 36;
  const gapY = nodeW <= 64 ? 54 : 44;
  const columns = Math.max(1, Math.min(4, Math.floor((canvasWidth - 40) / (nodeW + gapX))));
  const slot = index - 1;
  const col = slot % columns;
  const row = 1 + Math.floor(slot / columns);
  return {
    x: 24 + col * (nodeW + gapX),
    y: 26 + row * (nodeH + gapY),
  };
}

function starterTrieRoot(canvasWidth = 680): ManualTreeNode {
  return {
    id: "node-1",
    x: Math.max(24, Math.round((canvasWidth - 56) / 2)),
    y: 26,
    value: 0,
    leftId: null,
    rightId: null,
    keys: [],
    childIds: [],
    nodeRole: "internal",
    nextId: null,
    charValue: "",
    isEndOfWord: false,
    isTrieRoot: true,
  };
}

function socketOrigin(
  node: ManualTreeNode,
  field: TreeSocketField,
  impl: TreeImplKind,
  childIndex?: number,
): { x: number; y: number } {
  const { w, h } = nodeSize(impl, node);
  if (field === "left") {
    return { x: node.x + w * 0.21, y: node.y + h * 0.88 };
  }
  if (field === "right") {
    return { x: node.x + w * 0.79, y: node.y + h * 0.88 };
  }
  if (field === "next") {
    return { x: node.x + w, y: node.y + h / 2 };
  }
  if (isMultiWayImpl(impl) && childIndex !== undefined) {
    const slotCount = Math.max(1, node.keys.length + 1);
    return { x: node.x + (w * (childIndex + 1)) / (slotCount + 1), y: node.y + h };
  }
  return { x: node.x + w / 2, y: node.y + h };
}

function socketTargetPoint(
  node: ManualTreeNode,
  field: TreeSocketField,
  impl: TreeImplKind,
): { x: number; y: number } {
  const { w, h } = nodeSize(impl, node);
  if (field === "next") {
    return { x: node.x, y: node.y + h / 2 };
  }
  return { x: node.x + w / 2, y: node.y };
}

function wirePath(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  field: TreeSocketField,
  selfLoop: boolean,
): string {
  if (selfLoop) {
    return `M ${sx} ${sy} C ${sx + 90} ${sy + 75}, ${tx + 90} ${ty - 55}, ${tx} ${ty}`;
  }
  if (field === "next") {
    const dx = Math.max(40, Math.abs(tx - sx) * 0.45);
    return `M ${sx} ${sy} C ${sx + dx} ${sy + 18}, ${tx - dx} ${ty + 18}, ${tx} ${ty}`;
  }
  const dy = Math.max(36, Math.abs(ty - sy) * 0.52);
  return `M ${sx} ${sy} C ${sx} ${sy + dy}, ${tx} ${ty - dy}, ${tx} ${ty}`;
}

function guidanceFor(impl: TreeImplKind, order: number): string {
  if (impl === "bst") {
    return "Build manually (create nodes + L/R links) or run Insert, Search, Delete, and Traversal operations directly on the canvas tree.";
  }
  if (impl === "avl") {
    return "Construct nodes manually without auto-rotation, or run Insert/Search/Delete. Click any node or Check to inspect heights/BF and apply LL, RR, LR, or RL rotations.";
  }
  if (impl === "btree") {
    return `Order ${order} (max ${order - 1} keys, max ${order} children). Each node holds sorted keys; child slots C0..Ck store key ranges. Create nodes manually or run Insert/Search/Delete/Split/Borrow/Merge.`;
  }
  if (impl === "bplus") {
    return `Order-${order} B+ Tree: Internal nodes store separator ranges pointing downward; Leaf nodes store data keys linked left-to-right via NEXT.`;
  }
  if (impl === "splay") {
    return "Build a BST manually or use Insert/Search/Delete. Select any node to inspect Zig / Zig-Zig / Zig-Zag cases and run Step Splay or Splay to Root.";
  }
  return "Build character nodes manually from ROOT or use Insert Word / Search Word / Delete Word. Click any node to toggle Mark as End of Word (END).";
}

function nodeShortLabel(node: ManualTreeNode, impl: TreeImplKind): string {
  if (isBinaryTreeImpl(impl)) return String(node.value);
  if (isMultiWayImpl(impl)) return `[${node.keys.join("|")}]`;
  return node.isTrieRoot ? "ROOT" : `'${node.charValue}'`;
}

function trimTrailingEmpty(list: string[]): string[] {
  const copy = [...list];
  while (copy.length > 0 && !copy[copy.length - 1]) {
    copy.pop();
  }
  return copy;
}

function MiniPaletteCard({
  impl,
  binaryValue,
  multiKeys,
  bplusRole,
  trieChar,
  trieEnd,
}: {
  impl: TreeImplKind;
  binaryValue: number;
  multiKeys: number[];
  bplusRole: "internal" | "leaf";
  trieChar: string;
  trieEnd: boolean;
}) {
  if (isMultiWayImpl(impl)) {
    return (
      <div
        className={cn(
          "flex h-[58px] w-[156px] flex-col items-center justify-center rounded-2xl border-2 bg-[var(--surface-panel)] px-2.5 shadow-sm",
          impl === "bplus" && bplusRole === "leaf"
            ? "border-[var(--accent-cyan)]/60"
            : "border-[var(--primary)]/50",
        )}
      >
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {impl === "bplus" ? `${bplusRole} node` : "b-tree node"}
        </span>
        <span className="max-w-full truncate font-mono text-sm font-bold text-[var(--text-primary)]">
          [{multiKeys.join(" | ")}]
        </span>
      </div>
    );
  }

  if (impl === "trie") {
    return (
      <div
        className={cn(
          "relative flex h-[56px] w-[56px] items-center justify-center rounded-full border-2 bg-[var(--surface-panel)] shadow-sm",
          trieEnd
            ? "border-[var(--success)] ring-2 ring-[var(--success)]/35"
            : "border-[var(--primary)]/45",
        )}
      >
        <span className="font-mono text-base font-bold text-[var(--text-primary)]">
          {trieChar}
        </span>
        {trieEnd && (
          <span className="absolute -bottom-2 rounded-full bg-[var(--success)] px-1.5 py-0 font-mono text-[8px] font-bold text-white shadow-sm">
            ✓ END
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex h-[58px] w-[58px] items-center justify-center rounded-full border-2 border-[var(--primary)]/45 bg-[var(--surface-panel)] shadow-sm">
      <span className="font-mono text-base font-bold text-[var(--text-primary)]">
        {binaryValue}
      </span>
      <span className="pointer-events-none absolute -bottom-1 left-[14%] flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] font-mono text-[8px] font-bold text-[var(--accent-cyan)]">
        L
      </span>
      <span className="pointer-events-none absolute -bottom-1 right-[14%] flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] font-mono text-[8px] font-bold text-[var(--primary)]">
        R
      </span>
    </div>
  );
}

export function TreeBuilderStage({
  defaultImpl = "bst",
  allowedImpls,
  onOperationExecuted,
}: TreeBuilderStageProps) {
  const enabledImpls = React.useMemo(
    () => (allowedImpls && allowedImpls.length > 0 ? allowedImpls : ALL_TREE_IMPLS),
    [allowedImpls],
  );
  const resolvedDefaultImpl = enabledImpls.includes(defaultImpl)
    ? defaultImpl
    : enabledImpls[0];

  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const nextIdRef = React.useRef(resolvedDefaultImpl === "trie" ? 2 : 1);
  const ignoreClickRef = React.useRef(0);
  const ignorePaletteClickRef = React.useRef(0);
  const ignoreSocketClickRef = React.useRef(0);
  const cleanupDragRef = React.useRef<(() => void) | null>(null);
  const animRafRef = React.useRef<number | null>(null);

  const [impl, setImpl] = React.useState<TreeImplKind>(resolvedDefaultImpl);
  const [order, setOrder] = React.useState<number>(3);
  const [nodes, setNodes] = React.useState<ManualTreeNode[]>(() =>
    resolvedDefaultImpl === "trie" ? [starterTrieRoot()] : [],
  );
  const [rootId, setRootId] = React.useState<string | null>(
    resolvedDefaultImpl === "trie" ? "node-1" : null,
  );
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);

  // Visual tween positions used during rotation / splay / structural animations
  const [tweenPos, setTweenPos] = React.useState<Record<string, { x: number; y: number }> | null>(
    null,
  );
  const [opHighlightIds, setOpHighlightIds] = React.useState<string[]>([]);
  const [actionBanner, setActionBanner] = React.useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  // Palette & Operation Inputs
  const [customValue, setCustomValue] = React.useState<string>("");
  const [opValueInput, setOpValueInput] = React.useState<string>("");
  const [multiKeyInput, setMultiKeyInput] = React.useState<string>("");
  const [newNodeRole, setNewNodeRole] = React.useState<"internal" | "leaf">("leaf");
  const [charInput, setCharInput] = React.useState<string>("c");
  const [charEndOfWord, setCharEndOfWord] = React.useState<boolean>(false);
  const [trieWordInput, setTrieWordInput] = React.useState<string>("");
  const [editingKey, setEditingKey] = React.useState<{
    nodeId: string;
    index: number;
    draft: string;
  } | null>(null);

  const [checked, setChecked] = React.useState<TreeValidationResult | null>(null);
  const [selectedSocket, setSelectedSocket] = React.useState<SelectedSocket | null>(null);
  const [hoverTargetId, setHoverTargetId] = React.useState<string | null>(null);
  const [canvasHeight, setCanvasHeight] = React.useState<number>(400);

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
    (fromNodes: ManualTreeNode[], toNodes: ManualTreeNode[]) => {
      stopTween();
      const reducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 0;
      if (reducedMotion || canvasW === 0 || typeof requestAnimationFrame !== "function") {
        return;
      }

      const fromById = new Map(fromNodes.map((n) => [n.id, { x: n.x, y: n.y }]));
      const hasMovement = toNodes.some((n) => {
        const old = fromById.get(n.id);
        return old && (Math.abs(old.x - n.x) > 1 || Math.abs(old.y - n.y) > 1);
      });
      if (!hasMovement) return;

      const durationMs = 340;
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
    [stopTween],
  );

  React.useEffect(() => () => stopTween(), [stopTween]);

  const displayNodes = React.useMemo(() => {
    if (!tweenPos) return nodes;
    return nodes.map((n) => {
      const p = tweenPos[n.id];
      return p ? { ...n, x: p.x, y: p.y } : n;
    });
  }, [nodes, tweenPos]);

  const nextAutoNumeric = React.useMemo(() => {
    if (isMultiWayImpl(impl)) {
      const all = nodes.flatMap((n) => n.keys);
      return all.length > 0 ? Math.max(...all) + 10 : 10;
    }
    return nodes.length > 0 ? Math.max(...nodes.map((n) => n.value)) + 10 : 10;
  }, [impl, nodes]);

  const parsedBinary = Number.parseInt(customValue.trim(), 10);
  const paletteBinaryValue = Number.isFinite(parsedBinary) ? parsedBinary : nextAutoNumeric;

  const parsedMultiList = parseIntList(multiKeyInput);
  const paletteMultiKeys = parsedMultiList.length > 0 ? parsedMultiList : [nextAutoNumeric];
  const parsedSingleMultiKey =
    parsedMultiList.length === 1 ? parsedMultiList[0] : Number.NaN;

  const normalizedChar = charInput.trim().toLowerCase().slice(0, 1);
  const paletteChar = /^[a-z]$/.test(normalizedChar) ? normalizedChar : "a";

  React.useLayoutEffect(() => {
    const measure = () => {
      const el = canvasRef.current;
      if (!el) return;
      const docTop = el.getBoundingClientRect().top + window.scrollY;
      const available = window.innerHeight - docTop - 16;
      setCanvasHeight(clamp(Math.round(available), MIN_CANVAS_HEIGHT, MAX_CANVAS_HEIGHT));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  React.useEffect(() => {
    setNodes((prev) => {
      let changed = false;
      const next = prev.map((n) => {
        const { h } = nodeSize(impl, n);
        const y = clamp(n.y, 4, canvasHeight - h - 4);
        if (y !== n.y) {
          changed = true;
          return { ...n, y };
        }
        return n;
      });
      return changed ? next : prev;
    });
  }, [canvasHeight, impl]);

  const resetCanvas = React.useCallback(
    (nextImpl: TreeImplKind, nextOrder = order) => {
      cleanupDragRef.current?.();
      stopTween();
      nodeDragRef.current = null;
      linkDragRef.current = null;
      paletteDragRef.current = null;
      setNodeDragId(null);
      setLinkDrag(null);
      setPaletteGhost(null);
      setHoverTargetId(null);
      setSelectedSocket(null);
      setSelectedNodeId(null);
      setEditingKey(null);
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setCustomValue("");
      setOpValueInput("");
      setMultiKeyInput("");
      setTrieWordInput("");
      setImpl(nextImpl);
      setOrder(nextOrder);

      if (nextImpl === "trie") {
        nextIdRef.current = 2;
        const width = canvasRef.current?.getBoundingClientRect().width ?? 680;
        const root = starterTrieRoot(width);
        setNodes([root]);
        setRootId(root.id);
      } else {
        nextIdRef.current = 1;
        setNodes([]);
        setRootId(null);
      }
    },
    [order, stopTween],
  );

  const displayNodeById = React.useMemo(
    () => new Map(displayNodes.map((n) => [n.id, n])),
    [displayNodes],
  );
  const nodeById = React.useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const binaryMetrics = React.useMemo(
    () => (isBinaryTreeImpl(impl) ? computeBinaryMetrics(nodes) : {}),
    [impl, nodes],
  );

  const liveAvlImbalance = React.useMemo(() => {
    if (impl !== "avl" || nodes.length === 0) return null;
    const pre = validateManualTree({ impl: "bst", order, nodes, rootId });
    if (!pre.valid) return null;
    return detectAvlImbalance(nodes, rootId);
  }, [impl, nodes, order, rootId]);

  const selectedBinaryNode =
    isBinaryTreeImpl(impl) && selectedNodeId ? nodeById.get(selectedNodeId) ?? null : null;

  const splayInspection = React.useMemo(
    () => (impl === "splay" ? inspectSplayNode(nodes, rootId, selectedNodeId) : null),
    [impl, nodes, rootId, selectedNodeId],
  );

  const selectedTrieNode =
    impl === "trie" && selectedNodeId ? nodeById.get(selectedNodeId) ?? null : null;
  const selectedTriePath = React.useMemo(
    () =>
      impl === "trie" && selectedTrieNode && !selectedTrieNode.isTrieRoot
        ? getTriePathWord(nodes, rootId, selectedTrieNode.id)
        : null,
    [impl, nodes, rootId, selectedTrieNode],
  );

  const selectedMultiNode =
    isMultiWayImpl(impl) && selectedNodeId ? nodeById.get(selectedNodeId) ?? null : null;

  const wires = React.useMemo<TreeWire[]>(() => {
    const out: TreeWire[] = [];
    for (const node of displayNodes) {
      if (isBinaryTreeImpl(impl)) {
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
      } else {
        node.childIds.forEach((cid, idx) => {
          if (!cid) return;
          const child = displayNodeById.get(cid);
          if (!child) return;
          out.push({
            id: `${node.id}-child-${idx}-${cid}`,
            sourceId: node.id,
            targetId: cid,
            field: "child",
            childIndex: idx,
            label: impl === "trie" ? child.charValue : `C${idx}`,
          });
        });
        if (impl === "bplus" && node.nextId && displayNodeById.has(node.nextId)) {
          out.push({
            id: `${node.id}-next`,
            sourceId: node.id,
            targetId: node.nextId,
            field: "next",
            label: "NEXT",
          });
        }
      }
    }
    return out;
  }, [displayNodeById, displayNodes, impl]);

  const issues: TreeBuildIssue[] = checked && !checked.valid ? checked.issues : [];
  const badSocketKeys = React.useMemo(
    () => new Set(issues.map((i) => `${i.nodeId}|${i.target}`)),
    [issues],
  );
  const badNodeIds = React.useMemo(
    () => new Set(issues.map((i) => i.nodeId).filter(Boolean)),
    [issues],
  );
  const opHighlightSet = React.useMemo(() => new Set(opHighlightIds), [opHighlightIds]);
  const isSocketBad = (id: string, field: TreeSocketField) =>
    badSocketKeys.has(`${id}|${field}`);
  const isWireBad = (wire: TreeWire) =>
    badSocketKeys.has(`${wire.sourceId}|${wire.field}`) ||
    badSocketKeys.has(`${wire.targetId}|node`);

  const addNode = React.useCallback(
    (position?: { x: number; y: number }, forcedRole?: "internal" | "leaf") => {
      stopTween();
      const id = `node-${nextIdRef.current++}`;
      const canvas = canvasRef.current;
      const width = canvas?.getBoundingClientRect().width ?? 700;
      const height = canvas?.getBoundingClientRect().height ?? 400;
      const roleForNode = forcedRole ?? newNodeRole;

      setNodes((prev) => {
        const nextAuto = isMultiWayImpl(impl)
          ? prev.flatMap((n) => n.keys).length > 0
            ? Math.max(...prev.flatMap((n) => n.keys)) + 10
            : 10
          : prev.length > 0
            ? Math.max(...prev.map((n) => n.value)) + 10
            : 10;

        const val = Number.isFinite(parsedBinary) ? parsedBinary : nextAuto;
        const mKeys = parsedMultiList.length > 0 ? parsedMultiList : [nextAuto];
        const newNode: ManualTreeNode = {
          id,
          x: 0,
          y: 0,
          value: val,
          leftId: null,
          rightId: null,
          keys: isMultiWayImpl(impl) ? mKeys : [],
          childIds: [],
          nodeRole: impl === "bplus" ? roleForNode : "internal",
          nextId: null,
          charValue: impl === "trie" ? paletteChar : "",
          isEndOfWord: impl === "trie" ? charEndOfWord : false,
        };
        const { w, h } = nodeSize(impl, newNode);
        const target = position ?? autoPosition(prev.length, width, w, h);
        newNode.x = clamp(target.x, 6, width - w - 6);
        newNode.y = clamp(target.y, 6, height - h - 6);
        return [...prev, newNode];
      });

      setRootId((prev) => prev ?? id);
      if (isMultiWayImpl(impl) || impl === "trie") {
        setSelectedNodeId(id);
      }
      if (isBinaryTreeImpl(impl)) setCustomValue("");
      if (isMultiWayImpl(impl)) setMultiKeyInput("");
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setSelectedSocket(null);
      onOperationExecuted?.(`builder_add_node_${impl}`);
    },
    [
      charEndOfWord,
      impl,
      newNodeRole,
      onOperationExecuted,
      paletteChar,
      parsedBinary,
      parsedMultiList,
      stopTween,
    ],
  );

  const addKeyToSelectedMultiNode = React.useCallback(() => {
    if (!selectedNodeId || !nodeById.has(selectedNodeId)) {
      setActionBanner({
        tone: "error",
        text: "Create or click a node on the canvas first before adding a key.",
      });
      return;
    }
    if (!Number.isFinite(parsedSingleMultiKey)) {
      setActionBanner({
        tone: "error",
        text: "Enter a numeric Key value in the palette first.",
      });
      return;
    }
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId ? { ...n, keys: [...n.keys, parsedSingleMultiKey] } : n,
      ),
    );
    setMultiKeyInput("");
    setChecked(null);
    setOpHighlightIds([selectedNodeId]);
    setActionBanner({
      tone: "info",
      text: `Added key ${parsedSingleMultiKey} to selected node.`,
    });
  }, [nodeById, parsedSingleMultiKey, selectedNodeId]);

  const removeKeyFromMultiNode = (nodeId: string, keyIndex: number) => {
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== nodeId) return n;
        const nextKeys = n.keys.filter((_, idx) => idx !== keyIndex);
        const maxSlots = Math.max(0, nextKeys.length + 1);
        return {
          ...n,
          keys: nextKeys,
          childIds: trimTrailingEmpty(n.childIds.slice(0, maxSlots)),
        };
      }),
    );
    setEditingKey(null);
    setChecked(null);
    setOpHighlightIds([]);
    setActionBanner(null);
  };

  const commitKeyEdit = () => {
    if (!editingKey) return;
    const val = Number.parseInt(editingKey.draft.trim(), 10);
    if (!Number.isFinite(val)) {
      setEditingKey(null);
      return;
    }
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== editingKey.nodeId) return n;
        const nextKeys = [...n.keys];
        nextKeys[editingKey.index] = val;
        return { ...n, keys: nextKeys };
      }),
    );
    setEditingKey(null);
    setChecked(null);
    setActionBanner(null);
  };

  const applyConnection = React.useCallback(
    (sourceId: string, field: TreeSocketField, targetId: string, childIndex?: number) => {
      stopTween();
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
          if (field === "right") {
            return {
              ...n,
              rightId: targetId,
              leftId: n.leftId === targetId ? null : n.leftId,
            };
          }
          if (field === "next") {
            return { ...n, nextId: targetId };
          }
          if (isMultiWayImpl(impl) && childIndex !== undefined) {
            const slotCount = Math.max(n.keys.length + 1, childIndex + 1);
            const padded = Array.from({ length: slotCount }, (_, idx) => n.childIds[idx] ?? "");
            for (let i = 0; i < padded.length; i += 1) {
              if (padded[i] === targetId) padded[i] = "";
            }
            padded[childIndex] = targetId;
            return { ...n, childIds: trimTrailingEmpty(padded) };
          }
          if (n.childIds.includes(targetId)) return n;
          return { ...n, childIds: [...n.childIds, targetId] };
        }),
      );
      setChecked(null);
      setOpHighlightIds([]);
      setActionBanner(null);
      setSelectedSocket(null);
      onOperationExecuted?.(`builder_connect_${field}_${impl}`);
    },
    [impl, onOperationExecuted, stopTween],
  );

  const removeConnection = React.useCallback(
    (wire: TreeWire) => {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== wire.sourceId) return n;
          if (wire.field === "left") return { ...n, leftId: null };
          if (wire.field === "right") return { ...n, rightId: null };
          if (wire.field === "next") return { ...n, nextId: null };
          if (isMultiWayImpl(impl) && wire.childIndex !== undefined) {
            const nextChildren = [...n.childIds];
            nextChildren[wire.childIndex] = "";
            return { ...n, childIds: trimTrailingEmpty(nextChildren) };
          }
          return { ...n, childIds: n.childIds.filter((cid) => cid !== wire.targetId) };
        }),
      );
      setChecked(null);
      setOpHighlightIds([]);
      setSelectedSocket(null);
    },
    [impl],
  );

  const removeNode = React.useCallback(
    (id: string) => {
      stopTween();
      setNodes((prev) => {
        const target = prev.find((n) => n.id === id);
        if (!target || target.isTrieRoot) return prev;
        const remaining = prev
          .filter((n) => n.id !== id)
          .map((n) => ({
            ...n,
            leftId: n.leftId === id ? null : n.leftId,
            rightId: n.rightId === id ? null : n.rightId,
            nextId: n.nextId === id ? null : n.nextId,
            childIds: isMultiWayImpl(impl)
              ? trimTrailingEmpty(n.childIds.map((cid) => (cid === id ? "" : cid)))
              : n.childIds.filter((cid) => cid !== id),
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
    [impl, rootId, selectedNodeId, stopTween],
  );

  const toggleBPlusRole = (nodeId: string) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              nodeRole: n.nodeRole === "leaf" ? "internal" : "leaf",
              nextId: n.nodeRole === "leaf" ? null : n.nextId,
            }
          : n,
      ),
    );
    setChecked(null);
    setActionBanner(null);
  };

  const toggleTrieEnd = (nodeId: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, isEndOfWord: !n.isEndOfWord } : n)),
    );
    setChecked(null);
    setActionBanner(null);
  };

  const toggleSocket = React.useCallback(
    (nodeId: string, field: TreeSocketField, childIndex?: number) => {
      setSelectedSocket((prev) =>
        prev &&
        prev.nodeId === nodeId &&
        prev.field === field &&
        prev.childIndex === childIndex
          ? null
          : { nodeId, field, childIndex },
      );
    },
    [],
  );

  const handleNodeClick = React.useCallback(
    (nodeId: string) => {
      if (Date.now() < ignoreClickRef.current) return;
      if (selectedSocket) {
        applyConnection(
          selectedSocket.nodeId,
          selectedSocket.field,
          nodeId,
          selectedSocket.childIndex,
        );
        return;
      }
      setSelectedNodeId(nodeId);
    },
    [applyConnection, selectedSocket],
  );

  const handleCheck = React.useCallback(() => {
    const result = validateManualTree({ impl, order, nodes, rootId });
    setChecked(result);
    setSelectedSocket(null);
    setOpHighlightIds([]);
    setActionBanner(null);
    if (result.valid) {
      onOperationExecuted?.(`Build ${treeImplShort(impl)} Tree`);
    }
  }, [impl, nodes, onOperationExecuted, order, rootId]);

  const commitOperationOutcome = React.useCallback(
    (outcome: TreeOperationOutcome, revalidateAfter = false) => {
      if (outcome.nodes !== nodes) {
        animatePositionTransition(nodes, outcome.nodes);
        setNodes(outcome.nodes);
      }
      setRootId(outcome.rootId);
      setOpHighlightIds(outcome.highlightIds);
      if (outcome.targetId) setSelectedNodeId(outcome.targetId);

      setActionBanner({
        tone: outcome.error ? "error" : "success",
        text: outcome.message,
      });

      if (revalidateAfter || outcome.avlImbalance || outcome.overflowNodeId || outcome.underflowNodeId) {
        const res = validateManualTree({
          impl,
          order,
          nodes: outcome.nodes,
          rootId: outcome.rootId,
        });
        setChecked(res);
      } else {
        setChecked(null);
      }
    },
    [animatePositionTransition, impl, nodes, order],
  );

  // --- Guided Correction Handler -------------------------------------------
  const handleApplyCorrection = React.useCallback(() => {
    if (!checked?.correction) return;
    const action = checked.correction;
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;

    if (action.type === "avl_rotate") {
      const res = applyAvlRotation({
        nodes,
        rootId,
        pivotId: action.pivotId,
        rotationType: action.rotationType,
        canvasWidth: canvasW,
      });
      animatePositionTransition(nodes, res.nodes);
      setNodes(res.nodes);
      setRootId(res.rootId);
      setActionBanner({ tone: "success", text: res.description });
      const nextCheck = validateManualTree({
        impl: "avl",
        order,
        nodes: res.nodes,
        rootId: res.rootId,
      });
      setChecked(nextCheck);
      if (nextCheck.valid) onOperationExecuted?.("Build AVL Tree");
      return;
    }

    if (action.type === "multiway_sort_keys") {
      const nextNodes = sortMultiNodeKeys(nodes, action.nodeId);
      setNodes(nextNodes);
      setActionBanner({ tone: "success", text: "Sorted keys inside node in ascending order." });
      setChecked(validateManualTree({ impl, order, nodes: nextNodes, rootId }));
      return;
    }

    if (action.type === "multiway_split" && isMultiWayImpl(impl)) {
      const outcome = applySplitMultiWayOp({
        impl: impl as "btree" | "bplus",
        order,
        nodes,
        rootId,
        nodeId: action.nodeId,
        createId: () => `node-${nextIdRef.current++}`,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, true);
      return;
    }

    if (action.type === "multiway_borrow" && isMultiWayImpl(impl)) {
      const outcome = applyMultiWayBorrowOp({
        impl: impl as "btree" | "bplus",
        nodes,
        rootId,
        nodeId: action.nodeId,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, true);
      return;
    }

    if (action.type === "multiway_merge" && isMultiWayImpl(impl)) {
      const outcome = applyMultiWayMergeOp({
        impl: impl as "btree" | "bplus",
        nodes,
        rootId,
        nodeId: action.nodeId,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, true);
      return;
    }

    if (action.type === "bplus_link_leaves") {
      const nextNodes = linkBPlusLeavesInOrder(nodes, rootId);
      setNodes(nextNodes);
      setActionBanner({
        tone: "success",
        text: "Connected B+ Tree leaf nodes left-to-right via NEXT pointers.",
      });
      setChecked(validateManualTree({ impl, order, nodes: nextNodes, rootId }));
      return;
    }

    if (action.type === "trie_mark_end") {
      const nextNodes = nodes.map((n) =>
        n.id === action.nodeId ? { ...n, isEndOfWord: true } : n,
      );
      setNodes(nextNodes);
      setActionBanner({
        tone: "success",
        text: `Marked '${action.word}' as a completed word (END).`,
      });
      const nextCheck = validateManualTree({
        impl,
        order,
        nodes: nextNodes,
        rootId,
      });
      setChecked(nextCheck);
      if (nextCheck.valid) onOperationExecuted?.("Build TRIE Tree");
    }
  }, [
    animatePositionTransition,
    checked,
    commitOperationOutcome,
    impl,
    nodes,
    onOperationExecuted,
    order,
    rootId,
  ]);

  // --- AVL Independent Rotation Control ------------------------------------
  const handleManualAvlRotation = (rotationType: "LL" | "RR" | "LR" | "RL", pivotId: string) => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const res = applyAvlRotation({
      nodes,
      rootId,
      pivotId,
      rotationType,
      canvasWidth: canvasW,
    });
    animatePositionTransition(nodes, res.nodes);
    setNodes(res.nodes);
    setRootId(res.rootId);
    setActionBanner({ tone: "success", text: res.description });
    const nextCheck = validateManualTree({
      impl: "avl",
      order,
      nodes: res.nodes,
      rootId: res.rootId,
    });
    setChecked(nextCheck);
    if (nextCheck.valid) onOperationExecuted?.("Build AVL Tree");
  };

  // --- Interactive Splay Execution ------------------------------------------
  const runSplay = React.useCallback(
    (targetId: string, singleStep: boolean) => {
      const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
      if (singleStep) {
        const res = applySplayStep({
          nodes,
          rootId,
          targetId,
          canvasWidth: canvasW,
        });
        if (res.error) {
          setActionBanner({ tone: "error", text: res.error });
          return;
        }
        animatePositionTransition(nodes, res.nodes);
        setNodes(res.nodes);
        setRootId(res.rootId);
        const reached = res.rootId === targetId;
        const val = nodeById.get(targetId)?.value;
        setActionBanner({
          tone: "success",
          text: reached
            ? `Executed ${res.stepLabel} — node ${val} reached the root.`
            : `Executed Splay step: ${res.stepLabel}.`,
        });
        setChecked(validateManualTree({ impl: "splay", order, nodes: res.nodes, rootId: res.rootId }));
      } else {
        const res = applySplayToRoot({
          nodes,
          rootId,
          targetId,
          canvasWidth: canvasW,
        });
        if (res.error) {
          setActionBanner({ tone: "error", text: res.error });
          return;
        }
        animatePositionTransition(nodes, res.nodes);
        setNodes(res.nodes);
        setRootId(res.rootId);
        const val = nodeById.get(targetId)?.value;
        setActionBanner({
          tone: "success",
          text:
            res.steps.length > 0
              ? `Splayed node ${val} to root via: ${res.steps.join(" → ")}.`
              : `Node ${val} is already at the root.`,
        });
        const nextCheck = validateManualTree({
          impl: "splay",
          order,
          nodes: res.nodes,
          rootId: res.rootId,
        });
        setChecked(nextCheck);
        if (nextCheck.valid) onOperationExecuted?.("Splay Node to Root");
      }
    },
    [animatePositionTransition, nodeById, nodes, onOperationExecuted, order, rootId],
  );

  // --- Unified Algorithm Operations for Selected Variant --------------------
  const getNumericOpValue = (allowAuto: boolean): number | null => {
    const parsed = Number.parseInt(opValueInput.trim(), 10);
    if (Number.isFinite(parsed)) return parsed;
    if (allowAuto) return nextAutoNumeric;
    return null;
  };

  const handleOpInsert = () => {
    const val = getNumericOpValue(true);
    if (val === null) return;
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    const createId = () => `node-${nextIdRef.current++}`;
    setOpValueInput("");

    if (impl === "bst") {
      const outcome = insertBinaryOp({ nodes, rootId, value: val, createId, canvasWidth: canvasW });
      commitOperationOutcome(outcome, false);
      if (!outcome.error) onOperationExecuted?.("BST Insert");
    } else if (impl === "avl") {
      const outcome = insertAvlOp({ nodes, rootId, value: val, createId, canvasWidth: canvasW });
      commitOperationOutcome(outcome, Boolean(outcome.avlImbalance));
      if (!outcome.error) onOperationExecuted?.("AVL Insert");
    } else if (impl === "splay") {
      const outcome = insertSplayOp({ nodes, rootId, value: val, createId, canvasWidth: canvasW });
      commitOperationOutcome(outcome, true);
      if (!outcome.error) onOperationExecuted?.("Splay Insert");
    } else if (isMultiWayImpl(impl)) {
      const outcome = insertMultiWayOp({
        impl: impl as "btree" | "bplus",
        order,
        nodes,
        rootId,
        value: val,
        createId,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, Boolean(outcome.overflowNodeId));
      if (!outcome.error) onOperationExecuted?.(`${treeImplShort(impl)} Insert`);
    }
  };

  const handleOpSearch = () => {
    const val = getNumericOpValue(false);
    if (val === null) {
      setActionBanner({ tone: "error", text: "Enter a numeric value to search." });
      return;
    }
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    if (impl === "bst" || impl === "avl") {
      const outcome = searchBinaryOp({ nodes, rootId, value: val });
      commitOperationOutcome(outcome, false);
    } else if (impl === "splay") {
      const outcome = searchSplayOp({ nodes, rootId, value: val, canvasWidth: canvasW });
      commitOperationOutcome(outcome, Boolean(outcome.found));
      if (outcome.found) onOperationExecuted?.("Splay Search");
    } else if (isMultiWayImpl(impl)) {
      const outcome = searchMultiWayOp({
        impl: impl as "btree" | "bplus",
        nodes,
        rootId,
        value: val,
      });
      commitOperationOutcome(outcome, false);
    }
  };

  const handleOpDelete = () => {
    const val = getNumericOpValue(false);
    if (val === null) {
      setActionBanner({ tone: "error", text: "Enter a numeric value to delete." });
      return;
    }
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    setOpValueInput("");

    if (impl === "bst") {
      const outcome = deleteBstOp({ nodes, rootId, value: val, canvasWidth: canvasW });
      commitOperationOutcome(outcome, false);
    } else if (impl === "avl") {
      const outcome = deleteAvlOp({ nodes, rootId, value: val, canvasWidth: canvasW });
      commitOperationOutcome(outcome, Boolean(outcome.avlImbalance));
    } else if (impl === "splay") {
      const outcome = deleteSplayOp({ nodes, rootId, value: val, canvasWidth: canvasW });
      commitOperationOutcome(outcome, true);
    } else if (isMultiWayImpl(impl)) {
      const outcome = deleteMultiWayOp({
        impl: impl as "btree" | "bplus",
        order,
        nodes,
        rootId,
        value: val,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, Boolean(outcome.underflowNodeId));
    }
  };

  const handleBinaryTraverse = (mode: "inorder" | "preorder" | "postorder" | "levelorder") => {
    const outcome = traverseBinaryOp({ nodes, rootId, order: mode });
    commitOperationOutcome(outcome, false);
  };

  const handleMultiAction = (kind: "split" | "borrow" | "merge") => {
    if (!isMultiWayImpl(impl)) return;
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 700;
    const mwImpl = impl as "btree" | "bplus";

    if (kind === "split") {
      const target =
        (selectedMultiNode && selectedMultiNode.keys.length > order - 1
          ? selectedMultiNode
          : nodes.find((n) => n.keys.length > order - 1)) ?? selectedMultiNode;
      if (!target || target.keys.length <= order - 1) {
        setActionBanner({
          tone: "error",
          text: `No node exceeds Order-${order} capacity (${order - 1} keys). Add > ${order - 1} keys first to Split.`,
        });
        return;
      }
      const outcome = applySplitMultiWayOp({
        impl: mwImpl,
        order,
        nodes,
        rootId,
        nodeId: target.id,
        createId: () => `node-${nextIdRef.current++}`,
        canvasWidth: canvasW,
      });
      commitOperationOutcome(outcome, true);
      return;
    }

    const underflowTarget =
      (selectedMultiNode && selectedMultiNode.id !== rootId ? selectedMultiNode : null) ??
      nodes.find((n) => n.id !== rootId && n.keys.length < 1);
    if (!underflowTarget) {
      setActionBanner({
        tone: "error",
        text: "Select a non-root child node (or create an underflow via Delete) to Borrow or Merge.",
      });
      return;
    }

    const outcome =
      kind === "borrow"
        ? applyMultiWayBorrowOp({ impl: mwImpl, nodes, rootId, nodeId: underflowTarget.id, canvasWidth: canvasW })
        : applyMultiWayMergeOp({ impl: mwImpl, nodes, rootId, nodeId: underflowTarget.id, canvasWidth: canvasW });
    commitOperationOutcome(outcome, true);
  };

  const handleTrieOp = (op: "insert" | "search" | "delete") => {
    const canvasW = canvasRef.current?.getBoundingClientRect().width ?? 680;
    if (op === "insert") {
      const outcome = insertTrieWordOp({
        nodes,
        rootId,
        word: trieWordInput,
        createId: () => `node-${nextIdRef.current++}`,
        canvasWidth: canvasW,
      });
      if (!outcome.error) setTrieWordInput("");
      commitOperationOutcome(outcome, !outcome.error);
      if (!outcome.error) onOperationExecuted?.("Trie Insert Word");
    } else if (op === "search") {
      const outcome = searchTrieWordOp({ nodes, rootId, word: trieWordInput });
      commitOperationOutcome(outcome, false);
    } else {
      const outcome = deleteTrieWordOp({
        nodes,
        rootId,
        word: trieWordInput,
        canvasWidth: canvasW,
      });
      if (!outcome.error) setTrieWordInput("");
      commitOperationOutcome(outcome, !outcome.error);
    }
  };

  // --- Node Dragging on Canvas ---------------------------------------------
  const startNodeDrag = (event: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-socket-node]") || target.closest("[data-node-action]")) return;
    const canvas = canvasRef.current;
    const node = nodeById.get(id);
    if (!canvas || !node) return;
    stopTween();
    const rect = canvas.getBoundingClientRect();
    const { w, h } = nodeSize(impl, node);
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
                x: clamp(x, 2, liveRect.width - w - 2),
                y: clamp(y, 2, liveRect.height - h - 2),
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
    field: TreeSocketField,
    childIndex?: number,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const canvas = canvasRef.current;
    const node = nodeById.get(sourceId);
    if (!canvas || !node) return;
    const origin = socketOrigin(node, field, impl, childIndex);
    const drag: LinkDragState = {
      sourceId,
      field,
      childIndex,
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
        toggleSocket(active.sourceId, active.field, active.childIndex);
        return;
      }
      if (!endEvent) return;
      const element = document.elementFromPoint(endEvent.clientX, endEvent.clientY);
      const host = element?.closest<HTMLElement>("[data-builder-node]");
      const targetId = host?.dataset.builderNode;
      if (targetId) {
        applyConnection(active.sourceId, active.field, targetId, active.childIndex);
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
        const { w, h } = nodeSize(impl);
        addNode({
          x: endEvent.clientX - rect.left - w / 2,
          y: endEvent.clientY - rect.top - h / 2,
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
      setEditingKey(null);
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
    ? `${nodeShortLabel(nodeById.get(selectedSocket.nodeId)!, impl)}.${
        selectedSocket.childIndex !== undefined
          ? `C${selectedSocket.childIndex}`
          : selectedSocket.field
      }`
    : null;

  const paletteAriaLabel = isMultiWayImpl(impl)
    ? `Drag node [${paletteMultiKeys.join(", ")}] into the canvas or click to create`
    : impl === "trie"
      ? `Drag character node '${paletteChar}' into the canvas or click to add`
      : `Drag node ${paletteBinaryValue} into the canvas or click to add`;

  return (
    <div className="w-full space-y-2.5">
      {/* Top Variant Selector + Common Operations Panel */}
      <div className="w-full space-y-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Build It Yourself</h2>
            <Badge variant="cyan">{treeImplShort(impl)}</Badge>
          </div>

          {enabledImpls.length > 1 && (
            <div
              className="flex flex-wrap gap-1"
              role="group"
              aria-label="Tree implementation"
            >
              {enabledImpls.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={impl === option}
                  onClick={() => resetCanvas(option)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    impl === option
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                      : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {treeImplLabel(option)}
                </button>
              ))}
            </div>
          )}

          {isMultiWayImpl(impl) && (
            <div className="flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-[11px] font-mono">
              {MULTI_WAY_ORDERS.map((ord) => (
                <button
                  key={ord}
                  type="button"
                  aria-pressed={order === ord}
                  onClick={() => resetCanvas(impl, ord)}
                  className={cn(
                    "rounded px-2 py-0.5 transition-colors",
                    order === ord
                      ? "bg-[var(--primary-subtle)] font-bold text-[var(--primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  )}
                >
                  Order {ord}
                </button>
              ))}
            </div>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => resetCanvas(impl, order)}>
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
              <span>{guidanceFor(impl, order)}</span>
            </>
          )}
        </p>

        {/* Variant-Specific Operations Bar (operates directly on the canvas tree) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
          {impl === "trie" ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Operations:
              </span>
              <input
                type="text"
                aria-label="Trie word operation input"
                placeholder="Word (e.g. cat)"
                value={trieWordInput}
                onChange={(event) => setTrieWordInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleTrieOp("insert");
                  }
                }}
                className="h-7 w-28 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
              <Button size="sm" variant="secondary" onClick={() => handleTrieOp("insert")}>
                Insert Word
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleTrieOp("search")}>
                <Search className="h-3 w-3" aria-hidden="true" />
                Search Word
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleTrieOp("delete")}>
                Delete Word
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Operations:
              </span>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Operation key value"
                placeholder={`Val (${nextAutoNumeric})`}
                value={opValueInput}
                onChange={(event) => setOpValueInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleOpInsert();
                  }
                }}
                className="h-7 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
              <Button size="sm" variant="secondary" onClick={handleOpInsert}>
                {isMultiWayImpl(impl) ? "Insert Key" : "Insert"}
              </Button>
              <Button size="sm" variant="outline" onClick={handleOpSearch}>
                <Search className="h-3 w-3" aria-hidden="true" />
                {isMultiWayImpl(impl) ? "Search Key" : "Search"}
              </Button>
              <Button size="sm" variant="outline" onClick={handleOpDelete}>
                {isMultiWayImpl(impl) ? "Delete Key" : "Delete"}
              </Button>

              {impl === "bst" && (
                <div className="flex flex-wrap items-center gap-1 border-l border-[var(--border-subtle)] pl-1.5">
                  <Button size="sm" variant="ghost" onClick={() => handleBinaryTraverse("inorder")}>
                    Inorder
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleBinaryTraverse("preorder")}>
                    Preorder
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleBinaryTraverse("postorder")}>
                    Postorder
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleBinaryTraverse("levelorder")}>
                    Level
                  </Button>
                </div>
              )}

              {isMultiWayImpl(impl) && (
                <div className="flex flex-wrap items-center gap-1 border-l border-[var(--border-subtle)] pl-1.5">
                  <Button size="sm" variant="outline" onClick={() => handleMultiAction("split")}>
                    Split
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleMultiAction("borrow")}>
                    Borrow
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleMultiAction("merge")}>
                    Merge
                  </Button>
                  {impl === "bplus" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        commitOperationOutcome(traverseBPlusLeavesOp({ nodes, rootId }), false)
                      }
                    >
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      Leaf Traversal
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contextual Selected-Node Inspector Controls */}
          {impl === "avl" && (selectedBinaryNode || liveAvlImbalance) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {selectedBinaryNode && binaryMetrics[selectedBinaryNode.id] && (
                <span className="font-mono text-[var(--text-secondary)]">
                  Node <strong>{selectedBinaryNode.value}</strong> • h:
                  {binaryMetrics[selectedBinaryNode.id].height} • BF:
                  {binaryMetrics[selectedBinaryNode.id].balanceFactor > 0
                    ? `+${binaryMetrics[selectedBinaryNode.id].balanceFactor}`
                    : binaryMetrics[selectedBinaryNode.id].balanceFactor}
                </span>
              )}
              {liveAvlImbalance ? (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    handleManualAvlRotation(
                      liveAvlImbalance.rotationType,
                      liveAvlImbalance.pivotId,
                    )
                  }
                >
                  <Wand2 className="h-3 w-3" aria-hidden="true" />
                  {liveAvlImbalance.buttonLabel}
                </Button>
              ) : (
                selectedBinaryNode && (
                  <div className="flex items-center gap-1">
                    {selectedBinaryNode.leftId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleManualAvlRotation("LL", selectedBinaryNode.id)}
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        Rotate Right
                      </Button>
                    )}
                    {selectedBinaryNode.rightId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleManualAvlRotation("RR", selectedBinaryNode.id)}
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Rotate Left
                      </Button>
                    )}
                  </div>
                )
              )}
            </div>
          )}

          {impl === "splay" && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono text-[var(--text-secondary)]">
                {selectedNodeId && nodeById.has(selectedNodeId) ? (
                  <>
                    Selected: <strong className="text-[var(--primary)]">{nodeById.get(selectedNodeId)!.value}</strong>
                    {splayInspection && (
                      <span className="ml-1.5 text-[var(--text-muted)]">
                        — {splayInspection.message}
                      </span>
                    )}
                  </>
                ) : (
                  "Click a node on the canvas to step or splay it to root."
                )}
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (!selectedNodeId) {
                    setActionBanner({ tone: "error", text: "Select a node on the canvas first." });
                    return;
                  }
                  runSplay(selectedNodeId, true);
                }}
              >
                Step Splay
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  if (!selectedNodeId) {
                    setActionBanner({ tone: "error", text: "Select a node on the canvas first." });
                    return;
                  }
                  runSplay(selectedNodeId, false);
                }}
              >
                <Wand2 className="h-3 w-3" aria-hidden="true" />
                Splay to Root
              </Button>
            </div>
          )}

          {impl === "trie" && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {selectedTrieNode && !selectedTrieNode.isTrieRoot ? (
                <>
                  <span className="font-mono text-[var(--text-primary)]">
                    Selected: <strong>&apos;{selectedTrieNode.charValue}&apos;</strong>{" "}
                    <span className="text-[var(--text-muted)]">
                      {selectedTriePath !== null
                        ? `(ROOT → ${selectedTriePath.split("").join(" → ")})`
                        : "(not linked to ROOT)"}
                    </span>
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      aria-label="Mark as End of Word (END)"
                      checked={selectedTrieNode.isEndOfWord}
                      onChange={() => toggleTrieEnd(selectedTrieNode.id)}
                      className="accent-[var(--success)]"
                    />
                    <span>Mark as End of Word (END)</span>
                  </label>
                  <Badge variant={selectedTrieNode.isEndOfWord ? "success" : "default"}>
                    {selectedTrieNode.isEndOfWord ? "Word completed" : "Prefix only"}
                  </Badge>
                </>
              ) : (
                <span className="text-[var(--text-muted)]">
                  Click any character circle to toggle Mark as End of Word (END).
                </span>
              )}
            </div>
          )}
        </div>

        {/* Multi-way Selected Node Guidance Strip */}
        {isMultiWayImpl(impl) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5 text-[11px]">
            {selectedMultiNode ? (
              <>
                <span className="font-mono text-[var(--text-secondary)]">
                  Selected{" "}
                  <strong>
                    {impl === "bplus" ? selectedMultiNode.nodeRole.toUpperCase() : "NODE"}
                  </strong>{" "}
                  [{selectedMultiNode.keys.join(" | ")}] • Capacity:{" "}
                  <strong
                    className={
                      selectedMultiNode.keys.length > order - 1
                        ? "text-[var(--error)]"
                        : "text-[var(--accent-cyan)]"
                    }
                  >
                    {selectedMultiNode.keys.length}/{order - 1} keys
                  </strong>
                </span>
                {(impl !== "bplus" || selectedMultiNode.nodeRole === "internal") && (
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {Array.from({ length: Math.max(1, selectedMultiNode.keys.length + 1) }, (_, idx) => (
                      <span key={idx} className="mr-2">
                        C{idx}: {multiChildRangeLabel(selectedMultiNode.keys, idx, impl === "bplus")}
                      </span>
                    ))}
                  </span>
                )}
              </>
            ) : (
              <span className="text-[var(--text-muted)]">
                {impl === "bplus"
                  ? "Create an Internal (separator) or Leaf (data) node, then select it to add/edit keys or wire children & NEXT links."
                  : "Create a B-Tree node, then select it to add or remove keys."}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Operation Feedback Banner */}
      {actionBanner && (
        <div
          data-testid="tree-action-banner"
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

      {/* Structured Validation Result / Correction Banner */}
      {checked && checked.valid && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-subtle)]/40 px-3 py-2"
        >
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--success)]">
              Correct! Your manually constructed {treeImplLabel(impl)} is valid.
            </p>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">{checked.summary}</p>
          </div>
        </div>
      )}

      {checked && !checked.valid && (
        <div
          role="alert"
          className={cn(
            "space-y-1.5 rounded-xl border px-3 py-2",
            checked.status === "incomplete"
              ? "border-[var(--warning)]/45 bg-[var(--warning-subtle)]/30"
              : "border-[var(--error)]/40 bg-[var(--error-subtle)]/30",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle
                className={cn(
                  "h-4 w-4 flex-shrink-0",
                  checked.status === "incomplete" ? "text-[var(--warning)]" : "text-[var(--error)]",
                )}
                aria-hidden="true"
              />
              <p
                className={cn(
                  "text-xs font-semibold",
                  checked.status === "incomplete" ? "text-[var(--warning)]" : "text-[var(--error)]",
                )}
              >
                {impl === "avl" && liveAvlImbalance
                  ? "AVL Imbalance Detected"
                  : checked.status === "incomplete"
                    ? `Structurally valid prefix — ${checked.issues.length} incomplete word${
                        checked.issues.length === 1 ? "" : "s"
                      }`
                    : `Not quite yet — ${checked.issues.length} issue${
                        checked.issues.length === 1 ? "" : "s"
                      } found in your constructed tree.`}
              </p>
            </div>

            {checked.correction && (
              <Button size="sm" variant="primary" onClick={handleApplyCorrection}>
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                {checked.correction.buttonLabel}
              </Button>
            )}
          </div>

          {impl === "avl" && liveAvlImbalance ? (
            <div className="grid gap-1 pl-6 font-mono text-[11px] text-[var(--text-secondary)] sm:grid-cols-2">
              <span>
                Unbalanced node: <strong>{liveAvlImbalance.pivotValue}</strong>
              </span>
              <span>
                Balance Factor: <strong>{liveAvlImbalance.bf > 0 ? `+${liveAvlImbalance.bf}` : liveAvlImbalance.bf}</strong>
              </span>
              <span>
                Detected case: <strong>{liveAvlImbalance.rotationType}</strong>
              </span>
              <span>
                Required operation: <strong>{liveAvlImbalance.requiredOperation}</strong>
              </span>
              <span className="sm:col-span-2 text-[var(--accent-cyan)]">
                Sequence: {liveAvlImbalance.sequenceText} — {liveAvlImbalance.message}
              </span>
            </div>
          ) : (
            <ul className="max-h-24 list-disc space-y-0.5 overflow-y-auto pl-6 text-[11px] text-[var(--text-secondary)]">
              {checked.issues.map((issue, idx) => (
                <li key={`${issue.code}-${issue.nodeId}-${idx}`}>{issue.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Left Node Palette + Right Manual Construction Canvas */}
      <div className="grid items-start gap-2.5 lg:grid-cols-[204px_1fr]">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Node palette
          </p>

          {isMultiWayImpl(impl) ? (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="tree-builder-multi-keys"
                  className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
                >
                  <span>Key value</span>
                  <span className="opacity-70">max {order - 1}/node</span>
                </label>
                <input
                  id="tree-builder-multi-keys"
                  type="text"
                  aria-label="Key value"
                  placeholder={`Auto: ${nextAutoNumeric}`}
                  value={multiKeyInput}
                  onChange={(event) => setMultiKeyInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addNode();
                    }
                  }}
                  className="h-7 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
                />
              </div>

              {impl === "bplus" && (
                <div className="space-y-1">
                  <div className="grid grid-cols-2 gap-1" role="group" aria-label="New B+ node type">
                    {(["internal", "leaf"] as const).map((roleOption) => (
                      <button
                        key={roleOption}
                        type="button"
                        aria-pressed={newNodeRole === roleOption}
                        onClick={() => setNewNodeRole(roleOption)}
                        className={cn(
                          "rounded border py-1 text-[10px] font-semibold capitalize transition-colors",
                          newNodeRole === roleOption
                            ? roleOption === "leaf"
                              ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                              : "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)]"
                            : "border-[var(--border-default)] text-[var(--text-muted)]",
                        )}
                      >
                        {roleOption}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] leading-tight text-[var(--text-muted)]">
                    {newNodeRole === "internal"
                      ? "Internal keys divide child value ranges."
                      : "Leaf keys hold data values linked via NEXT."}
                  </p>
                </div>
              )}

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-1 text-[10px] text-[var(--text-muted)]">
                {selectedMultiNode ? (
                  <span>
                    Target node:{" "}
                    <strong className="font-mono text-[var(--primary)]">
                      [{selectedMultiNode.keys.join("|")}]
                    </strong>
                  </span>
                ) : (
                  <span>A node is a container holding one or more keys.</span>
                )}
              </div>
            </>
          ) : impl === "trie" ? (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="tree-builder-char-input"
                  className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
                >
                  <span>Character</span>
                  <span className="font-mono opacity-70">a–z</span>
                </label>
                <input
                  id="tree-builder-char-input"
                  type="text"
                  maxLength={1}
                  aria-label="Custom character value"
                  value={charInput}
                  onChange={(event) => setCharInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addNode();
                    }
                  }}
                  className="h-7 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={charEndOfWord}
                  onChange={(event) => setCharEndOfWord(event.target.checked)}
                  className="accent-[var(--success)]"
                />
                <span>End of Word (END)</span>
              </label>
            </>
          ) : (
            <div className="space-y-1">
              <label
                htmlFor="tree-builder-custom-value"
                className="flex items-center justify-between text-[10px] text-[var(--text-muted)]"
              >
                <span>Custom value</span>
                <span className="opacity-70">optional</span>
              </label>
              <input
                id="tree-builder-custom-value"
                type="number"
                inputMode="numeric"
                aria-label="Custom node value"
                placeholder={`Auto: ${nextAutoNumeric}`}
                value={customValue}
                onChange={(event) => setCustomValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addNode();
                  }
                }}
                className="h-7 w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)] outline-none focus-visible:border-[var(--primary)]"
              />
            </div>
          )}

          {/* Draggable / Clickable Node Preview */}
          <div
            role="button"
            tabIndex={0}
            aria-label={paletteAriaLabel}
            onPointerDown={startPaletteDrag}
            onClick={() => {
              if (Date.now() < ignorePaletteClickRef.current) return;
              addNode();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                addNode();
              }
            }}
            className="group cursor-grab touch-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] active:cursor-grabbing"
          >
            <div className="relative mx-auto w-fit">
              <MiniPaletteCard
                impl={impl}
                binaryValue={paletteBinaryValue}
                multiKeys={paletteMultiKeys}
                bplusRole={newNodeRole}
                trieChar={paletteChar}
                trieEnd={charEndOfWord}
              />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
                <Plus className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-1 text-center text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
              Drag into canvas · or click
            </p>
          </div>

          {impl === "bplus" ? (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="justify-center px-1.5 text-[10px]"
                  onClick={() => addNode(undefined, "internal")}
                >
                  Create Internal
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="justify-center px-1.5 text-[10px]"
                  onClick={() => addNode(undefined, "leaf")}
                >
                  Create Leaf
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full justify-center text-[11px]"
                onClick={addKeyToSelectedMultiNode}
              >
                Add Key to Selected
              </Button>
            </div>
          ) : impl === "btree" ? (
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="justify-center px-2 text-[11px]"
                onClick={() => addNode()}
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Create Node
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="justify-center px-2 text-[11px]"
                onClick={addKeyToSelectedMultiNode}
              >
                Add Key
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="w-full justify-center"
              onClick={() => addNode()}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Node
            </Button>
          )}
        </div>

        {/* Interactive Construction Canvas */}
        <div
          ref={canvasRef}
          data-testid="tree-builder-canvas"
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
                Drag nodes from the palette onto this canvas (or click to add), or use the
                Operations bar above to insert and operate directly on this tree.
              </p>
            </div>
          )}

          {/* SVG Connection Wires */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <marker
                id="tb-arrow-left"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 z" fill="var(--accent-cyan)" />
              </marker>
              <marker
                id="tb-arrow-right"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 z" fill="var(--primary)" />
              </marker>
              <marker
                id="tb-arrow-bad"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 z" fill="var(--error)" />
              </marker>
              <marker
                id="tb-arrow-valid"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 z" fill="var(--success)" />
              </marker>
            </defs>

            {wires.map((wire) => {
              const source = displayNodeById.get(wire.sourceId);
              const target = displayNodeById.get(wire.targetId);
              if (!source || !target) return null;
              const start = socketOrigin(source, wire.field, impl, wire.childIndex);
              const end = socketTargetPoint(target, wire.field, impl);
              const d = wirePath(
                start.x,
                start.y,
                end.x,
                end.y,
                wire.field,
                wire.sourceId === wire.targetId,
              );
              const bad = isWireBad(wire);
              const validTree = Boolean(checked?.valid);
              const stroke = bad
                ? "var(--error)"
                : validTree
                  ? "var(--success)"
                  : wire.field === "right"
                    ? "var(--primary)"
                    : "var(--accent-cyan)";
              const markerId = bad
                ? "tb-arrow-bad"
                : validTree
                  ? "tb-arrow-valid"
                  : wire.field === "right"
                    ? "tb-arrow-right"
                    : "tb-arrow-left";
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
                    onClick={(event) => {
                      event.stopPropagation();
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
                    strokeLinecap="round"
                    strokeDasharray={bad ? "5 4" : wire.field === "next" ? "6 4" : undefined}
                    markerEnd={`url(#${markerId})`}
                  />
                  <text
                    x={mx + (wire.field === "left" ? -10 : 6)}
                    y={my}
                    className={cn(
                      "font-mono text-[10px] font-bold",
                      bad
                        ? "fill-[var(--error)]"
                        : validTree
                          ? "fill-[var(--success)]"
                          : wire.field === "right"
                            ? "fill-[var(--primary)]"
                            : "fill-[var(--accent-cyan)]",
                    )}
                  >
                    {wire.label}
                  </text>
                </g>
              );
            })}

            {linkDrag && linkDrag.moved && (
              <path
                d={wirePath(
                  linkDrag.startX,
                  linkDrag.startY,
                  linkDrag.x,
                  linkDrag.y,
                  linkDrag.field,
                  false,
                )}
                fill="none"
                stroke="var(--accent-cyan)"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                markerEnd="url(#tb-arrow-left)"
              />
            )}
          </svg>

          {/* Draggable Nodes */}
          {displayNodes.map((node) => {
            const { w, h } = nodeSize(impl, node);
            const isCircular = !isMultiWayImpl(impl);
            const isRoot = node.id === rootId;
            const bad = badNodeIds.has(node.id);
            const isConfirmedValid = Boolean(checked?.valid && !bad);
            const isOpHighlighted = opHighlightSet.has(node.id);
            const isHoverTarget = hoverTargetId === node.id && linkDrag !== null;
            const isSelected = selectedNodeId === node.id;
            const isDragging = nodeDragId === node.id;
            const avlMetrics = impl === "avl" ? binaryMetrics[node.id] : undefined;
            const valueStr = String(node.value);
            const multiSlotCount = isMultiWayImpl(impl) ? Math.max(1, node.keys.length + 1) : 0;

            return (
              <div
                key={node.id}
                data-builder-node={node.id}
                className="group absolute touch-none select-none"
                style={{
                  left: node.x,
                  top: node.y,
                  width: w,
                  height: h,
                  zIndex: isDragging ? 40 : isHoverTarget ? 35 : isSelected ? 28 : 20,
                }}
                onPointerDown={(event) => startNodeDrag(event, node.id)}
                onClick={(event) => {
                  event.stopPropagation();
                  handleNodeClick(node.id);
                }}
              >
                <div
                  title={
                    impl === "trie" && node.isEndOfWord
                      ? "Complete Word"
                      : undefined
                  }
                  className={cn(
                    "relative flex h-full w-full cursor-grab items-center justify-center border-2 bg-[var(--surface-panel)] shadow-md transition-shadow duration-150",
                    isCircular
                      ? "rounded-full"
                      : "flex-col justify-between rounded-2xl px-2.5 py-1.5",
                    isDragging
                      ? "scale-105 shadow-xl"
                      : "hover:border-[var(--primary)] hover:shadow-lg",
                    bad
                      ? "border-[var(--error)] ring-2 ring-[var(--error)]/40"
                      : isOpHighlighted
                        ? "border-[var(--accent-cyan)] ring-2 ring-[var(--accent-cyan)]/50"
                        : isConfirmedValid
                          ? "border-[var(--success)] bg-[var(--success-subtle)]/15 ring-2 ring-[var(--success)]/35"
                          : isHoverTarget
                            ? "border-[var(--success)] ring-2 ring-[var(--success)]/45"
                            : isSelected || selectedSocket?.nodeId === node.id
                              ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/45"
                              : impl === "trie" && node.isEndOfWord
                                ? "border-[var(--success)] ring-2 ring-[var(--success)]/30"
                                : isRoot
                                  ? "border-[var(--accent-cyan)] ring-2 ring-[var(--accent-cyan)]/25"
                                  : impl === "bplus" && node.nodeRole === "leaf"
                                    ? "border-[var(--accent-cyan)]/60 bg-[var(--accent-cyan-subtle)]/10"
                                    : "border-[var(--primary)]/45",
                  )}
                >
                  {/* Top Badges: Root indicator / Set Root + Delete */}
                  {isRoot ? (
                    <span
                      className={cn(
                        "pointer-events-none absolute -top-3 rounded-full bg-[var(--primary)] px-1.5 py-0 text-[8px] font-bold uppercase tracking-wide text-white shadow-sm",
                        isCircular ? "left-1/2 -translate-x-1/2" : "left-2.5",
                      )}
                    >
                      root
                    </span>
                  ) : (
                    !node.isTrieRoot &&
                    impl !== "trie" && (
                      <button
                        type="button"
                        data-node-action
                        aria-label={`Set node ${nodeShortLabel(node, impl)} as root`}
                        title="Designate as Root"
                        onClick={(event) => {
                          event.stopPropagation();
                          setRootId(node.id);
                          setChecked(null);
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        className={cn(
                          "absolute z-30 flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] shadow-sm transition-colors hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]",
                          isCircular
                            ? "-left-1.5 -top-1.5 h-4 w-4"
                            : "-top-2.5 left-2.5 gap-0.5 px-1.5 py-0.5 text-[8px] font-semibold",
                        )}
                      >
                        <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                        {!isCircular && <span>root</span>}
                      </button>
                    )
                  )}

                  {!node.isTrieRoot && (
                    <button
                      type="button"
                      data-node-action
                      aria-label={`Remove node ${nodeShortLabel(node, impl)}`}
                      title={`Remove node ${nodeShortLabel(node, impl)}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeNode(node.id);
                      }}
                      onPointerDown={(event) => event.stopPropagation()}
                      className={cn(
                        "absolute z-30 flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] shadow-sm transition-colors hover:border-[var(--error)] hover:text-[var(--error)]",
                        isCircular ? "-right-1.5 -top-1.5 h-4 w-4" : "-right-1.5 -top-1.5 h-5 w-5",
                      )}
                    >
                      <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  )}

                  {/* Node Body */}
                  {isMultiWayImpl(impl) ? (
                    <div className="flex w-full flex-1 flex-col justify-center gap-1 pt-1">
                      <div className="flex items-center justify-between gap-1">
                        {impl === "bplus" ? (
                          <button
                            type="button"
                            data-node-action
                            aria-label={`Toggle node ${nodeShortLabel(node, impl)} between internal and leaf`}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleBPlusRole(node.id);
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                            className={cn(
                              "rounded px-1.5 py-0 text-[9px] font-bold uppercase",
                              node.nodeRole === "leaf"
                                ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]"
                                : "bg-[var(--primary-subtle)] text-[var(--primary)]",
                            )}
                          >
                            {node.nodeRole}
                          </button>
                        ) : (
                          <span className="text-[8px] font-mono uppercase text-[var(--text-muted)]">
                            {node.childIds.some(Boolean) ? "internal" : "leaf"} · max {order - 1}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-1" data-node-action>
                        {node.keys.length === 0 ? (
                          <span className="font-mono text-[10px] italic text-[var(--error)]">
                            (empty)
                          </span>
                        ) : (
                          node.keys.map((k, kIdx) =>
                            editingKey &&
                            editingKey.nodeId === node.id &&
                            editingKey.index === kIdx ? (
                              <input
                                key={`${node.id}-edit-${kIdx}`}
                                type="number"
                                autoFocus
                                aria-label={`Edit key value in ${node.id}`}
                                value={editingKey.draft}
                                onChange={(event) =>
                                  setEditingKey({ ...editingKey, draft: event.target.value })
                                }
                                onBlur={commitKeyEdit}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    commitKeyEdit();
                                  } else if (event.key === "Escape") {
                                    event.stopPropagation();
                                    setEditingKey(null);
                                  }
                                }}
                                onPointerDown={(event) => event.stopPropagation()}
                                className="h-6 w-12 rounded border border-[var(--primary)] bg-[var(--surface-subtle)] px-1 font-mono text-xs font-bold text-[var(--text-primary)] outline-none"
                              />
                            ) : (
                              <span
                                key={`${node.id}-k-${kIdx}`}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-xs font-bold text-[var(--text-primary)]"
                              >
                                <button
                                  type="button"
                                  aria-label={`Edit key ${k} in node ${node.id}`}
                                  title="Click to edit key"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setEditingKey({
                                      nodeId: node.id,
                                      index: kIdx,
                                      draft: String(k),
                                    });
                                  }}
                                  onPointerDown={(event) => event.stopPropagation()}
                                  className="inline-flex items-center gap-0.5 hover:text-[var(--primary)]"
                                >
                                  {k}
                                  <Pencil className="h-2 w-2 opacity-50" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove key ${k} from node ${node.id}`}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    removeKeyFromMultiNode(node.id, kIdx);
                                  }}
                                  onPointerDown={(event) => event.stopPropagation()}
                                  className="text-[10px] text-[var(--text-muted)] hover:text-[var(--error)]"
                                >
                                  ×
                                </button>
                              </span>
                            ),
                          )
                        )}
                      </div>
                    </div>
                  ) : impl === "trie" ? (
                    <>
                      <span
                        className={cn(
                          "font-mono font-bold leading-none text-[var(--text-primary)]",
                          node.isTrieRoot ? "text-[11px] tracking-tight" : "text-lg",
                        )}
                      >
                        {node.isTrieRoot ? "ROOT" : node.charValue}
                      </span>
                      {!node.isTrieRoot && node.isEndOfWord && (
                        <button
                          type="button"
                          data-node-action
                          aria-pressed={true}
                          aria-label={`Toggle End of Word for ${node.charValue}`}
                          title="Complete Word — click to toggle END"
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleTrieEnd(node.id);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          className="absolute -right-7 top-1/2 z-30 -translate-y-1/2 whitespace-nowrap rounded-full border border-[var(--success)] bg-[var(--success)] px-1.5 py-0.5 font-mono text-[8px] font-bold text-white shadow-sm"
                        >
                          ✓ END
                        </button>
                      )}
                      {!node.isTrieRoot && !node.isEndOfWord && isSelected && (
                        <span className="pointer-events-none absolute -right-7 top-1/2 z-30 -translate-y-1/2 whitespace-nowrap rounded-full border border-[var(--border-default)] bg-[var(--surface-panel)] px-1.5 py-0 font-mono text-[8px] text-[var(--text-muted)] shadow-sm">
                          Prefix
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span
                        className={cn(
                          "font-mono font-bold leading-none text-[var(--text-primary)]",
                          valueStr.length >= 4
                            ? "text-xs"
                            : valueStr.length === 3
                              ? "text-sm"
                              : "text-base",
                        )}
                      >
                        {node.value}
                      </span>
                      {impl === "avl" && avlMetrics && !avlMetrics.cyclic && (
                        <span
                          className={cn(
                            "pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-0 font-mono text-[9px] font-semibold shadow-sm",
                            Math.abs(avlMetrics.balanceFactor) > 1
                              ? "border-[var(--error)]/60 bg-[var(--surface-panel)] text-[var(--error)]"
                              : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                          )}
                        >
                          h:{avlMetrics.height}·BF:
                          {avlMetrics.balanceFactor > 0
                            ? `+${avlMetrics.balanceFactor}`
                            : avlMetrics.balanceFactor}
                        </span>
                      )}
                    </>
                  )}

                  {/* Pointer Sockets */}
                  {isBinaryTreeImpl(impl) ? (
                    <>
                      {(["left", "right"] as const).map((field) => {
                        const connected = (field === "left" ? node.leftId : node.rightId) !== null;
                        const selected =
                          selectedSocket?.nodeId === node.id && selectedSocket.field === field;
                        const sockBad = isSocketBad(node.id, field);
                        return (
                          <button
                            key={field}
                            type="button"
                            data-socket-node={node.id}
                            data-socket-field={field}
                            aria-label={`${field === "left" ? "Left" : "Right"} child pointer of node ${node.value}`}
                            aria-pressed={selected}
                            title={`${field === "left" ? "Left" : "Right"} child: drag or click to connect`}
                            onPointerDown={(event) => startLinkDrag(event, node.id, field)}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (Date.now() - ignoreSocketClickRef.current < 400) return;
                              toggleSocket(node.id, field);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                event.stopPropagation();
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
                                  ? "border-[var(--primary)] bg-[var(--primary)] text-white ring-2 ring-[var(--primary)]/40"
                                  : isConfirmedValid && connected
                                    ? "border-[var(--success)] bg-[var(--success)] text-white"
                                    : connected
                                      ? field === "left"
                                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                        : "border-[var(--primary)] bg-[var(--primary)] text-white"
                                      : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:border-[var(--primary)]",
                            )}
                          >
                            {field === "left" ? "L" : "R"}
                          </button>
                        );
                      })}
                    </>
                  ) : isMultiWayImpl(impl) ? (
                    <>
                      {/* Numbered Child Slot Sockets for B-Tree & B+ Internal */}
                      {(impl !== "bplus" || node.nodeRole === "internal") &&
                        Array.from({ length: multiSlotCount }, (_, slotIdx) => {
                          const rangeText = multiChildRangeLabel(
                            node.keys,
                            slotIdx,
                            impl === "bplus",
                          );
                          const hasChild = Boolean(node.childIds[slotIdx]);
                          const selected =
                            selectedSocket?.nodeId === node.id &&
                            selectedSocket.field === "child" &&
                            selectedSocket.childIndex === slotIdx;
                          const leftPct = `${((slotIdx + 1) / (multiSlotCount + 1)) * 100}%`;
                          return (
                            <button
                              key={`${node.id}-slot-${slotIdx}`}
                              type="button"
                              data-socket-node={node.id}
                              data-socket-field="child"
                              data-child-index={slotIdx}
                              aria-label={`Child ${slotIdx} pointer (${rangeText}) of node [${node.keys.join(", ")}]`}
                              aria-pressed={selected}
                              title={`Child C${slotIdx} (${rangeText}): drag or click to connect`}
                              onPointerDown={(event) =>
                                startLinkDrag(event, node.id, "child", slotIdx)
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                if (Date.now() - ignoreSocketClickRef.current < 400) return;
                                toggleSocket(node.id, "child", slotIdx);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  toggleSocket(node.id, "child", slotIdx);
                                }
                              }}
                              style={{ left: leftPct }}
                              className={cn(
                                "absolute -bottom-2.5 z-30 flex h-[18px] min-w-[20px] -translate-x-1/2 items-center justify-center rounded-full border px-1 font-mono text-[8px] font-bold shadow-sm transition-transform hover:scale-110",
                                isSocketBad(node.id, "child")
                                  ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                                  : selected
                                    ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                                    : isConfirmedValid && hasChild
                                      ? "border-[var(--success)] bg-[var(--success)] text-white"
                                      : hasChild
                                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                        : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                              )}
                            >
                              C{slotIdx}
                            </button>
                          );
                        })}

                      {/* Next leaf socket for B+ Tree leaves */}
                      {impl === "bplus" && node.nodeRole === "leaf" && (
                        <button
                          type="button"
                          data-socket-node={node.id}
                          data-socket-field="next"
                          aria-label={`Next leaf pointer of node [${node.keys.join(", ")}]`}
                          aria-pressed={
                            selectedSocket?.nodeId === node.id && selectedSocket.field === "next"
                          }
                          title="Leaf NEXT pointer: drag or click to link next leaf"
                          onPointerDown={(event) => startLinkDrag(event, node.id, "next")}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (Date.now() - ignoreSocketClickRef.current < 400) return;
                            toggleSocket(node.id, "next");
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              event.stopPropagation();
                              toggleSocket(node.id, "next");
                            }
                          }}
                          className={cn(
                            "absolute -right-3 top-1/2 z-30 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-110",
                            isSocketBad(node.id, "next")
                              ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                              : selectedSocket?.nodeId === node.id && selectedSocket.field === "next"
                                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                                : node.nextId !== null
                                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                  : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                          )}
                        >
                          <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      )}
                    </>
                  ) : (
                    /* Trie child socket */
                    <button
                      type="button"
                      data-socket-node={node.id}
                      data-socket-field="child"
                      aria-label={`Child pointer of node ${nodeShortLabel(node, impl)}`}
                      aria-pressed={
                        selectedSocket?.nodeId === node.id && selectedSocket.field === "child"
                      }
                      title="Child pointer: drag or click to connect child character"
                      onPointerDown={(event) => startLinkDrag(event, node.id, "child")}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (Date.now() - ignoreSocketClickRef.current < 400) return;
                        toggleSocket(node.id, "child");
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          toggleSocket(node.id, "child");
                        }
                      }}
                      className={cn(
                        "absolute -bottom-2 left-1/2 z-30 flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-110",
                        isSocketBad(node.id, "child")
                          ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                          : selectedSocket?.nodeId === node.id && selectedSocket.field === "child"
                            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                            : isConfirmedValid && node.childIds.length > 0
                              ? "border-[var(--success)] bg-[var(--success)] text-white"
                              : node.childIds.length > 0
                                ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--surface-panel)]"
                                : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]",
                      )}
                    >
                      <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Compact Connections Strip */}
          {wires.length > 0 && (
            <div
              data-node-action
              className="absolute inset-x-2 bottom-2 z-40 flex max-h-[56px] flex-wrap gap-1 overflow-y-auto rounded-lg border border-[var(--border-default)]/60 bg-[var(--surface-panel)]/90 p-1.5 backdrop-blur-sm"
            >
              {wires.map((wire) => {
                const source = nodeById.get(wire.sourceId);
                const target = nodeById.get(wire.targetId);
                if (!source || !target) return null;
                const bad = isWireBad(wire);
                const srcLbl = nodeShortLabel(source, impl);
                const tgtLbl = nodeShortLabel(target, impl);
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
                    {srcLbl}.{wire.field === "child" ? wire.label : wire.field} → {tgtLbl}
                    <button
                      type="button"
                      aria-label={`Remove connection ${srcLbl} ${wire.field} ${tgtLbl}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeConnection(wire);
                      }}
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
          <MiniPaletteCard
            impl={impl}
            binaryValue={paletteBinaryValue}
            multiKeys={paletteMultiKeys}
            bplusRole={newNodeRole}
            trieChar={paletteChar}
            trieEnd={charEndOfWord}
          />
        </div>
      )}
    </div>
  );
}
