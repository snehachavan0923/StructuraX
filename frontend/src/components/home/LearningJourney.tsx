import * as React from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { cn } from "../../lib/utils";

interface JourneyStage {
  num: string;
  label: string;
  headline: string;
  explanation: string;
  studentAction: string;
  outcome: string;
}

const JOURNEY_STAGES: JourneyStage[] = [
  {
    num: "01",
    label: "Learn Concept",
    headline: "Build an intuitive mental model first",
    explanation:
      "Plain-English breakdowns, real-world analogies, and memory diagrams explain how nodes, indices, or pointers behave before touching code.",
    studentAction: "Read visual lessons & inspect node anatomy.",
    outcome: "Clarity on invariants & Big-O intuition.",
  },
  {
    num: "02",
    label: "Watch Animation",
    headline: "See algorithms trace step by step",
    explanation:
      "Play, pause, and scrub deterministic operation traces while the Algorithm Panel highlights the exact executing step in sync.",
    studentAction: "Step forward/backward through preset operations.",
    outcome: "Zero mystery around pointer rewiring.",
  },
  {
    num: "03",
    label: "Try It Yourself",
    headline: "Experiment directly on live structures",
    explanation:
      "Insert values, remove elements, trigger edge cases, or rebuild structures and watch the visual state update immediately.",
    studentAction: "Run custom inputs, presets & boundary cases.",
    outcome: "Hands-on muscle memory for structure behavior.",
  },
  {
    num: "04",
    label: "Predict Next Step",
    headline: "Forecast pointer mutations before reveal",
    explanation:
      "Pause at pivotal moments and predict which link changes first or where a search branches next before confirming the answer.",
    studentAction: "Select the next transition from visual options.",
    outcome: "Active recall replaces passive watching.",
  },
  {
    num: "05",
    label: "Debugging Lab",
    headline: "Diagnose intentionally broken structures",
    explanation:
      "Spot dangling pointers, severed tails, cycle traps, or violated heap/BST invariants and apply targeted fixes.",
    studentAction: "Inspect broken states and choose the valid repair.",
    outcome: "Strong debugging instincts for edge cases.",
  },
  {
    num: "06",
    label: "Topic Quiz",
    headline: "Check comprehension with instant feedback",
    explanation:
      "Answer curated conceptual and operational questions with immediate explanations for both right and wrong choices.",
    studentAction: "Complete topic questions & review explanations.",
    outcome: "Verified readiness before moving onward.",
  },
  {
    num: "07",
    label: "AI Tutor",
    headline: "Unpack subtle edge cases in context",
    explanation:
      "Explore guided study questions and conceptual hints scoped strictly to the topic and algorithm currently open.",
    studentAction: "Browse structured intuition prompts & hints.",
    outcome: "Deeper understanding of why designs work.",
  },
  {
    num: "08",
    label: "Progress Tracking",
    headline: "Authentic mastery synced to your account",
    explanation:
      "Track visited stages, practiced operations, solved challenges, and quiz scores backed by your student profile.",
    studentAction: "Review real progress & revisit incomplete stages.",
    outcome: "Honest visibility without fabricated scores.",
  },
];

export function LearningJourney() {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = React.useState(0);
  const activeStage = JOURNEY_STAGES[activeIndex] ?? JOURNEY_STAGES[0];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 border-b border-[var(--border-subtle)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            How StructuraX Works
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            One Guided Eight-Stage Learning Journey
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Every DSA topic follows the same structured progression—select any stage below to see
            how understanding builds step by step.
          </p>
        </div>

        {/* Desktop horizontal connected timeline + Mobile vertical selector */}
        <div className="space-y-6">
          <div className="relative">
            {/* Connector track (desktop) */}
            <div
              className="hidden lg:block absolute left-6 right-6 top-6 h-0.5 bg-[var(--border-default)]"
              aria-hidden="true"
            />

            <div
              role="tablist"
              aria-label="Eight-stage learning journey"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-8 lg:gap-2"
            >
              {JOURNEY_STAGES.map((stage, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={stage.num}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "relative z-10 flex items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer lg:flex-col lg:items-center lg:text-center",
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--primary-subtle)] shadow-sm"
                        : "border-[var(--border-default)] bg-[var(--surface-panel)] hover:border-[var(--border-strong)]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold transition-colors",
                        isSelected
                          ? "bg-[var(--primary)] text-[var(--primary-contrast)]"
                          : "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-default)]",
                      )}
                    >
                      {stage.num}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-semibold leading-tight",
                        isSelected ? "text-[var(--primary)]" : "text-[var(--text-primary)]",
                      )}
                    >
                      {stage.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stage Details Panel */}
          <motion.div
            key={activeStage.num}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            role="tabpanel"
            className="grid grid-cols-1 gap-6 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 shadow-sm md:grid-cols-12"
          >
            <div className="space-y-2 md:col-span-7">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--primary)]">
                <span>STAGE {activeStage.num}</span>
                <span>•</span>
                <span>{activeStage.label}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {activeStage.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeStage.explanation}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  What You Do
                </span>
                <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                  {activeStage.studentAction}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--success)] inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Learning Outcome
                </span>
                <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                  {activeStage.outcome}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
