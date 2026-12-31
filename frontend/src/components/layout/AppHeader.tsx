import * as React from "react";
import { Activity, LogIn, LogOut, Menu, PanelLeftClose, PanelLeftOpen, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { ThemeToggle } from "../ui/theme-toggle";
import { Breadcrumbs, type BreadcrumbItem } from "../ui/breadcrumbs";
import { Button } from "../ui/button";
import { CURRICULUM_TOPICS } from "../../data/navigation";
import { fetchHealth, type HealthResponse } from "../../lib/api";
import { cn } from "../../lib/utils";
import { StructuraXLogo } from "../brand/StructuraXLogo";

export interface AppHeaderProps {
  onToggleMobileNav?: () => void;
  /** When true the header slims down and hides breadcrumbs / engine chip. */
  focusMode?: boolean;
  /** Manual focus-mode control (sidebar collapse + header compaction). */
  onToggleFocus?: () => void;
}

export function AppHeader({ onToggleMobileNav, focusMode = false, onToggleFocus }: AppHeaderProps) {
  const location = useLocation();
  const [health, setHealth] = React.useState<HealthResponse | null>(null);
  const { isConfigured, isAuthenticated, isLoading, user, studentProfile, loginWithGoogle, logout } =
    useAuthSession();

  React.useEffect(() => {
    let isMounted = true;
    fetchHealth()
      .then((data) => {
        if (isMounted) setHealth(data);
      })
      .catch(() => {
        if (isMounted) setHealth(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Compute breadcrumbs dynamically
  const breadcrumbItems = React.useMemo<BreadcrumbItem[]>(() => {
    const path = location.pathname;
    if (path === "/") {
      return [{ label: "Home", active: true }];
    }
    if (path === "/dashboard") {
      return [{ label: "Dashboard", active: true }];
    }
    if (path === "/curriculum") {
      return [{ label: "Curriculum", active: true }];
    }
    if (path === "/login") {
      return [{ label: "Sign In", active: true }];
    }
    if (path === "/profile") {
      return [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Profile", active: true },
      ];
    }

    if (path.startsWith("/learn/")) {
      const topicSlug = path.replace("/learn/", "");
      let foundCategoryTitle = "Curriculum";
      let foundSubtopicTitle = topicSlug;

      for (const cat of CURRICULUM_TOPICS) {
        const sub = cat.subtopics?.find((s) => s.path === path || s.id === topicSlug);
        if (sub) {
          foundCategoryTitle = cat.title;
          foundSubtopicTitle = sub.title;
          break;
        }
      }

      return [
        { label: "Curriculum", href: "/curriculum" },
        { label: foundCategoryTitle },
        { label: foundSubtopicTitle, active: true },
      ];
    }

    const segments = path.split("/").filter(Boolean);
    return segments.map((seg, idx) => ({
      label: seg.charAt(0).toUpperCase() + seg.slice(1),
      href: idx < segments.length - 1 ? `/${segments.slice(0, idx + 1).join("/")}` : undefined,
      active: idx === segments.length - 1,
    }));
  }, [location.pathname]);

  const isEngineHealthy = health?.engine?.status === "healthy";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex w-full items-center justify-between border-b border-[var(--nav-border)] bg-[var(--nav-bg-translucent)] px-4 text-[var(--nav-fg)] shadow-[var(--nav-shadow)] backdrop-blur-md transition-[height,color] duration-200",
        focusMode ? "h-11" : "h-16",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {onToggleMobileNav && (
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Open navigation menu"
            className="md:hidden rounded-lg p-2 text-[var(--nav-fg-secondary)] transition-colors hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        {onToggleFocus && (
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
            title={focusMode ? "Exit focus mode (show sidebar)" : "Focus mode (hide sidebar)"}
            onClick={onToggleFocus}
            className="hidden shrink-0 text-[var(--nav-fg-secondary)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)] md:flex"
          >
            {focusMode ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        )}

        <Link
          to="/"
          aria-label="StructureX Home"
          className="mr-1 flex shrink-0 items-center transition-opacity hover:opacity-90"
        >
          <StructuraXLogo size="md" tone="nav" wordmarkClassName="hidden sm:flex" />
        </Link>

        <div className={cn("hidden h-5 w-px bg-[var(--nav-border)] sm:block", focusMode && "sm:hidden")} />

        {!focusMode && (
          <div className="hidden min-w-0 max-w-[240px] overflow-hidden md:block xl:max-w-[420px]">
            <Breadcrumbs items={breadcrumbItems} tone="nav" />
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {/* C Engine connection status indicator */}
        {!focusMode && (
          <div
            title={isEngineHealthy ? "Native C DSA Engine: Online" : "Native C DSA Engine: Offline / Initializing"}
            className="hidden items-center gap-1.5 rounded-lg border border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] px-2.5 py-1.5 font-mono text-xs xl:flex"
          >
            <Activity
              className={cn(
                "h-3.5 w-3.5",
                isEngineHealthy
                  ? "text-[var(--nav-status-online)]"
                  : "animate-pulse text-[var(--nav-status-pending)]",
              )}
            />
            <span className="hidden text-[var(--nav-fg-secondary)] md:inline">C-Engine</span>
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isEngineHealthy
                  ? "bg-[var(--nav-status-online)]"
                  : "bg-[var(--nav-status-pending)]",
              )}
            />
          </div>
        )}

        <ThemeToggle variant="buttons" tone="nav" />

        {isConfigured && (
          <div className="flex items-center gap-1.5">
            {isLoading ? (
              <span className="sx-skeleton h-8 w-20 rounded-lg border border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)]" />
            ) : isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-lg border border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--nav-fg)] transition-colors hover:border-[var(--nav-active-border)] hover:bg-[var(--nav-surface-hover)]"
                  title="Open Student Profile"
                >
                  {studentProfile?.picture || user?.picture ? (
                    <img
                      src={studentProfile?.picture || user?.picture}
                      alt={studentProfile?.name || user?.name || "Student avatar"}
                      referrerPolicy="no-referrer"
                      className="h-5 w-5 rounded-full object-cover ring-1 ring-[var(--nav-brand-ring)]"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--nav-accent-subtle)] text-[var(--nav-accent)]">
                      <User className="h-3 w-3" />
                    </span>
                  )}
                  <span className="hidden max-w-[120px] truncate lg:inline">
                    {studentProfile?.name || user?.name || user?.email || "Student"}
                  </span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="iconSm"
                  aria-label="Sign out"
                  title="Sign out"
                  className="text-[var(--nav-fg-secondary)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]"
                  onClick={() => void logout()}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Sign in with Google"
                className="border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] text-[var(--nav-fg)] hover:border-[var(--nav-active-border)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]"
                onClick={() => void loginWithGoogle(`${location.pathname}${location.search}`)}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign in with Google</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
