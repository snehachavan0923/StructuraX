import { ArrowRight, Cpu, Hash, RefreshCw, ShieldAlert } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { HashingAnimationFrame } from "./hashingTracePlayer";

export interface HashingVisualizerProps {
  frame: HashingAnimationFrame;
}

const MODE_LABELS: Record<string, string> = {
  chaining: "Open Hashing (Separate Chaining)",
  linear_probing: "Closed Hashing (Linear Probing)",
  quadratic_probing: "Closed Hashing (Quadratic Probing)",
  double_hashing: "Closed Hashing (Double Hashing)",
};

export function HashingVisualizer({ frame }: HashingVisualizerProps) {
  const isChaining = frame.implMode === "chaining";
  const showPipeline = frame.pipeline.key !== null && frame.operation !== "REHASH";

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Live Load Factor */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Hash className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {MODE_LABELS[frame.implMode] ?? "Hash Table"}
          </span>
          <Badge variant="cyan" className="text-[10px]">
            Native C11 Trace
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
          <Badge variant="outline" data-testid="hash-load-factor">
            Entries: {frame.size}/{frame.capacity} (α = {frame.loadFactor.toFixed(2)})
          </Badge>
          {!isChaining && (
            <Badge variant={frame.tombstones > 0 ? "warning" : "secondary"}>
              Tombstones: {frame.tombstones}
            </Badge>
          )}
        </div>
      </div>

      {/* Sequential Hash Function Pipeline */}
      {showPipeline && (
        <div
          data-testid="hash-pipeline"
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 space-y-2 text-left"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--accent-cyan)]">
            <span className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5" /> Hash Mapping Pipeline
            </span>
            {frame.wrapped && (
              <Badge variant="warning" className="font-mono text-[10px]">
                Wraparound % {frame.capacity}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2.5 py-1">
              Key: <strong>{frame.pipeline.key}</strong>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <div className="rounded-lg border border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-subtle)] px-2.5 py-1 text-[var(--accent-cyan)]">
              {frame.pipeline.formula}
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <div className="rounded-lg border border-[var(--primary)]/50 bg-[var(--primary-subtle)] px-2.5 py-1 text-[var(--text-primary)] font-bold">
              h1 = {frame.pipeline.hash1 ?? "?"}
              {frame.implMode === "double_hashing" && frame.pipeline.hash2
                ? ` | h2 = ${frame.pipeline.hash2}`
                : ""}
            </div>
            {frame.pipeline.finalIndex !== null && (
              <>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--success)]" />
                <div className="rounded-lg border border-[var(--success)]/60 bg-[var(--success)]/15 px-2.5 py-1 text-[var(--success)] font-bold">
                  Target Bucket [{frame.pipeline.finalIndex}]
                </div>
              </>
            )}
          </div>

          {frame.probeSequence.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono pt-1">
              <span className="text-[var(--text-muted)]">Probe Path:</span>
              {frame.probeSequence.map((slot, sIdx) => (
                <span
                  key={`ps-${slot}-${sIdx}`}
                  className={cn(
                    "rounded px-1.5 py-0.5 border",
                    slot === frame.collisionIndex
                      ? "border-[var(--error)]/60 bg-[var(--error)]/10 text-[var(--error)]"
                      : slot === frame.activeBucketIndex
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] font-bold"
                      : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-secondary)]"
                  )}
                >
                  [{slot}]
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rehash Migration Banner */}
      {frame.operation === "REHASH" && (
        <div
          data-testid="hash-rehash-banner"
          className="rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-subtle)]/30 p-3 space-y-2 text-left"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)]">
            <RefreshCw className="h-3.5 w-3.5" /> Rehash Relocation Map (New Capacity = {frame.capacity})
          </div>
          {frame.rehashMoves.length === 0 ? (
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              Allocating larger prime table &amp; clearing tombstones...
            </span>
          ) : (
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              {frame.rehashMoves.map((mv, mIdx) => (
                <Badge key={`rm-${mv.key}-${mIdx}`} variant="outline">
                  key {mv.key}: [{mv.oldIndex}] -&gt; [{mv.newIndex}]
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Separate Chaining Linked-Bucket Diagram vs Open Addressing Slot Grid */}
      {isChaining ? (
        <div className="space-y-2 text-left" data-testid="hash-chaining-buckets">
          {frame.buckets.map((bucket) => {
            const isActiveBucket = frame.activeBucketIndex === bucket.index;
            const isCollision = frame.collisionIndex === bucket.index;
            return (
              <div
                key={`b-${bucket.index}`}
                data-testid={`hash-bucket-${bucket.index}`}
                className={cn(
                  "flex flex-wrap items-center gap-2 rounded-xl border p-2.5 transition-colors",
                  isCollision
                    ? "border-[var(--error)] bg-[var(--error)]/10"
                    : isActiveBucket
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25"
                    : "border-[var(--border-default)] bg-[var(--surface-subtle)]"
                )}
              >
                <div className="w-16 shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-2 py-1 font-mono text-xs font-bold text-center text-[var(--accent-cyan)]">
                  [{bucket.index}]
                </div>

                {bucket.chain.length === 0 ? (
                  <span className="font-mono text-xs text-[var(--text-muted)]">-&gt; NULL (empty)</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {bucket.chain.map((node, nIdx) => {
                      const isActiveNode =
                        isActiveBucket && frame.activeChainPos === nIdx;
                      return (
                        <div key={`cn-${bucket.index}-${node.key}`} className="flex items-center gap-1.5">
                          <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                          <div
                            className={cn(
                              "rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold",
                              isActiveNode
                                ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--text-primary)]"
                                : "border-[var(--primary)]/50 bg-[var(--surface-panel)] text-[var(--text-primary)]"
                            )}
                          >
                            {node.key}
                            <span className="text-[var(--text-muted)]"> | {node.value}</span>
                          </div>
                        </div>
                      );
                    })}
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">-&gt; NULL</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          data-testid="hash-open-slots"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-left"
        >
          {frame.buckets.map((slot) => {
            const isActive = frame.activeBucketIndex === slot.index;
            const isCollision = frame.collisionIndex === slot.index;
            const isH1 = frame.pipeline.hash1 === slot.index;
            const isTomb = slot.state === "tombstone";
            const isOcc = slot.state === "occupied";

            return (
              <div
                key={`slot-${slot.index}`}
                data-testid={`hash-slot-${slot.index}`}
                className={cn(
                  "rounded-xl border p-3 space-y-1 transition-all",
                  isCollision
                    ? "border-[var(--error)] bg-[var(--error)]/15"
                    : isActive
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/35 shadow-xs"
                    : isTomb
                    ? "border-[var(--warning)]/60 bg-[var(--warning)]/10"
                    : isOcc
                    ? "border-[var(--primary)]/50 bg-[var(--surface-subtle)]"
                    : "border-[var(--border-default)] bg-[var(--surface-subtle)] opacity-85"
                )}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-bold text-[var(--accent-cyan)]">Slot {slot.index}</span>
                  {isH1 && (
                    <Badge variant="cyan" className="text-[9px] px-1.5 py-0">
                      H1
                    </Badge>
                  )}
                </div>

                {isOcc ? (
                  <div className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    k={slot.key}{" "}
                    <span className="font-normal text-[var(--text-muted)]">v={slot.value}</span>
                  </div>
                ) : isTomb ? (
                  <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--warning)]">
                    <ShieldAlert className="h-3 w-3 shrink-0" /> TOMBSTONE
                  </div>
                ) : (
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">EMPTY</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Trace Status Banner */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3.5 space-y-1 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">{frame.stepLabel}</span>
          <span className="font-mono text-[11px] text-[var(--accent-cyan)]">
            {frame.pointerSummary}
          </span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{frame.explanation}</p>
      </div>
    </div>
  );
}
