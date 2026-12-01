import * as React from "react";
import { BookOpen, CheckCircle2, ChevronRight, Code2, Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { QUEUE_CONCEPT_LESSONS } from "./queueData";

export interface QueueConceptStageProps {
  studiedIds: string[];
  onMarkStudied: (lessonId: string) => void;
  onCompleteStage: () => void;
}

export function QueueConceptStage({
  studiedIds,
  onMarkStudied,
  onCompleteStage,
}: QueueConceptStageProps) {
  const [selectedId, setSelectedId] = React.useState<string>(QUEUE_CONCEPT_LESSONS[0].id);

  const activeLesson =
    QUEUE_CONCEPT_LESSONS.find((l) => l.id === selectedId) ?? QUEUE_CONCEPT_LESSONS[0];
  const isStudied = studiedIds.includes(activeLesson.id);

  React.useEffect(() => {
    onMarkStudied(activeLesson.id);
  }, [activeLesson.id, onMarkStudied]);

  const activeIndex = QUEUE_CONCEPT_LESSONS.findIndex((l) => l.id === activeLesson.id);
  const nextLesson = QUEUE_CONCEPT_LESSONS[activeIndex + 1] ?? null;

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
              Stage 01: Learn Queue Concepts
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Master FIFO mechanics from Linear &amp; Linked queues to Circular buffers, Deques &amp; Priority Queues ({studiedIds.length} / {QUEUE_CONCEPT_LESSONS.length} studied)
            </p>
          </div>
        </div>
        <Badge variant="cyan" className="font-mono text-[11px]">
          5 Queue Variants • Beginner Friendly
        </Badge>
      </div>

      {/* Lesson Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 w-full">
        {QUEUE_CONCEPT_LESSONS.map((lesson) => {
          const selected = lesson.id === activeLesson.id;
          const studied = studiedIds.includes(lesson.id);
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => setSelectedId(lesson.id)}
              className={cn(
                "flex flex-col items-start justify-between gap-1.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
                selected
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/40 shadow-xs"
                  : "border-[var(--border-default)] bg-[var(--surface-panel)] hover:bg-[var(--surface-subtle)]"
              )}
            >
              <div className="flex items-center justify-between w-full gap-1">
                <Badge variant={selected ? "cyan" : "secondary"} className="text-[10px]">
                  {lesson.badge}
                </Badge>
                {studied && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />
                )}
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                {lesson.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Lesson Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 shadow-sm space-y-5 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <Badge variant="primary" className="text-[10px]">
              {activeLesson.badge}
            </Badge>
            <h3 className="text-xl font-bold text-[var(--text-primary)]">
              {activeLesson.title}
            </h3>
          </div>
          {isStudied && (
            <Badge variant="success" className="text-[11px] flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Studied
            </Badge>
          )}
        </div>

        <p className="text-sm text-[var(--text-primary)] leading-relaxed">
          {activeLesson.summary}
        </p>

        {/* Real-World Analogy */}
        <div className="rounded-xl border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan-subtle)]/30 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-cyan)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Everyday Analogy
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {activeLesson.analogy}
          </p>
        </div>

        {/* Key Rules */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Key Rules &amp; Edge Cases
          </h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activeLesson.keyTakeaways.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--text-secondary)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-cyan)] mt-0.5 shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Code Highlight */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 flex items-center gap-2.5 font-mono text-xs text-[var(--accent-cyan)] overflow-x-auto">
          <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeLesson.codeHighlight}</span>
        </div>

        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          {nextLesson ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedId(nextLesson.id)}
              className="gap-1.5"
            >
              Next: {nextLesson.title} <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <span className="text-xs font-medium text-[var(--success)]">
              All 5 Queue concepts covered! Ready to watch live animations.
            </span>
          )}

          <Button type="button" onClick={onCompleteStage} className="gap-1.5 ml-auto">
            Continue to Watch Animation <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
