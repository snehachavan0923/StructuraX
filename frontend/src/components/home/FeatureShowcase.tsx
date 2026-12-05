import { motion } from "framer-motion";
import {
  BookOpen,
  Bot,
  Bug,
  HelpCircle,
  LineChart,
  MousePointerClick,
  PlayCircle,
  Trophy,
} from "lucide-react";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { cn } from "../../lib/utils";

interface FeatureItem {
  num: string;
  title: string;
  description: string;
  accent: "blue" | "cyan" | "violet" | "emerald";
  icon: typeof BookOpen;
  featured?: boolean;
  tag: string;
}

const FEATURES: FeatureItem[] = [
  {
    num: "01",
    title: "Learn Concepts Visually",
    description:
      "Understand data structures through simple explanations, memory diagrams, and clear visual analogies.",
    accent: "blue",
    icon: BookOpen,
    featured: true,
    tag: "Concept Stage",
  },
  {
    num: "02",
    title: "Watch Step-by-Step Animations",
    description:
      "See how operations modify nodes, pointers, and trees through synchronized animation traces.",
    accent: "cyan",
    icon: PlayCircle,
    featured: true,
    tag: "Algorithm Panel",
  },
  {
    num: "03",
    title: "Try It Yourself",
    description:
      "Experiment directly with insert, delete, traverse, and search operations and inspect results immediately.",
    accent: "violet",
    icon: MousePointerClick,
    tag: "Interactive Lab",
  },
  {
    num: "04",
    title: "Predict the Next Step",
    description:
      "Pause before a pointer changes and test your intuition by predicting what the algorithm will do next.",
    accent: "blue",
    icon: HelpCircle,
    tag: "Active Recall",
  },
  {
    num: "05",
    title: "Debugging Challenges",
    description:
      "Identify broken links, cycle bugs, or boundary errors and understand why an operation fails.",
    accent: "emerald",
    icon: Bug,
    tag: "Error Diagnosis",
  },
  {
    num: "06",
    title: "Contextual AI Tutor",
    description:
      "Explore guided questions, intuition builders, and hints grounded strictly in the topic you are studying.",
    accent: "violet",
    icon: Bot,
    tag: "Guided Hints",
  },
  {
    num: "07",
    title: "Topic-Wise Quizzes",
    description:
      "Validate your understanding with focused concept and complexity quizzes featuring immediate explanations.",
    accent: "cyan",
    icon: Trophy,
    tag: "Knowledge Check",
  },
  {
    num: "08",
    title: "Track Your Progress",
    description:
      "Monitor completed stages, operations practiced, and quiz mastery across every DSA topic.",
    accent: "emerald",
    icon: LineChart,
    tag: "Mastery Sync",
  },
];

const ACCENT_STYLES: Record<FeatureItem["accent"], string> = {
  blue: "bg-[var(--primary-subtle)] text-[var(--primary)] border-[var(--primary)]/25",
  cyan: "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border-[var(--accent-cyan)]/25",
  violet: "bg-[var(--secondary-subtle)] text-[var(--secondary)] border-[var(--secondary)]/25",
  emerald: "bg-[var(--success-subtle)] text-[var(--success)] border-[var(--success)]/25",
};

export function FeatureShowcase() {
  const prefersReduced = useReducedMotion();

  return (
    <section id="features" className="py-16 sm:py-20 border-b border-[var(--border-subtle)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Why Learners Switch to Visual Studios
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Built Around Active Algorithm Comprehension
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Every StructuraX module pairs deterministic state transitions with hands-on challenges so
            you learn why every pointer moves.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.num}
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: prefersReduced ? 0 : Math.min(index * 0.04, 0.25) }}
                data-ui="card"
                data-interactive="true"
                className={cn(
                  "group relative flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 transition-all hover:border-[var(--border-strong)] hover:-translate-y-0.5",
                  feature.featured && "lg:col-span-2 bg-gradient-to-br from-[var(--surface-panel)] to-[var(--surface-subtle)]",
                )}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105",
                        ACCENT_STYLES[feature.accent],
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
                      {feature.num} • {feature.tag}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13px]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
