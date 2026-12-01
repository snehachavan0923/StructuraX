import * as React from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { POLY_CONCEPT_LESSONS } from "./polyData";

export interface PolyConceptStageProps {
  studiedLessons: string[];
  onStudyLesson: (lessonId: string) => void;
  onAdvanceToAnimation: () => void;
}

export function PolyConceptStage({
  studiedLessons,
  onStudyLesson,
  onAdvanceToAnimation,
}: PolyConceptStageProps) {
  const [activeId, setActiveId] = React.useState<string>(POLY_CONCEPT_LESSONS[0].id);
  const [showTechnicalNote, setShowTechnicalNote] = React.useState(false);

  // Interactive visualizers inside Lesson Concept cards
  const [interactiveCoeff, setInteractiveCoeff] = React.useState<number>(5);
  const [interactiveExp, setInteractiveExp] = React.useState<number>(3);
  const [stripZeroCoeff, setStripZeroCoeff] = React.useState<boolean>(true);
  const [mergeStep, setMergeStep] = React.useState<number>(0);

  const activeLesson =
    POLY_CONCEPT_LESSONS.find((l) => l.id === activeId) ?? POLY_CONCEPT_LESSONS[0];
  const isCurrentDone = studiedLessons.includes(activeLesson.id);

  const handleSelectLesson = (id: string) => {
    setActiveId(id);
    setShowTechnicalNote(false);
    onStudyLesson(id);
  };

  const renderInteractiveDiagram = () => {
    switch (activeLesson.id) {
      case "poly-what-is":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Interactive Node Term Builder: [coeff | exp | next]
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[5, 4, -2].map((c) => (
                  <Button
                    key={c}
                    size="sm"
                    variant={interactiveCoeff === c ? "primary" : "outline"}
                    className="h-7 text-xs font-mono"
                    onClick={() => {
                      setInteractiveCoeff(c);
                      onStudyLesson(activeLesson.id);
                    }}
                  >
                    coeff={c}
                  </Button>
                ))}
                {[3, 2, 1, 0].map((e) => (
                  <Button
                    key={e}
                    size="sm"
                    variant={interactiveExp === e ? "secondary" : "outline"}
                    className="h-7 text-xs font-mono"
                    onClick={() => {
                      setInteractiveExp(e);
                      onStudyLesson(activeLesson.id);
                    }}
                  >
                    exp={e}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 py-2 font-mono">
              <div className="rounded-xl border-2 border-[var(--accent-cyan)] bg-[var(--surface-panel)] px-4 py-2.5 flex items-center gap-3 shadow-xs">
                <div className="text-center">
                  <div className="text-[9px] uppercase text-[var(--text-muted)]">coeff</div>
                  <div className="text-base font-bold text-[var(--text-primary)]">{interactiveCoeff}</div>
                </div>
                <div className="h-7 w-px bg-[var(--border-subtle)]" />
                <div className="text-center">
                  <div className="text-[9px] uppercase text-[var(--text-muted)]">exp</div>
                  <div className="text-base font-bold text-[var(--accent-cyan)]">{interactiveExp}</div>
                </div>
                <div className="h-7 w-px bg-[var(--border-subtle)]" />
                <div className="text-center">
                  <div className="text-[9px] uppercase text-[var(--text-muted)]">next</div>
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">ptr</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" />
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-1.5 text-sm font-bold text-[var(--primary)]">
                {interactiveExp === 0
                  ? `${interactiveCoeff} (constant)`
                  : interactiveExp === 1
                    ? `${interactiveCoeff}x`
                    : `${interactiveCoeff}x^${interactiveExp}`}
              </div>
            </div>
          </div>
        );

      case "poly-like-terms-zero":
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Zero-Coefficient Filter Demo: 5x³ + 0x² + 2
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setStripZeroCoeff((prev) => !prev);
                  onStudyLesson(activeLesson.id);
                }}
              >
                {stripZeroCoeff ? "Show Skipped 0x² Term" : "Apply C Engine Zero-Filter"}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 font-mono py-2">
              {[
                { c: 5, e: 3, zero: false },
                { c: 0, e: 2, zero: true },
                { c: 2, e: 0, zero: false },
              ]
                .filter((t) => !stripZeroCoeff || !t.zero)
                .map((t, idx, arr) => (
                  <div key={`${t.c}-${t.e}`} className="flex items-center gap-2">
                    <div
                      className={cn(
                        "rounded-lg border-2 px-3 py-1.5",
                        t.zero
                          ? "border-dashed border-[var(--error)] bg-[var(--error-subtle)]/20 text-[var(--error)]"
                          : "border-[var(--accent-cyan)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                      )}
                    >
                      [{t.c} | x^{t.e}]
                    </div>
                    {idx < arr.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />}
                  </div>
                ))}
            </div>
          </div>
        );

      case "poly-addition-subtraction": {
        const mergeSteps = [
          "Compare p1(5x³) vs p2(3x³): exp 3 == 3 → combine into 8x³, advance both!",
          "Compare p1(4x²) vs p2(2x¹): exp 2 > 1 → take 4x², advance p1!",
          "Compare p1(2x⁰) vs p2(2x¹): exp 0 < 1 → take 2x¹, advance p2!",
          "Compare p1(2x⁰) vs p2(1x⁰): exp 0 == 0 → combine into 3, result complete: 8x³ + 4x² + 2x + 3!",
        ];
        return (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Interactive Addition Step Walkthrough
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setMergeStep((s) => (s + 1) % mergeSteps.length);
                  onStudyLesson(activeLesson.id);
                }}
              >
                Next Merge Comparison ({mergeStep + 1}/{mergeSteps.length})
              </Button>
            </div>
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] p-3 font-mono text-[var(--accent-cyan)]">
              {mergeSteps[mergeStep]}
            </div>
          </div>
        );
      }

      default:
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
    }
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
              Stage 01: Learn Polynomial Linked List Concepts
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {studiedLessons.length} / {POLY_CONCEPT_LESSONS.length} concept lessons studied
            </p>
          </div>
        </div>
        <Badge variant="cyan">Sparse Algebra + Linked Nodes</Badge>
      </div>

      {/* Lesson Selector Tabs */}
      <div
        role="tablist"
        aria-label="Polynomial concept lessons"
        className="flex w-full overflow-x-auto gap-1.5 pb-1 no-scrollbar"
      >
        {POLY_CONCEPT_LESSONS.map((lesson, idx) => {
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

      {/* Active Lesson Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-sm space-y-5 text-left">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {activeLesson.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {activeLesson.subtitle}
            </p>
          </div>
          {isCurrentDone && <Badge variant="success">Studied</Badge>}
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {activeLesson.summary}
        </p>

        {/* Interactive Diagram */}
        {renderInteractiveDiagram()}

        {/* Analogy & ASCII Blueprint */}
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

        {/* Code Reference */}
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

        {/* Optional Collapsible Technical Note */}
        {activeLesson.technicalDetails && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] overflow-hidden">
            <button
              type="button"
              aria-expanded={showTechnicalNote}
              onClick={() => setShowTechnicalNote((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-panel)] transition-colors cursor-pointer"
            >
              <span>Technical Details (Optional)</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  showTechnicalNote && "rotate-180",
                )}
              />
            </button>
            {showTechnicalNote && (
              <div className="px-4 pb-3 pt-1 text-xs text-[var(--text-secondary)] space-y-1 border-t border-[var(--border-subtle)]">
                <div className="font-semibold text-[var(--text-primary)]">
                  {activeLesson.technicalDetails.title}
                </div>
                <p className="leading-relaxed">{activeLesson.technicalDetails.content}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSelectLesson(activeLesson.id)}
          >
            {isCurrentDone ? "Marked Studied" : "Mark Lesson Studied"}
          </Button>
          <Button variant="primary" size="sm" onClick={onAdvanceToAnimation}>
            <span>Watch Native C Animations</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
