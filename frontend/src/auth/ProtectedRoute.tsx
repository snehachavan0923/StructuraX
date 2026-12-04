import * as React from "react";
import { LogIn } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuthSession } from "./Auth0ProviderWithNavigate";
import { normalizeSafeReturnTo } from "./auth-config";
import { Button } from "../components/ui/button";

export interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isConfigured, isAuthenticated, isLoading, loginWithGoogle } = useAuthSession();
  const location = useLocation();
  const returnTo = normalizeSafeReturnTo(
    `${location.pathname}${location.search}${location.hash}`,
  );
  const redirectedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (isLoading || isAuthenticated || !isConfigured) {
      return;
    }
    if (redirectedRef.current === returnTo) {
      return;
    }
    redirectedRef.current = returnTo;
    void loginWithGoogle(returnTo);
  }, [isAuthenticated, isConfigured, isLoading, loginWithGoogle, returnTo]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Verifying authentication session"
        className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--background)] p-12 text-[var(--text-secondary)]"
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
        <p className="text-xs font-mono tracking-wide">Verifying Google session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[var(--background)] p-6 text-[var(--text-primary)]">
        <div
          role="status"
          aria-label="Authentication required"
          className="w-full max-w-md space-y-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 text-center shadow-lg"
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/15 font-bold text-sm text-[var(--primary)]">
            SX
          </div>
          <h1 className="text-lg font-semibold">Redirecting to Google Sign-In</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Sign in with your Google account to access your StructuraX workspace and synced DSA
            progress.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => void loginWithGoogle(returnTo)}
            >
              <LogIn className="h-4 w-4" />
              Login with Google
            </Button>
            <Link
              to="/"
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4"
            >
              Return to Public Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
