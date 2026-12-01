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
import { TreeOperationType, runExecution } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { cn } from "../../../lib/utils";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { TreeVisualizer } from "./TreeVisualizer";
import { buildTreeTraceFrames, type TreeAnimationFrame } from "./treeTracePlayer";

export interface TreeTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const DEFAULT_SEED = [50, 30, 70, 20, 40, 60, 80];

export function TreeTryItStage({ executedOps, onOperationExecuted }: TreeTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [preorderState, setPreorderState] = React.useState<number[]>(DEFAULT_SEED);
  const [inputValue, setInputValue] = React.useState<string>("45");
  const [traversalType, setTraversalType] = React.useState<number>(TreeOperationType.INORDER);

  const [lastOp, setLastOp] = React.useState<number>(TreeOperationType.INORDER);
  const [frames, setFrames] = React.useState<TreeAnimationFrame[]>([]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const syncSeedTrace = React.useCallback(async (seed: number[], op: number, val: number, autoPlay: boolean) => {
    setLoading(true);
    setErrorMsg(null);
    setLastOp(op);
    try {
      const trace = await runExecution({
        topic: "trees",
        operation: op,
        current_list: seed,
        value: val,
      });
      const built = buildTreeTraceFrames(trace);
      setFrames(built);
      setStepIdx(autoPlay ? 0 : Math.max(0, built.length - 1));
      setIsPlaying(autoPlay && built.length > 1);
      setStatusMessage(trace.validation.message);

      if (trace.validation.valid) {
        setPreorderState(trace.final_state.preorder ?? trace.final_state.nodes ?? seed);
      } else {
        setErrorMsg(trace.validation.message);
      }
      return trace.validation.valid;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run native C11 BST operation.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void syncSeedTrace(DEFAULT_SEED, TreeOperationType.INORDER, 0, false);
  }, [syncSeedTrace]);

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

  const handleRunOp = async (op: number, opLabel: string) => {
    const parsed = Number.parseInt(inputValue, 10);
    const val = Number.isNaN(parsed) ? 45 : parsed;
    await syncSeedTrace(preorderState, op, val, true);
    onOperationExecuted(opLabel);
  };

  const currentFrame = frames[Math.min(stepIdx, Math.max(0, frames.length - 1))] ?? null;

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      {/* Control Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Stage 03: Interactive BST Sandbox
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Insert, search, delete (leaf, 1-child, 2-children), and run all 4 traversals directly on the native C11 BST engine ({executedOps.length} ops run).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => {
                setPreorderState(DEFAULT_SEED);
                void syncSeedTrace(DEFAULT_SEED, TreeOperationType.INORDER, 0, false);
              }}
              className="gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Balanced BST
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => {
                setPreorderState([]);
                void syncSeedTrace([], TreeOperationType.CREATE, 0, false);
                onOperationExecuted("CREATE_EMPTY");
              }}
            >
              Clear Empty
            </Button>
          </div>
        </div>

        {/* Inputs + Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="tree-val-input" className="text-xs font-mono text-[var(--text-muted)]">
              Key Value:
            </label>
            <input
              id="tree-val-input"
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
            onClick={() => void handleRunOp(TreeOperationType.INSERT, "INSERT")}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> Insert Node
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void handleRunOp(TreeOperationType.SEARCH, "SEARCH")}
            className="gap-1"
          >
            <Search className="h-3.5 w-3.5" /> Search Key
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void handleRunOp(TreeOperationType.DELETE, "DELETE")}
            className="gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete Node
          </Button>

          {/* Traversal Selector */}
          <div className="flex items-center gap-1.5 ml-auto">
            <label htmlFor="tree-traversal-select" className="text-xs font-mono text-[var(--text-muted)]">
              Traversal:
            </label>
            <select
              id="tree-traversal-select"
              value={traversalType}
              onChange={(e) => setTraversalType(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            >
              <option value={TreeOperationType.PREORDER}>Preorder (Root-L-R)</option>
              <option value={TreeOperationType.INORDER}>Inorder (L-Root-R)</option>
              <option value={TreeOperationType.POSTORDER}>Postorder (L-R-Root)</option>
              <option value={TreeOperationType.LEVELORDER}>Level-Order (BFS)</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={loading}
              onClick={() => void handleRunOp(traversalType, `TRAVERSE_${traversalType}`)}
            >
              Run Traversal
            </Button>
          </div>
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

      {/* Main Split View: TreeVisualizer + Shared AlgorithmPanel */}
      {currentFrame && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
          <div className="lg:col-span-7 w-full space-y-3">
            <TreeVisualizer frame={currentFrame} />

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
              topic="trees"
              operation={lastOp}
              activeLineId={currentFrame.activeLineId}
              stepNumber={stepIdx + 1}
              totalSteps={frames.length}
              stepExplanation={currentFrame.explanation}
              pointerSummary={currentFrame.pointerSummary}
            />
          </div>
        </div>
      )}
    </div>
  );
}
