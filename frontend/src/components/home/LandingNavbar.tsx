import * as React from "react";
import { motion } from "framer-motion";
import { LayoutDashboard, LogIn, LogOut, Menu, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { cn } from "../../lib/utils";
import { StructuraXLogo } from "../brand/StructuraXLogo";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";

interface NavSectionItem {
  id: string;
  label: string;
  href: string;
}

const LANDING_NAV_SECTIONS: NavSectionItem[] = [
  { id: "hero", label: "Home", href: "/#hero" },
  { id: "features", label: "Features", href: "/#features" },
  { id: "topics", label: "Explore Topics", href: "/#topics" },
  { id: "how-it-works", label: "How It Works", href: "/#how-it-works" },
  { id: "about", label: "About", href: "/#about" },
];

export function LandingNavbar() {
  const { isAuthenticated, isLoading, loginWithGoogle, logout } = useAuthSession();
  const prefersReduced = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = React.useState<string>("hero");
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (location.pathname !== "/" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const sectionIds = LANDING_NAV_SECTIONS.map((s) => s.id);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [location.pathname]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const handleSectionNavigation = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    setActiveSection(sectionId);

    if (location.pathname !== "/") {
      navigate("/");
      window.setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
      }, 120);
      return;
    }

    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--nav-border)] bg-[var(--nav-bg-translucent)] backdrop-blur-md shadow-[var(--nav-shadow)] transition-colors">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" aria-label="StructuraX Home" className="shrink-0">
            <StructuraXLogo size="md" tone="nav" />
          </Link>
        </div>

        {/* Desktop Center Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {LANDING_NAV_SECTIONS.map((item) => {
            const isActive = location.pathname === "/" && activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleSectionNavigation(e, item.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "text-[var(--nav-fg)] font-semibold"
                    : "text-[var(--nav-fg-secondary)] hover:text-[var(--nav-fg)] hover:bg-[var(--nav-surface-hover)]",
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="landing-nav-active-pill"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 360, damping: 32 }
                    }
                    className="absolute inset-0 -z-10 rounded-lg bg-[var(--nav-active)] ring-1 ring-[var(--nav-active-border)]"
                    aria-hidden="true"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <ThemeToggle variant="buttons" tone="nav" />

          <div className="hidden sm:flex items-center gap-2">
            {isLoading ? (
              <span className="h-9 w-28 animate-pulse rounded-lg bg-[var(--nav-chip-bg)] border border-[var(--nav-chip-border)]" />
            ) : isAuthenticated ? (
              <>
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                    Continue Learning
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Logout"
                  onClick={() => void logout()}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Login"
                  onClick={() => void loginWithGoogle("/dashboard")}
                >
                  Login
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  aria-label="Get Started"
                  onClick={() => void loginWithGoogle("/dashboard")}
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Get Started
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)] text-[var(--nav-fg)] hover:bg-[var(--nav-surface-hover)] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="landing-mobile-menu"
          className="lg:hidden border-t border-[var(--nav-border)] bg-[var(--nav-bg)] px-4 py-4 space-y-3"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {LANDING_NAV_SECTIONS.map((item) => {
              const isActive = location.pathname === "/" && activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionNavigation(e, item.id)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[var(--nav-active)] text-[var(--nav-fg)] font-semibold"
                      : "text-[var(--nav-fg-secondary)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]",
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--nav-border)] sm:hidden">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" className="w-full">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Continue Learning
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void loginWithGoogle("/dashboard");
                  }}
                >
                  Login
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void loginWithGoogle("/dashboard");
                  }}
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
