import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import type { StackAppFrame } from "./stackAppsSimulation";

export interface StackApplicationVisualizerProps {
  frame: StackAppFrame;
}

export function StackApplicationVisualizer({ frame }: StackApplicationVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const isHanoi = frame.appKind === "tower_of_hanoi" && frame.hanoiRods;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header + Honest Simulation Disclosure Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--secondary)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {isHanoi ? "Tower of Hanoi & Recursion Stack" : "Stack Expression / Symbol Visualizer"}
          </span>
        </div>
        <Badge variant="secondary" className="text-[10px]">
          Deterministic Client Simulation (Non-C App)
        </Badge>
      </div>

      {isHanoi && frame.hanoiRods ? (
        /* Tower of Hanoi 3-Rod Visual + Call Stack */
        <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3 items-end min-h-[180px] pt-4">
            {(["A", "B", "C"] as const).map((rodKey) => {
              const disks = frame.hanoiRods![rodKey];
              return (
                <div key={rodKey} className="flex flex-col items-center justify-end h-40">
                  <div className="relative flex flex-col-reverse items-center justify-start gap-1 w-full h-32 px-2">
                    {/* Vertical peg pole */}
                    <div className="absolute bottom-0 w-1.5 h-32 rounded-t bg-[var(--border-strong)] z-0" />
                    {disks.map((diskSize) => {
                      const widthPct = 34 + diskSize * 15;
                      return (
                        <motion.div
                          key={diskSize}
                          layout={!prefersReducedMotion}
                          style={{ width: `${Math.min(96, widthPct)}%` }}
                          className="relative z-10 h-6 rounded-md border border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)] text-[var(--text-primary)] font-mono text-[11px] font-bold flex items-center justify-center shadow-xs"
                        >
                          D{diskSize}
                        </motion.div>
                      );
                    })}
                  </div>
                  <div className="w-full h-2 rounded bg-[var(--border-strong)]" />
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)] mt-1">
                    Rod {rodKey}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[var(--text-muted)] uppercase">Active Call Stack</span>
              <span className="text-[var(--accent-cyan)] font-semibold">
                Moves: {frame.hanoiMoveCount ?? 0}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {(frame.hanoiCallStack ?? []).length === 0 ? (
                <span className="text-[var(--text-muted)]">Call stack empty (all returned)</span>
              ) : (
                frame.hanoiCallStack!.map((callStr, i) => (
                  <span
                    key={`${callStr}-${i}`}
                    className="rounded border border-[var(--secondary)]/40 bg-[var(--secondary-subtle)]/25 px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                  >
                    {callStr}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Expression / Parenthesis Visualizer */
        <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 space-y-4">
          {/* Input Token Row */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-[var(--text-muted)]">
              Input Expression: <strong className="text-[var(--text-primary)]">{frame.inputDisplay}</strong>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {frame.tokens.map((tok, idx) => {
                const isActive = idx === frame.activeTokenIndex;
                return (
                  <span
                    key={`${tok}-${idx}`}
                    className={cn(
                      "rounded-md border px-2 py-1 font-bold transition-colors",
                      isActive
                        ? "border-[var(--warning)] bg-[var(--warning-subtle)]/35 text-[var(--warning)] ring-2 ring-[var(--warning)]/25"
                        : "border-[var(--border-default)] bg-[var(--surface-panel)] text-[var(--text-primary)]",
                    )}
                  >
                    {tok}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Metrics & Stack Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 space-y-1">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Scanned / Rule</div>
              <div className="text-sm font-bold text-[var(--warning)]">
                {frame.currentSymbol ?? "—"}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {frame.precedenceLabel ?? "Ready"}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 space-y-1.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Stack Contents (Top First)</div>
              <div className="flex flex-col gap-1 min-h-[48px]">
                {frame.stackItems.length === 0 ? (
                  <span className="text-[var(--text-muted)]">empty []</span>
                ) : (
                  [...frame.stackItems].reverse().map((s, idx) => (
                    <span
                      key={`${s}-${idx}`}
                      className={cn(
                        "rounded border px-2 py-0.5 text-center font-bold",
                        idx === 0
                          ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/25 text-[var(--accent-cyan)]"
                          : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-primary)]",
                      )}
                    >
                      {s} {idx === 0 ? "(TOP)" : ""}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 space-y-1">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Output / State</div>
              <div className="text-sm font-bold text-[var(--success)] break-all">
                {frame.outputString || "—"}
              </div>
              {frame.finalResult && (
                <div className="text-[11px] text-[var(--accent-cyan)] pt-1">
                  Final Result: <strong>{frame.finalResult}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Status Explanation */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "rounded-xl border px-4 py-3 text-xs space-y-1.5",
          frame.isError
            ? "border-[var(--error)]/50 bg-[var(--error-subtle)]/20"
            : "border-[var(--border-default)] bg-[var(--surface-subtle)]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[var(--text-primary)]">{frame.stepLabel}</span>
          <span className="font-mono text-[11px] text-[var(--secondary)]">{frame.pointerSummary}</span>
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">{frame.explanation}</p>
      </div>
    </div>
  );
}
