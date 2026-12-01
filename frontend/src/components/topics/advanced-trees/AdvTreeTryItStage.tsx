import * as React from "react";
import {
  AlertCircle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import {
  AdvancedTreeOperationType,
  runExecution,
  type TreeNodeSnapshot,
  type MultiWayNodeSnapshot,
  type BPlusLeafChainItem,
  type TrieNodeSnapshot,
} from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { AdvancedTreeVisualizer } from "./AdvancedTreeVisualizer";
import type { AdvancedTreeImplMode } from "./advancedTreeData";
import {
  buildAdvancedTreeTraceFrames,
  type AdvancedTreeAnimationFrame,
} from "./advancedTreeTracePlayer";

export interface AdvTreeTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const MODE_LABELS: { id: AdvancedTreeImplMode; label: string }[] = [
  { id: "avl", label: "AVL Tree" },
  { id: "btree", label: "B-Tree" },
  { id: "bplus", label: "B+ Tree" },
  { id: "splay", label: "Splay Tree" },
  { id: "trie", label: "Trie" },
];

const INITIAL_SEEDS: Record<AdvancedTreeImplMode, number[]> = {
  avl: [20, 10, 30],
  btree: [10, 20],
  bplus: [10, 20, 30, 40],
  splay: [30, 10, 20],
  trie: [],
};

function makeReadyBinaryNodes(mode: "avl" | "splay"): TreeNodeSnapshot[] {
  if (mode === "splay") {
    return [
      { id: "node-30", value: 30, left_id: "node-10", right_id: null, parent_id: null, depth: 0, array_index: 0, degree: 1 },
      { id: "node-10", value: 10, left_id: null, right_id: "node-20", parent_id: "node-30", depth: 1, array_index: 1, degree: 1 },
      { id: "node-20", value: 20, left_id: null, right_id: null, parent_id: "node-10", depth: 2, array_index: 4, degree: 0 },
    ];
  }
  return [
    { id: "node-20", value: 20, left_id: "node-10", right_id: "node-30", parent_id: null, depth: 0, array_index: 0, degree: 2, height: 2, balance_factor: 0 },
    { id: "node-10", value: 10, left_id: null, right_id: null, parent_id: "node-20", depth: 1, array_index: 1, degree: 0, height: 1, balance_factor: 0 },
    { id: "node-30", value: 30, left_id: null, right_id: null, parent_id: "node-20", depth: 1, array_index: 2, degree: 0, height: 1, balance_factor: 0 },
  ];
}

function makeReadyMulti(mode: "btree" | "bplus"): {
  multiNodes: MultiWayNodeSnapshot[];
  leafChain: BPlusLeafChainItem[];
} {
  if (mode === "bplus") {
    return {
      multiNodes: [
        { id: "mnode-root", keys: [20, 30], child_ids: ["mnode-l1", "mnode-l2", "mnode-l3"], next_id: null, is_leaf: false, depth: 0, index_in_level: 0 },
        { id: "mnode-l1", keys: [10], child_ids: [], next_id: "mnode-l2", is_leaf: true, depth: 1, index_in_level: 0 },
        { id: "mnode-l2", keys: [20], child_ids: [], next_id: "mnode-l3", is_leaf: true, depth: 1, index_in_level: 1 },
        { id: "mnode-l3", keys: [30, 40], child_ids: [], next_id: null, is_leaf: true, depth: 1, index_in_level: 2 },
      ],
      leafChain: [
        { id: "mnode-l1", keys: [10], next_id: "mnode-l2" },
        { id: "mnode-l2", keys: [20], next_id: "mnode-l3" },
        { id: "mnode-l3", keys: [30, 40], next_id: null },
      ],
    };
  }
  return {
    multiNodes: [
      { id: "mnode-1", keys: [10, 20], child_ids: [], next_id: null, is_leaf: true, depth: 0, index_in_level: 0 },
    ],
    leafChain: [],
  };
}

function makeReadyTrieNodes(): TrieNodeSnapshot[] {
  return [
    { id: "tnode-1", label: "ROOT", parent_id: null, is_end: false, depth: 0 },
    { id: "tnode-2", label: "c", parent_id: "tnode-1", is_end: false, depth: 1 },
    { id: "tnode-3", label: "a", parent_id: "tnode-2", is_end: false, depth: 2 },
    { id: "tnode-4", label: "r", parent_id: "tnode-3", is_end: true, depth: 3 },
    { id: "tnode-5", label: "t", parent_id: "tnode-3", is_end: true, depth: 3 },
  ];
}

function makeReadyFrame(mode: AdvancedTreeImplMode, order: number): AdvancedTreeAnimationFrame {
  const multi = mode === "btree" || mode === "bplus" ? makeReadyMulti(mode) : { multiNodes: [], leafChain: [] };
  return {
    stepIndex: 0,
    implMode: mode,
    order,
    eventType: "READY",
    stepLabel: "Sample Ready",
    explanation: `Starter ${mode.toUpperCase()} state loaded. Run Insert, Search, Delete${
      mode === "bplus" ? ", or Range Scan" : mode === "trie" ? ", or Prefix Search" : ""
    } natively in the C11 engine.`,
    pointerSummary: `impl=${mode.toUpperCase()}${mode === "btree" || mode === "bplus" ? ` (Order ${order})` : ""}`,
    activeNodeId: null,
    highlightIds: [],
    roleById: {},
    treeNodes: mode === "avl" || mode === "splay" ? makeReadyBinaryNodes(mode) : [],
    beforeRotationNodes: null,
    rotationKind: null,
    multiNodes: multi.multiNodes,
    leafChain: multi.leafChain,
    scanValues: [],
    trieNodes: mode === "trie" ? makeReadyTrieNodes() : [],
    words: mode === "trie" ? ["car", "cat"] : [],
    found: null,
    prefixMatch: null,
    inorderValues: INITIAL_SEEDS[mode],
    activeLineId: "done",
    isNativeEngine: true,
  };
}

export function AdvTreeTryItStage({
  executedOps,
  onOperationExecuted,
}: AdvTreeTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [implMode, setImplMode] = React.useState<AdvancedTreeImplMode>("avl");
  const [order, setOrder] = React.useState<number>(3);
  const [seedValues, setSeedValues] = React.useState<number[]>(INITIAL_SEEDS.avl);
  const [serializedState, setSerializedState] = React.useState<string>("");
  const [trieWords, setTrieWords] = React.useState<string>("car,cat");

  const [numInput, setNumInput] = React.useState<string>("40");
  const [wordInput, setWordInput] = React.useState<string>("cart");

  const [lastOpCode, setLastOpCode] = React.useState<number>(AdvancedTreeOperationType.INSERT);
  const [frames, setFrames] = React.useState<AdvancedTreeAnimationFrame[]>([makeReadyFrame("avl", 3)]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const switchStructure = (nextMode: AdvancedTreeImplMode, nextOrder = order) => {
    setImplMode(nextMode);
    setOrder(nextOrder);
    setSeedValues(INITIAL_SEEDS[nextMode]);
    setSerializedState("");
    setTrieWords("car,cat");
    setIsPlaying(false);
    setErrorMsg(null);
    setStatusMessage(`Switched sandbox to ${nextMode.toUpperCase()}`);
    setLastOpCode(AdvancedTreeOperationType.INSERT);
    setFrames([makeReadyFrame(nextMode, nextOrder)]);
    setStepIdx(0);
    if (nextMode === "avl") setNumInput("5");
    if (nextMode === "btree") setNumInput("30");
    if (nextMode === "bplus") setNumInput("20");
    if (nextMode === "splay") setNumInput("20");
    if (nextMode === "trie") setWordInput("cart");
  };

  React.useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setStepIdx((s) => Math.min(s + 1, frames.length - 1)),
      prefersReducedMotion ? 160 : 650
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, frames.length, prefersReducedMotion]);

  const executeOp = async (op: number, opLabel: string) => {
    const parsedNum = Number.parseInt(numInput, 10);
    const val = Number.isNaN(parsedNum) ? 20 : parsedNum;

    setLoading(true);
    setErrorMsg(null);
    setLastOpCode(op);
    try {
      const trace = await runExecution({
        topic: "advanced-trees",
        impl_mode: implMode,
        order,
        operation: op,
        current_list: seedValues,
        initial_words: trieWords,
        serialized_state: serializedState,
        value: val,
        word: wordInput.trim(),
      });

      const built = buildAdvancedTreeTraceFrames(trace);
      setFrames(built);
      setStepIdx(0);
      setIsPlaying(built.length > 1);
      onOperationExecuted(`${implMode}:${opLabel}`);
      setStatusMessage(trace.validation.message);

      if (op === AdvancedTreeOperationType.CREATE) {
        setSeedValues([]);
        setSerializedState("");
        setTrieWords("");
      } else {
        if (typeof trace.final_state.serialized === "string") {
          setSerializedState(trace.final_state.serialized);
        }
        if (implMode === "trie" && Array.isArray(trace.final_state.words)) {
          setTrieWords(trace.final_state.words.join(","));
        }
      }

      if (!trace.validation.valid) {
        setErrorMsg(trace.validation.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run native C11 Advanced Tree op.");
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
              Stage 03: Interactive Advanced Trees Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Execute live C11 rotations, multi-way splits/merges, leaf scans, splays, and Trie prefix operations ({executedOps.length} ops executed).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {MODE_LABELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchStructure(m.id)}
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

            {(implMode === "btree" || implMode === "bplus") && (
              <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs font-mono">
                {[3, 4].map((ord) => (
                  <button
                    key={ord}
                    type="button"
                    onClick={() => switchStructure(implMode, ord)}
                    className={cn(
                      "rounded-md px-2 py-1 cursor-pointer transition-colors",
                      order === ord
                        ? "bg-[var(--primary-subtle)] text-[var(--primary)] font-bold"
                        : "text-[var(--text-muted)]"
                    )}
                  >
                    Order {ord}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
          {implMode === "trie" ? (
            <>
              <input
                id="adv-word-input"
                type="text"
                aria-label="Trie word or prefix input"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="Word or prefix (a-z)"
                className="w-40 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              />
              <Button
                type="button"
                size="sm"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.INSERT, "INSERT_WORD")}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Insert Word
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.SEARCH, "SEARCH_EXACT")}
                className="gap-1"
              >
                <Search className="h-3.5 w-3.5" /> Exact Search
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() =>
                  void executeOp(AdvancedTreeOperationType.PREFIX_SEARCH, "PREFIX_SEARCH")
                }
                className="gap-1"
              >
                Prefix Search
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.DELETE, "DELETE_WORD")}
                className="gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Word
              </Button>
            </>
          ) : (
            <>
              <input
                id="adv-num-input"
                type="number"
                aria-label="Numeric key value"
                value={numInput}
                onChange={(e) => setNumInput(e.target.value)}
                className="w-24 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              />
              <Button
                type="button"
                size="sm"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.INSERT, "INSERT")}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Insert
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.SEARCH, "SEARCH")}
                className="gap-1"
              >
                <Search className="h-3.5 w-3.5" /> Search
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void executeOp(AdvancedTreeOperationType.DELETE, "DELETE")}
                className="gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
              {implMode === "bplus" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loading}
                  onClick={() =>
                    void executeOp(AdvancedTreeOperationType.RANGE_SCAN, "RANGE_SCAN")
                  }
                  className="gap-1 border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)]"
                >
                  Range Scan (&gt;=)
                </Button>
              )}
            </>
          )}

          <div className="flex items-center gap-1.5 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => void executeOp(AdvancedTreeOperationType.CREATE, "CREATE_EMPTY")}
            >
              Clear Empty
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => switchStructure(implMode, order)}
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

      {/* Live Canvas + Shared Algorithm Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
        <div className="lg:col-span-7 w-full space-y-3">
          <AdvancedTreeVisualizer frame={currentFrame} />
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
            topic="advanced_trees"
            operation={`${implMode}_${lastOpCode}`}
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
