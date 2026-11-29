import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Layers, ShieldAlert } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { CONCEPT_MODULES } from "./memoryData";

export interface ConceptStageProps {
  studiedConcepts: string[];
  onStudyConcept: (conceptId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function ConceptStage({
  studiedConcepts,
  onStudyConcept,
  onAdvanceToAnimation,
}: ConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(CONCEPT_MODULES[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive diagram states
  const [stackDepth, setStackDepth] = React.useState<1 | 2>(1);
  const [selectedSegment, setSelectedSegment] = React.useState<"stack" | "heap" | "static" | "text">("heap");
  const [pointerIsNull, setPointerIsNull] = React.useState(false);
  const [derefResult, setDerefResult] = React.useState<string>("Click Dereference *ptr to follow the pointer arrow.");
  const [allocTab, setAllocTab] = React.useState<"malloc" | "calloc" | "realloc" | "free">("malloc");
  const [bugState, setBugState] = React.useState<"healthy" | "leak" | "dangling">("healthy");

  const activeModule =
    CONCEPT_MODULES.find((m) => m.id === activeId) ?? CONCEPT_MODULES[0];

  const handleSelectModule = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyConcept(id);
  };

  const handleMarkReviewed = () => {
    onStudyConcept(activeModule.id);
  };

  const renderInteractiveIllustration = () => {
    switch (activeModule.id) {
      case "static-vs-dynamic":
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left text-xs">
            <div className="rounded-xl border border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/20 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--secondary)]">Static Memory</span>
                <Badge variant="secondary" className="text-[9px]">Whole Program</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">total = 0</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Size is fixed ahead of time. Stays alive until the program ends.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--primary)]/40 bg-[var(--primary-subtle)]/20 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--primary)]">Stack Memory</span>
                <Badge variant="primary" className="text-[9px]">Function Call</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">count = 4</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Created when a function starts and cleared automatically when it returns.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/20 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--accent-cyan)]">Dynamic Heap</span>
                <Badge variant="cyan" className="text-[9px]">Until free()</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">arr → [?, ?, ?, ?]</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Size chosen while running. Stays alive until your code calls free().
              </p>
            </div>
          </div>
        );

      case "stack-vs-heap":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                Try Calling &amp; Returning from a Function
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={stackDepth === 2 ? "subtle" : "primary"}
                  onClick={() => {
                    setStackDepth(2);
                    onStudyConcept(activeModule.id);
                  }}
                >
                  Call helper()
                </Button>
                <Button
                  size="sm"
                  variant={stackDepth === 1 ? "subtle" : "outline"}
                  onClick={() => {
                    setStackDepth(1);
                    onStudyConcept(activeModule.id);
                  }}
                >
                  Return from helper()
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
              <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-muted)]">Stack (Auto Cleanup)</div>
                <div className="rounded border border-[var(--primary)]/30 bg-[var(--primary-subtle)]/20 p-2">
                  main(): ptr → 0x2000
                </div>
                {stackDepth === 2 ? (
                  <div className="rounded border border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 p-2">
                    helper(): temp = 42 (Temporary)
                  </div>
                ) : (
                  <div className="text-[11px] text-[var(--text-muted)] italic p-1">
                    helper() returned — temp was removed automatically.
                  </div>
                )}
              </div>
              <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-muted)]">Heap (Manual Cleanup)</div>
                <div className="rounded border border-[var(--accent-cyan)]/40 bg-[var(--surface-elevated)] p-2">
                  Block @0x2000: [10, 20] — Still alive!
                </div>
              </div>
            </div>
          </div>
        );

      case "layout-lifetime": {
        const segments = [
          { id: "stack" as const, name: "Stack (Function Variables)", color: "border-[var(--primary)]", info: "Holds local variables and function calls. Memory is reclaimed automatically when a function finishes." },
          { id: "heap" as const, name: "Heap (Dynamic Blocks)", color: "border-[var(--accent-cyan)]", info: "Holds memory blocks created with malloc(), calloc(), or realloc(). Stays alive until free() is called." },
          { id: "static" as const, name: "Static (Globals & static)", color: "border-[var(--secondary)]", info: "Holds global and static variables for the entire time the program runs." },
          { id: "text" as const, name: "Program Code", color: "border-[var(--border-strong)]", info: "Stores the compiled instructions of your program (read-only)." },
        ];
        const chosen = segments.find((s) => s.id === selectedSegment) ?? segments[1];

        return (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-left text-xs">
            <div className="md:col-span-5 space-y-1.5">
              {segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => {
                    setSelectedSegment(seg.id);
                    onStudyConcept(activeModule.id);
                  }}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 text-left font-mono text-[11px] transition-colors cursor-pointer",
                    seg.color,
                    selectedSegment === seg.id
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold ring-1 ring-[var(--primary)]"
                      : "bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-panel)]",
                  )}
                >
                  {seg.name}
                </button>
              ))}
            </div>
            <div className="md:col-span-7 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 flex flex-col justify-center space-y-1.5">
              <span className="font-semibold text-[var(--accent-cyan)]">{chosen.name}</span>
              <p className="text-[var(--text-secondary)] leading-relaxed">{chosen.info}</p>
            </div>
          </div>
        );
      }

      case "pointers-null":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 font-mono">
                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-2">
                  ptr ={" "}
                  <span className={pointerIsNull ? "text-[var(--warning)] font-bold" : "text-[var(--accent-cyan)] font-bold"}>
                    {pointerIsNull ? "NULL" : "0x2000"}
                  </span>
                </div>
                <span className="text-[var(--text-muted)]">{pointerIsNull ? "✕" : "──▶"}</span>
                <div
                  className={cn(
                    "rounded-lg border px-3 py-2",
                    pointerIsNull
                      ? "border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)]/50 text-[var(--text-muted)]"
                      : "border-[var(--accent-cyan)]/50 bg-[var(--surface-panel)]",
                  )}
                >
                  Block @0x2000 = <span className="font-bold text-[var(--success)]">100</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const nextNull = !pointerIsNull;
                    setPointerIsNull(nextNull);
                    onStudyConcept(activeModule.id);
                    setDerefResult(
                      nextNull
                        ? "ptr is now NULL — it points nowhere."
                        : "ptr now points to block 0x2000.",
                    );
                  }}
                >
                  {pointerIsNull ? "Point ptr to 0x2000" : "Set ptr = NULL"}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    onStudyConcept(activeModule.id);
                    setDerefResult(
                      pointerIsNull
                        ? "Stopped! Checking if (ptr != NULL) prevented reading from nowhere."
                        : "Followed arrow → read value 100 from block 0x2000.",
                    );
                  }}
                >
                  Follow Pointer (*ptr)
                </Button>
              </div>
            </div>
            <p className="text-xs text-[var(--text-primary)]">{derefResult}</p>
          </div>
        );

      case "allocator-primitives": {
        const specs = {
          malloc: {
            sig: "malloc(16)",
            cells: ["?", "?", "?", "?"],
            note: "p now points to 4 new uninitialized boxes (?). Always write values before reading them.",
          },
          calloc: {
            sig: "calloc(4, 4)",
            cells: ["0", "0", "0", "0"],
            note: "p now points to 4 new boxes, and every box starts initialized to zero.",
          },
          realloc: {
            sig: "realloc(p, 24)",
            cells: ["10", "20", "30", "40", "?", "?"],
            note: "Resizes to 6 boxes—grows in place if free space is next to it, or moves to a new spot and copies your values.",
          },
          free: {
            sig: "free(p); p = NULL;",
            cells: ["Freed", "Freed", "Freed", "Freed"],
            note: "free(p) releases the block, and setting p = NULL clears the pointer as a separate step.",
          },
        };
        const current = specs[allocTab];

        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["malloc", "calloc", "realloc", "free"] as const).map((fn) => (
                <button
                  key={fn}
                  type="button"
                  onClick={() => {
                    setAllocTab(fn);
                    onStudyConcept(activeModule.id);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md font-mono text-xs border transition-colors cursor-pointer",
                    allocTab === fn
                      ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                      : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
                  )}
                >
                  {fn}()
                </button>
              ))}
            </div>
            <div className="font-mono text-xs text-[var(--accent-cyan)]">{current.sig}</div>
            <div className="flex flex-wrap gap-2">
              {current.cells.map((c, idx) => (
                <div
                  key={`${allocTab}-${idx}`}
                  className={cn(
                    "min-w-[52px] rounded-md border px-2.5 py-1.5 text-center font-mono font-bold",
                    c === "?"
                      ? "border-[var(--warning)]/60 bg-[var(--warning-subtle)]/25 text-[var(--warning)]"
                      : c === "Freed"
                        ? "border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)]"
                        : "border-[var(--accent-cyan)]/50 bg-[var(--surface-panel)] text-[var(--text-primary)]",
                  )}
                >
                  {c}
                </div>
              ))}
            </div>
            <p className="text-[var(--text-secondary)]">{current.note}</p>
          </div>
        );
      }

      case "leaks-dangling":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left text-xs">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "healthy", label: "Healthy State" },
                  { id: "leak", label: "Memory Leak" },
                  { id: "dangling", label: "Dangling Pointer" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setBugState(item.id);
                    onStudyConcept(activeModule.id);
                  }}
                  className={cn(
                    "px-3 py-1 rounded-md border text-xs font-medium cursor-pointer transition-colors",
                    bugState === item.id
                      ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                      : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
                <div className="text-[10px] text-[var(--text-muted)] mb-1">Stack Pointer</div>
                {bugState === "healthy" && <span className="text-[var(--accent-cyan)]">ptr → 0x2000 (Valid)</span>}
                {bugState === "leak" && <span className="text-[var(--warning)]">ptr → NULL (Lost 0x2000!)</span>}
                {bugState === "dangling" && (
                  <span className="text-[var(--error)] flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> ptr → 0x2000 (Released!)
                  </span>
                )}
              </div>
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
                <div className="text-[10px] text-[var(--text-muted)] mb-1">Heap Block @0x2000</div>
                {bugState === "healthy" && <span className="text-[var(--success)]">[42] Active &amp; reachable</span>}
                {bugState === "leak" && <span className="text-[var(--error)]">[42] Leaked — still allocated, no pointer left</span>}
                {bugState === "dangling" && <span className="text-[var(--text-muted)]">[Freed] Block released, but ptr wasn&apos;t set to NULL</span>}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isCurrentStudied = studiedConcepts.includes(activeModule.id);

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] border border-[var(--primary)]/25 text-[var(--primary)]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
              How Memory Works
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedConcepts.length} of {CONCEPT_MODULES.length} lessons completed
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant={isCurrentStudied ? "subtle" : "outline"}
          onClick={handleMarkReviewed}
        >
          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          {isCurrentStudied ? "Lesson Completed" : "Mark Lesson Complete"}
        </Button>
      </div>

      {/* Single-row scrollable Concept Tab Strip */}
      <div
        role="tablist"
        aria-label="Memory concept lessons"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {CONCEPT_MODULES.map((mod) => {
          const isSelected = mod.id === activeModule.id;
          const isStudied = studiedConcepts.includes(mod.id);
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectModule(mod.id)}
              className={cn(
                "flex-none flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap",
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span className="font-mono text-[10px] opacity-80">{mod.number}</span>
              <span>{mod.title}</span>
              {isStudied && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Concept Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 shadow-sm">
        <div className="space-y-1.5 text-left">
          <Badge variant="cyan" className="font-mono text-[10px]">
            Lesson {activeModule.number} / {CONCEPT_MODULES.length}
          </Badge>
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            {activeModule.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {activeModule.summary}
          </p>
        </div>

        {/* Interactive Diagram */}
        {renderInteractiveIllustration()}

        {/* Analogy + Key Points */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--secondary)]">
              Simple Analogy: {activeModule.analogyTitle}
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {activeModule.analogyText}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              Remember These Points
            </span>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              {activeModule.keyPoints.map((point) => (
                <li key={point} className="leading-relaxed">
                  • {point}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Short Line-by-Line C Example */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-2 text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Line-by-Line C Example
          </div>
          <div className="space-y-1.5">
            {activeModule.cLines.map((line) => (
              <div
                key={line.code}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 rounded-lg bg-[var(--surface-panel)] px-3 py-2 border border-[var(--border-subtle)]"
              >
                <code className="font-mono text-xs text-[var(--accent-cyan)]">
                  {line.code}
                </code>
                <span className="text-xs text-[var(--text-secondary)]">
                  {line.meaning}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Collapsed-by-Default Technical Note */}
        <div className="text-left">
          <button
            type="button"
            aria-expanded={showTechnicalNote}
            onClick={() => setShowTechnicalNote((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                showTechnicalNote && "rotate-180",
              )}
              aria-hidden="true"
            />
            Technical Details (Optional)
          </button>
          {showTechnicalNote && (
            <p className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--text-secondary)] leading-relaxed">
              {activeModule.optionalTechnicalNote}
            </p>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <div className="flex gap-2">
            {CONCEPT_MODULES.findIndex((m) => m.id === activeModule.id) <
              CONCEPT_MODULES.length - 1 && (
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  const idx = CONCEPT_MODULES.findIndex((m) => m.id === activeModule.id);
                  if (idx >= 0 && idx < CONCEPT_MODULES.length - 1) {
                    handleSelectModule(CONCEPT_MODULES[idx + 1].id);
                  }
                }}
              >
                Next Lesson <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            )}
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onStudyConcept(activeModule.id);
              onAdvanceToAnimation();
            }}
          >
            Stage 02: Watch Animation <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
