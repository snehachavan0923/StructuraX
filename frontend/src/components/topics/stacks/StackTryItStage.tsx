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
  Sparkles,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { StackOperationType, runExecution, type ExecutionTrace } from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { StackVisualizer } from "./StackVisualizer";
import { StackApplicationVisualizer } from "./StackApplicationVisualizer";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import { buildStackTraceFrames, type StackCoreFrame } from "./stackTracePlayer";
import {
  simulateInfixToPostfix,
  simulateInfixToPrefix,
  simulateParenthesisBalance,
  simulatePostfixEval,
  simulatePrefixEval,
  simulateTowerOfHanoi,
  type StackAppFrame,
  type StackAppKind,
} from "./stackAppsSimulation";

export interface StackTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

function makeSnapshot(
  items: number[],
  implMode: "array" | "linked_list",
  capacity: number,
  note?: string,
): StackCoreFrame {
  return {
    kind: "core_stack",
    stepIndex: 0,
    eventType: "INITIAL_STATE",
    stepLabel: "Ready",
    explanation:
      note ??
      `Stack ready (${implMode === "array" ? `Array, cap ${capacity}` : "Dynamic Linked List"}). Choose an operation below to run on the native C11 engine.`,
    pointerSummary:
      implMode === "array"
        ? `top = ${items.length - 1} / max ${capacity - 1} • size = ${items.length}`
        : `top → ${items.length > 0 ? items[items.length - 1] : "NULL"} • size = ${items.length}`,
    implMode,
    capacity,
    topIndex: items.length - 1,
    items: items.map((val, idx) => ({
      id: implMode === "array" ? `slot-${idx}` : `node-${idx}`,
      value: val,
      address: `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`,
      role: idx === items.length - 1 ? "top" : "normal",
    })),
    beforeItems: items,
    afterItems: items,
    activeLineId: "init",
    isNativeEngine: true,
  };
}

export function StackTryItStage({
  executedOps,
  onOperationExecuted,
}: StackTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [sandboxMode, setSandboxMode] = React.useState<"core" | "apps">("core");

  // Core Stack Lab State (Native C11)
  const [implMode, setImplMode] = React.useState<"array" | "linked_list">("array");
  const [capacity, setCapacity] = React.useState<number>(5);
  const [currentStack, setCurrentStack] = React.useState<number[]>([10, 20]);
  const [valInput, setValInput] = React.useState<string>("30");
  const [coreOp, setCoreOp] = React.useState<number>(StackOperationType.PUSH);
  const [coreFrames, setCoreFrames] = React.useState<StackCoreFrame[]>(() => [
    makeSnapshot([10, 20], "array", 5),
  ]);
  const [coreStep, setCoreStep] = React.useState<number>(0);
  const [isCorePlaying, setIsCorePlaying] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [lastTraceInfo, setLastTraceInfo] = React.useState<string>("Synced via C11 engine");

  // Application Simulator State (Deterministic Client Simulation)
  const [appKind, setAppKind] = React.useState<StackAppKind>("infix_postfix");
  const [exprInput, setExprInput] = React.useState<string>("A + B * C - D");
  const [hanoiDisks, setHanoiDisks] = React.useState<number>(3);
  const [appFrames, setAppFrames] = React.useState<StackAppFrame[]>(() =>
    simulateInfixToPostfix("A + B * C - D"),
  );
  const [appStep, setAppStep] = React.useState<number>(0);
  const [isAppPlaying, setIsAppPlaying] = React.useState<boolean>(false);

  const executeCoreOp = async (
    opType: number,
    opTag: string,
    overrideStack?: number[],
    overrideImpl?: "array" | "linked_list",
    overrideCap?: number,
  ) => {
    setIsCorePlaying(false);
    setIsLoading(true);
    setErrorMsg(null);
    setCoreOp(opType);

    const activeStack = overrideStack ?? currentStack;
    const activeImpl = overrideImpl ?? implMode;
    const activeCap = overrideCap ?? capacity;
    const parsedVal = parseInt(valInput, 10) || 0;

    try {
      const trace: ExecutionTrace = await runExecution({
        topic: "stacks",
        impl_mode: activeImpl,
        capacity: activeCap,
        operation: opType,
        current_list: activeStack,
        value: parsedVal,
      });

      const built = buildStackTraceFrames(trace);
      setCoreFrames(built);
      if (trace.validation.valid && Array.isArray(trace.final_state?.nodes)) {
        setCurrentStack(trace.final_state.nodes);
      }

      if (prefersReducedMotion) {
        setCoreStep(built.length - 1);
      } else {
        setCoreStep(built.length > 1 ? 1 : 0);
        setIsCorePlaying(built.length > 2);
      }
      setLastTraceInfo(
        `${trace.operation} (${activeImpl}) • ${trace.events.length} C events • ${
          trace.validation.valid ? "Valid" : "Blocked"
        }`,
      );
      onOperationExecuted(opTag);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not connect to FastAPI C engine.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Sync display on mount
  React.useEffect(() => {
    void (async () => {
      try {
        const trace = await runExecution({
          topic: "stacks",
          impl_mode: "array",
          capacity: 5,
          operation: StackOperationType.DISPLAY,
          current_list: [10, 20],
        });
        const built = buildStackTraceFrames(trace);
        setCoreFrames(built);
        setCoreStep(built.length - 1);
      } catch {
        setCoreFrames([makeSnapshot([10, 20], "array", 5)]);
      }
    })();
  }, []);

  // Playback loops
  React.useEffect(() => {
    if (!isCorePlaying || coreFrames.length <= 1) return;
    const timer = window.setInterval(() => {
      setCoreStep((p) => {
        if (p >= coreFrames.length - 1) {
          setIsCorePlaying(false);
          return p;
        }
        return p + 1;
      });
    }, prefersReducedMotion ? 1500 : 1000);
    return () => window.clearInterval(timer);
  }, [isCorePlaying, coreFrames.length, prefersReducedMotion]);

  React.useEffect(() => {
    if (!isAppPlaying || appFrames.length <= 1) return;
    const timer = window.setInterval(() => {
      setAppStep((p) => {
        if (p >= appFrames.length - 1) {
          setIsAppPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, prefersReducedMotion ? 1400 : 950);
    return () => window.clearInterval(timer);
  }, [isAppPlaying, appFrames.length, prefersReducedMotion]);

  const handleSwitchImpl = (nextImpl: "array" | "linked_list") => {
    setImplMode(nextImpl);
    setIsCorePlaying(false);
    const trimmed =
      nextImpl === "array" && currentStack.length > capacity
        ? currentStack.slice(0, capacity)
        : currentStack;
    setCurrentStack(trimmed);
    setCoreFrames([
      makeSnapshot(
        trimmed,
        nextImpl,
        capacity,
        `Switched to ${nextImpl === "array" ? `Array Stack (cap ${capacity})` : "Dynamic Linked-List Stack"}.`,
      ),
    ]);
    setCoreStep(0);
    onOperationExecuted(`switch_${nextImpl}`);
  };

  const handleCapacityChange = (nextCap: number) => {
    setCapacity(nextCap);
    setIsCorePlaying(false);
    const trimmed = currentStack.length > nextCap ? currentStack.slice(0, nextCap) : currentStack;
    setCurrentStack(trimmed);
    setCoreFrames([
      makeSnapshot(
        trimmed,
        "array",
        nextCap,
        `Updated Array capacity to ${nextCap} slots.`,
      ),
    ]);
    setCoreStep(0);
  };

  const runAppSim = (kind: StackAppKind, customExpr?: string, customDisks?: number) => {
    setIsAppPlaying(false);
    setAppKind(kind);
    const expr = customExpr ?? exprInput;
    let built: StackAppFrame[];
    switch (kind) {
      case "infix_postfix":
        built = simulateInfixToPostfix(expr);
        break;
      case "infix_prefix":
        built = simulateInfixToPrefix(expr);
        break;
      case "eval_postfix":
        built = simulatePostfixEval(expr);
        break;
      case "eval_prefix":
        built = simulatePrefixEval(expr);
        break;
      case "parentheses":
        built = simulateParenthesisBalance(expr);
        break;
      case "tower_of_hanoi":
        built = simulateTowerOfHanoi(customDisks ?? hanoiDisks);
        break;
    }
    setAppFrames(built);
    setAppStep(built.length > 1 ? 1 : 0);
    setIsAppPlaying(built.length > 2);
    onOperationExecuted(`app_${kind}`);
  };

  const handleSelectAppKind = (kind: StackAppKind) => {
    let defaultExpr = exprInput;
    if (kind === "infix_postfix") defaultExpr = "A + B * C - D";
    else if (kind === "infix_prefix") defaultExpr = "(A + B) * (C - D)";
    else if (kind === "eval_postfix") defaultExpr = "5 3 2 * + 4 -";
    else if (kind === "eval_prefix") defaultExpr = "- + 5 * 3 2 4";
    else if (kind === "parentheses") defaultExpr = "{[a+b]*(c-d)}";
    setExprInput(defaultExpr);
    runAppSim(kind, defaultExpr, hanoiDisks);
  };

  const safeCoreIdx = Math.min(coreStep, Math.max(0, coreFrames.length - 1));
  const activeCoreFrame = coreFrames[safeCoreIdx] ?? makeSnapshot(currentStack, implMode, capacity);

  const safeAppIdx = Math.min(appStep, Math.max(0, appFrames.length - 1));
  const activeAppFrame = appFrames[safeAppIdx];

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      {/* Mode Switcher: Core Native C Stack vs Applications */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2.5">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={sandboxMode === "core" ? "primary" : "outline"}
            onClick={() => setSandboxMode("core")}
          >
            Core Stack Lab (Native C11)
          </Button>
          <Button
            size="sm"
            variant={sandboxMode === "apps" ? "secondary" : "outline"}
            onClick={() => setSandboxMode("apps")}
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Applications Lab (Expressions &amp; Hanoi)
          </Button>
        </div>
        <Badge variant="cyan">{executedOps.length} ops practiced</Badge>
      </div>

      {sandboxMode === "core" ? (
        <>
          {errorMsg && (
            <div
              role="alert"
              className="w-full rounded-xl border border-[var(--error)]/50 bg-[var(--error-subtle)]/25 px-4 py-3 flex items-center justify-between text-xs text-[var(--error)]"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {errorMsg}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void executeCoreOp(StackOperationType.DISPLAY, "retry")}
              >
                Retry
              </Button>
            </div>
          )}

          {/* Visualizer + AlgorithmPanel */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="w-full lg:col-span-7 space-y-3">
              <StackVisualizer
                frame={activeCoreFrame}
                engineLabel={`Native C11 Engine • ${lastTraceInfo}`}
              />

              {coreFrames.length > 1 && (
                <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Reset core trace"
                      onClick={() => {
                        setIsCorePlaying(false);
                        setCoreStep(0);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Previous core step"
                      disabled={safeCoreIdx <= 0}
                      onClick={() => {
                        setIsCorePlaying(false);
                        setCoreStep((p) => Math.max(0, p - 1));
                      }}
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="iconSm"
                      variant="primary"
                      aria-label={isCorePlaying ? "Pause core trace" : "Play core trace"}
                      onClick={() => setIsCorePlaying((p) => !p)}
                      className="h-7 w-7 rounded-full"
                    >
                      {isCorePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Next core step"
                      disabled={safeCoreIdx >= coreFrames.length - 1}
                      onClick={() => {
                        setIsCorePlaying(false);
                        setCoreStep((p) => Math.min(coreFrames.length - 1, p + 1));
                      }}
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    Trace Step {safeCoreIdx + 1} / {coreFrames.length}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full lg:col-span-5">
              <AlgorithmPanel
                topic="stacks"
                operation={coreOp}
                presetId={implMode}
                activeLineId={activeCoreFrame.activeLineId}
                stepNumber={safeCoreIdx + 1}
                totalSteps={coreFrames.length}
                stepExplanation={activeCoreFrame.explanation}
                pointerSummary={activeCoreFrame.pointerSummary}
              />
            </div>
          </div>

          {/* Core Controls Panel */}
          <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">Implementation:</span>
                <Button
                  size="sm"
                  variant={implMode === "array" ? "primary" : "outline"}
                  onClick={() => handleSwitchImpl("array")}
                >
                  Array Stack
                </Button>
                <Button
                  size="sm"
                  variant={implMode === "linked_list" ? "secondary" : "outline"}
                  onClick={() => handleSwitchImpl("linked_list")}
                >
                  Linked-List Stack
                </Button>
              </div>

              {implMode === "array" && (
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="stack-cap-select" className="text-[var(--text-muted)] font-mono">
                    Capacity (MAX):
                  </label>
                  <select
                    id="stack-cap-select"
                    value={capacity}
                    onChange={(e) => handleCapacityChange(Number(e.target.value))}
                    className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 font-mono text-xs text-[var(--text-primary)]"
                  >
                    {[3, 4, 5, 6, 8].map((c) => (
                      <option key={c} value={c}>
                        {c} slots
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="stack-val-input" className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">
                  Element Value
                </label>
                <input
                  id="stack-val-input"
                  type="number"
                  value={valInput}
                  onChange={(e) => setValInput(e.target.value)}
                  className="h-9 w-28 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs font-mono text-[var(--text-primary)]"
                />
              </div>

              <Button
                size="sm"
                variant="primary"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.PUSH, `push_${implMode}`)}
              >
                <ArrowDownToLine className="h-3.5 w-3.5 mr-1.5" /> Push
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.POP, `pop_${implMode}`)}
              >
                <ArrowUpFromLine className="h-3.5 w-3.5 mr-1.5" /> Pop
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.PEEK, `peek_${implMode}`)}
              >
                <Eye className="h-3.5 w-3.5 mr-1.5" /> Peek
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.IS_EMPTY, "is_empty")}
              >
                isEmpty
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.IS_FULL, "is_full")}
              >
                isFull
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.DISPLAY, "display")}
              >
                Display
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={isLoading}
                onClick={() => void executeCoreOp(StackOperationType.CREATE, "reset_empty", [])}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset Empty
              </Button>
            </div>
          </div>
        </>
      ) : (
        /* Applications Sandbox (Deterministic Client Simulation) */
        <>
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="w-full lg:col-span-7 space-y-3">
              <StackApplicationVisualizer frame={activeAppFrame} />

              {appFrames.length > 1 && (
                <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Reset application trace"
                      onClick={() => {
                        setIsAppPlaying(false);
                        setAppStep(0);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Previous application step"
                      disabled={safeAppIdx <= 0}
                      onClick={() => {
                        setIsAppPlaying(false);
                        setAppStep((p) => Math.max(0, p - 1));
                      }}
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="iconSm"
                      variant="primary"
                      aria-label={isAppPlaying ? "Pause application trace" : "Play application trace"}
                      onClick={() => setIsAppPlaying((p) => !p)}
                      className="h-7 w-7 rounded-full"
                    >
                      {isAppPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label="Next application step"
                      disabled={safeAppIdx >= appFrames.length - 1}
                      onClick={() => {
                        setIsAppPlaying(false);
                        setAppStep((p) => Math.min(appFrames.length - 1, p + 1));
                      }}
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    Simulation Step {safeAppIdx + 1} / {appFrames.length}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full lg:col-span-5">
              <AlgorithmPanel
                topic="stacks"
                operation={appKind}
                activeLineId={activeAppFrame.activeLineId}
                stepNumber={safeAppIdx + 1}
                totalSteps={appFrames.length}
                stepExplanation={activeAppFrame.explanation}
                pointerSummary={activeAppFrame.pointerSummary}
              />
            </div>
          </div>

          {/* Application Selector & Input Bar */}
          <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "infix_postfix", label: "Infix → Postfix" },
                  { id: "infix_prefix", label: "Infix → Prefix" },
                  { id: "eval_postfix", label: "Postfix Eval" },
                  { id: "eval_prefix", label: "Prefix Eval" },
                  { id: "parentheses", label: "Bracket Balance" },
                  { id: "tower_of_hanoi", label: "Tower of Hanoi" },
                ] as const
              ).map((item) => (
                <Button
                  key={item.id}
                  size="sm"
                  variant={appKind === item.id ? "primary" : "outline"}
                  onClick={() => handleSelectAppKind(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {appKind === "tower_of_hanoi" ? (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-[var(--text-muted)] font-mono">Number of Disks:</span>
                {[2, 3, 4].map((d) => (
                  <Button
                    key={d}
                    size="sm"
                    variant={hanoiDisks === d ? "secondary" : "outline"}
                    onClick={() => {
                      setHanoiDisks(d);
                      runAppSim("tower_of_hanoi", undefined, d);
                    }}
                  >
                    {d} Disks ({Math.pow(2, d) - 1} moves)
                  </Button>
                ))}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAppSim(appKind);
                }}
                className="flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[220px]">
                  <label
                    htmlFor="stack-app-expr-input"
                    className="block text-[11px] font-mono text-[var(--text-muted)] mb-1"
                  >
                    Expression / Brackets Input
                  </label>
                  <input
                    id="stack-app-expr-input"
                    type="text"
                    value={exprInput}
                    onChange={(e) => setExprInput(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <Button type="submit" size="sm" variant="primary">
                  Run Simulation
                </Button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
}
