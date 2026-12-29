import * as React from "react";
import { useParams, Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  CheckCircle2,
  ChevronRight,
  Compass,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trophy,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  TopicWorkspaceLayout,
  LEARNING_STAGES,
  type LearningStageId,
} from "../components/studio/TopicWorkspaceLayout";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { CURRICULUM_TOPICS } from "../data/navigation";
import { useProgressStore } from "../stores/progress-store";
import { cn } from "../lib/utils";
import { MemoryAllocationStudio } from "../components/topics/memory-allocation/MemoryAllocationStudio";
import { SinglyLinkedListStudio } from "../components/topics/singly-linked-list/SinglyLinkedListStudio";
import { DoublyLinkedListStudio } from "../components/topics/doubly-linked-list/DoublyLinkedListStudio";
import { CircularLinkedListStudio } from "../components/topics/circular-linked-list/CircularLinkedListStudio";
import { PolynomialApplicationsStudio } from "../components/topics/polynomial-applications/PolynomialApplicationsStudio";
import { StacksStudio } from "../components/topics/stacks/StacksStudio";
import { QueuesStudio } from "../components/topics/queues/QueuesStudio";
import { TreesStudio } from "../components/topics/trees/TreesStudio";
import { HeapsStudio } from "../components/topics/heaps/HeapsStudio";
import { AdvancedTreesStudio } from "../components/topics/advanced-trees/AdvancedTreesStudio";
import { GraphsStudio } from "../components/topics/graphs/GraphsStudio";
import { HashingStudio } from "../components/topics/hashing/HashingStudio";

interface ResolvedTopicInfo {
  id: string;
  title: string;
  category: string;
  path: string;
  isReady?: boolean;
}

export default function StudioTopicPage() {
  const { topicId } = useParams<{ topicId: string }>();

  const topicInfo = React.useMemo<ResolvedTopicInfo>(() => {
    for (const cat of CURRICULUM_TOPICS) {
      const match = cat.subtopics?.find(
        (s) => s.id === topicId || s.path.endsWith(`/${topicId}`),
      );
      if (match) {
        return {
          id: match.id,
          title: match.title,
          category: cat.title,
          path: match.path,
          isReady: match.isReady,
        };
      }
    }

    const formatted = (topicId || "topic")
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    return {
      id: topicId || "topic",
      title: formatted,
      category: "Curriculum Track",
      path: `/learn/${topicId}`,
      isReady: false,
    };
  }, [topicId]);

  if (
    topicInfo.id === "static-dynamic-memory" ||
    topicInfo.id === "memory-allocation"
  ) {
    return (
      <MemoryAllocationStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (topicInfo.id === "singly-linked-list") {
    return (
      <SinglyLinkedListStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (topicInfo.id === "doubly-linked-list" || topicInfo.id === "doubly") {
    return (
      <DoublyLinkedListStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "circular-linked-list" ||
    topicInfo.id === "circular" ||
    topicInfo.id === "circular-linked-lists"
  ) {
    return (
      <CircularLinkedListStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "polynomial-applications" ||
    topicInfo.id === "polynomial" ||
    topicInfo.id === "polynomial-arithmetic" ||
    topicInfo.id === "polynomial-linked-list"
  ) {
    return (
      <PolynomialApplicationsStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "stacks" ||
    topicInfo.id === "stack-operations" ||
    topicInfo.id === "stack"
  ) {
    return (
      <StacksStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "queues" ||
    topicInfo.id === "queue-operations" ||
    topicInfo.id === "queue"
  ) {
    return (
      <QueuesStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "trees" ||
    topicInfo.id === "binary-search-tree" ||
    topicInfo.id === "tree" ||
    topicInfo.id === "bst"
  ) {
    return (
      <TreesStudio
        topicId="binary-search-tree"
        topicTitle="Binary Search Trees"
        categoryTitle="Trees"
        topicPath="/learn/trees"
      />
    );
  }

  if (
    topicInfo.id === "heaps" ||
    topicInfo.id === "min-max-heap" ||
    topicInfo.id === "heap"
  ) {
    return (
      <HeapsStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "advanced-trees" ||
    topicInfo.id === "avl-trees" ||
    topicInfo.id === "advanced_trees" ||
    topicInfo.id === "avl" ||
    topicInfo.id === "b-tree" ||
    topicInfo.id === "btree" ||
    topicInfo.id === "bplus" ||
    topicInfo.id === "b-plus-tree" ||
    topicInfo.id === "splay" ||
    topicInfo.id === "splay-tree" ||
    topicInfo.id === "trie"
  ) {
    return (
      <AdvancedTreesStudio
        topicId="avl-trees"
        topicTitle="AVL, B-Tree, B+ Tree, Splay & Trie"
        categoryTitle="Advanced Trees"
        topicPath="/learn/advanced-trees"
      />
    );
  }

  if (
    topicInfo.id === "graphs" ||
    topicInfo.id === "graph-traversals" ||
    topicInfo.id === "graph_traversals" ||
    topicInfo.id === "graph"
  ) {
    return (
      <GraphsStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  if (
    topicInfo.id === "hashing" ||
    topicInfo.id === "hash-tables" ||
    topicInfo.id === "hash_tables"
  ) {
    return (
      <HashingStudio
        topicId={topicInfo.id}
        topicTitle={topicInfo.title}
        categoryTitle={topicInfo.category}
        topicPath={topicInfo.path}
      />
    );
  }

  return <DefaultTopicStudio topicInfo={topicInfo} />;
}

function DefaultTopicStudio({ topicInfo }: { topicInfo: ResolvedTopicInfo }) {
  const [currentStage, setCurrentStage] = React.useState<LearningStageId>("concept");

  const { recordVisit, recordStageComplete, completedStages } = useProgressStore();

  // Record visit on mount
  React.useEffect(() => {
    recordVisit(topicInfo.id, topicInfo.title, topicInfo.path);
  }, [topicInfo, recordVisit]);

  // Mark stage complete when viewed
  React.useEffect(() => {
    const stageDef = LEARNING_STAGES.find((s) => s.id === currentStage);
    if (stageDef) {
      recordStageComplete(
        topicInfo.id,
        topicInfo.title,
        currentStage,
        stageDef.label,
      );
    }
  }, [currentStage, topicInfo, recordStageComplete]);

  // Navigation handlers
  const handleNextStage = () => {
    const currentIndex = LEARNING_STAGES.findIndex((s) => s.id === currentStage);
    if (currentIndex < LEARNING_STAGES.length - 1) {
      setCurrentStage(LEARNING_STAGES[currentIndex + 1].id);
    }
  };

  const handlePrevStage = () => {
    const currentIndex = LEARNING_STAGES.findIndex((s) => s.id === currentStage);
    if (currentIndex > 0) {
      setCurrentStage(LEARNING_STAGES[currentIndex - 1].id);
    }
  };

  // =========================================================================
  // STAGE 2: WATCH ANIMATION STATE & CONTROLS
  // =========================================================================
  const [animStep, setAnimStep] = React.useState(0);
  const [isAnimPlaying, setIsAnimPlaying] = React.useState(false);
  const [animSpeed, setAnimSpeed] = React.useState(1);

  const animationSteps = [
    {
      title: "Initial List",
      desc: "List contains node 10 at 0x10A pointing to node 20 at 0x14B. Head points to 0x10A.",
      nodes: [
        { id: "n1", val: 10, addr: "0x10A", next: "0x14B" },
        { id: "n2", val: 20, addr: "0x14B", next: "NULL" },
      ],
      head: "0x10A",
      highlightId: null,
    },
    {
      title: "Memory Allocation",
      desc: "Allocate heap memory for new node (val: 35) at address 0x18C. Next pointer is currently NULL.",
      nodes: [
        { id: "n_new", val: 35, addr: "0x18C", next: "NULL" },
        { id: "n1", val: 10, addr: "0x10A", next: "0x14B" },
        { id: "n2", val: 20, addr: "0x14B", next: "NULL" },
      ],
      head: "0x10A",
      highlightId: "n_new",
    },
    {
      title: "Pointer Rewiring",
      desc: "Set new_node->next = head (0x10A). New node is now safely linked to the existing chain.",
      nodes: [
        { id: "n_new", val: 35, addr: "0x18C", next: "0x10A" },
        { id: "n1", val: 10, addr: "0x10A", next: "0x14B" },
        { id: "n2", val: 20, addr: "0x14B", next: "NULL" },
      ],
      head: "0x10A",
      highlightId: "n_new",
    },
    {
      title: "Head Update",
      desc: "Update head pointer: head = new_node (0x18C). Insertion at front completed in O(1) time.",
      nodes: [
        { id: "n_new", val: 35, addr: "0x18C", next: "0x10A" },
        { id: "n1", val: 10, addr: "0x10A", next: "0x14B" },
        { id: "n2", val: 20, addr: "0x14B", next: "NULL" },
      ],
      head: "0x18C",
      highlightId: "n_new",
    },
  ];

  React.useEffect(() => {
    if (!isAnimPlaying || currentStage !== "animation") return;
    const interval = setInterval(() => {
      setAnimStep((prev) => {
        if (prev >= animationSteps.length - 1) {
          setIsAnimPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2000 / animSpeed);

    return () => clearInterval(interval);
  }, [isAnimPlaying, animSpeed, currentStage, animationSteps.length]);

  // =========================================================================
  // STAGE 3: TRY IT YOURSELF (INTERACTIVE PRACTICE)
  // =========================================================================
  const [practiceNodes, setPracticeNodes] = React.useState([
    { id: "p1", val: 15, addr: "0x110" },
    { id: "p2", val: 30, addr: "0x150" },
  ]);
  const [inputValue, setInputValue] = React.useState("50");
  const [practiceMessage, setPracticeMessage] = React.useState(
    "Enter a value and click an action to mutate the list.",
  );

  const handleInsertFront = () => {
    const val = parseInt(inputValue, 10) || 50;
    const newNode = {
      id: `p_${Date.now()}`,
      val,
      addr: `0x${Math.floor(Math.random() * 800 + 200).toString(16).toUpperCase()}`,
    };
    setPracticeNodes([newNode, ...practiceNodes]);
    setPracticeMessage(`Inserted node ${val} at front. Head updated in O(1).`);
  };

  const handleInsertEnd = () => {
    const val = parseInt(inputValue, 10) || 50;
    const newNode = {
      id: `p_${Date.now()}`,
      val,
      addr: `0x${Math.floor(Math.random() * 800 + 200).toString(16).toUpperCase()}`,
    };
    setPracticeNodes([...practiceNodes, newNode]);
    setPracticeMessage(`Traversed to tail and appended node ${val} in O(n).`);
  };

  const handleDeleteFront = () => {
    if (practiceNodes.length === 0) {
      setPracticeMessage("Cannot delete: list is already empty (underflow).");
      return;
    }
    const removed = practiceNodes[0];
    setPracticeNodes(practiceNodes.slice(1));
    setPracticeMessage(`Deleted node ${removed.val} at 0x${removed.addr}. Memory released.`);
  };

  // =========================================================================
  // STAGE 4: PREDICT NEXT STEP
  // =========================================================================
  const [predictSelected, setPredictSelected] = React.useState<number | null>(null);
  const [predictSubmitted, setPredictSubmitted] = React.useState(false);

  // =========================================================================
  // STAGE 5: DEBUGGING CHALLENGE
  // =========================================================================
  const [isBugFixed, setIsBugFixed] = React.useState(false);

  // =========================================================================
  // STAGE 6: TOPIC QUIZ
  // =========================================================================
  const [quizAnswers, setQuizAnswers] = React.useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = React.useState(false);

  const quizQuestions = [
    {
      q: "What is the time complexity to insert a new node at the beginning of a singly linked list?",
      options: ["O(1)", "O(n)", "O(log n)", "O(n²)"],
      answer: 0,
      explanation: "Inserting at the front only requires allocating the node and updating two pointers: new_node->next = head and head = new_node. No traversal is required.",
    },
    {
      q: "Why does finding the length or deleting from the end of a singly linked list without a tail pointer take O(n) time?",
      options: [
        "Memory allocations take linear time",
        "Pointers can only be traversed forward one node at a time until NULL is reached",
        "Singly linked lists require binary search",
        "The OS restricts pointer dereferencing",
      ],
      answer: 1,
      explanation: "Each node only stores a reference to its immediate successor. To reach the end, you must start from the head and visit all n nodes in sequence.",
    },
  ];

  // =========================================================================
  // STAGE 7: CONTEXTUAL AI TUTOR
  // =========================================================================
  const [activeQuestion, setActiveQuestion] = React.useState<string | null>(null);

  const tutorQAs = [
    {
      q: "Why do we update new_node->next BEFORE head = new_node?",
      a: "If you updated head = new_node first, you would overwrite your only reference to the rest of the list! The remaining nodes would become orphaned in memory, creating a severe memory leak. Always wire the new node to the existing chain before moving the head pointer.",
    },
    {
      q: "What happens when you delete a node without calling free() in C?",
      a: "The memory block remains reserved in the process's heap even though your program no longer has any pointer pointing to it. This is a classic Memory Leak. In long-running servers or systems, leaks steadily consume RAM until the OS terminates the process.",
    },
    {
      q: "How does Floyd's Cycle-Finding Algorithm detect loops?",
      a: "Floyd's algorithm uses two pointers: a slow pointer (moving 1 step at a time) and a fast pointer (moving 2 steps at a time). If a cycle exists, the fast pointer will eventually lap the slow pointer and they will meet at the same node. If no cycle exists, the fast pointer reaches NULL.",
    },
  ];

  // =========================================================================
  // RENDER CANVASES FOR EACH OF THE 8 STAGES
  // =========================================================================

  // Stage 1: Concept Canvas
  const renderConceptCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-xl text-center space-y-6">
      <div className="p-4 rounded-2xl bg-[var(--primary-subtle)] border border-[var(--primary)]/25 text-[var(--primary)]">
        <BookOpen className="h-10 w-10" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {topicInfo.title}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          A fundamental linear data structure where elements are not stored at contiguous memory locations. Instead, each node contains a data element and a pointer to the next memory address.
        </p>
      </div>

      {/* Visual Conceptual Node Breakdown */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] w-full text-left space-y-3 shadow-md">
        <div className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider flex items-center justify-between">
          <span>Node Anatomy in Memory</span>
          <Badge variant="cyan" className="text-[10px]">Dual Field</Badge>
        </div>

        <div className="flex items-center justify-center py-4">
          <div className="flex items-center rounded-xl border-2 border-[var(--primary)] bg-[var(--surface-elevated)] p-1.5 shadow-lg">
            <div className="flex h-14 w-20 flex-col items-center justify-center bg-[var(--primary-subtle)]/30 rounded-l-lg border-r border-[var(--border-default)]">
              <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Data</span>
              <span className="text-base font-bold font-mono text-[var(--primary)]">value</span>
            </div>
            <div className="flex h-14 w-16 flex-col items-center justify-center bg-[var(--surface-subtle)] rounded-r-lg">
              <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Next</span>
              <span className="text-base font-bold font-mono text-[var(--accent-cyan)]">0x...</span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed space-y-1">
          <p>• <strong>Data Field:</strong> Stores the actual payload (integer, string, object).</p>
          <p>• <strong>Next Pointer Field:</strong> Stores the memory address of the succeeding node in heap memory.</p>
        </div>
      </div>

      <Button variant="primary" onClick={() => setCurrentStage("animation")}>
        Next: Watch Animation <ArrowRight className="h-4 w-4 ml-1.5" />
      </Button>
    </div>
  );

  // Stage 2: Animation Canvas
  const currentAnim = animationSteps[animStep];
  const renderAnimationCanvas = () => (
    <div className="flex flex-col items-center justify-center w-full max-w-2xl space-y-6">
      {/* Current step banner */}
      <div className="text-center space-y-1">
        <Badge variant="cyan" className="font-mono text-[10px]">
          Step {animStep + 1} of {animationSteps.length}: {currentAnim.title}
        </Badge>
        <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
          {currentAnim.desc}
        </p>
      </div>

      {/* Linked Nodes Visual Canvas */}
      <div className="flex items-center gap-4 py-8 overflow-x-auto min-w-max">
        <AnimatePresence mode="popLayout">
          {currentAnim.nodes.map((node, idx) => {
            const isHead = currentAnim.head === node.addr;
            const isHighlight = currentAnim.highlightId === node.id;

            return (
              <React.Fragment key={node.id}>
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.8, y: -20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                  className="flex flex-col items-center"
                >
                  {/* Head marker badge */}
                  <div className="h-6 flex items-center justify-center mb-1">
                    {isHead && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border border-[var(--accent-cyan)]/30">
                        head ↓
                      </span>
                    )}
                  </div>

                  {/* Dual box node */}
                  <div
                    className={cn(
                      "flex items-center rounded-xl border p-1 shadow-md transition-all",
                      isHighlight
                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/30 ring-2 ring-[var(--accent-cyan)]/40"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)]",
                    )}
                  >
                    <div className="flex h-12 w-14 items-center justify-center font-mono text-base font-bold text-[var(--text-primary)]">
                      {node.val}
                    </div>
                    <div className="flex h-12 w-10 items-center justify-center border-l border-[var(--border-default)] text-[var(--text-muted)] font-mono text-xs">
                      {node.next === "NULL" ? "NULL" : "•"}
                    </div>
                  </div>

                  {/* Address label */}
                  <span className="mt-2 text-[10px] font-mono text-[var(--text-muted)]">
                    addr: {node.addr}
                  </span>
                </motion.div>

                {/* Arrow */}
                {idx < currentAnim.nodes.length - 1 && (
                  <div className="flex items-center text-[var(--accent-cyan)]">
                    <svg width="36" height="20" viewBox="0 0 36 20" fill="none">
                      <path d="M 2 10 H 30" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
                      <polygon points="28,6 34,10 28,14" fill="currentColor" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );

  // Stage 3: Try It Yourself Canvas
  const renderTryItCanvas = () => (
    <div className="flex flex-col items-center justify-center w-full max-w-xl space-y-6">
      <div className="text-center space-y-1">
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Interactive Node Manipulation
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Supply values and execute operations. Watch pointer links mutate instantly.
        </p>
      </div>

      {/* Visual List Nodes */}
      <div className="flex items-center gap-4 py-6 overflow-x-auto min-w-max p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] w-full justify-center">
        {practiceNodes.length === 0 ? (
          <span className="text-xs font-mono text-[var(--text-muted)]">
            [ Empty List: head = NULL ]
          </span>
        ) : (
          practiceNodes.map((node, idx) => (
            <React.Fragment key={node.id}>
              <div className="flex flex-col items-center">
                {idx === 0 && (
                  <span className="text-[10px] font-mono font-semibold text-[var(--accent-cyan)] mb-1">
                    head ↓
                  </span>
                )}
                <div className="flex items-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1 shadow-md">
                  <div className="flex h-12 w-12 items-center justify-center font-mono text-base font-bold text-[var(--text-primary)]">
                    {node.val}
                  </div>
                  <div className="flex h-12 w-8 items-center justify-center border-l border-[var(--border-default)] text-[var(--text-muted)] font-mono text-xs">
                    {idx < practiceNodes.length - 1 ? "•" : "NULL"}
                  </div>
                </div>
                <span className="mt-1 text-[10px] font-mono text-[var(--text-muted)]">
                  {node.addr}
                </span>
              </div>

              {idx < practiceNodes.length - 1 && (
                <div className="text-[var(--accent-cyan)]">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </React.Fragment>
          ))
        )}
      </div>

      {/* Control Input & Actions */}
      <div className="w-full space-y-3 p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)]">
        <div className="flex items-center gap-2">
          <label htmlFor="try-val" className="text-xs font-medium text-[var(--text-secondary)]">
            Node Value:
          </label>
          <input
            id="try-val"
            type="number"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="h-8 w-24 rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 text-xs text-[var(--text-primary)] font-mono focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleInsertFront}>
            + Insert Front
          </Button>
          <Button variant="subtle" size="sm" onClick={handleInsertEnd}>
            + Insert End
          </Button>
          <Button variant="outline" size="sm" onClick={handleDeleteFront}>
            - Delete Front
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setPracticeNodes([
                { id: "p1", val: 15, addr: "0x110" },
                { id: "p2", val: 30, addr: "0x150" },
              ]);
              setPracticeMessage("Reset practice list to default state.");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset
          </Button>
        </div>

        <p className="text-[11px] text-[var(--text-muted)] font-mono pt-1">
          {practiceMessage}
        </p>
      </div>
    </div>
  );

  // Stage 4: Predict Step Canvas
  const renderPredictCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-lg text-center space-y-6">
      <div className="p-3 rounded-xl bg-[var(--secondary-subtle)] text-[var(--secondary)]">
        <Brain className="h-8 w-8" />
      </div>

      <div className="space-y-1">
        <Badge variant="secondary">Prediction Challenge</Badge>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Predict the Pointer Destination
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          You are inserting a new node with value <strong>40</strong> at the beginning of an existing list where <code>head</code> points to node <strong>10</strong>.
        </p>
      </div>

      {/* Visual Question Scenario */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] w-full text-left space-y-3">
        <span className="text-xs font-semibold text-[var(--text-primary)]">
          Which action MUST be executed first to avoid losing access to the list?
        </span>

        <div className="space-y-2">
          {[
            { id: 0, text: "head = new_node", isCorrect: false },
            { id: 1, text: "new_node->next = head", isCorrect: true },
            { id: 2, text: "free(head)", isCorrect: false },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setPredictSelected(opt.id);
                setPredictSubmitted(true);
              }}
              className={cn(
                "w-full p-3 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer",
                predictSelected === opt.id
                  ? opt.isCorrect
                    ? "border-[var(--success)] bg-[var(--success-subtle)] text-[var(--success)]"
                    : "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                  : "border-[var(--border-default)] bg-[var(--surface-elevated)] hover:border-[var(--primary)] text-[var(--text-primary)]",
              )}
            >
              <span>{opt.text}</span>
              {predictSubmitted && predictSelected === opt.id && (
                opt.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />
              )}
            </button>
          ))}
        </div>

        {predictSubmitted && (
          <div className="p-3 rounded-lg bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed border border-[var(--border-subtle)]">
            {predictSelected === 1 ? (
              <span className="text-[var(--success)] font-medium">
                Correct! Wiring {"new_node->next"} to head ensures the existing nodes remain accessible before head is pointed to the new node.
              </span>
            ) : (
              <span className="text-[var(--error)] font-medium">
                Incorrect. If you update head first, you overwrite the reference to the list, causing an irreversible memory leak!
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  // Stage 5: Debugging Canvas
  const renderDebugCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-xl text-center space-y-6">
      <div className="p-3 rounded-xl bg-[var(--warning-subtle)] text-[var(--warning)]">
        <Wrench className="h-8 w-8" />
      </div>

      <div className="space-y-1">
        <Badge variant="warning">Debugging Lab</Badge>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Fix the Orphaned Node & Pointer Break
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Inspect the data structure below. Node 20's next pointer was accidentally assigned to NULL instead of Node 30!
        </p>
      </div>

      {/* Broken vs Repaired Visual Structure */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] w-full space-y-4">
        <div className="flex items-center justify-center gap-3 py-2 overflow-x-auto min-w-max">
          {/* Node 1 */}
          <div className="flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1 text-xs font-mono">
            <span className="px-2 py-1 font-bold">10</span>
            <span className="border-l border-[var(--border-default)] px-2 py-1 text-[var(--text-muted)]">•</span>
          </div>

          <ArrowRight className="h-4 w-4 text-[var(--accent-cyan)]" />

          {/* Node 2 (Faulty) */}
          <div className={cn(
            "flex items-center rounded-lg border p-1 text-xs font-mono transition-all",
            !isBugFixed ? "border-[var(--error)] bg-[var(--error-subtle)]/30 ring-2 ring-[var(--error)]/40" : "border-[var(--success)] bg-[var(--surface-elevated)]",
          )}>
            <span className="px-2 py-1 font-bold">20</span>
            <span className="border-l border-[var(--border-default)] px-2 py-1 text-[var(--error)] font-bold">
              {!isBugFixed ? "NULL" : "•"}
            </span>
          </div>

          {/* Pointer Gap */}
          <div className="flex items-center px-1">
            {!isBugFixed ? (
              <span className="text-[10px] font-mono text-[var(--error)] border border-dashed border-[var(--error)] px-2 py-0.5 rounded">
                BROKEN LINK
              </span>
            ) : (
              <ArrowRight className="h-4 w-4 text-[var(--success)]" />
            )}
          </div>

          {/* Node 3 (Orphaned) */}
          <div className={cn(
            "flex items-center rounded-lg border p-1 text-xs font-mono transition-all",
            !isBugFixed ? "border-[var(--border-default)] opacity-40" : "border-[var(--border-default)] bg-[var(--surface-elevated)]",
          )}>
            <span className="px-2 py-1 font-bold">30</span>
            <span className="border-l border-[var(--border-default)] px-2 py-1 text-[var(--text-muted)]">NULL</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
          <span className="text-xs text-[var(--text-secondary)]">
            {!isBugFixed ? "Status: Severed Chain (Node 30 Orphaned)" : "Status: Reconnected & Valid"}
          </span>

          <Button
            variant={!isBugFixed ? "primary" : "subtle"}
            size="sm"
            onClick={() => setIsBugFixed(!isBugFixed)}
          >
            {!isBugFixed ? "Repair Pointer: node20->next = node30" : "Reset Bug"}
          </Button>
        </div>
      </div>
    </div>
  );

  // Stage 6: Quiz Canvas
  const renderQuizCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-xl text-center space-y-6">
      <div className="p-3 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
        <HelpCircle className="h-8 w-8" />
      </div>

      <div className="space-y-1">
        <Badge variant="primary">Topic Assessment</Badge>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Knowledge Check: {topicInfo.title}
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Verify your conceptual and operational understanding.
        </p>
      </div>

      <div className="space-y-4 w-full text-left">
        {quizQuestions.map((q, qIdx) => (
          <div key={q.q} className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] space-y-2.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {qIdx + 1}. {q.q}
            </span>

            <div className="space-y-1.5">
              {q.options.map((opt, optIdx) => {
                const isSelected = quizAnswers[qIdx] === optIdx;
                const isCorrect = q.answer === optIdx;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (!quizSubmitted) {
                        setQuizAnswers({ ...quizAnswers, [qIdx]: optIdx });
                      }
                    }}
                    className={cn(
                      "w-full p-2.5 rounded-lg border text-left text-xs transition-colors flex items-center justify-between cursor-pointer",
                      isSelected
                        ? quizSubmitted
                          ? isCorrect
                            ? "border-[var(--success)] bg-[var(--success-subtle)] text-[var(--success)]"
                            : "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--error)]"
                          : "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-medium"
                        : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    <span>{opt}</span>
                    {quizSubmitted && isSelected && (
                      isCorrect ? <CheckCircle2 className="h-4 w-4 text-[var(--success)]" /> : <XCircle className="h-4 w-4 text-[var(--error)]" />
                    )}
                  </button>
                );
              })}
            </div>

            {quizSubmitted && (
              <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)] leading-relaxed">
                <strong>Explanation:</strong> {q.explanation}
              </p>
            )}
          </div>
        ))}

        <div className="flex justify-end gap-2 pt-2">
          {!quizSubmitted ? (
            <Button
              variant="primary"
              size="sm"
              disabled={Object.keys(quizAnswers).length < quizQuestions.length}
              onClick={() => setQuizSubmitted(true)}
            >
              Submit Answers
            </Button>
          ) : (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
            >
              Retake Quiz
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  // Stage 7: AI Tutor Canvas
  const renderTutorCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-xl text-center space-y-6">
      <div className="p-3 rounded-xl bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
        <Bot className="h-8 w-8" />
      </div>

      <div className="space-y-1">
        <Badge variant="cyan">Contextual Guidance</Badge>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          AI Learning Assistant
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Select any conceptual query below to receive grounded pedagogical hints and explanations.
        </p>
      </div>

      {/* Curated Q&A Prompts */}
      <div className="w-full space-y-3 text-left">
        {tutorQAs.map((item) => (
          <div
            key={item.q}
            onClick={() => setActiveQuestion(activeQuestion === item.q ? null : item.q)}
            className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] hover:border-[var(--primary)]/40 transition-colors cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
              <span>{item.q}</span>
              <ChevronRight className={cn("h-4 w-4 transition-transform", activeQuestion === item.q && "rotate-90 text-[var(--primary)]")} />
            </div>

            {activeQuestion === item.q && (
              <div className="text-xs text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] pt-2.5 animate-in fade-in">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // Stage 8: Progress Canvas
  const currentCompleted = completedStages[topicInfo.id] || [];
  const renderProgressCanvas = () => (
    <div className="flex flex-col items-center justify-center max-w-lg text-center space-y-6">
      <div className="p-4 rounded-2xl bg-[var(--success-subtle)] text-[var(--success)]">
        <Trophy className="h-10 w-10" />
      </div>

      <div className="space-y-1">
        <Badge variant="success">Topic Mastery</Badge>
        <h3 className="text-xl font-bold text-[var(--text-primary)]">
          {topicInfo.title} Progress
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Authentic record of stages completed in this learning session.
        </p>
      </div>

      <div className="w-full p-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] space-y-2.5 text-left">
        <div className="flex items-center justify-between text-xs font-semibold pb-1 border-b border-[var(--border-subtle)]">
          <span>Completed Learning Stages</span>
          <span className="font-mono text-[var(--accent-cyan)]">
            {currentCompleted.length} / 8
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {LEARNING_STAGES.map((st) => {
            const isDone = currentCompleted.includes(st.id);
            return (
              <div key={st.id} className="flex items-center gap-2 py-1">
                <CheckCircle2 className={cn("h-4 w-4 flex-shrink-0", isDone ? "text-[var(--success)]" : "text-[var(--text-muted)] opacity-30")} />
                <span className={cn(isDone ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]")}>
                  {st.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/curriculum">
          <Button variant="primary">
            Next Topic: Doubly Linked List <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </Link>
        <Button variant="outline" onClick={() => setCurrentStage("concept")}>
          Review Concept Again
        </Button>
      </div>
    </div>
  );

  // Pick canvas based on current stage
  const renderActiveCanvas = () => {
    switch (currentStage) {
      case "concept":
        return renderConceptCanvas();
      case "animation":
        return renderAnimationCanvas();
      case "try_it":
        return renderTryItCanvas();
      case "predict":
        return renderPredictCanvas();
      case "debug":
        return renderDebugCanvas();
      case "quiz":
        return renderQuizCanvas();
      case "tutor":
        return renderTutorCanvas();
      case "progress":
        return renderProgressCanvas();
      default:
        return renderConceptCanvas();
    }
  };

  // Timeline controls for Stage 2
  const timelineControls = currentStage === "animation" ? (
    <>
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="iconSm"
          onClick={() => {
            setIsAnimPlaying(false);
            setAnimStep(0);
          }}
          title="Reset Animation"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="iconSm"
          onClick={() => setAnimStep((prev) => Math.max(prev - 1, 0))}
          disabled={animStep <= 0}
          title="Step Backward"
        >
          <SkipBack className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="primary"
          size="iconSm"
          onClick={() => setIsAnimPlaying(!isAnimPlaying)}
          className="h-8 w-8 rounded-full"
        >
          {isAnimPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
        </Button>
        <Button
          variant="ghost"
          size="iconSm"
          onClick={() => setAnimStep((prev) => Math.min(prev + 1, animationSteps.length - 1))}
          disabled={animStep >= animationSteps.length - 1}
          title="Step Forward"
        >
          <SkipForward className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex flex-1 items-center max-w-sm mx-6 gap-3">
        <span className="text-xs font-mono text-[var(--text-muted)]">
          {animStep + 1} / {animationSteps.length}
        </span>
        <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent-cyan)] transition-all duration-200"
            style={{ width: `${((animStep + 1) / animationSteps.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">Speed:</span>
        <div className="flex rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5">
          {[0.5, 1, 2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setAnimSpeed(s)}
              className={cn(
                "px-2 py-0.5 rounded text-[10px] font-mono transition-colors",
                animSpeed === s
                  ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
              )}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </>
  ) : null;

  // Supporting panel content
  const supportingPanelContent = (
    <div className="space-y-4 text-xs">
      {/* Complexity Card */}
      <div className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-2">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Time Complexity
        </span>
        <div className="space-y-1 font-mono text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Insert Front:</span>
            <span className="text-[var(--success)] font-semibold">O(1)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Insert End:</span>
            <span className="text-[var(--accent-cyan)] font-semibold">O(n)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Search:</span>
            <span className="text-[var(--accent-cyan)] font-semibold">O(n)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-secondary)]">Space:</span>
            <span className="text-[var(--success)] font-semibold">O(n)</span>
          </div>
        </div>
      </div>

      {/* Stage Tips */}
      <div className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-1.5">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Learning Stage Guideline
        </span>
        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {currentStage === "concept" && "Review core definitions and node structures before watching the animated operation."}
          {currentStage === "animation" && "Observe the pointer direction changes. Notice that nodes do not physically shift memory addresses."}
          {currentStage === "try_it" && "Test edge cases: try inserting into an empty list or deleting down to underflow."}
          {currentStage === "predict" && "Formulate mental models of pointer states before checking the answer."}
          {currentStage === "debug" && "Look for orphaned nodes where a pointer was severed without linking."}
          {currentStage === "quiz" && "Quiz answers provide immediate feedback and review explanations."}
          {currentStage === "tutor" && "Contextual questions guide you through tricky memory lifecycle traps."}
          {currentStage === "progress" && "All stages verified. You can now advance to the next linear structure."}
        </p>
      </div>

      {/* Topic Switcher Link */}
      <div className="pt-2">
        <Link to="/curriculum" className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1">
          <Compass className="h-3.5 w-3.5" /> Return to Curriculum Map
        </Link>
      </div>
    </div>
  );

  return (
    <TopicWorkspaceLayout
      topicTitle={topicInfo.title}
      categoryTitle={topicInfo.category}
      currentStage={currentStage}
      onSelectStage={setCurrentStage}
      canvasContent={renderActiveCanvas()}
      supportingPanelContent={supportingPanelContent}
      timelineControls={timelineControls}
      onNextStage={handleNextStage}
      onPrevStage={handlePrevStage}
    />
  );
}
