import * as React from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const feedbackVariants = cva(
  "relative w-full rounded-lg border p-4 text-sm flex items-start gap-3 transition-colors",
  {
    variants: {
      variant: {
        info: "border-[var(--primary)]/20 bg-[var(--primary-subtle)] text-[var(--text-primary)]",
        success: "border-[var(--success)]/20 bg-[var(--success-subtle)] text-[var(--text-primary)]",
        warning: "border-[var(--warning)]/20 bg-[var(--warning-subtle)] text-[var(--text-primary)]",
        error: "border-[var(--error)]/20 bg-[var(--error-subtle)] text-[var(--text-primary)]",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

const iconMap = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

const iconColorMap = {
  info: "text-[var(--primary)]",
  success: "text-[var(--success)]",
  warning: "text-[var(--warning)]",
  error: "text-[var(--error)]",
};

export interface FeedbackProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof feedbackVariants> {
  title?: string;
  onClose?: () => void;
}

export function Feedback({
  className,
  variant = "info",
  title,
  children,
  onClose,
  ...props
}: FeedbackProps) {
  const Icon = iconMap[variant || "info"];
  const iconColor = iconColorMap[variant || "info"];

  return (
    <div
      role="alert"
      className={cn(feedbackVariants({ variant }), className)}
      {...props}
    >
      <Icon className={cn("h-5 w-5 flex-shrink-0 mt-0.5", iconColor)} />
      <div className="flex-1 space-y-1">
        {title && <h5 className="font-semibold leading-none tracking-tight">{title}</h5>}
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {children}
        </div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded transition-colors"
          aria-label="Dismiss feedback"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
