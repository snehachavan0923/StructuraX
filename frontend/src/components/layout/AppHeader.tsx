import * as React from "react";
import { Activity, LogIn, LogOut, Menu, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { ThemeToggle } from "../ui/theme-toggle";
import { Breadcrumbs, type BreadcrumbItem } from "../ui/breadcrumbs";
import { Button } from "../ui/button";
import { CURRICULUM_TOPICS } from "../../data/navigation";
import { fetchHealth, type HealthResponse } from "../../lib/api";

export interface AppHeaderProps {
  onToggleMobileNav?: () => void;
}

export function AppHeader({ onToggleMobileNav }: AppHeaderProps) {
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
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-[var(--border-default)] bg-[var(--surface-sidebar)]/80 px-4 backdrop-blur-md transition-colors">
      <div className="flex items-center gap-3">
        {onToggleMobileNav && (
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Open navigation menu"
            className="md:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <Link to="/" className="flex items-center gap-2 mr-2">
          <div className="h-7 w-7 rounded-lg bg-[var(--primary)]/15 border border-[var(--primary)]/30 flex items-center justify-center text-[var(--primary)] font-bold text-xs">
            SX
          </div>
          <span className="font-semibold text-sm tracking-tight text-[var(--text-primary)] hidden sm:inline">
            StructuraX
          </span>
        </Link>

        <div className="hidden sm:block h-4 w-px bg-[var(--border-subtle)]" />

        <div className="hidden sm:block">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* C Engine connection status indicator */}
        <div
          title={isEngineHealthy ? "Native C DSA Engine: Online" : "Native C DSA Engine: Offline / Initializing"}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--surface-panel)] border border-[var(--border-default)]"
        >
          <Activity
            className={`h-3.5 w-3.5 ${
              isEngineHealthy ? "text-[var(--success)]" : "text-[var(--warning)] animate-pulse"
            }`}
          />
          <span className="hidden md:inline text-[var(--text-secondary)]">C-Engine</span>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isEngineHealthy ? "bg-[var(--success)]" : "bg-[var(--warning)]"
            }`}
          />
        </div>

        <ThemeToggle variant="buttons" />

        {isConfigured && (
          <div className="flex items-center gap-1.5">
            {isLoading ? (
              <span className="h-8 w-20 animate-pulse rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)]" />
            ) : isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
                  title="Open Student Profile"
                >
                  {studentProfile?.picture || user?.picture ? (
                    <img
                      src={studentProfile?.picture || user?.picture}
                      alt={studentProfile?.name || user?.name || "Student avatar"}
                      referrerPolicy="no-referrer"
                      className="h-4 w-4 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[var(--primary)]" />
                  )}
                  <span className="hidden lg:inline max-w-[120px] truncate">
                    {studentProfile?.name || user?.name || user?.email || "Student"}
                  </span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="iconSm"
                  aria-label="Sign out"
                  title="Sign out"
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
