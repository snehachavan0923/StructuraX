import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useProgressStore } from "../../stores/progress-store";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { AiTutorChat, type TutorPrompt } from "../topics/AiTutorChat";
import { SllTutorStage } from "../topics/singly-linked-list/SllTutorStage";
import { DllTutorStage } from "../topics/doubly-linked-list/DllTutorStage";
import { CllTutorStage } from "../topics/circular-linked-list/CllTutorStage";
import { PolyTutorStage } from "../topics/polynomial-applications/PolyTutorStage";
import { StackTutorStage } from "../topics/stacks/StackTutorStage";
import { QueueTutorStage } from "../topics/queues/QueueTutorStage";
import { TreeTutorStage } from "../topics/trees/TreeTutorStage";
import { HeapTutorStage } from "../topics/heaps/HeapTutorStage";
import { AdvTreeTutorStage } from "../topics/advanced-trees/AdvTreeTutorStage";
import { GraphTutorStage } from "../topics/graphs/GraphTutorStage";
import { HashingTutorStage } from "../topics/hashing/HashingTutorStage";
import { TutorStage as MemoryTutorStage } from "../topics/memory-allocation/TutorStage";

interface TutorHostProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

const withIds =
  (render: (props: TutorHostProps) => React.ReactElement) => (props: TutorHostProps) =>
    render(props);

const withQuestions =
  (Component: React.ComponentType<{
    askedQuestions: string[];
    onQuestionAsked: (promptKey: string) => void;
  }>) =>
  ({ askedIds, onExplorePrompt }: TutorHostProps) => (
    <Component askedQuestions={askedIds} onQuestionAsked={onExplorePrompt} />
  );

/**
 * Route topic slug -> the same per-topic tutor the studio used to render in
 * its "07 AI Tutor" stage. Alias slugs mirror StudioTopicPage's dispatch so
 * the icon behaves exactly like the removed stage did.
 */
const TUTOR_BY_TOPIC: Record<string, (props: TutorHostProps) => React.ReactElement> = {
  "static-dynamic-memory": withIds((p) => (
    <MemoryTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "memory-allocation": withIds((p) => (
    <MemoryTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "singly-linked-list": withIds((p) => (
    <SllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "doubly-linked-list": withIds((p) => (
    <DllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  doubly: withIds((p) => (
    <DllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "circular-linked-list": withIds((p) => (
    <CllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  circular: withIds((p) => (
    <CllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "circular-linked-lists": withIds((p) => (
    <CllTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "polynomial-applications": withIds((p) => (
    <PolyTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  polynomial: withIds((p) => (
    <PolyTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "polynomial-arithmetic": withIds((p) => (
    <PolyTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "polynomial-linked-list": withIds((p) => (
    <PolyTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  stacks: withIds((p) => (
    <StackTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  "stack-operations": withIds((p) => (
    <StackTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  stack: withIds((p) => (
    <StackTutorStage askedIds={p.askedIds} onExplorePrompt={p.onExplorePrompt} />
  )),
  queues: withQuestions(QueueTutorStage),
  "queue-operations": withQuestions(QueueTutorStage),
  queue: withQuestions(QueueTutorStage),
  trees: withQuestions(TreeTutorStage),
  "binary-search-tree": withQuestions(TreeTutorStage),
  tree: withQuestions(TreeTutorStage),
  bst: withQuestions(TreeTutorStage),
  heaps: withQuestions(HeapTutorStage),
  "min-max-heap": withQuestions(HeapTutorStage),
  heap: withQuestions(HeapTutorStage),
  "advanced-trees": withQuestions(AdvTreeTutorStage),
  "avl-trees": withQuestions(AdvTreeTutorStage),
  advanced_trees: withQuestions(AdvTreeTutorStage),
  avl: withQuestions(AdvTreeTutorStage),
  "b-tree": withQuestions(AdvTreeTutorStage),
  btree: withQuestions(AdvTreeTutorStage),
  bplus: withQuestions(AdvTreeTutorStage),
  "b-plus-tree": withQuestions(AdvTreeTutorStage),
  splay: withQuestions(AdvTreeTutorStage),
  "splay-tree": withQuestions(AdvTreeTutorStage),
  trie: withQuestions(AdvTreeTutorStage),
  graphs: withQuestions(GraphTutorStage),
  "graph-traversals": withQuestions(GraphTutorStage),
  graph_traversals: withQuestions(GraphTutorStage),
  graph: withQuestions(GraphTutorStage),
  hashing: withQuestions(HashingTutorStage),
  "hash-tables": withQuestions(HashingTutorStage),
  hash_tables: withQuestions(HashingTutorStage),
};

const TREE_ALIASES = ["trees", "binary-search-tree", "tree", "bst"];
const ADV_TREE_ALIASES = [
  "advanced-trees",
  "avl-trees",
  "advanced_trees",
  "avl",
  "b-tree",
  "btree",
  "bplus",
  "b-plus-tree",
  "splay",
  "splay-tree",
  "trie",
];

/** Mirror StudioTopicPage's canonical topic ids used for progress tracking. */
function resolveProgressTopicId(routeTopicId: string): string {
  if (TREE_ALIASES.includes(routeTopicId)) return "binary-search-tree";
  if (ADV_TREE_ALIASES.includes(routeTopicId)) return "avl-trees";
  return routeTopicId;
}

const EMPTY_IDS: string[] = [];

/** Curated offline prompts for pages outside a topic studio. */
const GENERIC_TUTOR_PROMPTS: TutorPrompt[] = [
  {
    id: "generic-complexity",
    category: "Complexity",
    question: "How do I reason about the time complexity of an algorithm?",
    shortAnswer:
      "Identify the dominant operation, count how often it runs as input grows, then drop constants and lower-order terms. O(n log n) beats O(n²) as n climbs.",
    keyTakeaway: "Count the dominant op as n grows; drop constants.",
  },
  {
    id: "generic-array-vs-list",
    category: "Data Structures",
    question: "When should I use an array versus a linked list?",
    shortAnswer:
      "Arrays give O(1) random access and cache-friendly iteration but costly mid-inserts; linked lists give O(1) inserts/deletes at a known node but O(n) access.",
    keyTakeaway: "Array = access; linked list = insert/delete.",
  },
  {
    id: "generic-stack-queue",
    category: "Data Structures",
    question: "What is the difference between a stack and a queue?",
    shortAnswer:
      "A stack is LIFO (push/pop from the same end — recursion, undo), a queue is FIFO (enqueue at rear, dequeue at front — scheduling, BFS).",
    keyTakeaway: "Stack = LIFO, queue = FIFO.",
  },
  {
    id: "generic-binary-search",
    category: "Algorithms",
    question: "How does binary search work and why must the data be sorted?",
    shortAnswer:
      "It halves the search range each step by comparing against the middle element, giving O(log n) — but that only holds if order guarantees which half to discard.",
    keyTakeaway: "Halve the range each step; needs sorted input.",
  },
  {
    id: "generic-hashing",
    category: "Hashing",
    question: "What is hashing and how do collisions get resolved?",
    shortAnswer:
      "A hash function maps a key to a bucket index for O(1) average access. Two keys landing in one bucket is a collision, resolved by chaining (linked lists) or open addressing (probing).",
    keyTakeaway: "Map key → bucket; resolve collisions by chaining or probing.",
  },
  {
    id: "generic-bfs-dfs",
    category: "Graphs",
    question: "When should I use BFS versus DFS?",
    shortAnswer:
      "BFS explores level by level with a queue — shortest path in unweighted graphs; DFS dives deep with a stack/recursion — cycle detection, topological sort, connectivity.",
    keyTakeaway: "BFS = shortest hop path; DFS = deep exploration.",
  },
];

/**
 * Global floating AI tutor (bot visuals ported from GapBridge). Replaces the
 * removed "07 AI Tutor" stage: shows on every app page, and on /learn/:topicId
 * it hosts that topic's exact tutor interface.
 */
export function AiTutorLauncher() {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = React.useState(false);

  const isPublicPage = location.pathname === "/" || location.pathname === "/login";
  const routeTopicId = location.pathname.startsWith("/learn/")
    ? decodeURIComponent(location.pathname.slice("/learn/".length))
    : null;

  const progressTopicId = routeTopicId ? resolveProgressTopicId(routeTopicId) : "general";
  const tutorEntry = routeTopicId ? TUTOR_BY_TOPIC[routeTopicId] : undefined;

  const askedIds = useProgressStore(
    (s) => s.topicDetails[progressTopicId]?.tutorQuestionsAsked ?? EMPTY_IDS,
  );
  const recordTopicActivity = useProgressStore((s) => s.recordTopicActivity);

  const handleExplorePrompt = React.useCallback(
    (promptId: string) => {
      void recordTopicActivity(progressTopicId, "tutorQuestionsAsked", promptId);
    },
    [recordTopicActivity, progressTopicId],
  );

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (isPublicPage) return null;

  const panelContent = tutorEntry ? (
    tutorEntry({ askedIds, onExplorePrompt: handleExplorePrompt })
  ) : (
    <AiTutorChat
      topicId={progressTopicId}
      title="StructuraX AI Tutor"
      prompts={GENERIC_TUTOR_PROMPTS}
      askedIds={askedIds}
      onExplorePrompt={handleExplorePrompt}
    />
  );

  const animate = !prefersReducedMotion;

  return (
    <>
      {!open && (
        <button
          type="button"
          data-ui="ai-tutor-launcher"
          aria-label="Open AI tutor chat"
          title="Ask the AI tutor"
          onClick={() => setOpen(true)}
          className="sx-ai-launcher group fixed bottom-6 right-6 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <span
            aria-hidden="true"
            className="sx-ai-launcher-halo pointer-events-none absolute -inset-1 rounded-full bg-indigo-400/30 blur-md"
          />
          <span className="relative flex h-full w-full items-center justify-center">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="sx-ai-logo relative h-10 w-10"
            >
              <path d="M16 11 13.5 7" stroke="#312e81" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M24 11 26.5 7" stroke="#312e81" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="13.2" cy="6.2" r="1.8" fill="#6366f1" stroke="#312e81" strokeWidth="1.2" />
              <circle cx="26.8" cy="6.2" r="1.8" fill="#6366f1" stroke="#312e81" strokeWidth="1.2" />
              <path
                d="M15 11h10a7 7 0 0 1 7 7v6a7 7 0 0 1-7 7h-7.5l-4.2 3.4a1 1 0 0 1-1.6-.8V31H15a7 7 0 0 1-7-7v-6a7 7 0 0 1 7-7Z"
                fill="#ffffff"
                stroke="#312e81"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <rect x="4.5" y="17.5" width="4.5" height="8" rx="2.25" fill="#6366f1" stroke="#312e81" strokeWidth="1.5" />
              <rect x="31" y="17.5" width="4.5" height="8" rx="2.25" fill="#6366f1" stroke="#312e81" strokeWidth="1.5" />
              <g className="sx-bot-eye">
                <circle cx="16" cy="21" r="2.2" fill="#1e1b4b" />
                <circle cx="16.6" cy="20.4" r="0.6" fill="#ffffff" />
              </g>
              <g className="sx-bot-eye">
                <circle cx="24" cy="21" r="2.2" fill="#1e1b4b" />
                <circle cx="24.6" cy="20.4" r="0.6" fill="#ffffff" />
              </g>
              <path
                d="M16.2 25c1 1.6 2.4 2.5 3.8 2.5s2.8-.9 3.8-2.5"
                fill="none"
                stroke="#312e81"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </button>
      )}

      <AnimatePresence>
        {open && (
          <React.Fragment key="ai-tutor-panel">
            <motion.div
              data-ui="ai-tutor-backdrop"
              className="fixed inset-0 z-40 bg-black/30"
              initial={animate ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={animate ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="AI Tutor"
              data-ui="ai-tutor-panel"
              className="fixed right-0 top-0 z-50 flex h-full w-[min(680px,100vw)] flex-col border-l border-[var(--border-default)] bg-[var(--background)] text-[var(--text-primary)] shadow-2xl"
              initial={animate ? { x: "100%" } : false}
              animate={{ x: 0 }}
              exit={animate ? { x: "100%" } : { opacity: 0 }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            >
              <div className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[var(--border-default)] bg-[var(--surface-panel)] px-4">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Bot className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                  AI Tutor
                </span>
                <button
                  type="button"
                  aria-label="Close AI tutor"
                  title="Close AI tutor"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">{panelContent}</div>
            </motion.div>
          </React.Fragment>
        )}
      </AnimatePresence>
    </>
  );
}
