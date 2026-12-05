import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { CURRICULUM_TOPICS, MAIN_NAV_ITEMS } from "../../data/navigation";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { StructuraXLogo } from "../brand/StructuraXLogo";

export interface AppSidebarProps {
  className?: string;
  onItemClick?: () => void;
}

export function AppSidebar({ className, onItemClick }: AppSidebarProps) {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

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

  const readyTopicCount = CURRICULUM_TOPICS.reduce(
    (acc, cat) => acc + (cat.subtopics?.filter((sub) => sub.isReady).length ?? 0),
    0,
  );

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-[var(--nav-border)] bg-[var(--nav-bg)] text-[var(--nav-fg)] shadow-[var(--nav-shadow)] transition-colors select-none",
        className,
      )}
    >
      {/* Brand */}
      <Link
        to="/dashboard"
        onClick={onItemClick}
        aria-label="StructuraX Dashboard"
        className="group flex items-center gap-3 border-b border-[var(--nav-border)] px-4 py-4 transition-colors hover:bg-[var(--nav-surface-hover)]"
      >
        <div className="min-w-0">
          <StructuraXLogo size="md" tone="nav" />
          <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--nav-fg-muted)]">
            Visual DSA Studio
          </p>
        </div>
      </Link>

      <div className="sx-nav-scrollbar flex-1 overflow-y-auto px-3 py-4">
        {/* Primary navigation */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.id}
                to={item.path || "#"}
                onClick={onItemClick}
                data-active={isActive}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "sx-nav-item group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                  isActive ? "font-semibold" : "text-[var(--nav-fg-secondary)]",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md transition-colors",
                    isActive
                      ? "bg-[var(--nav-accent-subtle)] text-[var(--nav-accent)]"
                      : "bg-[var(--nav-chip-bg)] text-[var(--nav-fg-muted)] group-hover:text-[var(--nav-fg)]",
                  )}
                >
                  {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                </span>
                <span className="truncate">{item.title}</span>
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--nav-accent)] shadow-[var(--nav-dot-shadow)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Curriculum hierarchy */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--nav-fg-muted)]">
              DSA Topics
            </span>
            <span className="rounded-full border border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--nav-fg-secondary)]">
              {readyTopicCount}
            </span>
          </div>

          <div className="space-y-0.5">
            {CURRICULUM_TOPICS.map((category) => {
              const Icon = category.icon;
              const isCatExpanded = !!expanded[category.id];
              const hasSubtopics = category.subtopics && category.subtopics.length > 0;
              const isCategoryActive = category.subtopics?.some((s) => s.path === location.pathname);

              return (
                <div key={category.id}>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    aria-expanded={isCatExpanded}
                    data-active={isCategoryActive}
                    className={cn(
                      "sx-nav-item flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium",
                      isCategoryActive
                        ? "font-semibold"
                        : "text-[var(--nav-fg-secondary)]",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {Icon && (
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 flex-shrink-0 transition-colors",
                            isCategoryActive
                              ? "text-[var(--nav-accent)]"
                              : "text-[var(--nav-fg-muted)]",
                          )}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{category.title}</span>
                    </span>
                    {hasSubtopics && (
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 flex-shrink-0 text-[var(--nav-fg-muted)] transition-transform duration-200",
                          isCatExpanded ? "rotate-0" : "-rotate-90",
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {hasSubtopics && isCatExpanded && (
                      <motion.div
                        key={`${category.id}-subtopics`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <div className="ml-4 mt-0.5 space-y-0.5 border-l border-[var(--nav-border)] py-0.5 pl-2">
                          {category.subtopics?.map((sub) => {
                            const isSubActive = location.pathname === sub.path;

                            return (
                              <Link
                                key={sub.id}
                                to={sub.path}
                                onClick={onItemClick}
                                data-active={isSubActive}
                                aria-current={isSubActive ? "page" : undefined}
                                className={cn(
                                  "sx-nav-subitem flex items-center justify-between gap-2 rounded-md py-1.5 pl-5 pr-2 text-[11px]",
                                  isSubActive
                                    ? "font-semibold"
                                    : "text-[var(--nav-fg-secondary)]",
                                )}
                              >
                                <span className="truncate">{sub.title}</span>
                                {sub.badge && (
                                  <Badge
                                    variant="default"
                                    className="border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] px-1.5 py-0 text-[9px] text-[var(--nav-fg-secondary)]"
                                  >
                                    {sub.badge}
                                  </Badge>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer status */}
      <div className="border-t border-[var(--nav-border)] px-4 py-3">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-medium uppercase tracking-wider text-[var(--nav-fg-muted)]">
            C11 Engine
          </span>
          <span className="flex items-center gap-1.5 font-mono font-medium text-[var(--nav-accent)]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--nav-accent)] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--nav-accent)]" />
            </span>
            Native
          </span>
        </div>
        <div className="mt-1 font-mono text-[10px] text-[var(--nav-fg-muted)]">v1.0.0 • 8-Stage Studio</div>
      </div>
    </aside>
  );
}
