import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors select-none",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]",
        primary:
          "bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary)]/20",
        secondary:
          "bg-[var(--secondary-subtle)] text-[var(--secondary)] border border-[var(--secondary)]/20",
        cyan:
          "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)] border border-[var(--accent-cyan)]/25",
        success:
          "bg-[var(--success-subtle)] text-[var(--success)] border border-[var(--success)]/20",
        warning:
          "bg-[var(--warning-subtle)] text-[var(--warning)] border border-[var(--warning)]/20",
        error:
          "bg-[var(--error-subtle)] text-[var(--error)] border border-[var(--error)]/20",
        outline:
          "text-[var(--text-primary)] border border-[var(--border-default)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
