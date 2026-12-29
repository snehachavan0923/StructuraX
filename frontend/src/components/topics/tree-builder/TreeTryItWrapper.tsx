import * as React from "react";
import { Blocks, Cpu } from "lucide-react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { TreeBuilderStage } from "./TreeBuilderStage";
import type { TreeImplKind } from "./treeBuilderCore";

interface TreeTryItWrapperProps {
  defaultImpl?: TreeImplKind;
  allowedImpls?: TreeImplKind[];
  onOperationExecuted: (opName: string) => void;
  children: React.ReactNode;
}

type Mode = "sandbox" | "builder";

/**
 * Adds the C Engine Sandbox / Build It Yourself mode switch inside Stage 03
 * (Try It Yourself) matching the Linked List, Stack, and Queue builders.
 */
export function TreeTryItWrapper({
  defaultImpl = "bst",
  allowedImpls,
  onOperationExecuted,
  children,
}: TreeTryItWrapperProps) {
  const [mode, setMode] = React.useState<Mode>("sandbox");

  const tabs: { id: Mode; label: string; icon: React.ElementType }[] = [
    { id: "sandbox", label: "C Engine Sandbox", icon: Cpu },
    { id: "builder", label: "Build It Yourself", icon: Blocks },
  ];

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <div
        className={cn(
          "flex w-full items-center justify-between gap-2",
          mode === "builder" ? "max-w-5xl" : "max-w-7xl",
        )}
      >
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-1"
          role="tablist"
          aria-label="Try It Yourself mode"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-[var(--surface-subtle)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
                {tab.id === "builder" && (
                  <Badge variant="cyan" className="px-1.5 py-0 text-[9px]">
                    New
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "sandbox" ? (
        <div className="flex w-full justify-center">{children}</div>
      ) : (
        <div className="flex w-full max-w-5xl justify-center">
          <TreeBuilderStage
            defaultImpl={defaultImpl}
            allowedImpls={allowedImpls}
            onOperationExecuted={onOperationExecuted}
          />
        </div>
      )}
    </div>
  );
}
