import { Eye, Layers, Lightbulb, Terminal } from "lucide-react";

const PHILOSOPHY_PILLARS = [
  {
    icon: Eye,
    title: "Visual-First Learning",
    detail:
      "See pointers, heap nodes, rotations, and buckets move on screen instead of guessing state from printed console output.",
  },
  {
    icon: Terminal,
    title: "Hands-On Experimentation",
    detail:
      "Manipulate real operations, test edge cases like empty structures or collisions, and verify invariants directly.",
  },
  {
    icon: Lightbulb,
    title: "Step-by-Step Explanations",
    detail:
      "Follow synchronized pseudocode highlighting alongside plain-English explanations for every single state transition.",
  },
  {
    icon: Layers,
    title: "Understanding Over Memorization",
    detail:
      "Build lasting algorithmic intuition through prediction checks and debugging challenges rather than rote code recall.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-20 border-b border-[var(--border-subtle)]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Product Philosophy
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Learn the Logic Behind Every Operation.
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Most learners struggle with Data Structures not because syntax is hard, but because
            memory references and structural invariants stay invisible. StructuraX brings every
            transition into clear visual focus so you understand how structures adapt and why
            algorithms behave the way they do.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {PHILOSOPHY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                data-ui="card"
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-2.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {pillar.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pillar.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
