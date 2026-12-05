import { motion } from "framer-motion";
import { ArrowRight, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { Button } from "../ui/button";

type TopicVisualKind =
  | "memory"
  | "sll"
  | "dll"
  | "cll"
  | "poly"
  | "stack"
  | "queue"
  | "bst"
  | "heap"
  | "adv-tree"
  | "graph"
  | "hash";

interface TopicCardData {
  id: string;
  name: string;
  path: string;
  category: string;
  description: string;
  visual: TopicVisualKind;
}

const ALL_12_TOPICS: TopicCardData[] = [
  {
    id: "static-dynamic-memory",
    name: "Static & Dynamic Memory Allocation",
    path: "/learn/static-dynamic-memory",
    category: "Memory Foundations",
    description: "Explore stack frames, heap allocations, pointer lifetimes, and leak prevention.",
    visual: "memory",
  },
  {
    id: "singly-linked-list",
    name: "Singly Linked Lists",
    path: "/learn/singly-linked-list",
    category: "Linked Lists",
    description: "Step through head/tail insertions, pointer rewiring, and iterative list reversal.",
    visual: "sll",
  },
  {
    id: "doubly-linked-list",
    name: "Doubly Linked Lists",
    path: "/learn/doubly-linked-list",
    category: "Linked Lists",
    description: "Inspect bidirectional prev/next links and safe node splicing in forward and reverse.",
    visual: "dll",
  },
  {
    id: "circular-linked-list",
    name: "Circular Linked Lists",
    path: "/learn/circular-linked-list",
    category: "Linked Lists",
    description: "Trace wrap-around tail-to-head pointers with zero-NULL ring traversal.",
    visual: "cll",
  },
  {
    id: "polynomial-applications",
    name: "Polynomial Applications",
    path: "/learn/polynomial-applications",
    category: "Linked Lists",
    description: "Add, subtract, and multiply sparse symbolic polynomials using linked term nodes.",
    visual: "poly",
  },
  {
    id: "stack-operations",
    name: "Stacks",
    path: "/learn/stacks",
    category: "Linear Structures",
    description: "Watch LIFO push/pop frames, infix-to-postfix conversion, and expression evaluation.",
    visual: "stack",
  },
  {
    id: "queue-operations",
    name: "Queues",
    path: "/learn/queues",
    category: "Linear Structures",
    description: "Master FIFO linear, circular ring-buffer, linked, deque, and priority queues.",
    visual: "queue",
  },
  {
    id: "binary-search-tree",
    name: "Binary Search Trees",
    path: "/learn/trees",
    category: "Hierarchical",
    description: "Visualize BST ordering invariants, recursive traversals, and node deletion cases.",
    visual: "bst",
  },
  {
    id: "min-max-heap",
    name: "Heaps",
    path: "/learn/heaps",
    category: "Trees & Priority",
    description: "Trace sift-up/down heapify, array-tree index mapping, priority ops, and heap sort.",
    visual: "heap",
  },
  {
    id: "avl-trees",
    name: "Advanced Trees",
    path: "/learn/advanced-trees",
    category: "Balanced & Tries",
    description: "Explore AVL rotations, B-Tree splits, B+ Tree leaves, Splay trees, and prefix Tries.",
    visual: "adv-tree",
  },
  {
    id: "graph-traversals",
    name: "Graphs",
    path: "/learn/graphs",
    category: "Networks",
    description: "Compare matrix/list views while running BFS, DFS, cycle detection, and Dijkstra.",
    visual: "graph",
  },
  {
    id: "hash-tables",
    name: "Hashing",
    path: "/learn/hashing",
    category: "Direct Lookup",
    description: "Inspect separate chaining, linear/quadratic/double probing, tombstones, and rehashing.",
    visual: "hash",
  },
];

function MiniStructureGraphic({ kind }: { kind: TopicVisualKind }) {
  return (
    <svg
      viewBox="0 0 180 56"
      aria-hidden="true"
      className="h-14 w-full text-[var(--primary)] transition-transform duration-300 group-hover:scale-[1.03]"
    >
      {kind === "memory" && (
        <g>
          <rect x="10" y="10" width="66" height="36" rx="6" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
          <line x1="16" y1="22" x2="70" y2="22" stroke="currentColor" strokeOpacity="0.45" />
          <line x1="16" y1="34" x2="54" y2="34" stroke="currentColor" strokeOpacity="0.45" />
          <rect x="98" y="12" width="32" height="14" rx="4" fill="var(--accent-cyan-subtle)" stroke="var(--accent-cyan)" strokeWidth="1.2" />
          <rect x="136" y="28" width="34" height="16" rx="4" fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth="1.2" />
          <path d="M 76 22 C 88 22, 88 19, 97 19" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5" />
        </g>
      )}
      {kind === "sll" && (
        <g>
          {[14, 68, 122].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="14" width="36" height="26" rx="6" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
              <line x1={x + 22} y1="14" x2={x + 22} y2="40" stroke="currentColor" strokeOpacity="0.45" />
              <circle cx={x + 29} cy="27" r="2.5" fill="var(--accent-cyan)" />
              {idx < 2 && <line x1={x + 36} y1="27" x2={x + 53} y2="27" stroke="var(--accent-cyan)" strokeWidth="1.6" />}
            </g>
          ))}
        </g>
      )}
      {kind === "dll" && (
        <g>
          {[16, 72, 128].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="14" width="36" height="26" rx="6" fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth="1.2" />
              <line x1={x + 11} y1="14" x2={x + 11} y2="40" stroke="var(--secondary)" strokeOpacity="0.4" />
              <line x1={x + 25} y1="14" x2={x + 25} y2="40" stroke="var(--secondary)" strokeOpacity="0.4" />
              {idx < 2 && (
                <>
                  <line x1={x + 36} y1="22" x2={x + 55} y2="22" stroke="var(--primary)" strokeWidth="1.4" />
                  <line x1={x + 55} y1="32" x2={x + 36} y2="32" stroke="var(--accent-cyan)" strokeWidth="1.4" />
                </>
              )}
            </g>
          ))}
        </g>
      )}
      {kind === "cll" && (
        <g>
          <path d="M 30 38 C 30 48, 150 48, 150 38" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5" strokeDasharray="3 3" />
          {[22, 74, 126].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="10" width="32" height="22" rx="6" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
              {idx < 2 && <line x1={x + 32} y1="21" x2={x + 51} y2="21" stroke="currentColor" strokeWidth="1.5" />}
            </g>
          ))}
        </g>
      )}
      {kind === "poly" && (
        <g fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700">
          <rect x="12" y="13" width="44" height="28" rx="6" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
          <text x="34" y="31" textAnchor="middle" fill="var(--text-primary)">5x³</text>
          <line x1="56" y1="27" x2="68" y2="27" stroke="var(--accent-cyan)" strokeWidth="1.5" />
          <rect x="68" y="13" width="44" height="28" rx="6" fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth="1.2" />
          <text x="90" y="31" textAnchor="middle" fill="var(--text-primary)">4x²</text>
          <line x1="112" y1="27" x2="124" y2="27" stroke="var(--accent-cyan)" strokeWidth="1.5" />
          <rect x="124" y="13" width="44" height="28" rx="6" fill="var(--accent-cyan-subtle)" stroke="var(--accent-cyan)" strokeWidth="1.2" />
          <text x="146" y="31" textAnchor="middle" fill="var(--text-primary)">2x⁰</text>
        </g>
      )}
      {kind === "stack" && (
        <g>
          <path d="M 60 8 L 60 48 L 120 48 L 120 8" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
          <rect x="67" y="34" width="46" height="10" rx="3" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
          <rect x="67" y="21" width="46" height="10" rx="3" fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth="1.2" />
          <rect x="67" y="8" width="46" height="10" rx="3" fill="var(--accent-cyan-subtle)" stroke="var(--accent-cyan)" strokeWidth="1.3" />
        </g>
      )}
      {kind === "queue" && (
        <g>
          <line x1="20" y1="14" x2="160" y2="14" stroke="var(--border-strong)" strokeWidth="1.6" />
          <line x1="20" y1="42" x2="160" y2="42" stroke="var(--border-strong)" strokeWidth="1.6" />
          {[30, 62, 94, 126].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="18"
              width="24"
              height="20"
              rx="4"
              fill={idx === 0 ? "var(--accent-cyan-subtle)" : "var(--primary-subtle)"}
              stroke={idx === 0 ? "var(--accent-cyan)" : "currentColor"}
              strokeWidth="1.2"
            />
          ))}
        </g>
      )}
      {kind === "bst" && (
        <g>
          <line x1="90" y1="14" x2="54" y2="38" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="90" y1="14" x2="126" y2="38" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="90" cy="14" r="9" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="54" cy="39" r="8" fill="var(--surface-panel)" stroke="var(--border-strong)" strokeWidth="1.4" />
          <circle cx="126" cy="39" r="8" fill="var(--accent-cyan-subtle)" stroke="var(--accent-cyan)" strokeWidth="1.5" />
        </g>
      )}
      {kind === "heap" && (
        <g>
          <line x1="50" y1="14" x2="30" y2="38" stroke="currentColor" strokeWidth="1.4" />
          <line x1="50" y1="14" x2="70" y2="38" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="50" cy="14" r="8" fill="var(--primary)" />
          <circle cx="30" cy="39" r="7" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="70" cy="39" r="7" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.2" />
          {[100, 122, 144].map((x) => (
            <rect key={x} x={x} y="20" width="20" height="18" rx="3" fill="var(--surface-subtle)" stroke="var(--border-strong)" />
          ))}
        </g>
      )}
      {kind === "adv-tree" && (
        <g>
          <rect x="64" y="8" width="52" height="14" rx="4" fill="var(--secondary-subtle)" stroke="var(--secondary)" strokeWidth="1.2" />
          <line x1="76" y1="22" x2="40" y2="36" stroke="var(--secondary)" strokeWidth="1.3" />
          <line x1="90" y1="22" x2="90" y2="36" stroke="var(--secondary)" strokeWidth="1.3" />
          <line x1="104" y1="22" x2="140" y2="36" stroke="var(--secondary)" strokeWidth="1.3" />
          <rect x="20" y="36" width="38" height="12" rx="3" fill="var(--primary-subtle)" stroke="currentColor" />
          <rect x="71" y="36" width="38" height="12" rx="3" fill="var(--primary-subtle)" stroke="currentColor" />
          <rect x="122" y="36" width="38" height="12" rx="3" fill="var(--primary-subtle)" stroke="currentColor" />
        </g>
      )}
      {kind === "graph" && (
        <g>
          <line x1="42" y1="28" x2="86" y2="14" stroke="var(--secondary)" strokeWidth="1.6" />
          <line x1="42" y1="28" x2="86" y2="42" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="86" y1="14" x2="136" y2="28" stroke="var(--accent-cyan)" strokeWidth="1.8" />
          <line x1="86" y1="42" x2="136" y2="28" stroke="var(--border-strong)" strokeWidth="1.4" />
          <circle cx="42" cy="28" r="7.5" fill="var(--secondary)" />
          <circle cx="86" cy="14" r="7.5" fill="var(--primary-subtle)" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="86" cy="42" r="7.5" fill="var(--surface-panel)" stroke="var(--border-strong)" strokeWidth="1.4" />
          <circle cx="136" cy="28" r="7.5" fill="var(--accent-cyan-subtle)" stroke="var(--accent-cyan)" strokeWidth="1.5" />
        </g>
      )}
      {kind === "hash" && (
        <g>
          {[16, 44, 72, 100, 128].map((x, idx) => (
            <g key={x}>
              <rect
                x={x}
                y="16"
                width="22"
                height="24"
                rx="4"
                fill={idx === 1 || idx === 3 ? "var(--accent-cyan-subtle)" : "var(--surface-subtle)"}
                stroke={idx === 1 || idx === 3 ? "var(--accent-cyan)" : "var(--border-strong)"}
                strokeWidth="1.2"
              />
              {idx === 1 && <circle cx={x + 11} cy="28" r="3" fill="var(--accent-cyan)" />}
              {idx === 3 && <circle cx={x + 11} cy="28" r="3" fill="var(--primary)" />}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function TopicExplorer() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="topics"
      className="sx-band-surface py-16 sm:py-20 border-b border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              Complete 12-Topic Curriculum
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Explore the World of Data Structures
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Jump straight into any interactive studio—from pointer memory layouts and linked lists
              to balanced trees, graphs, and hash tables.
            </p>
          </div>

          <Link to="/curriculum" className="shrink-0">
            <Button variant="outline" size="md">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Explore All Topics
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ALL_12_TOPICS.map((topic, idx) => (
            <motion.div
              key={topic.id}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.3, delay: prefersReduced ? 0 : Math.min(idx * 0.03, 0.22) }}
            >
              <Link
                to={topic.path}
                data-ui="card"
                data-interactive="true"
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 transition-all hover:border-[var(--primary)]/50 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2">
                    <MiniStructureGraphic kind={topic.visual} />
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {topic.category}
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">
                      {topic.name}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {topic.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--primary)]">
                  <span>Open Studio</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
