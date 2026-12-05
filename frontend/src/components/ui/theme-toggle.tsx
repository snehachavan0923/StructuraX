import { Laptop, Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/use-theme";
import type { ThemeMode } from "../../types/theme";
import { cn } from "../../lib/utils";

export interface ThemeToggleProps {
  className?: string;
  variant?: "buttons" | "select";
  tone?: "default" | "nav";
}

export function ThemeToggle({ className, variant = "buttons", tone = "default" }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();

  if (variant === "select") {
    return (
      <div className={cn("relative inline-flex items-center", className)}>
        <label htmlFor="theme-select" className="sr-only">
          Color theme
        </label>
        <select
          id="theme-select"
          aria-label="Color theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value as ThemeMode)}
          className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <option value="system">System</option>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </div>
    );
  }

  const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Laptop },
  ];

  const isNav = tone === "nav";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center rounded-lg border p-0.5",
        isNav
          ? "border-[var(--nav-chip-border)] bg-[var(--nav-chip-bg)]"
          : "border-[var(--border-default)] bg-[var(--surface-subtle)]",
        className,
      )}
    >
      {options.map(({ value, label, icon: Icon }) => {
        const isActive = theme === value;
        return (
          <button
            key={value}
            data-ui="theme-option"
            type="button"
            onClick={() => setTheme(value)}
            aria-pressed={isActive}
            aria-label={label}
            title={`${label} theme`}
            className={cn(
              "inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
              isActive
                ? isNav
                  ? "bg-[var(--nav-active)] text-[var(--nav-fg)] font-semibold shadow-sm ring-1 ring-[var(--nav-active-border)]"
                  : "bg-[var(--surface-elevated)] text-[var(--primary)] shadow-sm font-semibold"
                : isNav
                  ? "text-[var(--nav-fg-secondary)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
            )}
          >
            <Icon className="h-3.5 w-3.5 mr-1" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
