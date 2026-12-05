import * as React from "react";
import { motion } from "framer-motion";
import { Pause, Play, Sparkles } from "lucide-react";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { cn } from "../../lib/utils";

type UniverseMode = "linked-list" | "binary-tree" | "graph";

interface InteractiveNodeInfo {
  id: string;
  title: string;
  detail: string;
}

const MODE_LABELS: { id: UniverseMode; label: string; opBadge: string }[] = [
  { id: "linked-list", label: "Linked List", opBadge: "curr = curr->next" },
  { id: "binary-tree", label: "Binary Tree", opBadge: "BST Search(55)" },
  { id: "graph", label: "Graph BFS", opBadge: "BFS Queue: [C, E, F]" },
];

const LINKED_NODES = [
  { id: "ll-0", val: "12", addr: "0x104", next: "0x208", x: 52, y: 128 },
  { id: "ll-1", val: "28", addr: "0x208", next: "0x31C", x: 178, y: 128 },
  { id: "ll-2", val: "45", addr: "0x31C", next: "0x420", x: 304, y: 128 },
  { id: "ll-3", val: "64", addr: "0x420", next: "NULL", x: 430, y: 128 },
];

const TREE_NODES = [
  { id: "t-42", val: "42", x: 280, y: 54, parent: null as string | null, note: "Root key • 19 < 42 < 68" },
  { id: "t-19", val: "19", x: 165, y: 126, parent: "t-42", note: "Left child of 42 • subtree [11, 19, 31]" },
  { id: "t-68", val: "68", x: 395, y: 126, parent: "t-42", note: "Right child of 42 • 55 < 68 → branch left" },
  { id: "t-11", val: "11", x: 108, y: 204, parent: "t-19", note: "Left leaf of 19 • minimal key" },
  { id: "t-31", val: "31", x: 222, y: 204, parent: "t-19", note: "Right leaf of 19" },
  { id: "t-55", val: "55", x: 338, y: 204, parent: "t-68", note: "Target key 55 reached in 3 comparisons" },
  { id: "t-84", val: "84", x: 452, y: 204, parent: "t-68", note: "Right leaf of 68 • maximal key" },
];

const TREE_ACTIVE_SEQUENCE = ["t-42", "t-68", "t-55"];

const GRAPH_NODES = [
  { id: "g-a", val: "A", x: 112, y: 92, neighbors: ["B", "C"] },
  { id: "g-b", val: "B", x: 230, y: 50, neighbors: ["A", "D", "E"] },
  { id: "g-c", val: "C", x: 218, y: 164, neighbors: ["A", "E", "F"] },
  { id: "g-d", val: "D", x: 356, y: 56, neighbors: ["B", "E"] },
  { id: "g-e", val: "E", x: 344, y: 146, neighbors: ["B", "C", "D", "F"] },
  { id: "g-f", val: "F", x: 462, y: 186, neighbors: ["C", "E"] },
];

const GRAPH_EDGES: [string, string][] = [
  ["g-a", "g-b"],
  ["g-a", "g-c"],
  ["g-b", "g-d"],
  ["g-b", "g-e"],
  ["g-c", "g-e"],
  ["g-c", "g-f"],
  ["g-d", "g-e"],
  ["g-e", "g-f"],
];

const GRAPH_ACTIVE_SEQUENCE = ["g-a", "g-c", "g-e", "g-f"];

export function InteractiveDSAUniverse() {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = React.useState<UniverseMode>("linked-list");
  const [stepIndex, setStepIndex] = React.useState(1);
  const [isPlaying, setIsPlaying] = React.useState(!prefersReduced);
  const [selectedInfo, setSelectedInfo] = React.useState<InteractiveNodeInfo | null>(null);
  const [isPageVisible, setIsPageVisible] = React.useState(true);

  React.useEffect(() => {
    if (prefersReduced) {
      setIsPlaying(false);
    }
  }, [prefersReduced]);

  React.useEffect(() => {
    const onVisibility = () => {
      setIsPageVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  React.useEffect(() => {
    if (!isPlaying || !isPageVisible || prefersReduced) {
      return;
    }
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next < 4) {
          return next;
        }
        setMode((currentMode) => {
          if (currentMode === "linked-list") return "binary-tree";
          if (currentMode === "binary-tree") return "graph";
          return "linked-list";
        });
        return 0;
      });
    }, 1700);
    return () => window.clearInterval(timer);
  }, [isPlaying, isPageVisible, prefersReduced]);

  const handleModeSelect = (nextMode: UniverseMode) => {
    setMode(nextMode);
    setStepIndex(nextMode === "linked-list" ? 2 : nextMode === "binary-tree" ? 2 : 3);
    setSelectedInfo(null);
  };

  const currentMeta = MODE_LABELS.find((m) => m.id === mode) ?? MODE_LABELS[0];

  const defaultCaption = React.useMemo(() => {
    if (mode === "linked-list") {
      const node = LINKED_NODES[Math.min(stepIndex, LINKED_NODES.length - 1)];
      return `Pointer curr at ${node.addr} (value ${node.val}) → next: ${node.next}`;
    }
    if (mode === "binary-tree") {
      const targetId = TREE_ACTIVE_SEQUENCE[Math.min(stepIndex, TREE_ACTIVE_SEQUENCE.length - 1)];
      const node = TREE_NODES.find((n) => n.id === targetId) ?? TREE_NODES[0];
      return `Comparing key 55 against node ${node.val}: ${node.note}`;
    }
    const gId = GRAPH_ACTIVE_SEQUENCE[Math.min(stepIndex, GRAPH_ACTIVE_SEQUENCE.length - 1)];
    const vertex = GRAPH_NODES.find((n) => n.id === gId) ?? GRAPH_NODES[0];
    return `Visiting vertex ${vertex.val} • adjacent neighbors: [${vertex.neighbors.join(", ")}]`;
  }, [mode, stepIndex]);

  const activeCaption = selectedInfo ? `${selectedInfo.title} — ${selectedInfo.detail}` : defaultCaption;

  return (
    <div
      data-testid="interactive-dsa-universe"
      className={cn(
        "sx-stage-surface relative overflow-hidden rounded-2xl border border-[var(--border-default)] p-4 sm:p-5 shadow-lg",
      )}
    >
      {/* Top Visualizer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div role="tablist" aria-label="Interactive structure views" className="flex flex-wrap items-center gap-1.5">
          {MODE_LABELS.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => handleModeSelect(item.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs"
                    : "bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--accent-cyan)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {currentMeta.opBadge}
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main SVG Stage */}
      <div className="sx-stage-canvas relative mt-3 overflow-hidden rounded-xl border border-[var(--border-subtle)] p-2 sm:p-3">
        <div className="sx-landing-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

        <svg
          viewBox="0 0 560 256"
          role="img"
          aria-label={`Interactive ${currentMeta.label} visualization`}
          className="relative z-10 h-auto w-full select-none"
        >
          <defs>
            <marker
              id="hero-arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--border-strong)" />
            </marker>
            <marker
              id="hero-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent-cyan)" />
            </marker>
          </defs>

          {mode === "linked-list" && (
            <g>
              {/* Head indicator */}
              <g transform="translate(52, 54)">
                <rect
                  x="0"
                  y="0"
                  width="54"
                  height="22"
                  rx="6"
                  fill="var(--primary-subtle)"
                  stroke="var(--primary)"
                  strokeWidth="1.2"
                />
                <text
                  x="27"
                  y="14.5"
                  textAnchor="middle"
                  fill="var(--primary)"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  head
                </text>
                <line x1="27" y1="22" x2="27" y2="44" stroke="var(--primary)" strokeWidth="1.5" />
              </g>

              {/* Edges between nodes */}
              {LINKED_NODES.map((node, idx) => {
                const nextNode = LINKED_NODES[idx + 1];
                const isSelectedEdge =
                  selectedInfo?.id === node.id ||
                  (!selectedInfo && idx === Math.min(stepIndex, LINKED_NODES.length - 1));
                const x1 = node.x + 88;
                const y1 = node.y;
                const x2 = nextNode ? nextNode.x - 4 : node.x + 114;

                return (
                  <g key={`edge-${node.id}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y1}
                      stroke={isSelectedEdge ? "var(--accent-cyan)" : "var(--border-strong)"}
                      strokeWidth={isSelectedEdge ? 2.5 : 1.75}
                      markerEnd={nextNode ? (isSelectedEdge ? "url(#hero-arrow-active)" : "url(#hero-arrow-default)") : undefined}
                      className={cn(isSelectedEdge && !prefersReduced && "sx-edge-flow", !isPlaying && "is-paused")}
                    />
                    {!nextNode && (
                      <text
                        x={x2 + 8}
                        y={y1 + 4}
                        fill="var(--text-muted)"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        NULL
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Moving curr pointer pill */}
              {(() => {
                const activeIdx = selectedInfo?.id.startsWith("ll-")
                  ? Number(selectedInfo.id.replace("ll-", ""))
                  : Math.min(stepIndex, LINKED_NODES.length - 1);
                const target = LINKED_NODES[activeIdx] ?? LINKED_NODES[0];
                return (
                  <motion.g
                    animate={{ x: target.x + 14 }}
                    transition={prefersReduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }}
                    transform={`translate(${target.x + 14}, 178)`}
                  >
                    <line x1="30" y1="-22" x2="30" y2="-2" stroke="var(--accent-cyan)" strokeWidth="1.6" />
                    <rect
                      x="4"
                      y="0"
                      width="52"
                      height="22"
                      rx="6"
                      fill="var(--accent-cyan-subtle)"
                      stroke="var(--accent-cyan)"
                      strokeWidth="1.4"
                    />
                    <text
                      x="30"
                      y="14.5"
                      textAnchor="middle"
                      fill="var(--accent-cyan)"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      curr
                    </text>
                  </motion.g>
                );
              })()}

              {/* Linked List Nodes */}
              {LINKED_NODES.map((node, idx) => {
                const activeIdx = selectedInfo?.id.startsWith("ll-")
                  ? Number(selectedInfo.id.replace("ll-", ""))
                  : Math.min(stepIndex, LINKED_NODES.length - 1);
                const isActive = idx === activeIdx;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y - 24})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Node ${node.val} at ${node.addr}`}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() =>
                      setSelectedInfo({
                        id: node.id,
                        title: `Node [${node.val}]`,
                        detail: `Address ${node.addr} • next pointer → ${node.next}`,
                      })
                    }
                    onMouseLeave={() => setSelectedInfo(null)}
                    onClick={() =>
                      setSelectedInfo({
                        id: node.id,
                        title: `Node [${node.val}]`,
                        detail: `Address ${node.addr} • next pointer → ${node.next}`,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedInfo({
                          id: node.id,
                          title: `Node [${node.val}]`,
                          detail: `Address ${node.addr} • next pointer → ${node.next}`,
                        });
                      }
                    }}
                  >
                    <rect
                      x="0"
                      y="0"
                      width="88"
                      height="48"
                      rx="11"
                      fill={isActive ? "var(--primary-subtle)" : "var(--surface-panel)"}
                      stroke={isActive ? "var(--primary)" : "var(--border-strong)"}
                      strokeWidth={isActive ? 2 : 1.3}
                    />
                    <line
                      x1="54"
                      y1="0"
                      x2="54"
                      y2="48"
                      stroke={isActive ? "var(--primary)" : "var(--border-default)"}
                      strokeWidth="1.2"
                    />
                    <text
                      x="27"
                      y="29"
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="Space Grotesk, sans-serif"
                    >
                      {node.val}
                    </text>
                    <circle
                      cx="71"
                      cy="24"
                      r="4.5"
                      fill={isActive ? "var(--accent-cyan)" : "var(--secondary)"}
                    />
                    <text
                      x="44"
                      y="-7"
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.addr}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {mode === "binary-tree" && (
            <g>
              {(() => {
                const selectedNode = selectedInfo?.id.startsWith("t-")
                  ? TREE_NODES.find((n) => n.id === selectedInfo.id)
                  : null;
                const activePathIds = new Set<string>(
                  selectedNode
                    ? [
                        selectedNode.id,
                        ...(selectedNode.parent ? [selectedNode.parent] : []),
                        "t-42",
                      ]
                    : TREE_ACTIVE_SEQUENCE.slice(0, Math.min(stepIndex + 1, TREE_ACTIVE_SEQUENCE.length)),
                );

                return (
                  <>
                    {/* Tree edges */}
                    {TREE_NODES.filter((n) => n.parent).map((node) => {
                      const parent = TREE_NODES.find((p) => p.id === node.parent)!;
                      const isPathEdge = activePathIds.has(node.id) && activePathIds.has(parent.id);
                      return (
                        <line
                          key={`branch-${node.id}`}
                          x1={parent.x}
                          y1={parent.y}
                          x2={node.x}
                          y2={node.y}
                          stroke={isPathEdge ? "var(--primary)" : "var(--border-strong)"}
                          strokeWidth={isPathEdge ? 2.75 : 1.6}
                          className={cn(isPathEdge && !prefersReduced && "sx-edge-flow", !isPlaying && "is-paused")}
                        />
                      );
                    })}

                    {/* Tree nodes */}
                    {TREE_NODES.map((node) => {
                      const isActive = activePathIds.has(node.id);
                      const isTarget =
                        (selectedNode?.id ?? TREE_ACTIVE_SEQUENCE[Math.min(stepIndex, 2)]) === node.id;

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x}, ${node.y})`}
                          role="button"
                          tabIndex={0}
                          aria-label={`Tree node ${node.val}`}
                          className="cursor-pointer focus:outline-none"
                          onMouseEnter={() =>
                            setSelectedInfo({
                              id: node.id,
                              title: `Tree Node (${node.val})`,
                              detail: node.note,
                            })
                          }
                          onMouseLeave={() => setSelectedInfo(null)}
                          onClick={() =>
                            setSelectedInfo({
                              id: node.id,
                              title: `Tree Node (${node.val})`,
                              detail: node.note,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedInfo({
                                id: node.id,
                                title: `Tree Node (${node.val})`,
                                detail: node.note,
                              });
                            }
                          }}
                        >
                          {isTarget && (
                            <circle
                              r="26"
                              fill="none"
                              stroke="var(--accent-cyan)"
                              strokeWidth="1.5"
                              strokeOpacity="0.55"
                            />
                          )}
                          <circle
                            r="20"
                            fill={
                              isTarget
                                ? "var(--primary)"
                                : isActive
                                  ? "var(--primary-subtle)"
                                  : "var(--surface-panel)"
                            }
                            stroke={isActive ? "var(--primary)" : "var(--border-strong)"}
                            strokeWidth={isActive ? 2.2 : 1.4}
                          />
                          <text
                            y="5"
                            textAnchor="middle"
                            fill={isTarget ? "var(--primary-contrast)" : "var(--text-primary)"}
                            fontSize="13.5"
                            fontWeight="700"
                            fontFamily="Space Grotesk, sans-serif"
                          >
                            {node.val}
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </g>
          )}

          {mode === "graph" && (
            <g>
              {(() => {
                const selectedVertex = selectedInfo?.id.startsWith("g-")
                  ? GRAPH_NODES.find((v) => v.id === selectedInfo.id)
                  : null;
                const activeVisited = new Set(
                  selectedVertex
                    ? [selectedVertex.id]
                    : GRAPH_ACTIVE_SEQUENCE.slice(0, Math.min(stepIndex + 1, GRAPH_ACTIVE_SEQUENCE.length)),
                );
                const focusId =
                  selectedVertex?.id ?? GRAPH_ACTIVE_SEQUENCE[Math.min(stepIndex, GRAPH_ACTIVE_SEQUENCE.length - 1)];

                return (
                  <>
                    {/* Graph edges */}
                    {GRAPH_EDGES.map(([u, v]) => {
                      const n1 = GRAPH_NODES.find((n) => n.id === u)!;
                      const n2 = GRAPH_NODES.find((n) => n.id === v)!;
                      const isIncident = selectedVertex
                        ? u === selectedVertex.id || v === selectedVertex.id
                        : activeVisited.has(u) && activeVisited.has(v);

                      return (
                        <line
                          key={`${u}-${v}`}
                          x1={n1.x}
                          y1={n1.y}
                          x2={n2.x}
                          y2={n2.y}
                          stroke={isIncident ? "var(--secondary)" : "var(--border-strong)"}
                          strokeWidth={isIncident ? 2.6 : 1.5}
                          className={cn(isIncident && !prefersReduced && "sx-edge-flow", !isPlaying && "is-paused")}
                        />
                      );
                    })}

                    {/* Graph vertices */}
                    {GRAPH_NODES.map((vertex) => {
                      const isVisited = activeVisited.has(vertex.id);
                      const isFocus = focusId === vertex.id;
                      const isNeighbor = selectedVertex
                        ? selectedVertex.neighbors.includes(vertex.val)
                        : false;

                      return (
                        <g
                          key={vertex.id}
                          transform={`translate(${vertex.x}, ${vertex.y})`}
                          role="button"
                          tabIndex={0}
                          aria-label={`Vertex ${vertex.val}`}
                          className="cursor-pointer focus:outline-none"
                          onMouseEnter={() =>
                            setSelectedInfo({
                              id: vertex.id,
                              title: `Vertex ${vertex.val}`,
                              detail: `Degree ${vertex.neighbors.length} • Adjacent to [${vertex.neighbors.join(", ")}]`,
                            })
                          }
                          onMouseLeave={() => setSelectedInfo(null)}
                          onClick={() =>
                            setSelectedInfo({
                              id: vertex.id,
                              title: `Vertex ${vertex.val}`,
                              detail: `Degree ${vertex.neighbors.length} • Adjacent to [${vertex.neighbors.join(", ")}]`,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedInfo({
                                id: vertex.id,
                                title: `Vertex ${vertex.val}`,
                                detail: `Degree ${vertex.neighbors.length} • Adjacent to [${vertex.neighbors.join(", ")}]`,
                              });
                            }
                          }}
                        >
                          {isFocus && (
                            <circle
                              r="26"
                              fill="none"
                              stroke="var(--accent-cyan)"
                              strokeWidth="1.5"
                              strokeOpacity="0.6"
                            />
                          )}
                          <circle
                            r="20"
                            fill={
                              isFocus
                                ? "var(--secondary)"
                                : isVisited || isNeighbor
                                  ? "var(--secondary-subtle)"
                                  : "var(--surface-panel)"
                            }
                            stroke={
                              isFocus || isVisited || isNeighbor
                                ? "var(--secondary)"
                                : "var(--border-strong)"
                            }
                            strokeWidth={isFocus || isVisited || isNeighbor ? 2.2 : 1.4}
                          />
                          <text
                            y="5"
                            textAnchor="middle"
                            fill={isFocus ? "#FFFFFF" : "var(--text-primary)"}
                            fontSize="14"
                            fontWeight="700"
                            fontFamily="Space Grotesk, sans-serif"
                          >
                            {vertex.val}
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </g>
          )}
        </svg>
      </div>

      {/* Contextual Status Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
        <span className="font-mono text-[var(--text-primary)]">{activeCaption}</span>
        <span className="text-[11px] text-[var(--text-muted)]">
          Hover or select any node • Illustrative preview
        </span>
      </div>
    </div>
  );
}
