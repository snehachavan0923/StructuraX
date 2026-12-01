import * as React from "react";
import { ArrowRight, Cpu, GitBranch, Layers, RotateCw } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type {
  MultiWayNodeSnapshot,
  TreeNodeSnapshot,
  TrieNodeSnapshot,
} from "../../../lib/api";
import type { AdvancedTreeAnimationFrame, AdvVisualRole } from "./advancedTreeTracePlayer";

export interface AdvancedTreeVisualizerProps {
  frame: AdvancedTreeAnimationFrame;
}

interface PositionedBinaryNode extends TreeNodeSnapshot {
  x: number;
  y: number;
}

function layoutBinaryNodes(nodes: TreeNodeSnapshot[], width = 680): PositionedBinaryNode[] {
  const rowGap = 76;
  const topPad = 42;
  return nodes.map((n) => {
    const levelStartIdx = Math.pow(2, n.depth) - 1;
    const posInLevel = Math.max(0, n.array_index - levelStartIdx);
    const totalInLevel = Math.pow(2, n.depth);
    const x = ((posInLevel + 0.5) / totalInLevel) * width;
    const y = topPad + n.depth * rowGap;
    return { ...n, x, y };
  });
}

interface PositionedMultiNode extends MultiWayNodeSnapshot {
  x: number;
  y: number;
  w: number;
  h: number;
}

function layoutMultiWayNodes(nodes: MultiWayNodeSnapshot[]): PositionedMultiNode[] {
  const width = 680;
  const rowGap = 86;
  const topPad = 40;
  const byDepth = new Map<number, MultiWayNodeSnapshot[]>();
  for (const n of nodes) {
    const list = byDepth.get(n.depth) ?? [];
    list.push(n);
    byDepth.set(n.depth, list);
  }
  const result: PositionedMultiNode[] = [];
  for (const [depth, list] of byDepth.entries()) {
    const sorted = [...list].sort((a, b) => a.index_in_level - b.index_in_level);
    const count = sorted.length;
    sorted.forEach((n, idx) => {
      const boxW = Math.max(66, n.keys.length * 38 + 16);
      const x = ((idx + 0.5) / Math.max(1, count)) * width;
      const y = topPad + depth * rowGap;
      result.push({ ...n, x, y, w: boxW, h: 36 });
    });
  }
  return result;
}

interface PositionedTrieNode extends TrieNodeSnapshot {
  x: number;
  y: number;
}

function layoutTrieNodes(nodes: TrieNodeSnapshot[]): PositionedTrieNode[] {
  const width = 680;
  const rowGap = 72;
  const topPad = 36;
  const byDepth = new Map<number, TrieNodeSnapshot[]>();
  for (const n of nodes) {
    const list = byDepth.get(n.depth) ?? [];
    list.push(n);
    byDepth.set(n.depth, list);
  }
  const positioned: PositionedTrieNode[] = [];
  for (const [depth, list] of byDepth.entries()) {
    const count = list.length;
    list.forEach((n, idx) => {
      const x = ((idx + 0.5) / Math.max(1, count)) * width;
      const y = topPad + depth * rowGap;
      positioned.push({ ...n, x, y });
    });
  }
  return positioned;
}

function getBinaryRoleStyle(role: AdvVisualRole | undefined, isRoot: boolean) {
  switch (role) {
    case "comparing":
      return "fill-[var(--warning)]/20 stroke-[var(--warning)] text-[var(--warning)]";
    case "allocated":
      return "fill-[var(--primary)]/20 stroke-[var(--primary)] text-[var(--primary)]";
    case "rotating":
      return "fill-[var(--accent-cyan)]/25 stroke-[var(--accent-cyan)] text-[var(--accent-cyan)]";
    case "visiting":
      return "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)] text-[var(--accent-cyan)]";
    case "traversed":
      return "fill-[var(--success)]/15 stroke-[var(--success)] text-[var(--success)]";
    case "deleting":
    case "merging":
      return "fill-[var(--error)]/15 stroke-[var(--error)] text-[var(--error)]";
    default:
      return isRoot
        ? "fill-[var(--surface-panel)] stroke-[var(--accent-cyan)] text-[var(--text-primary)]"
        : "fill-[var(--surface-panel)] stroke-[var(--border-default)] text-[var(--text-primary)]";
  }
}

function MiniBinarySvg({
  nodes,
  title,
  showBf,
}: {
  nodes: TreeNodeSnapshot[];
  title: string;
  showBf: boolean;
}) {
  const positioned = React.useMemo(() => layoutBinaryNodes(nodes, 320), [nodes]);
  const byId = new Map(positioned.map((n) => [n.id, n]));
  const maxDepth = positioned.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const svgHeight = Math.max(130, 62 + maxDepth * 60);

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-2.5 space-y-1.5">
      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">{title}</div>
      <svg viewBox={`0 0 320 ${svgHeight}`} className="w-full h-auto" aria-label={title}>
        {positioned.map((n) => {
          const left = n.left_id ? byId.get(n.left_id) : null;
          const right = n.right_id ? byId.get(n.right_id) : null;
          const py = 28 + n.depth * 56;
          return (
            <g key={`mini-e-${n.id}`}>
              {left && (
                <line
                  x1={n.x}
                  y1={py}
                  x2={left.x}
                  y2={28 + left.depth * 56}
                  stroke="var(--border-strong)"
                  strokeWidth={1.6}
                />
              )}
              {right && (
                <line
                  x1={n.x}
                  y1={py}
                  x2={right.x}
                  y2={28 + right.depth * 56}
                  stroke="var(--border-strong)"
                  strokeWidth={1.6}
                />
              )}
            </g>
          );
        })}
        {positioned.map((n) => {
          const ny = 28 + n.depth * 56;
          return (
            <g key={`mini-n-${n.id}`}>
              <circle
                cx={n.x}
                cy={ny}
                r={15}
                className="fill-[var(--surface-panel)] stroke-[var(--border-default)]"
                strokeWidth={1.8}
              />
              <text
                x={n.x}
                y={ny + 4}
                textAnchor="middle"
                className="fill-[var(--text-primary)] font-mono text-[10px] font-bold"
              >
                {n.value}
              </text>
              {showBf && typeof n.balance_factor === "number" && (
                <text
                  x={n.x + 17}
                  y={ny - 6}
                  className={cn(
                    "font-mono text-[8px] font-bold",
                    Math.abs(n.balance_factor) > 1
                      ? "fill-[var(--error)]"
                      : "fill-[var(--text-muted)]"
                  )}
                >
                  BF:{n.balance_factor > 0 ? `+${n.balance_factor}` : n.balance_factor}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function AdvancedTreeVisualizer({ frame }: AdvancedTreeVisualizerProps) {
  const showBinary = frame.implMode === "avl" || frame.implMode === "splay";
  const showMulti = frame.implMode === "btree" || frame.implMode === "bplus";
  const showTrie = frame.implMode === "trie";

  const positionedBinary = React.useMemo(
    () => layoutBinaryNodes(frame.treeNodes),
    [frame.treeNodes]
  );
  const binById = React.useMemo(
    () => new Map(positionedBinary.map((n) => [n.id, n])),
    [positionedBinary]
  );
  const binMaxDepth = positionedBinary.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const binHeight = Math.max(220, 96 + binMaxDepth * 76);

  const positionedMulti = React.useMemo(
    () => layoutMultiWayNodes(frame.multiNodes),
    [frame.multiNodes]
  );
  const multiById = React.useMemo(
    () => new Map(positionedMulti.map((n) => [n.id, n])),
    [positionedMulti]
  );
  const multiMaxDepth = positionedMulti.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const multiHeight = Math.max(200, 96 + multiMaxDepth * 86);

  const positionedTrie = React.useMemo(
    () => layoutTrieNodes(frame.trieNodes),
    [frame.trieNodes]
  );
  const trieById = React.useMemo(
    () => new Map(positionedTrie.map((n) => [n.id, n])),
    [positionedTrie]
  );
  const trieMaxDepth = positionedTrie.reduce((acc, n) => Math.max(acc, n.depth), 0);
  const trieHeight = Math.max(210, 92 + trieMaxDepth * 72);

  const headerTitle =
    frame.implMode === "avl"
      ? "AVL Self-Balancing Tree"
      : frame.implMode === "btree"
      ? `B-Tree (Knuth Order ${frame.order})`
      : frame.implMode === "bplus"
      ? `B+ Tree (Knuth Order ${frame.order})`
      : frame.implMode === "splay"
      ? "Splay Self-Adjusting Tree"
      : "Trie (Prefix Tree)";

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">{headerTitle}</span>
          <Badge variant="cyan" className="text-[10px]">
            Native C11 Trace
          </Badge>
          {frame.rotationKind && (
            <Badge variant="warning" className="text-[10px] font-mono gap-1">
              <RotateCw className="h-3 w-3" /> {frame.rotationKind}
            </Badge>
          )}
        </div>
        <Badge variant="outline" className="font-mono text-[10px]">
          {frame.stepLabel}
        </Badge>
      </div>

      {/* AVL / SPLAY BINARY CANVAS */}
      {showBinary && (
        <div className="space-y-3">
          {positionedBinary.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)] p-10 text-center text-xs text-[var(--text-muted)]">
              Empty {frame.implMode.toUpperCase()} Tree (root == NULL). Insert a key below.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2 overflow-x-auto">
              <svg
                viewBox={`0 0 680 ${binHeight}`}
                className="w-full h-auto min-w-[440px]"
                aria-label={`${headerTitle} visualization`}
              >
                {positionedBinary.map((node) => {
                  const left = node.left_id ? binById.get(node.left_id) : null;
                  const right = node.right_id ? binById.get(node.right_id) : null;
                  return (
                    <g key={`edges-${node.id}`}>
                      {left && (
                        <line
                          x1={node.x}
                          y1={node.y}
                          x2={left.x}
                          y2={left.y}
                          stroke="var(--border-strong)"
                          strokeWidth={2}
                        />
                      )}
                      {right && (
                        <line
                          x1={node.x}
                          y1={node.y}
                          x2={right.x}
                          y2={right.y}
                          stroke="var(--border-strong)"
                          strokeWidth={2}
                        />
                      )}
                    </g>
                  );
                })}

                {positionedBinary.map((node) => {
                  const isRoot = node.depth === 0;
                  const role = frame.roleById[node.id];
                  const cls = getBinaryRoleStyle(role, isRoot);
                  const bf = node.balance_factor;
                  const unbalanced = typeof bf === "number" && Math.abs(bf) > 1;
                  return (
                    <g key={node.id}>
                      <circle cx={node.x} cy={node.y} r={22} className={cls} strokeWidth={2.4} />
                      <text
                        x={node.x}
                        y={node.y + 4}
                        textAnchor="middle"
                        className="fill-[var(--text-primary)] font-mono text-xs font-bold"
                      >
                        {node.value}
                      </text>
                      {isRoot && (
                        <text
                          x={node.x}
                          y={node.y - 27}
                          textAnchor="middle"
                          className="fill-[var(--accent-cyan)] font-mono text-[9px] font-bold"
                        >
                          ROOT
                        </text>
                      )}
                      {frame.implMode === "avl" && typeof bf === "number" && (
                        <g transform={`translate(${node.x + 24}, ${node.y - 14})`}>
                          <rect
                            x={0}
                            y={-9}
                            width={36}
                            height={16}
                            rx={4}
                            className={
                              unbalanced
                                ? "fill-[var(--error)]/20 stroke-[var(--error)]"
                                : "fill-[var(--surface-elevated)] stroke-[var(--border-default)]"
                            }
                            strokeWidth={1}
                          />
                          <text
                            x={18}
                            y={2}
                            textAnchor="middle"
                            className={cn(
                              "font-mono text-[9px] font-bold",
                              unbalanced ? "fill-[var(--error)]" : "fill-[var(--text-secondary)]"
                            )}
                          >
                            BF:{bf > 0 ? `+${bf}` : bf}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Before & After Rotation Comparison */}
          {frame.beforeRotationNodes && frame.beforeRotationNodes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <MiniBinarySvg
                nodes={frame.beforeRotationNodes}
                title="Before Rotation"
                showBf={frame.implMode === "avl"}
              />
              <MiniBinarySvg
                nodes={frame.treeNodes}
                title={`After ${frame.rotationKind ?? "Rebalance"}`}
                showBf={frame.implMode === "avl"}
              />
            </div>
          )}
        </div>
      )}

      {/* B-TREE / B+ TREE MULTI-WAY CANVAS */}
      {showMulti && (
        <div className="space-y-3">
          {positionedMulti.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)] p-10 text-center text-xs text-[var(--text-muted)]">
              Empty {frame.implMode === "bplus" ? "B+ Tree" : "B-Tree"}. Insert a key below.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2 overflow-x-auto">
              <svg
                viewBox={`0 0 680 ${multiHeight}`}
                className="w-full h-auto min-w-[460px]"
                aria-label={`${headerTitle} diagram`}
              >
                {positionedMulti.map((node) =>
                  node.child_ids.map((cid, cIdx) => {
                    const child = multiById.get(cid);
                    if (!child) return null;
                    const slotX =
                      node.x - node.w / 2 + ((cIdx + 0.5) / Math.max(1, node.keys.length + 1)) * node.w;
                    return (
                      <line
                        key={`mwe-${node.id}-${cid}`}
                        x1={slotX}
                        y1={node.y + node.h / 2}
                        x2={child.x}
                        y2={child.y - child.h / 2}
                        stroke="var(--border-strong)"
                        strokeWidth={1.8}
                      />
                    );
                  })
                )}

                {frame.implMode === "bplus" &&
                  positionedMulti.map((node) => {
                    if (!node.is_leaf || !node.next_id) return null;
                    const nxt = multiById.get(node.next_id);
                    if (!nxt) return null;
                    return (
                      <line
                        key={`leaf-arrow-${node.id}`}
                        x1={node.x + node.w / 2}
                        y1={node.y}
                        x2={nxt.x - nxt.w / 2 - 4}
                        y2={nxt.y}
                        stroke="var(--accent-cyan)"
                        strokeWidth={2}
                        strokeDasharray="4 2"
                      />
                    );
                  })}

                {positionedMulti.map((node) => {
                  const isHighlighted = frame.highlightIds.includes(node.id);
                  return (
                    <g key={node.id}>
                      <rect
                        x={node.x - node.w / 2}
                        y={node.y - node.h / 2}
                        width={node.w}
                        height={node.h}
                        rx={8}
                        className={cn(
                          isHighlighted
                            ? "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)]"
                            : node.is_leaf
                            ? "fill-[var(--surface-panel)] stroke-[var(--primary)]"
                            : "fill-[var(--surface-panel)] stroke-[var(--border-default)]"
                        )}
                        strokeWidth={isHighlighted ? 2.4 : 1.8}
                      />
                      <text
                        x={node.x}
                        y={node.y + 4}
                        textAnchor="middle"
                        className="fill-[var(--text-primary)] font-mono text-xs font-bold"
                      >
                        {node.keys.join(" | ")}
                      </text>
                      <text
                        x={node.x}
                        y={node.y - node.h / 2 - 5}
                        textAnchor="middle"
                        className="fill-[var(--text-muted)] font-mono text-[9px]"
                      >
                        {node.depth === 0 ? "ROOT" : node.is_leaf ? "LEAF" : "INTERNAL"}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {frame.implMode === "bplus" && frame.leafChain.length > 0 && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2 text-left">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-cyan)]">
                <Layers className="h-3.5 w-3.5" /> Linked B+ Leaf Chain (`leaf-&gt;next`)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {frame.leafChain.map((leaf, idx) => (
                  <React.Fragment key={leaf.id}>
                    <div className="rounded-lg border border-[var(--primary)]/50 bg-[var(--surface-panel)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                      [{leaf.keys.join(", ")}]
                    </div>
                    {idx < frame.leafChain.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                    )}
                  </React.Fragment>
                ))}
                <span className="font-mono text-[10px] text-[var(--text-muted)]">-&gt; NULL</span>
              </div>
              {frame.scanValues.length > 0 && (
                <div className="text-xs font-mono text-[var(--success)]">
                  Range Scan Result: [{frame.scanValues.join(", ")}]
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TRIE CHARACTER CANVAS */}
      {showTrie && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2 overflow-x-auto">
            <svg
              viewBox={`0 0 680 ${trieHeight}`}
              className="w-full h-auto min-w-[440px]"
              aria-label="Trie prefix tree diagram"
            >
              {positionedTrie.map((n) => {
                if (!n.parent_id) return null;
                const parent = trieById.get(n.parent_id);
                if (!parent) return null;
                return (
                  <line
                    key={`te-${n.id}`}
                    x1={parent.x}
                    y1={parent.y}
                    x2={n.x}
                    y2={n.y}
                    stroke="var(--border-strong)"
                    strokeWidth={1.8}
                  />
                );
              })}
              {positionedTrie.map((n) => {
                const isRoot = n.depth === 0;
                const isActive = frame.highlightIds.includes(n.id);
                return (
                  <g key={n.id}>
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={isRoot ? 21 : 18}
                      className={cn(
                        isActive
                          ? "fill-[var(--accent-cyan-subtle)] stroke-[var(--accent-cyan)]"
                          : n.is_end
                          ? "fill-[var(--success)]/15 stroke-[var(--success)]"
                          : "fill-[var(--surface-panel)] stroke-[var(--border-default)]"
                      )}
                      strokeWidth={n.is_end || isActive ? 2.5 : 1.8}
                    />
                    <text
                      x={n.x}
                      y={n.y + 4}
                      textAnchor="middle"
                      className="fill-[var(--text-primary)] font-mono text-[11px] font-bold"
                    >
                      {n.label}
                    </text>
                    {n.is_end && (
                      <text
                        x={n.x}
                        y={n.y + 30}
                        textAnchor="middle"
                        className="fill-[var(--success)] font-mono text-[9px] font-bold"
                      >
                        END
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
              <span className="font-semibold text-[var(--text-secondary)]">Stored Words:</span>
              {frame.words.length === 0 ? (
                <span className="font-mono text-[var(--text-muted)]">empty</span>
              ) : (
                frame.words.map((w) => (
                  <Badge key={w} variant="outline" className="font-mono text-[10px]">
                    {w}
                  </Badge>
                ))
              )}
            </div>
            {(frame.found !== null || frame.prefixMatch !== null) && (
              <div className="font-mono text-[11px] font-semibold">
                {frame.prefixMatch !== null
                  ? `prefix_match=${frame.prefixMatch ? "true" : "false"}`
                  : `exact_found=${frame.found ? "true" : "false"}`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Trace Status Banner */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-1.5 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">{frame.stepLabel}</span>
          <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
            {frame.pointerSummary}
          </span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{frame.explanation}</p>
        {frame.inorderValues.length > 0 && frame.implMode !== "trie" && (
          <div className="font-mono text-[11px] text-[var(--text-muted)] pt-0.5">
            Sorted Keys: [{frame.inorderValues.join(", ")}]
          </div>
        )}
      </div>
    </div>
  );
}
