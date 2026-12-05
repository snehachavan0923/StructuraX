import { ArrowRight, Compass, LogIn } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { Button } from "../ui/button";

export function FinalCTA() {
  const { isAuthenticated, loginWithGoogle } = useAuthSession();
  const prefersReduced = useReducedMotion();

  const scrollToTopics = () => {
    document
      .getElementById("topics")
      ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  };

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="sx-hero-backdrop relative overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-6 py-12 text-center shadow-lg sm:px-12 sm:py-16">
          <div className="sx-landing-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />

          <div className="relative z-10 mx-auto max-w-2xl space-y-5">
            <span className="inline-block rounded-full border border-[var(--primary)]/30 bg-[var(--primary-subtle)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
              Ready When You Are
            </span>

            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Stop Memorizing. Start Understanding.
            </h2>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Explore data structures, experiment with operations, and build a stronger understanding
              of algorithms.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button variant="primary" size="lg">
                    Continue Learning
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => void loginWithGoogle("/dashboard")}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Start Learning
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}

              <Button type="button" variant="outline" size="lg" onClick={scrollToTopics}>
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore Topics
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
