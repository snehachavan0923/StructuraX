import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Repeat } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { CLL_CONCEPT_LESSONS } from "./cllData";

export interface CllConceptStageProps {
  studiedLessons: string[];
  onStudyLesson: (lessonId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function CllConceptStage({
  studiedLessons,
  onStudyLesson,
  onAdvanceToAnimation,
}: CllConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(CLL_CONCEPT_LESSONS[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive controls for mini-diagrams
  const [singleValue, setSingleValue] = React.useState<number>(42);
  const [activeCycleStep, setActiveCycleStep] = React.useState<number>(0);

  const activeLesson =
    CLL_CONCEPT_LESSONS.find((l) => l.id === activeId) ?? CLL_CONCEPT_LESSONS[0];
  const isCurrentDone = studiedLessons.includes(activeLesson.id);

  const handleSelectLesson = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyLesson(id);
  };

  const renderInteractiveDiagram = () => {
    switch (activeLesson.id) {
      case "concept-what-is-cll":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
            <div className="flex flex-col items-center justify-center gap-3 min-w-max font-mono text-xs py-2">
              <div className="flex items-center gap-2">
                {[10, 20, 30].map((val, idx) => (
                  <div key={val} className="flex items-center gap-2">
                    <div className="flex items-center rounded-lg border-2 border-[var(--accent-cyan)] bg-[var(--surface-panel)] p-1 shadow-sm">
                      <span className="px-3 py-1 font-bold text-[var(--text-primary)]">{val}</span>
                      <span className="w-12 border-l border-[var(--border-subtle)] px-1 py-1 text-center text-[10px] text-[var(--accent-cyan)] font-semibold">
                        {idx === 2 ? "→ head" : "next"}
                      </span>
                    </div>
                    {idx < 2 && (
                      <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                        <path d="M 2 7 H 20" stroke="var(--accent-cyan)" strokeWidth="1.8" />
                        <polygon points="18,3 24,7 18,11" fill="var(--accent-cyan)" />
                      </svg>
                    )}
                  </div>
                ))}
              </div>
              {/* Return arrow */}
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--accent-cyan)] font-semibold">
                <Repeat className="h-3.5 w-3.5" />
                <span>tail-&gt;next (30) loops seamlessly back to head (10)</span>
              </div>
            </div>
          </div>
        );

      case "concept-single-node-self-loop":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4">
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-lg border-2 border-[var(--accent-cyan)] bg-[var(--surface-panel)] p-2 shadow-sm font-mono">
                  <div className="flex flex-col px-3 py-1">
                    <span className="text-[10px] text-[var(--text-muted)]">val</span>
                    <span className="text-lg font-bold text-[var(--text-primary)]">{singleValue}</span>
                  </div>
                  <div className="h-8 w-px bg-[var(--border-subtle)]" />
                  <div className="flex flex-col px-3 py-1 items-end">
                    <span className="text-[10px] text-[var(--text-muted)]">next</span>
                    <span className="text-xs font-bold text-[var(--accent-cyan)]">&amp;self</span>
                  </div>
                </div>
                <div className="text-xs font-mono text-[var(--accent-cyan)] flex items-center gap-1">
                  <Repeat className="h-4 w-4" />
                  <span>node-&gt;next = node</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">Change value:</span>
                {[7, 42, 99].map((v) => (
                  <Button
                    key={v}
                    variant={singleValue === v ? "primary" : "secondary"}
                    size="sm"
                    className="h-7 text-xs font-mono"
                    onClick={() => setSingleValue(v)}
                  >
                    {v}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        );

      case "concept-circular-traversal":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4">
            <div className="flex flex-col items-center justify-center gap-3 font-mono">
              <div className="flex items-center gap-2">
                {[10, 20, 30].map((val, idx) => {
                  const isCurrent = activeCycleStep % 3 === idx;
                  return (
                    <div key={val} className="flex items-center gap-2">
                      <div
                        className={cn(
                          "flex items-center rounded-lg border-2 p-1.5 shadow-sm transition-all",
                          isCurrent
                            ? "border-[var(--warning)] bg-[var(--warning-subtle)]/30 ring-2 ring-[var(--warning)]/30"
                            : "border-[var(--border-default)] bg-[var(--surface-panel)]",
                        )}
                      >
                        <span className="px-2.5 py-0.5 text-xs font-bold text-[var(--text-primary)]">
                          {val}
                        </span>
                        {isCurrent && (
                          <span className="ml-1 rounded bg-[var(--warning)] text-black text-[9px] px-1 font-bold">
                            curr
                          </span>
                        )}
                      </div>
                      {idx < 2 && (
                        <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
                          <path d="M 2 6 H 16" stroke="var(--accent-cyan)" strokeWidth="1.5" />
                          <polygon points="14,3 19,6 14,9" fill="var(--accent-cyan)" />
                        </svg>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 mt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setActiveCycleStep((p) => p + 1)}
                >
                  Advance `curr = curr-&gt;next`
                </Button>
                <span className="text-xs text-[var(--text-muted)]">
                  Laps completed: {Math.floor(activeCycleStep / 3)} | Node: {[10, 20, 30][activeCycleStep % 3]}
                </span>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4">
            <pre className="font-mono text-xs text-[var(--accent-cyan)] leading-relaxed whitespace-pre-wrap">
              {activeLesson.visualDiagram.ascii}
            </pre>
            <p className="mt-2 text-xs text-[var(--text-muted)] italic">
              {activeLesson.visualDiagram.caption}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Header + Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--accent-cyan)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 01: Learn Concept
            </h2>
            <Badge variant="cyan">Circular Topology</Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Master the uninterrupted ring structure, single-node self-loops, and circular invariants.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              {studiedLessons.length} of {CLL_CONCEPT_LESSONS.length} Studied
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {Math.round((studiedLessons.length / CLL_CONCEPT_LESSONS.length) * 100)}% complete
            </span>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={onAdvanceToAnimation}
            className="flex items-center gap-1.5"
          >
            <span>Stage 02: Animation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Main Grid: Left Lesson Nav + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Navigation (4 cols) */}
        <div className="lg:col-span-4 space-y-2">
          {CLL_CONCEPT_LESSONS.map((lesson) => {
            const isSelected = lesson.id === activeId;
            const isStudied = studiedLessons.includes(lesson.id);

            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSelectLesson(lesson.id)}
                className={cn(
                  "w-full text-left rounded-xl p-3.5 border transition-all duration-200 cursor-pointer",
                  isSelected
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/20 shadow-xs"
                    : "border-[var(--border-default)] bg-[var(--surface-panel)] hover:border-[var(--border-strong)]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-[var(--text-primary)] block">
                      {lesson.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] line-clamp-1 block">
                      {lesson.subtitle}
                    </span>
                  </div>
                  {isStudied && (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0 mt-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Lesson Content (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5">
            {/* Title + Subtitle */}
            <div className="space-y-1 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-bold text-[var(--text-primary)]">
                  {activeLesson.title}
                </h3>
                {isCurrentDone && (
                  <Badge variant="success" className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Studied</span>
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[var(--accent-cyan)] font-medium">
                {activeLesson.subtitle}
              </p>
            </div>

            {/* Summary */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                Concept Overview
              </h4>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeLesson.summary}
              </p>
            </div>

            {/* Analogy Box */}
            <div className="rounded-xl border border-[var(--primary)]/20 bg-[var(--primary-subtle)]/15 p-4 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
                  Intuitive Analogy
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] italic">
                "{activeLesson.analogy}"
              </p>
            </div>

            {/* Interactive Visual Canvas */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                Interactive Model & Diagram
              </h4>
              {renderInteractiveDiagram()}
            </div>

            {/* Code Snippet */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                {activeLesson.codeSnippet.title}
              </h4>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 font-mono text-xs overflow-x-auto text-[var(--text-primary)]">
                <pre>{activeLesson.codeSnippet.code}</pre>
              </div>
              <ul className="space-y-1 pt-1">
                {activeLesson.codeSnippet.explanation.map((item, idx) => (
                  <li key={idx} className="text-xs text-[var(--text-muted)] flex items-start gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)] mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Key Takeaways */}
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] font-mono">
                Key Takeaways
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {activeLesson.keyTakeaways.map((takeaway, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-cyan)] shrink-0 mt-0.5" />
                    <span>{takeaway}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Details Toggle */}
            {activeLesson.technicalDetails && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => setShowTechnicalNote((p) => !p)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:underline cursor-pointer"
                >
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform", showTechnicalNote && "rotate-180")}
                  />
                  <span>{activeLesson.technicalDetails.title}</span>
                </button>
                {showTechnicalNote && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3">
                    {activeLesson.technicalDetails.content}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
