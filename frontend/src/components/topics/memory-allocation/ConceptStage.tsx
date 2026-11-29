import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, Layers, ShieldAlert, Sparkles } from "lucide-react";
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
  const [viewMode, setViewMode] = React.useState<"beginner" | "technical">("beginner");

  // Interactive mini-illustrations state
  const [stackDepth, setStackDepth] = React.useState<1 | 2>(1);
  const [selectedSegment, setSelectedSegment] = React.useState<"stack" | "heap" | "static" | "text">("heap");
  const [pointerIsNull, setPointerIsNull] = React.useState(false);
  const [derefResult, setDerefResult] = React.useState<string>("Ready: click Dereference *ptr to test.");
  const [allocTab, setAllocTab] = React.useState<"malloc" | "calloc" | "realloc" | "free">("malloc");
  const [bugState, setBugState] = React.useState<"healthy" | "leak" | "dangling">("healthy");

  const activeModule =
    CONCEPT_MODULES.find((m) => m.id === activeId) ?? CONCEPT_MODULES[0];

  React.useEffect(() => {
    onStudyConcept(activeModule.id);
  }, [activeModule.id, onStudyConcept]);

  const handleSelectModule = (id: string) => {
    setActiveId(id);
  };

  const renderInteractiveIllustration = () => {
    switch (activeModule.id) {
      case "static-vs-dynamic":
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left text-xs">
            <div className="rounded-xl border border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/20 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--secondary)]">Static (.data/.bss)</span>
                <Badge variant="secondary" className="text-[9px]">Program Run</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">0x0400: count = 0</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Fixed size at compile/load time. Lives until program exits.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--primary)]/40 bg-[var(--primary-subtle)]/20 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--primary)]">Automatic (Stack)</span>
                <Badge variant="primary" className="text-[9px]">Function Call</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">0x7FF0: n = 4</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Created on function entry, automatically destroyed on return.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/20 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--accent-cyan)]">Dynamic (Heap)</span>
                <Badge variant="cyan" className="text-[9px]">Until free()</Badge>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-primary)]">0x2000: [?, ?, ?, ?]</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Sized at runtime. Survives function returns until free() is called.
              </p>
            </div>
          </div>
        );

      case "stack-vs-heap":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-3 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                Interactive Stack Frame Push / Pop
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={stackDepth === 2 ? "subtle" : "primary"}
                  onClick={() => setStackDepth(2)}
                >
                  Call helper() (Push)
                </Button>
                <Button
                  size="sm"
                  variant={stackDepth === 1 ? "subtle" : "outline"}
                  onClick={() => setStackDepth(1)}
                >
                  Return (Pop)
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
              <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
                <div className="text-[10px] uppercase text-[var(--text-muted)]">Call Stack</div>
                <div className="rounded border border-[var(--primary)]/30 bg-[var(--primary-subtle)]/20 p-2">
                  main(): ptr = 0x2000
                </div>
                {stackDepth === 2 && (
                  <div className="rounded border border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 p-2">
                    helper(): temp = 42 @ 0x7FE4 (Active)
                  </div>
                )}
              </div>
              <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
                <div className="text-[10px] uppercase text-[var(--text-muted)]">Heap (Unaffected by Pop)</div>
                <div className="rounded border border-[var(--accent-cyan)]/40 bg-[var(--surface-elevated)] p-2">
                  0x2000: [10, 20] — Still alive!
                </div>
              </div>
            </div>
          </div>
        );

      case "layout-lifetime": {
        const segments = [
          { id: "stack" as const, name: "Stack (0x7FF0 ↓)", color: "border-[var(--primary)]", info: "Grows downward. Holds local variables, function parameters, and return addresses. Automatic LIFO cleanup." },
          { id: "heap" as const, name: "Heap (0x2000 ↑)", color: "border-[var(--accent-cyan)]", info: "Grows upward. Managed dynamically via malloc/calloc/realloc/free. Persists across functions." },
          { id: "static" as const, name: "Static / Global (.data & .bss)", color: "border-[var(--secondary)]", info: "Fixed size determined before main() starts. Stores globals and static variables for the full run." },
          { id: "text" as const, name: "Code / Text (.text)", color: "border-[var(--border-strong)]", info: "Read-only machine instructions for your compiled program." },
        ];
        const chosen = segments.find((s) => s.id === selectedSegment) ?? segments[1];

        return (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-left text-xs">
            <div className="sm:col-span-5 space-y-1.5">
              {segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegment(seg.id)}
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
            <div className="sm:col-span-7 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 flex flex-col justify-center space-y-1.5">
              <span className="font-semibold text-[var(--accent-cyan)]">{chosen.name}</span>
              <p className="text-[var(--text-secondary)] leading-relaxed">{chosen.info}</p>
            </div>
          </div>
        );
      }

      case "pointers-null":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-3 text-left text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 font-mono">
                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 py-1.5">
                  ptr @0x7FE0 ={" "}
                  <span className={pointerIsNull ? "text-[var(--warning)] font-bold" : "text-[var(--accent-cyan)] font-bold"}>
                    {pointerIsNull ? "NULL" : "0x7FE8"}
                  </span>
                </div>
                <span className="text-[var(--text-muted)]">→</span>
                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 py-1.5">
                  score @0x7FE8 = <span className="font-bold text-[var(--success)]">100</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPointerIsNull(!pointerIsNull);
                    setDerefResult(
                      !pointerIsNull
                        ? "ptr set to NULL (0x0000)."
                        : "ptr pointed back to &score (0x7FE8).",
                    );
                  }}
                >
                  {pointerIsNull ? "Set ptr = &score" : "Set ptr = NULL"}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    setDerefResult(
                      pointerIsNull
                        ? "Blocked! if (ptr != NULL) prevented a NULL dereference crash."
                        : "Success! *ptr read value 100 from address 0x7FE8.",
                    )
                  }
                >
                  Dereference *ptr
                </Button>
              </div>
            </div>
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">{derefResult}</p>
          </div>
        );

      case "allocator-primitives": {
        const specs = {
          malloc: {
            sig: "malloc(16)",
            cells: ["?", "?", "?", "?"],
            note: "Allocates 16 bytes on the Heap. Initial bytes are indeterminate (?).",
          },
          calloc: {
            sig: "calloc(4, 4)",
            cells: ["0", "0", "0", "0"],
            note: "Allocates 4 × 4 bytes and initializes every byte to 0.",
          },
          realloc: {
            sig: "realloc(ptr, 24)",
            cells: ["10", "20", "30", "40", "?", "?"],
            note: "Expands in-place if adjacent space is free, or relocates & copies data to a new address.",
          },
          free: {
            sig: "free(ptr); ptr = NULL;",
            cells: ["FREED", "FREED", "FREED", "FREED"],
            note: "Returns the block to the allocator free-list; setting ptr = NULL prevents dangling access.",
          },
        };
        const current = specs[allocTab];

        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-3 text-left text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["malloc", "calloc", "realloc", "free"] as const).map((fn) => (
                <button
                  key={fn}
                  type="button"
                  onClick={() => setAllocTab(fn)}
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
            <div className="font-mono text-[11px] text-[var(--accent-cyan)]">{current.sig}</div>
            <div className="flex flex-wrap gap-1.5">
              {current.cells.map((c, idx) => (
                <div
                  key={`${allocTab}-${idx}`}
                  className="min-w-[44px] rounded border border-[var(--border-default)] bg-[var(--surface-panel)] px-2 py-1 text-center font-mono font-bold text-[var(--text-primary)]"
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
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-3 text-left text-xs">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "healthy", label: "Healthy Lifecycle" },
                  { id: "leak", label: "Simulate Leak" },
                  { id: "dangling", label: "Simulate Dangling" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setBugState(item.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition-colors",
                    bugState === item.id
                      ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                      : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
                <div className="text-[10px] text-[var(--text-muted)]">Stack Pointer</div>
                {bugState === "healthy" && <span className="text-[var(--accent-cyan)]">ptr = 0x2000 (Valid)</span>}
                {bugState === "leak" && <span className="text-[var(--warning)]">ptr = NULL (Lost 0x2000!)</span>}
                {bugState === "dangling" && (
                  <span className="text-[var(--error)] flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> ptr = 0x2000 (Stale!)
                  </span>
                )}
              </div>
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-2.5">
                <div className="text-[10px] text-[var(--text-muted)]">Heap Block 0x2000</div>
                {bugState === "healthy" && <span className="text-[var(--success)]">[42] Allocated & Reachable</span>}
                {bugState === "leak" && <span className="text-[var(--error)]">[42] ORPHANED LEAK (Unfreeable)</span>}
                {bugState === "dangling" && <span className="text-[var(--text-muted)]">[FREED] Returned to Free-List</span>}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-3xl space-y-5">
      {/* Header + View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] border border-[var(--primary)]/25 text-[var(--primary)]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Memory Allocation Foundations
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedConcepts.length} of {CONCEPT_MODULES.length} concept lessons explored
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Explanation depth"
          className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs"
        >
          {(["beginner", "technical"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={cn(
                "px-2.5 py-1 rounded-md capitalize transition-colors cursor-pointer",
                viewMode === mode
                  ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
              )}
            >
              {mode === "beginner" ? "Intuitive View" : "C Pointer Details"}
            </button>
          ))}
        </div>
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
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="cyan" className="font-mono text-[10px]">
              Lesson {activeModule.number} / {CONCEPT_MODULES.length}
            </Badge>
            <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[var(--accent-cyan)]" aria-hidden="true" />
              Interactive Memory Diagram
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            {activeModule.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {activeModule.summary}
          </p>
        </div>

        {/* Interactive Diagram */}
        {renderInteractiveIllustration()}

        {/* Analogy + Mode-Specific Points */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--secondary)]">
              Mental Model: {activeModule.analogyTitle}
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {activeModule.analogyText}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              {viewMode === "beginner" ? "Core Takeaways" : "Technical Memory Rules"}
            </span>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
              {(viewMode === "beginner"
                ? activeModule.beginnerTakeaways
                : activeModule.technicalDetails
              ).map((point) => (
                <li key={point} className="leading-relaxed">
                  • {point}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Concise Syntax Reference Strip (not a code editor) */}
        <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-[11px] font-mono text-[var(--text-primary)]">
          <code>{activeModule.cSnippet}</code>
        </pre>

        {/* Bottom Next Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
          <Button variant="primary" size="sm" onClick={onAdvanceToAnimation}>
            Stage 02: Watch Animation <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
