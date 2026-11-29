import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";
import { MobileNav } from "./MobileNav";
import { cn } from "../../lib/utils";

export interface AppShellProps {
  children?: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const location = useLocation();

  // If on a studio/learning route, we provide a full-bleed container
  const isStudioRoute = location.pathname.startsWith("/learn/");

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--background)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <AppSidebar />
      </div>

      {/* Mobile Drawer */}
      <MobileNav
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <AppHeader onToggleMobileNav={() => setMobileNavOpen(true)} />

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
