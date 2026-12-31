import * as React from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Compass,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CURRICULUM_TOPICS } from "../data/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useProgressStore } from "../stores/progress-store";
import { LEARNING_STAGES } from "../components/studio/TopicWorkspaceLayout";

export default function CurriculumPage() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedFilter, setSelectedFilter] = React.useState<"all" | "ready" | "planned">("all");
  const [collapsedCategories, setCollapsedCategories] = React.useState<Record<string, boolean>>({});

  const { savedTopics, toggleSaveTopic, completedStages } = useProgressStore();

  const toggleCategory = (id: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Filtered topics
  const filteredCategories = React.useMemo(() => {
    return CURRICULUM_TOPICS.map((category) => {
      const filteredSubs = category.subtopics?.filter((sub) => {
        const matchesQuery =
          sub.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          category.title.toLowerCase().includes(searchQuery.toLowerCase());

        if (!matchesQuery) return false;

        if (selectedFilter === "ready") return !!sub.isReady;
        if (selectedFilter === "planned") return !sub.isReady;
        return true;
      });

      return {
        ...category,
        subtopics: filteredSubs,
      };
    }).filter((category) => (category.subtopics?.length ?? 0) > 0 || searchQuery === "");
  }, [searchQuery, selectedFilter]);

  return (
    <div className="sx-page space-y-8">
      {/* 1. Header with search and filters */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[var(--primary)]/20 bg-[var(--primary-subtle)] px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
              <Compass className="h-3 w-3" />
              Topic Discovery Map
            </span>
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              DSA Curriculum
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)]">
              Explore data structures by conceptual domain. Jump directly into any interactive studio
              to study concepts, step through animations, and solve prediction challenges.
            </p>
          </div>
        </div>

        {/* Search input */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics (e.g. Linked List)..."
              aria-label="Search curriculum topics"
              className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs shadow-inner">
            {(["all", "ready", "planned"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedFilter(filter)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  selectedFilter === filter
                    ? "bg-[var(--surface-panel)] text-[var(--primary)] font-semibold shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Categorized Topic Tracks */}
      <div className="space-y-6">
        {filteredCategories.map((category) => {
          const Icon = category.icon;
          const isCollapsed = !!collapsedCategories[category.id];
          const hasReadyTopic = category.subtopics?.some((s) => s.isReady);

          return (
            <div
              key={category.id}
              className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] shadow-[var(--shadow-card)]"
            >
              {/* Category Header Bar with Collapse Toggle */}
              <div
                onClick={() => toggleCategory(category.id)}
                className="flex cursor-pointer select-none items-center justify-between border-b border-[var(--border-subtle)] bg-gradient-to-r from-[var(--surface-subtle)] to-[var(--surface-panel)] p-4 transition-colors hover:from-[var(--interactive-hover)] sm:p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--primary-subtle)] to-[var(--secondary-subtle)] text-[var(--primary)] ring-1 ring-[var(--border-subtle)]">
                    {Icon && <Icon className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                        {category.title}
                      </h2>
                      {hasReadyTopic && (
                        <Badge variant="cyan" className="hidden text-[10px] sm:inline-flex">
                          Studio Active
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                      {category.subtopics?.length || 0} topic modules
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <span className="hidden text-xs sm:inline">
                    {isCollapsed ? "Expand" : "Collapse"}
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </div>
              </div>

              {/* Subtopics Grid (when expanded) */}
              {!isCollapsed && (
                <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">
                  {category.subtopics?.map((sub) => {
                    const isSaved = savedTopics.includes(sub.id);
                    // Ignore legacy stage ids (e.g. the removed "tutor" stage)
                    const completedCount = (completedStages[sub.id] ?? []).filter((id) =>
                      LEARNING_STAGES.some((st) => st.id === id),
                    ).length;
                    const progressPct = Math.round(
                      (completedCount / LEARNING_STAGES.length) * 100,
                    );

                    return (
                      <Card
                        key={sub.id}
                        className="group flex flex-col justify-between bg-[var(--surface-panel)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:shadow-[var(--shadow-elevated)]"
                      >
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                              {category.title}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {sub.isReady ? (
                                <Badge variant="cyan" className="text-[10px]">
                                  Interactive
                                </Badge>
                              ) : (
                                <Badge variant="default" className="text-[10px]">
                                  {sub.badge || "Planned"}
                                </Badge>
                              )}
                              <Button
                                variant="ghost"
                                size="iconSm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  toggleSaveTopic(sub.id);
                                }}
                                title={isSaved ? "Remove bookmark" : "Save topic"}
                                className={
                                  isSaved ? "text-[var(--secondary)]" : "text-[var(--text-muted)]"
                                }
                              >
                                <Bookmark
                                  className="h-3.5 w-3.5"
                                  fill={isSaved ? "currentColor" : "none"}
                                />
                              </Button>
                            </div>
                          </div>

                          <CardTitle className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                            <Link
                              to={sub.path}
                              className="transition-colors hover:text-[var(--primary)]"
                            >
                              {sub.title}
                            </Link>
                          </CardTitle>

                          <CardDescription className="mt-1 text-xs leading-relaxed">
                            {sub.isReady
                              ? "Complete 8-stage interactive learning workspace: concept, animation, try-it, prediction, debugging, quiz, AI tutor, and progress."
                              : "Comprehensive curriculum module scheduled in future roadmap delivery."}
                          </CardDescription>
                        </CardHeader>

                        <CardContent className="p-4 pt-2">
                          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent-cyan)] transition-all duration-500"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {completedCount > 0
                                ? `${completedCount} / ${LEARNING_STAGES.length} stages done`
                                : `0 / ${LEARNING_STAGES.length} stages`}
                            </span>

                            <Link to={sub.path}>
                              <Button
                                variant={sub.isReady ? "primary" : "outline"}
                                size="sm"
                                className="h-7 text-xs"
                              >
                                {sub.isReady ? "Launch Studio" : "Inspect Track"}{" "}
                                <ArrowRight className="ml-1 h-3 w-3" />
                              </Button>
                            </Link>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
