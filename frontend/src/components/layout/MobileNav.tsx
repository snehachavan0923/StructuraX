import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { AppSidebar } from "./AppSidebar";
import { useReducedMotion } from "../../hooks/use-reduced-motion";
import { StructuraXLogo } from "../brand/StructuraXLogo";

export interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNav({ open, onClose }: MobileNavProps) {
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Lock body scroll
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.18 }}
            className="fixed inset-0 bg-[var(--nav-backdrop)] backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer content */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={
              prefersReduced
                ? { duration: 0.01 }
                : { type: "spring", stiffness: 360, damping: 34 }
            }
            className="relative z-50 flex h-full w-72 flex-col border-r border-[var(--nav-border)] bg-[var(--nav-bg)] text-[var(--nav-fg)] shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-[var(--nav-border)] px-4">
              <div className="flex items-center gap-2.5">
                <StructuraXLogo size="md" showWordmark={false} />
                <span className="font-display text-sm font-semibold text-[var(--nav-fg)]">
                  StructuraX Navigation
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation"
                className="rounded-md p-1.5 text-[var(--nav-fg-muted)] transition-colors hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              <AppSidebar onItemClick={onClose} className="w-full border-r-0" />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
