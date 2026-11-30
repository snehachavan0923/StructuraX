import * as React from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronDown } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { DLL_CONCEPT_LESSONS } from "./dllData";

export interface DllConceptStageProps {
  studiedLessons: string[];
  onStudyLesson: (lessonId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function DllConceptStage({
  studiedLessons,
  onStudyLesson,
  onAdvanceToAnimation,
}: DllConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(DLL_CONCEPT_LESSONS[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive controls for mini-diagrams
  const [nodeValue, setNodeValue] = React.useState<number>(25);
  const [hasPrev, setHasPrev] = React.useState<boolean>(true);
  const [hasNext, setHasNext] = React.useState<boolean>(true);
  const [traversalDir, setTraversalDir] = React.useState<"forward" | "backward">("forward");

  const activeLesson =
    DLL_CONCEPT_LESSONS.find((l) => l.id === activeId) ?? DLL_CONCEPT_LESSONS[0];
  const isCurrentDone = studiedLessons.includes(activeLesson.id);

  const handleSelectLesson = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyLesson(id);
  };

  const renderInteractiveDiagram = () => {
    switch (activeLesson.id) {
      case "concept-what-is-dll":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
            <div className="flex items-center justify-start sm:justify-center gap-1.5 min-w-max font-mono text-xs">
              <span className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 font-bold text-[var(--text-muted)]">
                NULL
              </span>
              <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                <path d="M 22 7 H 4" stroke="var(--accent-cyan)" strokeWidth="1.8" />
                <polygon points="6,3 0,7 6,11" fill="var(--accent-cyan)" />
              </svg>
              {[10, 20, 30].map((val, idx) => (
                <div key={val} className="flex items-center">
                  <div className="flex items-center rounded-lg border-2 border-[var(--border-strong)] bg-[var(--surface-panel)] p-1 shadow-sm">
                    <span className="w-8 border-r border-[var(--border-subtle)] px-1 py-1 text-center text-[10px] text-[var(--secondary)]">
                      {idx === 0 ? "NULL" : "•"}
                    </span>
                    <span className="px-3 py-1 font-bold text-[var(--text-primary)]">{val}</span>
                    <span className="w-8 border-l border-[var(--border-subtle)] px-1 py-1 text-center text-[10px] text-[var(--accent-cyan)]">
                      {idx === 2 ? "NULL" : "•"}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div className="flex flex-col items-center px-1">
                      <svg width="28" height="10" viewBox="0 0 28 10" fill="none">
                        <path d="M 2 5 H 22" stroke="var(--accent-cyan)" strokeWidth="1.8" />
                        <polygon points="20,2 26,5 20,8" fill="var(--accent-cyan)" />
                      </svg>
                      <svg width="28" height="10" viewBox="0 0 28 10" fill="none" className="mt-0.5">
                        <path d="M 26 5 H 6" stroke="var(--secondary)" strokeWidth="1.8" />
                        <polygon points="8,2 2,5 8,8" fill="var(--secondary)" />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
              <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                <path d="M 2 7 H 20" stroke="var(--secondary)" strokeWidth="1.8" />
                <polygon points="18,3 24,7 18,11" fill="var(--secondary)" />
              </svg>
              <span className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-2 py-1 font-bold text-[var(--text-muted)]">
                NULL
              </span>
            </div>
          </div>
        );

      case "concept-node-anatomy":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Interactive Node Inspector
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
                  Change value ({nodeValue})
                </Button>
                <Button
                  size="sm"
                  variant={hasPrev ? "outline" : "primary"}
                  onClick={() => {
                    setHasPrev((p) => !p);
                    onStudyLesson(activeLesson.id);
                  }}
                >
                  prev: {hasPrev ? "Linked" : "NULL"}
                </Button>
                <Button
                  size="sm"
                  variant={hasNext ? "outline" : "primary"}
                  onClick={() => {
                    setHasNext((n) => !n);
                    onStudyLesson(activeLesson.id);
                  }}
                >
                  next: {hasNext ? "Linked" : "NULL"}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 py-3 font-mono">
              <span className="text-xs text-[var(--secondary)]">
                {hasPrev ? "← 0x1000" : "NULL"}
              </span>
              <div className="flex items-center rounded-xl border-2 border-[var(--accent-cyan)] bg-[var(--surface-panel)] p-1 shadow-md">
                <div className="flex h-12 w-16 flex-col items-center justify-center rounded-l-lg border-r border-[var(--border-default)] bg-[var(--secondary-subtle)]/20">
                  <span className="text-[9px] text-[var(--text-muted)] uppercase">prev</span>
                  <span className="text-xs font-bold text-[var(--secondary)]">
                    {hasPrev ? "0x1000" : "NULL"}
                  </span>
                </div>
                <div className="flex h-12 min-w-[64px] px-3 flex-col items-center justify-center bg-[var(--surface-elevated)]">
                  <span className="text-[9px] text-[var(--text-muted)] uppercase">data</span>
                  <span className="text-base font-bold text-[var(--text-primary)]">{nodeValue}</span>
                </div>
                <div className="flex h-12 w-16 flex-col items-center justify-center rounded-r-lg border-l border-[var(--border-default)] bg-[var(--accent-cyan-subtle)]/20">
                  <span className="text-[9px] text-[var(--text-muted)] uppercase">next</span>
                  <span className="text-xs font-bold text-[var(--accent-cyan)]">
                    {hasNext ? "0x3000" : "NULL"}
                  </span>
                </div>
              </div>
              <span className="text-xs text-[var(--accent-cyan)]">
                {hasNext ? "0x3000 →" : "NULL"}
              </span>
            </div>
          </div>
        );

      case "concept-traversal":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Interactive Traversal Direction
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={traversalDir === "forward" ? "primary" : "outline"}
                  onClick={() => setTraversalDir("forward")}
                >
                  <ArrowRight className="h-3 w-3 mr-1" /> Forward
                </Button>
                <Button
                  size="sm"
                  variant={traversalDir === "backward" ? "primary" : "outline"}
                  onClick={() => setTraversalDir("backward")}
                >
                  <ArrowLeft className="h-3 w-3 mr-1" /> Backward
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 py-3 font-mono">
              <span
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-bold border",
                  traversalDir === "forward"
                    ? "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border-[var(--accent-cyan)]"
                    : "bg-[var(--surface-panel)] text-[var(--text-muted)] border-[var(--border-default)]",
                )}
              >
                HEAD (10)
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                {traversalDir === "forward" ? "→ 20 → 30 → NULL" : "NULL ← 10 ← 20 ←"}
              </span>
              <span
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-bold border",
                  traversalDir === "backward"
                    ? "bg-[var(--secondary-subtle)] text-[var(--secondary)] border-[var(--secondary)]"
                    : "bg-[var(--surface-panel)] text-[var(--text-muted)] border-[var(--border-default)]",
                )}
              >
                TAIL (30)
              </span>
            </div>
          </div>
        );

      default:
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4">
            <pre className="font-mono text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
              {activeLesson.visualDiagram.ascii}
            </pre>
            <p className="mt-2 text-[11px] text-[var(--text-muted)] italic">
              {activeLesson.visualDiagram.caption}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Doubly Linked List Concept Guide
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedLessons.length} / {DLL_CONCEPT_LESSONS.length} lessons studied
            </p>
          </div>
        </div>

        <Badge variant={isCurrentDone ? "success" : "secondary"}>
          {isCurrentDone ? "Lesson Completed" : "Reading Concept"}
        </Badge>
      </div>

      {/* Lesson Selector Tabs */}
      <div
        role="tablist"
        aria-label="Doubly linked list lessons"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {DLL_CONCEPT_LESSONS.map((lesson, idx) => {
          const isSelected = lesson.id === activeLesson.id;
          const isDone = studiedLessons.includes(lesson.id);
          return (
            <button
              key={lesson.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectLesson(lesson.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border",
                isSelected
                  ? "bg-[var(--surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] shadow-sm"
                  : "bg-[var(--surface-subtle)] border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-panel)]",
              )}
            >
              {isDone ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
              )}
              <span>0{idx + 1}</span>
              <span className="hidden sm:inline">{lesson.title.split(". ")[1]}</span>
            </button>
          );
        })}
      </div>

      {/* Main Lesson Content Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 space-y-5 shadow-sm text-left">
        <div>
          <h3 className="text-xl font-bold text-[var(--text-primary)]">
            {activeLesson.title}
          </h3>
          <p className="text-sm font-medium text-[var(--accent-cyan)] mt-0.5">
            {activeLesson.subtitle}
          </p>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {activeLesson.summary}
        </p>

        {/* Real-World Analogy */}
        <div className="rounded-xl border border-[var(--secondary-subtle)] bg-[var(--secondary-subtle)]/15 p-4 text-xs sm:text-sm text-[var(--text-primary)]">
          <span className="font-bold text-[var(--secondary)] block mb-1">
            Intuitive Analogy:
          </span>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            {activeLesson.analogy}
          </p>
        </div>

        {/* Visual Diagram Area */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Visual Diagram
          </span>
          {renderInteractiveDiagram()}
        </div>

        {/* Code Snippet with line-by-line breakdown */}
        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {activeLesson.codeSnippet.title}
          </span>
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
            <pre className="font-mono text-xs text-[var(--accent-cyan)] leading-relaxed">
              {activeLesson.codeSnippet.code}
            </pre>
          </div>
          <div className="space-y-1.5 pl-2 border-l-2 border-[var(--accent-cyan)]/40 text-xs text-[var(--text-secondary)]">
            {activeLesson.codeSnippet.explanation.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>

        {/* Key Takeaways */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-2 text-xs">
          <span className="font-bold text-[var(--text-primary)] block">Key Takeaways:</span>
          <ul className="list-disc list-inside space-y-1 text-[var(--text-secondary)]">
            {activeLesson.keyTakeaways.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        {/* Collapsible Technical Details (Optional) */}
        {activeLesson.technicalDetails && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] overflow-hidden">
            <button
              onClick={() => setShowTechnicalNote((prev) => !prev)}
              className="flex w-full items-center justify-between p-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              <span>{activeLesson.technicalDetails.title}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  showTechnicalNote ? "rotate-180" : "",
                )}
              />
            </button>
            {showTechnicalNote && (
              <div className="p-3.5 pt-0 text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-subtle)]">
                {activeLesson.technicalDetails.content}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full pt-2">
        <Button
          variant="outline"
          onClick={() => {
            const idx = DLL_CONCEPT_LESSONS.findIndex((l) => l.id === activeLesson.id);
            if (idx > 0) handleSelectLesson(DLL_CONCEPT_LESSONS[idx - 1].id);
          }}
          disabled={activeLesson.id === DLL_CONCEPT_LESSONS[0].id}
        >
          Previous Lesson
        </Button>

        <div className="flex items-center gap-2">
          {activeLesson.id !== DLL_CONCEPT_LESSONS[DLL_CONCEPT_LESSONS.length - 1].id ? (
            <Button
              onClick={() => {
                const idx = DLL_CONCEPT_LESSONS.findIndex((l) => l.id === activeLesson.id);
                if (idx < DLL_CONCEPT_LESSONS.length - 1) {
                  handleSelectLesson(DLL_CONCEPT_LESSONS[idx + 1].id);
                }
              }}
            >
              Next Lesson
            </Button>
          ) : (
            <Button variant="primary" onClick={onAdvanceToAnimation}>
              Advance to Watch Animation
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
