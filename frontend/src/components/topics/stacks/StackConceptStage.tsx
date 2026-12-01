import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { STACK_CONCEPT_LESSONS } from "./stackData";

export interface StackConceptStageProps {
  studiedLessons: string[];
  onStudyLesson: (lessonId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function StackConceptStage({
  studiedLessons,
  onStudyLesson,
  onAdvanceToAnimation,
}: StackConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(STACK_CONCEPT_LESSONS[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive mini-stack demo inside concept lessons
  const [miniStack, setMiniStack] = React.useState<number[]>([10, 20]);
  const miniCap = 4;

  const activeLesson =
    STACK_CONCEPT_LESSONS.find((l) => l.id === activeId) ?? STACK_CONCEPT_LESSONS[0];
  const isCurrentDone = studiedLessons.includes(activeLesson.id);

  const handleSelectLesson = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyLesson(id);
  };

  const renderInteractiveCard = () => {
    if (activeLesson.id === "stack-what-is" || activeLesson.id === "stack-array-impl") {
      return (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              Interactive Mini-Stack (top = {miniStack.length - 1}, capacity = {miniCap})
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="primary"
                disabled={miniStack.length >= miniCap}
                onClick={() => {
                  const next = (miniStack.length + 1) * 10;
                  setMiniStack((prev) => [...prev, next]);
                  onStudyLesson(activeLesson.id);
                }}
              >
                Push ({(miniStack.length + 1) * 10})
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={miniStack.length === 0}
                onClick={() => {
                  setMiniStack((prev) => prev.slice(0, -1));
                  onStudyLesson(activeLesson.id);
                }}
              >
                Pop
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono">
            {Array.from({ length: miniCap }, (_, i) => {
              const val = miniStack[i];
              const isTop = i === miniStack.length - 1;
              return (
                <div
                  key={i}
                  className={cn(
                    "rounded-lg border-2 px-3 py-1.5 text-center min-w-[68px]",
                    val === undefined
                      ? "border-dashed border-[var(--border-default)] text-[var(--text-muted)]"
                      : isTop
                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 text-[var(--text-primary)] font-bold"
                        : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                  )}
                >
                  <div className="text-[9px] text-[var(--text-muted)]">idx {i}</div>
                  <div>{val ?? "—"}</div>
                  {isTop && <div className="text-[9px] text-[var(--accent-cyan)]">TOP</div>}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (activeLesson.id === "stack-linked-impl") {
      return (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
          <div className="text-xs font-semibold text-[var(--text-primary)] mb-3">
            Array vs Linked-List Stack Comparison
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)] font-mono">
                <th className="py-1.5 pr-4">Feature</th>
                <th className="py-1.5 pr-4 text-[var(--accent-cyan)]">Array Stack</th>
                <th className="py-1.5 text-[var(--secondary)]">Linked-List Stack</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              <tr>
                <td className="py-1.5 pr-4 font-semibold text-[var(--text-primary)]">Capacity</td>
                <td className="py-1.5 pr-4">Fixed MAX (can Overflow)</td>
                <td className="py-1.5">Dynamic via malloc() / free()</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-4 font-semibold text-[var(--text-primary)]">TOP Marker</td>
                <td className="py-1.5 pr-4">Integer index (-1 empty)</td>
                <td className="py-1.5">Pointer (`top = NULL` empty)</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-4 font-semibold text-[var(--text-primary)]">Memory Overhead</td>
                <td className="py-1.5 pr-4">Zero pointers (contiguous)</td>
                <td className="py-1.5">1 `next` pointer per node</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-4 font-semibold text-[var(--text-primary)]">Push / Pop / Peek</td>
                <td className="py-1.5 pr-4">O(1)</td>
                <td className="py-1.5">O(1)</td>
              </tr>
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 overflow-x-auto">
        <pre className="font-mono text-xs text-[var(--text-primary)] whitespace-pre leading-relaxed">
          {activeLesson.visualDiagram.ascii}
        </pre>
        <p className="text-[11px] text-[var(--text-muted)] mt-2">
          {activeLesson.visualDiagram.caption}
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center w-full max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 01: Learn Stack Concepts &amp; Applications
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedLessons.length} / {STACK_CONCEPT_LESSONS.length} concept lessons studied
            </p>
          </div>
        </div>
        <Badge variant="cyan">LIFO • Array + Linked + Apps</Badge>
      </div>

      {/* Lesson Tabs */}
      <div
        role="tablist"
        aria-label="Stack concept lessons"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {STACK_CONCEPT_LESSONS.map((lesson, idx) => {
          const isSelected = lesson.id === activeLesson.id;
          const isStudied = studiedLessons.includes(lesson.id);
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
              <span>0{idx + 1}. {lesson.title.replace(/^\d+\.\s*/, "")}</span>
              {isStudied && (
                <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Lesson Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5 text-left">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {activeLesson.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">{activeLesson.subtitle}</p>
          </div>
          {isCurrentDone && <Badge variant="success">Studied</Badge>}
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {activeLesson.summary}
        </p>

        {renderInteractiveCard()}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[var(--secondary)]">
              Intuitive Analogy
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {activeLesson.analogy}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[var(--accent-cyan)]">
              Key Takeaways
            </span>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
              {activeLesson.keyTakeaways.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] overflow-hidden">
          <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] text-xs font-semibold text-[var(--text-primary)]">
            {activeLesson.codeSnippet.title}
          </div>
          <pre className="p-4 text-xs font-mono text-[var(--accent-cyan)] overflow-x-auto leading-relaxed">
            {activeLesson.codeSnippet.code}
          </pre>
          <div className="px-4 pb-3 space-y-1 text-[11px] text-[var(--text-secondary)]">
            {activeLesson.codeSnippet.explanation.map((line) => (
              <div key={line}>• {line}</div>
            ))}
          </div>
        </div>

        {activeLesson.technicalDetails && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] overflow-hidden">
            <button
              type="button"
              aria-expanded={showTechnicalNote}
              onClick={() => setShowTechnicalNote((p) => !p)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <span>Technical Details (Optional)</span>
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", showTechnicalNote && "rotate-180")}
              />
            </button>
            {showTechnicalNote && (
              <div className="px-4 pb-3 pt-1 text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)]">
                {activeLesson.technicalDetails.content}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSelectLesson(activeLesson.id)}
          >
            {isCurrentDone ? "Marked Studied" : "Mark Lesson Studied"}
          </Button>
          <Button variant="primary" size="sm" onClick={onAdvanceToAnimation}>
            <span>Watch Stack Animations</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
