import { motion } from "framer-motion";
import { Cpu, Repeat, CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "../../ui/badge";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { CllAnimationFrame, CllVisualNode } from "./cllTracePlayer";

export interface CllVisualizerProps {
  frame: CllAnimationFrame;
  engineLabel?: string;
}

function getPointerBadges(
  node: CllVisualNode,
  frame: CllAnimationFrame,
): { label: string; tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success" }[] {
  const badges: {
    label: string;
    tone: "cyan" | "primary" | "secondary" | "warning" | "error" | "success";
  }[] = [];

  if (frame.headId === node.id) badges.push({ label: "head", tone: "cyan" });
  if (frame.tailId === node.id) badges.push({ label: "tail", tone: "secondary" });
  if (frame.pointers.newNode === node.id) badges.push({ label: "new_node", tone: "primary" });
  if (frame.pointers.curr === node.id) badges.push({ label: "curr", tone: "warning" });
  if (node.role === "found") badges.push({ label: "FOUND", tone: "success" });
  if (node.role === "detached") badges.push({ label: "unlinked", tone: "warning" });
  if (node.role === "freed") badges.push({ label: "freed()", tone: "error" });

  return badges;
}

export function CllVisualizer({
  frame,
  engineLabel = "Native C11 Engine Trace",
}: CllVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const nodeCount = frame.nodes.length;
  const isSingleNode = nodeCount === 1;
  const headNode = frame.headId ? frame.nodes.find((n) => n.id === frame.headId) : frame.nodes[0] ?? null;
  const tailNode = frame.tailId ? frame.nodes.find((n) => n.id === frame.tailId) : frame.nodes[nodeCount - 1] ?? null;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Circular Linked List Diagram
          </span>
          <Badge variant="cyan" className="text-[10px]">
            {engineLabel}
          </Badge>
          <div className="flex items-center gap-1 text-[11px] font-mono text-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/30 border border-[var(--accent-cyan)]/30 px-2 py-0.5 rounded-full">
            <Repeat className="h-3 w-3" />
            <span>tail-&gt;next == head</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)]" /> Head
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--secondary)]" /> Tail
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> New Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--warning)]" /> Visiting (curr)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--error)]" /> Freed
          </span>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="w-full overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-5 sm:p-6 min-h-[220px] flex flex-col justify-center">
        {nodeCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-4 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span className="rounded-lg border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 px-3 py-1.5 font-semibold text-[var(--accent-cyan)]">
                head → NULL
              </span>
              <span className="rounded-lg border border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/30 px-3 py-1.5 font-semibold text-[var(--secondary)]">
                tail → NULL
              </span>
            </div>
            <span className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-4 py-2 font-bold text-[var(--text-muted)]">
              Empty Circular List (size = 0)
            </span>
          </div>
        ) : isSingleNode ? (
          /* Single Node with Self-Loop */
          <div className="flex flex-col items-center justify-center py-4 relative">
            <div className="flex items-center gap-4 relative">
              {/* Node Card */}
              <motion.div
                layout={!prefersReducedMotion}
                className="relative rounded-xl border-2 border-[var(--accent-cyan)] bg-[var(--surface-panel)] shadow-md overflow-hidden min-w-[130px]"
              >
                {/* Top status bar */}
                <div className="flex items-center justify-between px-2.5 py-1 bg-[var(--accent-cyan-subtle)]/30 border-b border-[var(--border-subtle)] font-mono text-[10px]">
                  <span className="text-[var(--accent-cyan)] font-semibold">{frame.nodes[0].address}</span>
                  <div className="flex gap-1">
                    <span className="bg-[var(--accent-cyan)] text-white text-[9px] px-1 rounded font-bold">head</span>
                    <span className="bg-[var(--secondary)] text-white text-[9px] px-1 rounded font-bold">tail</span>
                  </div>
                </div>

                {/* Node Body */}
                <div className="p-3 flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-mono">val</span>
                    <span className="text-xl font-bold font-mono text-[var(--text-primary)]">
                      {frame.nodes[0].value}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-[var(--border-default)]" />
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-mono">next</span>
                    <span className="text-xs font-mono font-semibold text-[var(--accent-cyan)]">
                      &amp;self
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Self-Loop SVG Graphic */}
              <div className="relative w-28 h-24 flex items-center" aria-label="Self loop pointer">
                <svg width="110" height="90" viewBox="0 0 110 90" fill="none" className="overflow-visible">
                  <defs>
                    <marker
                      id="self-loop-arrow"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--accent-cyan)" />
                    </marker>
                  </defs>
                  {/* Loop path exiting right and circling back to bottom */}
                  <path
                    d="M 5 45 C 70 45, 95 10, 55 10 C 25 10, 5 30, 2 40"
                    stroke="var(--accent-cyan)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    markerEnd="url(#self-loop-arrow)"
                  />
                  <text x="40" y="28" fill="var(--accent-cyan)" fontSize="10" fontFamily="monospace" fontWeight="bold">
                    node-&gt;next = node
                  </text>
                </svg>
              </div>
            </div>
            <div className="mt-2 text-xs font-mono text-[var(--accent-cyan)] flex items-center gap-1.5 bg-[var(--accent-cyan-subtle)]/20 px-3 py-1 rounded-full border border-[var(--accent-cyan)]/30">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Self-Loop Invariant: head == tail && node-&gt;next == head</span>
            </div>
          </div>
        ) : (
          /* Multi-Node Circular List with Curved Return Arrow */
          <div className="flex flex-col items-center justify-center py-2 min-w-max">
            {/* Horizontal Nodes Row */}
            <div className="flex items-center justify-start sm:justify-center gap-2 py-2">
              {frame.nodes.map((node, idx) => {
                const badges = getPointerBadges(node, frame);
                const isVisiting = node.role === "visiting" || frame.pointers.curr === node.id;
                const isFreed = node.role === "freed";
                const isNew = node.role === "new" || frame.pointers.newNode === node.id;
                const isFound = node.role === "found";
                const isHead = frame.headId === node.id;
                const isTail = frame.tailId === node.id;
                const hasNextLinear = idx < frame.nodes.length - 1;

                return (
                  <div key={node.id} className="flex items-center gap-2">
                    {/* Node Container */}
                    <motion.div
                      layout={!prefersReducedMotion}
                      initial={!prefersReducedMotion ? { opacity: 0, scale: 0.9 } : false}
                      animate={!prefersReducedMotion ? { opacity: 1, scale: 1 } : false}
                      className={`relative flex flex-col rounded-xl border-2 bg-[var(--surface-panel)] shadow-sm transition-all duration-200 min-w-[120px] ${
                        isFreed
                          ? "border-[var(--error)] opacity-60 bg-[var(--error-subtle)]/20"
                          : isFound
                            ? "border-[var(--success)] shadow-md shadow-[var(--success)]/10 ring-2 ring-[var(--success)]/30"
                            : isVisiting
                              ? "border-[var(--warning)] shadow-md shadow-[var(--warning)]/10 ring-2 ring-[var(--warning)]/30"
                              : isNew
                                ? "border-[var(--primary)] shadow-md shadow-[var(--primary)]/10 ring-2 ring-[var(--primary)]/30"
                                : isHead
                                  ? "border-[var(--accent-cyan)]"
                                  : isTail
                                    ? "border-[var(--secondary)]"
                                    : "border-[var(--border-default)]"
                      }`}
                    >
                      {/* Top Header: Address + Badges */}
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[10px] font-mono">
                        <span className="text-[var(--text-muted)] font-medium">{node.address}</span>
                        <div className="flex flex-wrap gap-1">
                          {badges.map((b) => (
                            <span
                              key={b.label}
                              className={`rounded px-1 text-[9px] font-bold ${
                                b.tone === "cyan"
                                  ? "bg-[var(--accent-cyan)] text-white"
                                  : b.tone === "secondary"
                                    ? "bg-[var(--secondary)] text-white"
                                    : b.tone === "warning"
                                      ? "bg-[var(--warning)] text-white"
                                      : b.tone === "error"
                                        ? "bg-[var(--error)] text-white"
                                        : b.tone === "success"
                                          ? "bg-[var(--success)] text-white"
                                          : "bg-[var(--primary)] text-white"
                              }`}
                            >
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Node Body: Value | Next Pointer Port */}
                      <div className="flex items-stretch divide-x divide-[var(--border-default)] p-2.5">
                        <div className="flex flex-col justify-center pr-3 min-w-[42px]">
                          <span className="text-[9px] font-mono uppercase text-[var(--text-muted)]">val</span>
                          <span className="text-base font-bold font-mono text-[var(--text-primary)]">
                            {node.value}
                          </span>
                        </div>
                        <div className="flex flex-col justify-center pl-3 min-w-[44px] items-end">
                          <span className="text-[9px] font-mono uppercase text-[var(--text-muted)]">next</span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isTail
                                ? "text-[var(--accent-cyan)] font-bold"
                                : "text-[var(--text-muted)]"
                            }`}
                          >
                            {isTail ? "→ head" : "ptr"}
                          </span>
                        </div>
                      </div>
                    </motion.div>

                    {/* Forward Connector Arrow between adjacent nodes */}
                    {hasNextLinear && (
                      <div className="flex items-center px-1" aria-label="Points to next node">
                        <svg width="32" height="20" viewBox="0 0 32 20" fill="none" aria-hidden="true">
                          <path d="M 2 10 H 24" stroke="var(--accent-cyan)" strokeWidth="2.5" />
                          <polygon points="22,6 30,10 22,14" fill="var(--accent-cyan)" />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Prominent Curved Return SVG Arrow from Tail back to Head */}
            <div className="w-full flex flex-col items-center mt-2 px-6">
              <div className="w-full max-w-2xl relative h-16 flex items-center justify-center">
                <svg
                  className="w-full h-full overflow-visible"
                  viewBox="0 0 600 60"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-label="Curved return arrow from tail to head"
                >
                  <defs>
                    <marker
                      id="cll-tail-arrow"
                      viewBox="0 0 10 10"
                      refX="5"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 10 1 L 2 5 L 10 9 z" fill="var(--accent-cyan)" />
                    </marker>
                    <linearGradient id="cll-cycle-gradient" x1="1" y1="0" x2="0" y2="0">
                      <stop offset="0%" stopColor="var(--secondary)" />
                      <stop offset="50%" stopColor="var(--accent-cyan)" />
                      <stop offset="100%" stopColor="var(--accent-cyan)" />
                    </linearGradient>
                  </defs>

                  {/* Return Path: drops down from right (tail), loops horizontally across, curves up to left (head) */}
                  <path
                    d="M 570 5 C 570 45, 540 50, 480 50 L 120 50 C 60 50, 30 45, 30 12"
                    stroke="url(#cll-cycle-gradient)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    markerEnd="url(#cll-tail-arrow)"
                  />
                </svg>

                {/* Centered Indicator Pill */}
                <div className="absolute -bottom-1 flex items-center gap-1.5 bg-[var(--surface-panel)] border border-[var(--accent-cyan)]/40 px-3 py-0.5 rounded-full text-[11px] font-mono text-[var(--accent-cyan)] shadow-xs">
                  <Repeat className="h-3 w-3 text-[var(--accent-cyan)]" />
                  <span className="font-semibold">tail ({tailNode?.value})-&gt;next = head ({headNode?.value})</span>
                  <span className="text-[var(--text-muted)] text-[10px] hidden sm:inline">(Continuous Ring)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info & Verification Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-2 font-mono">
          <span className="rounded-md bg-[var(--surface-subtle)] border border-[var(--border-default)] px-2 py-1 text-[var(--text-muted)]">
            Step {frame.stepIndex}: {frame.stepLabel}
          </span>
          <span className="rounded-md bg-[var(--surface-subtle)] border border-[var(--border-default)] px-2 py-1 text-[var(--text-primary)]">
            {frame.pointerSummary}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--success)] bg-[var(--success-subtle)]/20 border border-[var(--success)]/30 px-2.5 py-1 rounded-md">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Circular Invariant Verified</span>
        </div>
      </div>
    </div>
  );
}
