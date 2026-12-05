import { Link } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { StructuraXLogo } from "../brand/StructuraXLogo";

export function LandingFooter() {
  const { isAuthenticated, loginWithGoogle } = useAuthSession();
  const prefersReduced = useReducedMotion();

  const scrollToSection = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  };

  return (
    <footer className="border-t border-[var(--border-default)] bg-[var(--surface-sidebar)]/60">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <Link to="/" aria-label="StructuraX Home">
            <StructuraXLogo size="sm" />
          </Link>
          <p className="max-w-sm text-xs text-[var(--text-secondary)]">
            Animation-first visual Data Structures and Algorithms learning platform.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("hero");
            }}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Home
          </a>
          <a
            href="#features"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("features");
            }}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Features
          </a>
          <a
            href="#topics"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("topics");
            }}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Explore Topics
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("about");
            }}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            About
          </a>
          {isAuthenticated ? (
            <Link to="/dashboard" className="text-[var(--primary)] hover:underline">
              Dashboard
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => void loginWithGoogle("/dashboard")}
              className="text-[var(--primary)] hover:underline cursor-pointer"
            >
              Login
            </button>
          )}
        </nav>

        <p className="text-xs text-[var(--text-muted)]">
          © 2026 StructuraX. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
