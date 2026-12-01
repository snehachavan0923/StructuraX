import * as React from "react";
import {
  AlertCircle,
  GitMerge,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import {
  PolyOperationType,
  runExecution,
  type ExecutionTrace,
  type PolyTermInput,
} from "../../../lib/api";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { PolyVisualizer } from "./PolyVisualizer";
import { AlgorithmPanel } from "../../studio/AlgorithmPanel";
import {
  buildPolyTraceFrames,
  formatPolyExpression,
  formatTermText,
  type PolyAnimationFrame,
} from "./polyTracePlayer";

export interface PolyTryItStageProps {
  executedOps: string[];
  onOperationExecuted: (opName: string) => void;
}

const DEFAULT_POLY1: PolyTermInput[] = [
  { coefficient: 5, exponent: 3 },
  { coefficient: 4, exponent: 2 },
  { coefficient: 2, exponent: 0 },
];

const DEFAULT_POLY2: PolyTermInput[] = [
  { coefficient: 3, exponent: 3 },
  { coefficient: 2, exponent: 1 },
  { coefficient: 1, exponent: 0 },
];

function makeInitialPolyFrame(
  poly1: PolyTermInput[],
  poly2: PolyTermInput[],
  note?: string,
): PolyAnimationFrame {
  const p1Nodes = poly1
    .filter((t) => t.coefficient !== 0)
    .map((t, idx) => ({
      id: `p1-${idx}`,
      coeff: t.coefficient,
      exp: t.exponent,
      address: `0x${(0x10 + idx * 16).toString(16).toUpperCase()}`,
      role: "normal" as const,
    }));
  const p2Nodes = poly2
    .filter((t) => t.coefficient !== 0)
    .map((t, idx) => ({
      id: `p2-${idx}`,
      coeff: t.coefficient,
      exp: t.exponent,
      address: `0x${(0x80 + idx * 16).toString(16).toUpperCase()}`,
      role: "normal" as const,
    }));

  return {
    stepIndex: 0,
    eventType: "INITIAL_STATE",
    stepLabel: "Ready for Native C Execution",
    explanation:
      note ??
      "Build or edit terms for P(x) and Q(x) below, then run Add, Subtract, Multiply, or Display on the native C11 engine.",
    comparisonFormula: null,
    pointerSummary: `P(x) size: ${p1Nodes.length}  •  Q(x) size: ${p2Nodes.length}`,
    operation: "ADD",
    poly1Nodes: p1Nodes,
    poly2Nodes: p2Nodes,
    resultNodes: [],
    p1Index: p1Nodes.length > 0 ? 0 : null,
    p2Index: p2Nodes.length > 0 ? 0 : null,
    resultExpression: "0",
    activeLineId: "init",
  };
}

export function PolyTryItStage({
  executedOps,
  onOperationExecuted,
}: PolyTryItStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [poly1Terms, setPoly1Terms] = React.useState<PolyTermInput[]>(DEFAULT_POLY1);
  const [poly2Terms, setPoly2Terms] = React.useState<PolyTermInput[]>(DEFAULT_POLY2);
  const [targetPoly, setTargetPoly] = React.useState<"P" | "Q">("P");
  const [coeffInput, setCoeffInput] = React.useState<string>("6");
  const [expInput, setExpInput] = React.useState<string>("1");

  const [validationMsg, setValidationMsg] = React.useState<string | null>(null);
  const [duplicateCandidate, setDuplicateCandidate] = React.useState<{
    poly: "P" | "Q";
    coeff: number;
    exp: number;
  } | null>(null);

  const [activeOperation, setActiveOperation] = React.useState<number>(PolyOperationType.ADD);
  const [frames, setFrames] = React.useState<PolyAnimationFrame[]>(() => [
    makeInitialPolyFrame(DEFAULT_POLY1, DEFAULT_POLY2),
  ]);
  const [stepIdx, setStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [lastTraceInfo, setLastTraceInfo] = React.useState<string>("Ready on C11 engine");

  const runOperation = React.useCallback(
    async (
      opType: number,
      opTag: string,
      p1List: PolyTermInput[] = poly1Terms,
      p2List: PolyTermInput[] = poly2Terms,
    ) => {
      setIsPlaying(false);
      setIsLoading(true);
      setErrorMsg(null);
      setActiveOperation(opType);

      try {
        const trace: ExecutionTrace = await runExecution({
          topic: "polynomial_applications",
          operation: opType,
          poly1_terms: p1List,
          poly2_terms: p2List,
        });
        const built = buildPolyTraceFrames(trace, {
          poly1Terms: p1List,
          poly2Terms: p2List,
        });
        setFrames(built);
        if (prefersReducedMotion) {
          setStepIdx(built.length - 1);
          setIsPlaying(false);
        } else {
          setStepIdx(built.length > 1 ? 1 : 0);
          setIsPlaying(built.length > 2);
        }
        setLastTraceInfo(
          `${trace.operation} • ${trace.events.length} C events • ${
            trace.validation.valid ? "Valid" : "Blocked"
          }`,
        );
        onOperationExecuted(opTag);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not connect to FastAPI C engine.";
        setErrorMsg(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [poly1Terms, poly2Terms, prefersReducedMotion, onOperationExecuted],
  );

  // Sync initial Display on mount
  React.useEffect(() => {
    void (async () => {
      try {
        const trace = await runExecution({
          topic: "polynomial_applications",
          operation: PolyOperationType.ADD,
          poly1_terms: DEFAULT_POLY1,
          poly2_terms: DEFAULT_POLY2,
        });
        const built = buildPolyTraceFrames(trace, {
          poly1Terms: DEFAULT_POLY1,
          poly2Terms: DEFAULT_POLY2,
        });
        setFrames(built);
        setStepIdx(built.length - 1);
        setLastTraceInfo(`ADD • ${trace.events.length} C events • Valid`);
      } catch {
        setFrames([makeInitialPolyFrame(DEFAULT_POLY1, DEFAULT_POLY2)]);
      }
    })();
  }, []);

  // Playback interval
  React.useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, prefersReducedMotion ? 1600 : 1100);
    return () => window.clearInterval(timer);
  }, [isPlaying, frames.length, prefersReducedMotion]);

  const insertSortedTerm = (list: PolyTermInput[], coeff: number, exp: number): PolyTermInput[] => {
    return [...list, { coefficient: coeff, exponent: exp }].sort(
      (a, b) => b.exponent - a.exponent,
    );
  };

  const handleAddTerm = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationMsg(null);
    setDuplicateCandidate(null);

    const trimmedC = coeffInput.trim();
    const trimmedE = expInput.trim();
    if (!/^-?\d+$/.test(trimmedC) || !/^-?\d+$/.test(trimmedE)) {
      setValidationMsg("Enter valid whole integers for both coefficient and exponent.");
      return;
    }

    const c = parseInt(trimmedC, 10);
    const exp = parseInt(trimmedE, 10);

    if (c === 0) {
      setValidationMsg(
        `Zero-coefficient rule: ${0}x^${exp} evaluates to 0, so the native C engine strips 0-coefficient terms to avoid wasting heap nodes.`,
      );
      return;
    }

    const activeList = targetPoly === "P" ? poly1Terms : poly2Terms;
    const exists = activeList.find((t) => t.exponent === exp);
    if (exists) {
      setDuplicateCandidate({ poly: targetPoly, coeff: c, exp });
      setValidationMsg(
        `Duplicate exponent x^${exp} already exists in ${targetPoly}(x) (coeff ${exists.coefficient}). Standard polynomial linked lists enforce unique exponents.`,
      );
      return;
    }

    const updated = insertSortedTerm(activeList, c, exp);
    if (targetPoly === "P") {
      setPoly1Terms(updated);
      setFrames([
        makeInitialPolyFrame(
          updated,
          poly2Terms,
          `Added ${formatTermText(c, exp, true)} to P(x) in descending exponent order.`,
        ),
      ]);
    } else {
      setPoly2Terms(updated);
      setFrames([
        makeInitialPolyFrame(
          poly1Terms,
          updated,
          `Added ${formatTermText(c, exp, true)} to Q(x) in descending exponent order.`,
        ),
      ]);
    }
    setStepIdx(0);
    onOperationExecuted(`add_term_${targetPoly}`);
  };

  const handleCombineDuplicate = () => {
    if (!duplicateCandidate) return;
    const { poly, coeff, exp } = duplicateCandidate;
    const activeList = poly === "P" ? poly1Terms : poly2Terms;
    const merged = activeList
      .map((t) =>
        t.exponent === exp ? { ...t, coefficient: t.coefficient + coeff } : t,
      )
      .filter((t) => t.coefficient !== 0)
      .sort((a, b) => b.exponent - a.exponent);

    if (poly === "P") {
      setPoly1Terms(merged);
      setFrames([
        makeInitialPolyFrame(
          merged,
          poly2Terms,
          `Combined like terms at x^${exp} in P(x)${merged.some((t) => t.exponent === exp) ? "." : " — summed to 0 so node was removed!"}`,
        ),
      ]);
    } else {
      setPoly2Terms(merged);
      setFrames([
        makeInitialPolyFrame(
          poly1Terms,
          merged,
          `Combined like terms at x^${exp} in Q(x)${merged.some((t) => t.exponent === exp) ? "." : " — summed to 0 so node was removed!"}`,
        ),
      ]);
    }
    setDuplicateCandidate(null);
    setValidationMsg(null);
    setStepIdx(0);
    onOperationExecuted("combine_like_terms");
  };

  const handleRemoveTerm = (poly: "P" | "Q", exp: number) => {
    setValidationMsg(null);
    setDuplicateCandidate(null);
    if (poly === "P") {
      const next = poly1Terms.filter((t) => t.exponent !== exp);
      setPoly1Terms(next);
      setFrames([makeInitialPolyFrame(next, poly2Terms, `Removed x^${exp} node from P(x).`)]);
    } else {
      const next = poly2Terms.filter((t) => t.exponent !== exp);
      setPoly2Terms(next);
      setFrames([makeInitialPolyFrame(poly1Terms, next, `Removed x^${exp} node from Q(x).`)]);
    }
    setStepIdx(0);
    onOperationExecuted(`remove_term_${poly}`);
  };

  const applyPreset = async (
    p1: PolyTermInput[],
    p2: PolyTermInput[],
    opType: number,
    tag: string,
  ) => {
    setValidationMsg(null);
    setDuplicateCandidate(null);
    setPoly1Terms(p1);
    setPoly2Terms(p2);
    await runOperation(opType, tag, p1, p2);
  };

  const safeIdx = Math.min(stepIdx, Math.max(0, frames.length - 1));
  const currentFrame = frames[safeIdx] ?? makeInitialPolyFrame(poly1Terms, poly2Terms);

  return (
    <div className="flex flex-col items-center w-full max-w-7xl space-y-4">
      {/* Network Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="w-full rounded-xl border border-[var(--error)]/50 bg-[var(--error-subtle)]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 text-[var(--error)]">
            <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => void runOperation(activeOperation, "retry")}>
            Retry
          </Button>
        </div>
      )}

      {/* Visualizer + Synchronized Algorithm Panel */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="w-full lg:col-span-7 space-y-3">
          <PolyVisualizer
            frame={currentFrame}
            engineLabel={`Native C11 Engine • ${lastTraceInfo}`}
          />

          {/* Step Scrubber */}
          {frames.length > 1 && (
            <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <Button
                  size="iconSm"
                  variant="ghost"
                  aria-label="Reset trace playback"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx(0);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="iconSm"
                  variant="ghost"
                  aria-label="Previous trace step"
                  disabled={safeIdx <= 0}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx((p) => Math.max(0, p - 1));
                  }}
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="iconSm"
                  variant="primary"
                  aria-label={isPlaying ? "Pause trace playback" : "Play trace playback"}
                  onClick={() => setIsPlaying((p) => !p)}
                  className="h-7 w-7 rounded-full"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 ml-0.5" />
                  )}
                </Button>
                <Button
                  size="iconSm"
                  variant="ghost"
                  aria-label="Next trace step"
                  disabled={safeIdx >= frames.length - 1}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx((p) => Math.min(frames.length - 1, p + 1));
                  }}
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </Button>
              </div>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                Trace Step {safeIdx + 1} / {frames.length}
              </span>
            </div>
          )}
        </div>

        <div className="w-full lg:col-span-5">
          <AlgorithmPanel
            topic="polynomial_applications"
            operation={activeOperation}
            activeLineId={currentFrame.activeLineId}
            stepNumber={safeIdx + 1}
            totalSteps={frames.length}
            stepExplanation={currentFrame.explanation}
            pointerSummary={currentFrame.pointerSummary}
          />
        </div>
      </div>

      {/* Interactive Polynomial Term Builder & Operations Controls */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Stage 03: Interactive Polynomial Lab (Live C11 Engine)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              P(x) = {formatPolyExpression(poly1Terms.map((t) => ({ coeff: t.coefficient, exp: t.exponent })))}  |  Q(x) = {formatPolyExpression(poly2Terms.map((t) => ({ coeff: t.coefficient, exp: t.exponent })))}
            </p>
          </div>
          <Badge variant="cyan">{executedOps.length} ops practiced</Badge>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--text-muted)] font-medium">Presets:</span>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() =>
              void applyPreset(DEFAULT_POLY1, DEFAULT_POLY2, PolyOperationType.ADD, "preset_classic")
            }
          >
            Classic P &amp; Q
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() =>
              void applyPreset(
                [
                  { coefficient: 4, exponent: 2 },
                  { coefficient: 3, exponent: 0 },
                ],
                [
                  { coefficient: -4, exponent: 2 },
                  { coefficient: 5, exponent: 1 },
                  { coefficient: 1, exponent: 0 },
                ],
                PolyOperationType.ADD,
                "preset_cancel",
              )
            }
          >
            Cancellation (±4x²)
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() =>
              void applyPreset(
                [
                  { coefficient: 5, exponent: 3 },
                  { coefficient: 0, exponent: 2 },
                  { coefficient: 2, exponent: 0 },
                ],
                DEFAULT_POLY2,
                PolyOperationType.DISPLAY,
                "preset_zero_term",
              )
            }
          >
            Zero-Coeff (0x²)
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() =>
              void applyPreset(
                [{ coefficient: 7, exponent: 2 }],
                [{ coefficient: 3, exponent: 2 }],
                PolyOperationType.ADD,
                "preset_single",
              )
            }
          >
            Single Term [7x²]
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() =>
              void applyPreset([], DEFAULT_POLY2, PolyOperationType.ADD, "preset_empty_p")
            }
          >
            Empty P(x)
          </Button>
        </div>

        {/* Term Builders for P(x) and Q(x) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-[var(--accent-cyan)]">P(x) Terms</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-[11px] text-[var(--error)]"
                onClick={() => {
                  setPoly1Terms([]);
                  setFrames([makeInitialPolyFrame([], poly2Terms, "Cleared P(x) to empty list (0).")]);
                  setStepIdx(0);
                }}
              >
                <Trash2 className="h-3 w-3 mr-1" /> Clear P(x)
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {poly1Terms.length === 0 ? (
                <span className="text-[var(--text-muted)] font-mono">Empty (0)</span>
              ) : (
                poly1Terms.map((t) => (
                  <span
                    key={`p-${t.exponent}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)] px-2 py-1 font-mono"
                  >
                    <span>
                      {t.coefficient}x^{t.exponent}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove P term x^${t.exponent}`}
                      onClick={() => handleRemoveTerm("P", t.exponent)}
                      className="text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-[var(--secondary)]">Q(x) Terms</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-[11px] text-[var(--error)]"
                onClick={() => {
                  setPoly2Terms([]);
                  setFrames([makeInitialPolyFrame(poly1Terms, [], "Cleared Q(x) to empty list (0).")]);
                  setStepIdx(0);
                }}
              >
                <Trash2 className="h-3 w-3 mr-1" /> Clear Q(x)
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {poly2Terms.length === 0 ? (
                <span className="text-[var(--text-muted)] font-mono">Empty (0)</span>
              ) : (
                poly2Terms.map((t) => (
                  <span
                    key={`q-${t.exponent}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)] px-2 py-1 font-mono"
                  >
                    <span>
                      {t.coefficient}x^{t.exponent}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove Q term x^${t.exponent}`}
                      onClick={() => handleRemoveTerm("Q", t.exponent)}
                      className="text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Add Term Form */}
        <form
          onSubmit={handleAddTerm}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3"
        >
          <div>
            <label htmlFor="poly-target-select" className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">
              Target
            </label>
            <select
              id="poly-target-select"
              value={targetPoly}
              onChange={(e) => setTargetPoly(e.target.value as "P" | "Q")}
              className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
            >
              <option value="P">P(x)</option>
              <option value="Q">Q(x)</option>
            </select>
          </div>

          <div>
            <label htmlFor="poly-coeff-input" className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">
              Coefficient
            </label>
            <input
              id="poly-coeff-input"
              type="number"
              value={coeffInput}
              onChange={(e) => setCoeffInput(e.target.value)}
              className="h-8 w-24 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="poly-exp-input" className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">
              Exponent
            </label>
            <input
              id="poly-exp-input"
              type="number"
              value={expInput}
              onChange={(e) => setExpInput(e.target.value)}
              className="h-8 w-24 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
            />
          </div>

          <Button type="submit" size="sm" variant="secondary">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Term
          </Button>
        </form>

        {/* Validation / Duplicate Feedback */}
        {validationMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--warning)]/50 bg-[var(--warning-subtle)]/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-primary)]"
          >
            <span>{validationMsg}</span>
            {duplicateCandidate && (
              <Button size="sm" variant="primary" onClick={handleCombineDuplicate}>
                Combine Like Terms (x^{duplicateCandidate.exp})
              </Button>
            )}
          </div>
        )}

        {/* Operation Execution Buttons */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            variant="primary"
            disabled={isLoading}
            onClick={() => void runOperation(PolyOperationType.ADD, "add")}
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add: P(x) + Q(x)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={isLoading}
            onClick={() => void runOperation(PolyOperationType.SUBTRACT, "subtract")}
          >
            <Minus className="h-3.5 w-3.5 mr-1" /> Subtract: P(x) - Q(x)
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() => void runOperation(PolyOperationType.MULTIPLY, "multiply")}
          >
            <GitMerge className="h-3.5 w-3.5 mr-1" /> Multiply: P(x) × Q(x)
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isLoading}
            onClick={() => void runOperation(PolyOperationType.DISPLAY, "display")}
          >
            Display P(x)
          </Button>
        </div>
      </div>
    </div>
  );
}
