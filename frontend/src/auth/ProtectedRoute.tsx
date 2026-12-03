import * as React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthSession } from "./Auth0ProviderWithNavigate";

export interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuthSession();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Verifying authentication session"
        className="flex h-full min-h-[50vh] w-full flex-col items-center justify-center gap-3 p-12 text-[var(--text-secondary)]"
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
        <p className="text-xs font-mono tracking-wide">Verifying Google session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ returnTo }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
