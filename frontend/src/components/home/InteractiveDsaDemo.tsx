import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";

interface DemoNode {
  id: string;
  val: number;
  addr: string;
}

interface DemoStep {
  stepIndex: number;
  description: string;
  actionType: "init" | "allocate" | "wire" | "update_head" | "complete";
  nodes: DemoNode[];
  activePointers: { name: string; targetId: string }[];
  highlightNodeId?: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    stepIndex: 0,
    description: "Initial state: A 2-node singly linked list. Head points to node 10 at 0x10A.",
    actionType: "init",
    nodes: [
      { id: "n1", val: 10, addr: "0x10A" },
      { id: "n2", val: 25, addr: "0x14B" },
    ],
    activePointers: [{ name: "head", targetId: "n1" }],
  },
  {
    stepIndex: 1,
    description: "Step 1: Allocate memory for new node with value 42 at symbolic address 0x18C.",
    actionType: "allocate",
    nodes: [
      { id: "n_new", val: 42, addr: "0x18C" },
      { id: "n1", val: 10, addr: "0x10A" },
      { id: "n2", val: 25, addr: "0x14B" },
    ],
    activePointers: [
      { name: "head", targetId: "n1" },
      { name: "new_node", targetId: "n_new" },
    ],
    highlightNodeId: "n_new",
  },
  {
    stepIndex: 2,
    description: "Step 2: Connect pointer: new_node->next = head (0x10A). Target is linked.",
    actionType: "wire",
    nodes: [
      { id: "n_new", val: 42, addr: "0x18C" },
      { id: "n1", val: 10, addr: "0x10A" },
      { id: "n2", val: 25, addr: "0x14B" },
    ],
    activePointers: [
      { name: "head", targetId: "n1" },
      { name: "new_node", targetId: "n_new" },
    ],
    highlightNodeId: "n_new",
  },
  {
    stepIndex: 3,
    description: "Step 3: Update head pointer: head = new_node (0x18C). Insertion completed in O(1).",
    actionType: "update_head",
    nodes: [
      { id: "n_new", val: 42, addr: "0x18C" },
      { id: "n1", val: 10, addr: "0x10A" },
      { id: "n2", val: 25, addr: "0x14B" },
    ],
    activePointers: [{ name: "head", targetId: "n_new" }],
    highlightNodeId: "n_new",
  },
];

export function InteractiveDsaDemo() {
  const [currentStepIdx, setCurrentStepIdx] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState(1);

  // Drag and drop state
  const [isDropped, setIsDropped] = React.useState(false);
  const [dragHover, setDragHover] = React.useState(false);

  const step = DEMO_STEPS[currentStepIdx];

  // Playback timer
  React.useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= DEMO_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800 / speed);

    return () => clearInterval(timer);
  }, [isPlaying, speed]);

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  };

  const handleStepForward = () => {
    setCurrentStepIdx((prev) => Math.min(prev + 1, DEMO_STEPS.length - 1));
  };

  const handleStepBackward = () => {
    setCurrentStepIdx((prev) => Math.max(prev - 1, 0));
  };

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] shadow-xl overflow-hidden">
      {/* Top Demonstration Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-[var(--border-default)] bg-[var(--surface-subtle)] px-4 py-3 gap-2">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
          <span className="text-xs font-semibold tracking-tight text-[var(--text-primary)]">
            Live Demonstration: Singly Linked List Insert Front
          </span>
          <Badge variant="cyan" className="text-[10px] hidden sm:inline-flex">
            O(1) Time
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Step {currentStepIdx + 1} of {DEMO_STEPS.length}
          </span>
        </div>
      </div>

      {/* Visual Canvas Area */}
      <div className="relative min-h-[260px] p-6 flex flex-col justify-center items-center overflow-x-auto bg-[var(--background)]">
        {/* Subtle dot grid */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(var(--text-primary) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {/* Nodes and SVG Pointer Arrows */}
        <div className="relative z-10 flex items-center gap-6 py-6 min-w-max">
          <AnimatePresence mode="popLayout">
            {step.nodes.map((node, idx) => {
              const isHighlight = step.highlightNodeId === node.id;
              const pointer = step.activePointers.find((p) => p.targetId === node.id);

              return (
                <React.Fragment key={node.id}>
                  {/* Node container with pointer indicator */}
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: -20, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ type: "spring", stiffness: 350, damping: 28 }}
                    className="flex flex-col items-center"
                  >
                    {/* Active pointer badge */}
                    <div className="h-6 flex items-center justify-center mb-1.5">
                      {pointer && (
                        <motion.span
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border border-[var(--accent-cyan)]/30"
                        >
                          {pointer.name} ↓
                        </motion.span>
                      )}
                    </div>

                    {/* Dual-Box Node Representation */}
                    <div
                      className={cn(
                        "flex items-center rounded-xl border p-1 shadow-md transition-all duration-200",
                        isHighlight
                          ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/30 ring-2 ring-[var(--accent-cyan)]/40"
                          : "border-[var(--border-default)] bg-[var(--surface-elevated)]",
                      )}
                    >
                      {/* Data field */}
                      <div className="flex h-12 w-14 items-center justify-center font-mono text-base font-bold text-[var(--text-primary)]">
                        {node.val}
                      </div>

                      {/* Next pointer field */}
                      <div className="flex h-12 w-10 items-center justify-center border-l border-[var(--border-default)] text-[var(--text-muted)] font-mono text-xs">
                        {idx < step.nodes.length - 1 ? "•" : "NULL"}
                      </div>
                    </div>

                    {/* Symbolic address label */}
                    <span className="mt-2 text-[10px] font-mono text-[var(--text-muted)]">
                      addr: {node.addr}
                    </span>
                  </motion.div>

                  {/* Connecting Arrow */}
                  {idx < step.nodes.length - 1 && (
                    <motion.div
                      layout
                      className="flex items-center text-[var(--accent-cyan)] px-1"
                    >
                      <svg width="40" height="24" viewBox="0 0 40 24" fill="none">
                        <motion.path
                          d="M 2 12 H 34"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeDasharray="4 2"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.3 }}
                        />
                        <polygon points="32,8 39,12 32,16" fill="currentColor" />
                      </svg>
                    </motion.div>
                  )}
                </React.Fragment>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Step Description Box */}
      <div className="border-t border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 text-xs text-[var(--text-secondary)] flex items-start gap-3">
        <Sparkles className="h-4 w-4 text-[var(--accent-cyan)] flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-medium text-[var(--text-primary)]">
            {step.description}
          </p>
        </div>
      </div>

      {/* Interactive Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-t border-[var(--border-default)] bg-[var(--surface-panel)] px-4 py-3 gap-3">
        {/* Playback Controls */}
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="iconSm"
            onClick={handleReset}
            title="Reset"
            aria-label="Reset animation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="iconSm"
            onClick={handleStepBackward}
            disabled={currentStepIdx <= 0}
            title="Step Backward"
            aria-label="Step backward"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="primary"
            size="iconSm"
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? "Pause" : "Play"}
            aria-label={isPlaying ? "Pause animation" : "Play animation"}
            className="h-8 w-8 rounded-full"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 ml-0.5" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="iconSm"
            onClick={handleStepForward}
            disabled={currentStepIdx >= DEMO_STEPS.length - 1}
            title="Step Forward"
            aria-label="Step forward"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Speed Multiplier */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--text-muted)] font-medium">Speed:</span>
          <div className="flex rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-mono transition-colors",
                  speed === s
                    ? "bg-[var(--surface-elevated)] text-[var(--primary)] font-semibold shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                )}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Drag & Drop Preview Arena */}
      <div className="border-t border-[var(--border-default)] bg-[var(--surface-elevated)] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h4 className="text-xs font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-1.5">
              <GripHorizontal className="h-4 w-4 text-[var(--secondary)]" />
              Try It Yourself: Drag-and-Drop Node Insertion
            </h4>
            <p className="text-[11px] text-[var(--text-muted)]">
              Drag the unlinked node [ 99 | • ] into the target insertion slot or click Place Node.
            </p>
          </div>

          {isDropped ? (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => setIsDropped(false)}
              className="text-xs h-7"
            >
              <RotateCcw className="h-3 w-3 mr-1" /> Reset Practice
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDropped(true)}
              className="text-xs h-7"
            >
              Click to Place Node
            </Button>
          )}
        </div>

        {/* Drag Arena */}
        <div className="flex flex-wrap items-center justify-center gap-4 p-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--background)]/60 min-h-[90px]">
          {!isDropped ? (
            <>
              {/* Draggable Node */}
              <motion.div
                drag
                dragConstraints={{ left: -10, right: 200, top: -20, bottom: 20 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onDragStart={() => setDragHover(true)}
                onDragEnd={(_e, info) => {
                  setDragHover(false);
                  if (info.offset.x > 50 || info.point.x > 300) {
                    setIsDropped(true);
                  }
                }}
                className="flex items-center rounded-lg border-2 border-[var(--secondary)] bg-[var(--secondary-subtle)] p-1 cursor-grab active:cursor-grabbing shadow-lg"
              >
                <div className="flex h-10 w-12 items-center justify-center font-mono text-sm font-bold text-[var(--secondary)]">
                  99
                </div>
                <div className="flex h-10 w-8 items-center justify-center border-l border-[var(--secondary)]/40 text-[var(--secondary)] font-mono text-xs">
                  •
                </div>
              </motion.div>

              <ArrowRight className="h-4 w-4 text-[var(--text-muted)] animate-pulse hidden sm:inline" />

              {/* Target Drop Slot */}
              <div
                onClick={() => setIsDropped(true)}
                className={cn(
                  "flex h-12 w-28 items-center justify-center rounded-lg border-2 border-dashed transition-all cursor-pointer",
                  dragHover
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] scale-105"
                    : "border-[var(--border-strong)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)]",
                )}
              >
                <span className="text-[11px] font-medium text-center">
                  Drop Slot
                </span>
              </div>
            </>
          ) : (
            /* Successful Drop State */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-3 text-xs text-[var(--success)] font-medium"
            >
              <CheckCircle2 className="h-5 w-5 text-[var(--success)]" />
              <span>
                Node [ 99 | • ] successfully wired into position! Pointers updated correctly.
              </span>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
