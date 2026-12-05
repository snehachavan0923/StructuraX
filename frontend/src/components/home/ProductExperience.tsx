import * as React from "react";
import { RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { cn } from "../../lib/utils";
import { AlgorithmPanel } from "../studio/AlgorithmPanel";

interface PreviewStep {
  lineId: string;
  explanation: string;
  pointerSummary: string;
  nodes: { id: string; val: string; highlight?: boolean }[];
  headAt: string;
  newNodeLinked: boolean;
}

const PREVIEW_OPERATIONS: Record<
  "INSERT_FRONT" | "INSERT_BACK",
  { label: string; steps: PreviewStep[] }
> = {
  INSERT_FRONT: {
    label: "Insert at Beginning (5)",
    steps: [
      {
        lineId: "alloc",
        explanation: "Allocate memory for the incoming node on the heap.",
        pointerSummary: "head = 10 • newNode = [uninitialized]",
        nodes: [
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
        ],
        headAt: "10",
        newNodeLinked: false,
      },
      {
        lineId: "set_data",
        explanation: "Store payload 5 inside the newly allocated node.",
        pointerSummary: "head = 10 • newNode = [5 | ?]",
        nodes: [
          { id: "new", val: "5", highlight: true },
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
        ],
        headAt: "10",
        newNodeLinked: false,
      },
      {
        lineId: "set_next",
        explanation: "Point newNode->next to current head (10) so the list is never dropped.",
        pointerSummary: "head = 10 • newNode->next = 10",
        nodes: [
          { id: "new", val: "5", highlight: true },
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
        ],
        headAt: "10",
        newNodeLinked: true,
      },
      {
        lineId: "update_head",
        explanation: "Move head pointer to newNode (5), completing front insertion in O(1).",
        pointerSummary: "head = 5 • 5 → 10 → 20 → 30 → NULL",
        nodes: [
          { id: "new", val: "5", highlight: true },
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
        ],
        headAt: "5",
        newNodeLinked: true,
      },
    ],
  },
  INSERT_BACK: {
    label: "Insert at End (40)",
    steps: [
      {
        lineId: "alloc",
        explanation: "Allocate heap memory for the new tail node.",
        pointerSummary: "head = 10 • newNode = [uninitialized]",
        nodes: [
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
        ],
        headAt: "10",
        newNodeLinked: false,
      },
      {
        lineId: "set_data",
        explanation: "Initialize value 40 and terminate newNode->next with NULL.",
        pointerSummary: "newNode = [40 | NULL]",
        nodes: [
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
          { id: "new", val: "40", highlight: true },
        ],
        headAt: "10",
        newNodeLinked: false,
      },
      {
        lineId: "find_tail",
        explanation: "Advance curr pointer from head until curr->next == NULL (at 30).",
        pointerSummary: "curr = 30 • curr->next == NULL",
        nodes: [
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30", highlight: true },
          { id: "new", val: "40" },
        ],
        headAt: "10",
        newNodeLinked: false,
      },
      {
        lineId: "link_tail",
        explanation: "Wire 30->next to 40, extending the list cleanly.",
        pointerSummary: "head = 10 • 10 → 20 → 30 → 40 → NULL",
        nodes: [
          { id: "n1", val: "10" },
          { id: "n2", val: "20" },
          { id: "n3", val: "30" },
          { id: "new", val: "40", highlight: true },
        ],
        headAt: "10",
        newNodeLinked: true,
      },
    ],
  },
};

const STUDIO_STAGE_PILLS = [
  "01 Concept",
  "02 Watch Animation",
  "03 Try It Yourself",
  "04 Predict Step",
  "05 Debugging",
];

export function ProductExperience() {
  const [operation, setOperation] = React.useState<"INSERT_FRONT" | "INSERT_BACK">("INSERT_FRONT");
  const [stepIdx, setStepIdx] = React.useState(2);

  const opData = PREVIEW_OPERATIONS[operation];
  const currentStep = opData.steps[Math.min(stepIdx, opData.steps.length - 1)]!;

  const handleOpChange = (nextOp: "INSERT_FRONT" | "INSERT_BACK") => {
    setOperation(nextOp);
    setStepIdx(1);
  };

  return (
    <section className="sx-band-surface py-16 sm:py-20 border-b border-[var(--border-subtle)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Inside the Learning Workspace
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Synchronized Canvas + Live Algorithm Panel
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Step through a real preview using StructuraX&apos;s actual Algorithm Panel—see how visual
            node transitions stay locked to every highlighted line and pointer summary.
          </p>
        </div>

        {/* Studio Window Frame */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] shadow-lg overflow-hidden">
          {/* Mock Studio Stage Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--surface-subtle)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STUDIO_STAGE_PILLS.map((stage, idx) => (
                <span
                  key={stage}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-medium",
                    idx === 1
                      ? "bg-[var(--primary)] text-[var(--primary-contrast)] font-semibold shadow-xs"
                      : "bg-[var(--surface-panel)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
                  )}
                >
                  {stage}
                </span>
              ))}
            </div>

            {/* Operation selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(["INSERT_FRONT", "INSERT_BACK"] as const).map((opKey) => (
                <button
                  key={opKey}
                  type="button"
                  onClick={() => handleOpChange(opKey)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-mono font-medium transition-colors cursor-pointer",
                    operation === opKey
                      ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border border-[var(--accent-cyan)]/40"
                      : "bg-[var(--surface-panel)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {PREVIEW_OPERATIONS[opKey].label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop split: Canvas Left, Real AlgorithmPanel Right */}
          <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--background)] p-4 sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  Singly Linked List Canvas Preview
                </span>
                <span className="rounded-md bg-[var(--surface-panel)] border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--accent-cyan)]">
                  head → {currentStep.headAt}
                </span>
              </div>

              {/* Node Chain Preview */}
              <div className="flex flex-wrap items-center justify-center gap-2 py-6">
                {currentStep.nodes.map((node, idx) => {
                  const isUnlinkedNew =
                    !currentStep.newNodeLinked &&
                    node.id === "new" &&
                    ((operation === "INSERT_FRONT" && idx === 0) ||
                      (operation === "INSERT_BACK" && idx === currentStep.nodes.length - 1));

                  return (
                    <React.Fragment key={node.id}>
                      <div
                        className={cn(
                          "flex items-center overflow-hidden rounded-xl border px-3 py-2 font-mono text-sm font-bold transition-all duration-200",
                          node.highlight
                            ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] shadow-sm scale-105"
                            : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                        )}
                      >
                        <span>{node.val}</span>
                        <span className="ml-2 border-l border-[var(--border-subtle)] pl-2 text-[10px] text-[var(--text-muted)]">
                          next
                        </span>
                      </div>
                      {idx < currentStep.nodes.length - 1 && (
                        <span
                          className={cn(
                            "font-mono text-xs font-bold",
                            isUnlinkedNew ? "text-[var(--warning)]" : "text-[var(--accent-cyan)]",
                          )}
                          aria-hidden="true"
                        >
                          {isUnlinkedNew ? "⋯" : "→"}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
                <span className="font-mono text-xs text-[var(--text-muted)]" aria-hidden="true">
                  → NULL
                </span>
              </div>

              {/* Playback Timeline Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous step"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--surface-elevated)] cursor-pointer"
                  >
                    <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next step"
                    disabled={stepIdx >= opData.steps.length - 1}
                    onClick={() => setStepIdx((s) => Math.min(opData.steps.length - 1, s + 1))}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--surface-elevated)] cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Reset preview"
                    onClick={() => setStepIdx(0)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                </div>

                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Preview Step {stepIdx + 1} of {opData.steps.length}
                </span>
              </div>
            </div>

            {/* Real Shared AlgorithmPanel Component */}
            <div className="lg:col-span-5">
              <AlgorithmPanel
                topic="singly_linked_list"
                operation={operation}
                activeLineId={currentStep.lineId}
                stepNumber={stepIdx + 1}
                totalSteps={opData.steps.length}
                stepExplanation={currentStep.explanation}
                pointerSummary={currentStep.pointerSummary}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
