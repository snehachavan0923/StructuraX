import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";
import { MobileNav } from "./MobileNav";
import { StudyTimerController } from "../timer/StudyTimerController";
import { cn } from "../../lib/utils";
import { useFocusStore } from "../../stores/focus-store";

export interface DashboardLayoutProps {
  children?: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const location = useLocation();
  const { authErrorNotice, clearAuthError, loginWithGoogle } = useAuthSession();

  // If on a studio/learning route, provide a full-bleed container
  const isStudioRoute = location.pathname.startsWith("/learn/");

  // Focus mode: auto-collapse the sidebar + slim the header while a studio
  // is open; leaving studios restores the full layout. Manual overrides via
  // the header toggle persist until the route type changes.
  const focusMode = useFocusStore((s) => s.focusMode);
  const setFocusMode = useFocusStore((s) => s.setFocusMode);
  const toggleFocusMode = useFocusStore((s) => s.toggleFocusMode);

  React.useEffect(() => {
    setFocusMode(isStudioRoute);
  }, [isStudioRoute, setFocusMode]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      <StudyTimerController />
      {/* Desktop Sidebar (slides to width 0 in focus mode) */}
      <div
        data-ui="app-sidebar"
        className={cn(
          "hidden overflow-hidden transition-[width] duration-300 ease-in-out md:flex md:flex-shrink-0",
          focusMode ? "w-0" : "w-64",
        )}
        aria-hidden={focusMode || undefined}
        inert={focusMode || undefined}
      >
        <AppSidebar />
      </div>

      {/* Mobile Drawer */}
      <MobileNav
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <AppHeader
          onToggleMobileNav={() => setMobileNavOpen(true)}
          focusMode={focusMode}
          onToggleFocus={toggleFocusMode}
        />

        {authErrorNotice && location.pathname !== "/login" && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-[var(--error)]/30 bg-[var(--error)]/10 px-4 py-2 text-xs text-[var(--error)]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{authErrorNotice}</span>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => void loginWithGoogle(`${location.pathname}${location.search}`)}
                className="font-semibold underline hover:opacity-80"
              >
                Sign in again
              </button>
              <button type="button" onClick={clearAuthError} className="opacity-80 hover:opacity-100">
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main
          className={cn(
            "flex-1 overflow-y-auto",
            isStudioRoute ? "p-0 overflow-hidden flex flex-col" : "p-4 md:p-8 max-w-7xl w-full mx-auto",
          )}
        >
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
