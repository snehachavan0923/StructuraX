import * as React from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  tone?: "default" | "nav";
}

export function Breadcrumbs({ items, className, tone = "default" }: BreadcrumbsProps) {
  if (!items.length) return null;

  const isNav = tone === "nav";

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex min-w-0 items-center text-xs font-medium",
        isNav ? "text-[var(--nav-fg-muted)]" : "text-[var(--text-muted)]",
        className,
      )}
    >
      <ol className="flex min-w-0 items-center space-x-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <React.Fragment key={item.label}>
              {index > 0 && (
                <ChevronRight
                  className={cn(
                    "h-3 w-3 flex-shrink-0 opacity-60",
                    isNav ? "text-[var(--nav-fg-muted)]" : "text-[var(--text-muted)]",
                  )}
                />
              )}
              <li className={cn("flex min-w-0 items-center", isLast && "max-w-[220px]")}>
                {item.href && !isLast ? (
                  <Link
                    to={item.href}
                    className={cn(
                      "truncate transition-colors",
                      isNav
                        ? "hover:text-[var(--nav-fg)]"
                        : "hover:text-[var(--text-primary)]",
                    )}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    className={cn(
                      "truncate",
                      isLast
                        ? isNav
                          ? "font-semibold text-[var(--nav-fg)]"
                          : "font-semibold text-[var(--text-primary)]"
                        : isNav
                          ? "text-[var(--nav-fg-secondary)]"
                          : "text-[var(--text-secondary)]",
                    )}
                    aria-current={isLast ? "page" : undefined}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
