import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { CURRICULUM_TOPICS, MAIN_NAV_ITEMS } from "../../data/navigation";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";

export interface AppSidebarProps {
  className?: string;
  onItemClick?: () => void;
}

export function AppSidebar({ className, onItemClick }: AppSidebarProps) {
  const location = useLocation();

  // Track expanded categories
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const cat of CURRICULUM_TOPICS) {
      initial[cat.id] = cat.isExpandedDefault ?? false;
      // Auto-expand if current route is within this category
      if (cat.subtopics?.some((sub) => sub.path === location.pathname)) {
        initial[cat.id] = true;
      }
    }
    return initial;
  });

  const toggleCategory = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-[var(--border-default)] bg-[var(--surface-sidebar)] text-[var(--text-primary)] transition-colors select-none",
        className,
      )}
    >
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Main section: Dashboard & Curriculum */}
        <div className="space-y-1">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.id}
                to={item.path || "#"}
                onClick={onItemClick}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[var(--primary-subtle)] text-[var(--primary)] font-semibold shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]",
                )}
              >
                {Icon && <Icon className="h-4 w-4" />}
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>

        {/* Curriculum Hierarchy Section */}
        <div className="space-y-2">
          <div className="px-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            DSA Topics
          </div>

          <div className="space-y-1">
            {CURRICULUM_TOPICS.map((category) => {
              const Icon = category.icon;
              const isCatExpanded = !!expanded[category.id];
              const hasSubtopics = category.subtopics && category.subtopics.length > 0;
              const isCategoryActive = category.subtopics?.some((s) => s.path === location.pathname);

              return (
                <div key={category.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    className={cn(
                      "flex w-full items-center justify-between px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                      isCategoryActive
                        ? "text-[var(--text-primary)] font-semibold bg-[var(--surface-panel)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]",
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      {Icon && <Icon className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
                      <span>{category.title}</span>
                    </div>
                    {hasSubtopics && (
                      <span className="text-[var(--text-muted)]">
                        {isCatExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                    )}
                  </button>

                  {/* Subtopics */}
                  {hasSubtopics && isCatExpanded && (
                    <div className="pl-6 pr-1 py-0.5 space-y-0.5 border-l border-[var(--border-subtle)] ml-4 mt-0.5">
                      {category.subtopics?.map((sub) => {
                        const isSubActive = location.pathname === sub.path;

                        return (
                          <Link
                            key={sub.id}
                            to={sub.path}
                            onClick={onItemClick}
                            className={cn(
                              "flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors",
                              isSubActive
                                ? "bg-[var(--primary-subtle)] text-[var(--primary)] font-medium"
                                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]",
                            )}
                          >
                            <span className="truncate">{sub.title}</span>
                            {sub.badge && (
                              <Badge variant="default" className="text-[10px] px-1.5 py-0">
                                {sub.badge}
                              </Badge>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div className="p-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] flex items-center justify-between">
        <span>C11 Engine • v1.0.0</span>
        <span className="flex items-center gap-1 text-[var(--accent-cyan)] font-mono">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)] inline-block" />
          Native
        </span>
      </div>
    </aside>
  );
}
