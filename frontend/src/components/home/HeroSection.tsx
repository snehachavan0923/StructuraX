import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Compass, LogIn } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { InteractiveDSAUniverse } from "./InteractiveDSAUniverse";

export function HeroSection() {
  const { isAuthenticated, isLoading, loginWithGoogle } = useAuthSession();
  const prefersReduced = useReducedMotion();

  const scrollToTopics = () => {
    const el = document.getElementById("topics");
    el?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  };

  return (
    <section
      id="hero"
      className="sx-hero-backdrop relative overflow-hidden border-b border-[var(--border-subtle)]"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
        {/* Left Copy Column */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 lg:col-span-5"
        >
          <Badge variant="cyan" className="px-3 py-1 text-[11px] tracking-wider uppercase">
            An Interactive Way to Master DSA
          </Badge>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.85rem] lg:leading-[1.12]">
            Understand Data Structures.{" "}
            <span className="text-[var(--primary)]">See Algorithms Come Alive.</span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Go beyond memorizing code. Explore data structures through interactive animations,
            experiment with operations, predict the next step, and understand how algorithms actually
            work.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isLoading ? (
              <span className="h-10 w-36 animate-pulse rounded-lg bg-[var(--surface-elevated)]" />
            ) : isAuthenticated ? (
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
              Explore DSA Topics
            </Button>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[var(--text-secondary)]">
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              12 Interactive Studios
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              8-Stage Guided Mastery
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
              Deterministic C11 Traces
            </li>
          </ul>
        </motion.div>

        {/* Right Interactive DSA Universe Column */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:col-span-7"
        >
          <InteractiveDSAUniverse />
        </motion.div>
      </div>
    </section>
  );
}
