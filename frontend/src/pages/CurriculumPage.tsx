import * as React from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CURRICULUM_TOPICS } from "../data/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useProgressStore } from "../stores/progress-store";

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
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Header with search and filters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
              Topic Discovery Map
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            DSA Curriculum
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Explore data structures by conceptual domain. Jump directly into any interactive studio to study concepts, step through animations, and solve prediction challenges.
          </p>
        </div>

        {/* Search input */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics (e.g. Linked List)..."
              aria-label="Search curriculum topics"
              className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5 text-xs">
            {(["all", "ready", "planned"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedFilter(filter)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                  selectedFilter === filter
                    ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold shadow-xs"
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
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] overflow-hidden shadow-xs"
            >
              {/* Category Header Bar with Collapse Toggle */}
              <div
                onClick={() => toggleCategory(category.id)}
                className="flex items-center justify-between p-4 sm:p-5 bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] cursor-pointer select-none hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-[var(--surface-elevated)] text-[var(--primary)]">
                    {Icon && <Icon className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-[var(--text-primary)]">
                        {category.title}
                      </h2>
                      {hasReadyTopic && (
                        <Badge variant="cyan" className="text-[10px] hidden sm:inline-flex">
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
                  <span className="text-xs hidden sm:inline">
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
                <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {category.subtopics?.map((sub) => {
                    const isSaved = savedTopics.includes(sub.id);
                    const completedCount = completedStages[sub.id]?.length || 0;

                    return (
                      <Card
                        key={sub.id}
                        className="hover:border-[var(--primary)]/40 transition-all flex flex-col justify-between bg-[var(--surface-elevated)]"
                      >
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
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
                                className={isSaved ? "text-[var(--secondary)]" : "text-[var(--text-muted)]"}
                              >
                                <Bookmark className="h-3.5 w-3.5" fill={isSaved ? "currentColor" : "none"} />
                              </Button>
                            </div>
                          </div>

                          <CardTitle className="text-base font-semibold text-[var(--text-primary)] mt-1">
                            <Link
                              to={sub.path}
                              className="hover:text-[var(--primary)] transition-colors"
                            >
                              {sub.title}
                            </Link>
                          </CardTitle>

                          <CardDescription className="text-xs leading-relaxed mt-1">
                            {sub.isReady
                              ? "Complete 8-stage interactive learning workspace: concept, animation, try-it, prediction, debugging, quiz, AI tutor, and progress."
                              : "Comprehensive curriculum module scheduled in future roadmap delivery."}
                          </CardDescription>
                        </CardHeader>

                        <CardContent className="p-4 pt-2">
                          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              {completedCount > 0 ? `${completedCount} / 8 stages done` : "0 / 8 stages"}
                            </span>

                            <Link to={sub.path}>
                              <Button
                                variant={sub.isReady ? "primary" : "outline"}
                                size="sm"
                                className="h-7 text-xs"
                              >
                                {sub.isReady ? "Launch Studio" : "Inspect Track"} <ArrowRight className="h-3 w-3 ml-1" />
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
