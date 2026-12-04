import * as React from "react";
import { AlertCircle, LayoutDashboard, LogIn, LogOut } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";

export interface PublicLayoutProps {
  children?: React.ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const {
    isAuthenticated,
    isLoading,
    authErrorNotice,
    clearAuthError,
    loginWithGoogle,
    logout,
  } = useAuthSession();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--surface-sidebar)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/15 text-xs font-bold text-[var(--primary)]">
              SX
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              StructuraX
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle variant="buttons" />

            {isLoading ? (
              <span className="h-8 w-28 animate-pulse rounded-md border border-[var(--border-default)] bg-[var(--surface-panel)]" />
            ) : isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Logout"
                  onClick={() => void logout()}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                aria-label="Login with Google"
                onClick={() => void loginWithGoogle("/dashboard")}
              >
                <LogIn className="h-3.5 w-3.5" />
                Login with Google
              </Button>
            )}
          </div>
        </div>
      </header>

      {authErrorNotice && (
        <div
          role="alert"
          className="border-b border-[var(--error)]/30 bg-[var(--error)]/10 px-4 py-2 text-xs text-[var(--error)]"
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{authErrorNotice}</span>
            </div>
            <button type="button" onClick={clearAuthError} className="underline hover:opacity-80">
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-6 md:py-16">
        {children || <Outlet />}
      </main>
    </div>
  );
}
