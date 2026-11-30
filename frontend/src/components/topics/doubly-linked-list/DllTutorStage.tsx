import * as React from "react";
import { Bot, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { offlineDllTutorAdapter } from "./dllData";

export interface DllTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function DllTutorStage({ askedIds, onExplorePrompt }: DllTutorStageProps) {
  const prompts = React.useMemo(() => offlineDllTutorAdapter.listPrompts(), []);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("All");

  const categories = [
    "All",
    "Basics",
    "Bidirectional Pointers",
    "Operations & Edge Cases",
    "Performance & Applications",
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
              AI Tutor — Doubly Linked List Guide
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
          Offline Curated Doubly Linked List Tutor
        </div>
        <p className="leading-relaxed">
          Live AI is not connected yet. Verified offline explanations, memory walkthroughs, and pointer debugging hints are provided below. The underlying architecture is wired for future Gemini API integration.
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

      {/* Interactive Q&A Accordion Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
        {/* Prompts Column */}
        <div className="space-y-2">
          {visible.map((p) => {
            const isSelected = p.id === activeId;
            const isAsked = askedIds.includes(p.id);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePick(p.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-between gap-3 shadow-xs",
                  isSelected
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--text-primary)] ring-1 ring-[var(--accent-cyan)]/40"
                    : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]",
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                      {p.category}
                    </span>
                    {isAsked && (
                      <CheckCircle2 className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="font-medium text-[var(--text-primary)] leading-snug">{p.prompt}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Answer Viewer Column */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-4">
          {selected ? (
            <div className="space-y-4 text-xs sm:text-sm">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--accent-cyan)]">
                  {selected.category}
                </span>
                <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
                  {selected.prompt}
                </h3>
              </div>

              {/* Short summary highlight */}
              <div className="rounded-xl border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan-subtle)]/20 p-3 text-xs font-medium text-[var(--text-primary)]">
                {selected.shortAnswer}
              </div>

              {/* Detailed Explanation */}
              <div className="space-y-2 text-[var(--text-secondary)] leading-relaxed">
                <span className="font-bold text-[var(--text-primary)] block text-xs uppercase tracking-wider">
                  Detailed Explanation:
                </span>
                <p className="whitespace-pre-line">{selected.detailedExplanation}</p>
              </div>

              {/* Analogy if available */}
              {selected.analogy && (
                <div className="rounded-xl border border-[var(--secondary-subtle)] bg-[var(--secondary-subtle)]/15 p-3 text-xs text-[var(--text-primary)]">
                  <span className="font-bold text-[var(--secondary)] block mb-1">
                    Mental Analogy:
                  </span>
                  <p className="text-[var(--text-secondary)]">{selected.analogy}</p>
                </div>
              )}

              {/* Code snippet if available */}
              {selected.codeExample && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Pointer Manipulation Example:
                  </span>
                  <pre className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 font-mono text-xs text-[var(--accent-cyan)] overflow-x-auto leading-relaxed">
                    {selected.codeExample}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center text-xs text-[var(--text-muted)] space-y-2">
              <Bot className="h-8 w-8 text-[var(--border-strong)] mx-auto" />
              <p>Select any concept on the left to reveal the curated tutor response.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
