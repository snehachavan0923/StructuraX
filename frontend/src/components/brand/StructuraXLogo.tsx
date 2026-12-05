import * as React from "react";
import { cn } from "../../lib/utils";

export interface StructuraXLogoProps {
  className?: string;
  wordmarkClassName?: string;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  tone?: "default" | "nav";
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7", text: "text-sm", subtitle: "text-[10px]" },
  md: { box: "h-8 w-8", text: "text-base", subtitle: "text-[10px]" },
  lg: { box: "h-10 w-10", text: "text-lg", subtitle: "text-[11px]" },
};

export function StructuraXLogo({
  className,
  wordmarkClassName,
  size = "md",
  showWordmark = true,
  tone = "default",
}: StructuraXLogoProps) {
  const gradBgId = React.useId();
  const gradEdgeId = React.useId();
  const dims = SIZE_MAP[size];

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={cn(dims.box, "shrink-0 drop-shadow-sm")}
      >
        <defs>
          <linearGradient id={gradBgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--nav-brand-from, #3867D6)" />
            <stop offset="58%" stopColor="var(--primary, #568BFF)" />
            <stop offset="100%" stopColor="var(--secondary, #8B7CFA)" />
          </linearGradient>
          <linearGradient id={gradEdgeId} x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#43C8E8" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gradBgId})`} />
        <rect
          x="4.75"
          y="4.75"
          width="54.5"
          height="54.5"
          rx="15.25"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M21 21L43 21L21 43L43 43"
          stroke={`url(#${gradEdgeId})`}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M21 21L32 32L43 43" stroke="#43C8E8" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="21" cy="21" r="5" fill="#FFFFFF" />
        <circle cx="43" cy="21" r="4.5" fill="#E6F0FF" />
        <circle cx="32" cy="32" r="4.75" fill="#43C8E8" stroke="#080D16" strokeWidth="1.5" />
        <circle cx="21" cy="43" r="4.5" fill="#E6F0FF" />
        <circle cx="43" cy="43" r="5" fill="#FFFFFF" />
      </svg>

      {showWordmark && (
        <span className={cn("flex flex-col leading-none", wordmarkClassName)}>
          <span
            className={cn(
              "font-display font-bold tracking-tight",
              dims.text,
              tone === "nav" ? "text-[var(--nav-fg)]" : "text-[var(--text-primary)]",
            )}
          >
            Structura<span className="text-[var(--primary)]">X</span>
          </span>
        </span>
      )}
    </span>
  );
}
