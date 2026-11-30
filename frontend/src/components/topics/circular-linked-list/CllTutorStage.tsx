import * as React from "react";
import { Bot, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { offlineCllTutorAdapter } from "./cllData";

export interface CllTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function CllTutorStage({ askedIds, onExplorePrompt }: CllTutorStageProps) {
  const prompts = React.useMemo(() => offlineCllTutorAdapter.listPrompts(), []);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("All");

  const categories = [
    "All",
    "Core Concept",
    "Algorithms",
    "Edge Cases",
    "Real-World",
  ];
  const visible = prompts.filter((p) => category === "All" || p.category === category);
  const selected = prompts.find((p) => p.id === activeId) ?? null;

  const handlePick = (id: string) => {
    setActiveId(id);
    onExplorePrompt(id);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 07: AI Tutor — Circular Linked List Guide
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Curated offline tutor adapter • {askedIds.length} / {prompts.length} concepts explored
            </p>
          </div>
        </div>

        <Badge variant="secondary" className="flex items-center gap-1 font-mono text-[10px]">
          <Sparkles className="h-3 w-3 text-[var(--accent-cyan)]" /> Curated Offline Adapter
        </Badge>
      </div>

      {/* Offline Status & Architecture Disclosure Notice */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 text-xs text-[var(--text-secondary)] space-y-1 text-left">
        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
          Offline Curated Circular Linked List Tutor
        </div>
        <p className="leading-relaxed">
          Live external AI is not connected yet. Verified offline explanations, circular pointer invariants, self-loop edge cases, and OS scheduling patterns are provided below. The underlying architecture is wired for future Gemini API integration.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5 w-full">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              category === c
                ? "bg-[var(--primary)] text-white shadow-sm"
                : "bg-[var(--surface-panel)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Main Grid: Prompts on Left, Answer on Right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
        {/* Prompts list */}
        <div className="space-y-2">
          {visible.map((p) => {
            const isPicked = p.id === activeId;
            const isDone = askedIds.includes(p.id);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePick(p.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left text-xs transition-all duration-200 flex items-start justify-between gap-3 cursor-pointer",
                  isPicked
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--text-primary)] shadow-sm"
                    : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]",
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-semibold uppercase text-[var(--text-muted)]">
                      {p.category}
                    </span>
                    {isDone && (
                      <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="font-semibold text-[var(--text-primary)] leading-snug">
                    {p.question}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0 mt-2" />
              </button>
            );
          })}
        </div>

        {/* Selected Answer Display */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-3.5 min-h-[300px]">
          {selected ? (
            <div className="space-y-3">
              <div className="border-b border-[var(--border-subtle)] pb-2.5">
                <span className="text-[10px] font-mono uppercase text-[var(--accent-cyan)] font-semibold">
                  {selected.category}
                </span>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                  {selected.question}
                </h3>
              </div>

              <div className="prose prose-invert prose-xs max-w-none text-xs text-[var(--text-secondary)] leading-relaxed space-y-2 whitespace-pre-line font-sans">
                {selected.curatedAnswer}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[var(--text-muted)] space-y-2">
              <Bot className="h-8 w-8 text-[var(--text-muted)]" />
              <p className="text-xs">
                Select any concept prompt on the left to read its verified architectural explanation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
