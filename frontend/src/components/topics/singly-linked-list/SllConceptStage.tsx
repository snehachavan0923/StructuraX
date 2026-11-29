import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { SLL_CONCEPT_LESSONS } from "./sllData";

export interface SllConceptStageProps {
  studiedLessons: string[];
  onStudyLesson: (lessonId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function SllConceptStage({
  studiedLessons,
  onStudyLesson,
  onAdvanceToAnimation,
}: SllConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(SLL_CONCEPT_LESSONS[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive mini-diagrams
  const [nodeValue, setNodeValue] = React.useState<number>(25);
  const [nodePointsToNext, setNodePointsToNext] = React.useState<boolean>(true);
  const [listMode, setListMode] = React.useState<"empty" | "single" | "three">("three");

  const activeLesson =
    SLL_CONCEPT_LESSONS.find((l) => l.id === activeId) ?? SLL_CONCEPT_LESSONS[0];
  const isCurrentDone = studiedLessons.includes(activeLesson.id);

  const handleSelectLesson = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyLesson(id);
  };

  const renderDiagram = () => {
    switch (activeLesson.id) {
      case "what-is-sll":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
            <div className="flex items-center justify-start sm:justify-center gap-2 min-w-max font-mono text-xs">
              <span className="rounded-lg border border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-subtle)]/25 px-2.5 py-1.5 font-bold text-[var(--accent-cyan)]">
                head
              </span>
              <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              {[10, 20, 30].map((val, idx) => (
                <div key={val} className="flex items-center gap-2">
                  <div className="flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] p-1">
                    <span className="px-2.5 py-1 font-bold text-[var(--text-primary)]">{val}</span>
                    <span className="border-l border-[var(--border-default)] px-2 py-1 text-[var(--accent-cyan)]">
                      {idx < 2 ? "•" : "NULL"}
                    </span>
                  </div>
                  {idx < 2 ? (
                    <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                  ) : (
                    <>
                      <ArrowRight className="h-4 w-4 text-[var(--warning)]" aria-hidden="true" />
                      <span className="rounded border border-dashed border-[var(--warning)]/60 bg-[var(--warning-subtle)]/20 px-2.5 py-1 font-bold text-[var(--warning)]">
                        NULL
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case "node-structure":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Interactive Node Anatomy
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNodeValue((v) => (v === 25 ? 42 : v === 42 ? 99 : 25));
                    onStudyLesson(activeLesson.id);
                  }}
                >
                  Change data ({nodeValue})
                </Button>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() => {
                    setNodePointsToNext((prev) => !prev);
                    onStudyLesson(activeLesson.id);
                  }}
                >
                  {nodePointsToNext ? "Set next = NULL" : "Point next to 0x20"}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 py-2 font-mono">
              <div className="flex items-center rounded-xl border-2 border-[var(--primary)] bg-[var(--surface-panel)] p-1.5 shadow-sm">
                <div className="flex h-14 w-20 flex-col items-center justify-center rounded-l-lg bg-[var(--primary-subtle)]/25 border-r border-[var(--border-default)]">
                  <span className="text-[10px] uppercase text-[var(--text-muted)]">data</span>
                  <span className="text-base font-bold text-[var(--primary)]">{nodeValue}</span>
                </div>
                <div className="flex h-14 w-20 flex-col items-center justify-center rounded-r-lg bg-[var(--surface-elevated)]">
                  <span className="text-[10px] uppercase text-[var(--text-muted)]">next</span>
                  <span
                    className={cn(
                      "text-xs font-bold",
                      nodePointsToNext ? "text-[var(--accent-cyan)]" : "text-[var(--warning)]",
                    )}
                  >
                    {nodePointsToNext ? "0x20" : "NULL"}
                  </span>
                </div>
              </div>
              <ArrowRight
                className={cn(
                  "h-5 w-5",
                  nodePointsToNext ? "text-[var(--accent-cyan)]" : "text-[var(--warning)]",
                )}
                aria-hidden="true"
              />
              {nodePointsToNext ? (
                <div className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--surface-panel)] px-3 py-2 text-xs">
                  Next Node @ 0x20
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--warning)]/60 bg-[var(--warning-subtle)]/20 px-3 py-2 font-bold text-[var(--warning)]">
                  NULL (End of List)
                </div>
              )}
            </div>
          </div>
        );

      case "head-and-null": {
        const listData =
          listMode === "empty" ? [] : listMode === "single" ? [15] : [15, 30, 45];
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-left text-xs">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "empty", label: "Empty List (0 nodes)" },
                  { id: "single", label: "Single Node (1 node)" },
                  { id: "three", label: "Multi-Node (3 nodes)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setListMode(opt.id);
                    onStudyLesson(activeLesson.id);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md border text-xs cursor-pointer transition-colors",
                    listMode === opt.id
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                      : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto py-2 font-mono">
              <span className="rounded-md border border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-subtle)]/25 px-2.5 py-1 font-bold text-[var(--accent-cyan)]">
                head
              </span>
              <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)] flex-shrink-0" aria-hidden="true" />
              {listData.map((val, idx) => (
                <div key={val} className="flex items-center gap-2 flex-shrink-0">
                  <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-2.5 py-1.5 font-bold">
                    {val} | {idx < listData.length - 1 ? "•" : "NULL"}
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                </div>
              ))}
              <span className="rounded border border-dashed border-[var(--warning)]/60 bg-[var(--warning-subtle)]/20 px-2.5 py-1 font-bold text-[var(--warning)]">
                NULL
              </span>
            </div>
          </div>
        );
      }

      case "list-vs-array":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left text-xs">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-2">
              <div className="font-semibold text-[var(--text-primary)]">Array (Contiguous Row)</div>
              <div className="flex font-mono">
                {[10, 20, 30].map((v, i) => (
                  <div
                    key={v}
                    className="border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 py-1.5 text-center"
                  >
                    <div className="text-[9px] text-[var(--text-muted)]">[{i}]</div>
                    <div className="font-bold">{v}</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Index lookup: <strong className="text-[var(--success)]">O(1)</strong> • Front insert (shifts items): <strong className="text-[var(--warning)]">O(n)</strong>
              </p>
            </div>

            <div className="rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/10 p-3.5 space-y-2">
              <div className="font-semibold text-[var(--accent-cyan)]">Singly Linked List (Connected Nodes)</div>
              <div className="flex items-center gap-1.5 font-mono overflow-x-auto">
                {[10, 20, 30].map((v, i) => (
                  <div key={v} className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="rounded border border-[var(--accent-cyan)]/50 bg-[var(--surface-panel)] px-2.5 py-1 font-bold">
                      {v}
                    </span>
                    {i < 2 && <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Front insert/delete: <strong className="text-[var(--success)]">O(1)</strong> • Search / index lookup: <strong className="text-[var(--accent-cyan)]">O(n)</strong>
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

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
              Singly Linked List Concepts
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedLessons.length} of {SLL_CONCEPT_LESSONS.length} lessons completed
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant={isCurrentDone ? "subtle" : "outline"}
          onClick={() => onStudyLesson(activeLesson.id)}
        >
          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          {isCurrentDone ? "Lesson Completed" : "Mark Lesson Complete"}
        </Button>
      </div>

      {/* Single-Row Scrollable Lesson Tabs */}
      <div
        role="tablist"
        aria-label="Singly linked list concept lessons"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {SLL_CONCEPT_LESSONS.map((lesson) => {
          const isSelected = lesson.id === activeLesson.id;
          const isDone = studiedLessons.includes(lesson.id);
          return (
            <button
              key={lesson.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectLesson(lesson.id)}
              className={cn(
                "flex-none flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap",
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span className="font-mono text-[10px] opacity-80">{lesson.number}</span>
              <span>{lesson.title}</span>
              {isDone && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Lesson Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-6 space-y-5 shadow-sm">
        <div className="space-y-1.5 text-left">
          <Badge variant="cyan" className="font-mono text-[10px]">
            Lesson {activeLesson.number} / {SLL_CONCEPT_LESSONS.length}
          </Badge>
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
            {activeLesson.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {activeLesson.summary}
          </p>
        </div>

        {renderDiagram()}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--secondary)]">
              Simple Analogy: {activeLesson.analogyTitle}
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {activeLesson.analogyText}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              Remember These Points
            </span>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              {activeLesson.keyPoints.map((pt) => (
                <li key={pt} className="leading-relaxed">
                  • {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Line-by-line C Example */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-2 text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Short C Example (Line-by-Line)
          </div>
          <div className="space-y-1.5">
            {activeLesson.cLines.map((line) => (
              <div
                key={line.code}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 rounded-lg bg-[var(--surface-panel)] px-3 py-2 border border-[var(--border-subtle)]"
              >
                <code className="font-mono text-xs text-[var(--accent-cyan)]">{line.code}</code>
                <span className="text-xs text-[var(--text-secondary)]">{line.meaning}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Collapsed Technical Note */}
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
              {activeLesson.optionalNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <div>
            {SLL_CONCEPT_LESSONS.findIndex((l) => l.id === activeLesson.id) <
              SLL_CONCEPT_LESSONS.length - 1 && (
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  const idx = SLL_CONCEPT_LESSONS.findIndex((l) => l.id === activeLesson.id);
                  if (idx >= 0 && idx < SLL_CONCEPT_LESSONS.length - 1) {
                    handleSelectLesson(SLL_CONCEPT_LESSONS[idx + 1].id);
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
              onStudyLesson(activeLesson.id);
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
