import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Outlet } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { LandingNavbar } from "../home/LandingNavbar";
import "../home/landing.css";

export interface PublicLayoutProps {
  children?: React.ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { authErrorNotice, clearAuthError } = useAuthSession();

  return (
    <div className="sx-landing-root flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--primary)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--primary-contrast)]"
      >
        Skip to main content
      </a>

      <LandingNavbar />

      {authErrorNotice && (
        <div
          role="alert"
          className="border-b border-[var(--error)]/30 bg-[var(--error)]/10 px-4 py-2 text-xs text-[var(--error)]"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
              <span>{authErrorNotice}</span>
            </div>
            <button type="button" onClick={clearAuthError} className="underline hover:opacity-80">
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        {children || <Outlet />}
      </main>
    </div>
  );
}
