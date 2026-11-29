import * as React from "react";
import { Bot, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { offlineMemoryTutorAdapter } from "./memoryData";

export interface TutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function TutorStage({ askedIds, onExplorePrompt }: TutorStageProps) {
  const prompts = React.useMemo(() => offlineMemoryTutorAdapter.listPrompts(), []);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [filterCat, setFilterCat] = React.useState<string>("All");

  const categories = ["All", "Allocation", "Safety", "Architecture", "Debugging"];
  const visiblePrompts = prompts.filter(
    (p) => filterCat === "All" || p.category === filterCat,
  );

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Memory Allocation Study Tutor
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {askedIds.length} / {prompts.length} questions explored
            </p>
          </div>
        </div>
        <Badge variant="default" className="text-[10px]">
          Curated Offline Guide • Live AI Not Connected
        </Badge>
      </div>

      {/* Explicit Offline Notice */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] px-4 py-3 text-left text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
        <Sparkles className="h-4 w-4 text-[var(--accent-cyan)] flex-shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Live AI is not connected yet. Select any question below to read a curated, beginner-friendly explanation grounded in this topic.
        </span>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={cn(
              "px-3 py-1 rounded-md border text-xs cursor-pointer transition-colors",
              filterCat === cat
                ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-semibold"
                : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Curated Interactive Prompts */}
      <div className="w-full space-y-2.5 text-left">
        {visiblePrompts.map((item) => {
          const isOpen = activeId === item.id;
          const isExplored = askedIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={cn(
                "rounded-xl border bg-[var(--surface-panel)] transition-colors",
                isOpen ? "border-[var(--accent-cyan)]/60" : "border-[var(--border-default)]",
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  const next = isOpen ? null : item.id;
                  setActiveId(next);
                  if (next) onExplorePrompt(next);
                }}
                className="w-full p-4 text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Badge variant="default" className="text-[9px] flex-shrink-0">
                    {item.category}
                  </Badge>
                  <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                    {item.question}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {isExplored && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                  )}
                  <ChevronRight
                    className={cn(
                      "h-4 w-4 text-[var(--text-muted)] transition-transform",
                      isOpen && "rotate-90 text-[var(--accent-cyan)]",
                    )}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5 text-xs sm:text-sm">
                  <p className="font-medium text-[var(--text-primary)]">{item.shortAnswer}</p>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {item.deepExplanation}
                  </p>
                  <div className="rounded-lg bg-[var(--surface-subtle)] px-3 py-2 text-xs font-mono text-[var(--accent-cyan)]">
                    Rule to Remember: {item.keyTakeaway}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
