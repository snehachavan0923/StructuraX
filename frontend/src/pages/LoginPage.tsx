import { AlertCircle, ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";

interface LocationState {
  returnTo?: string;
}

export default function LoginPage() {
  const { isAuthenticated, isLoading, authErrorNotice, clearAuthError, loginWithGoogle } =
    useAuthSession();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const returnTo =
    state?.returnTo && state.returnTo.startsWith("/") && !state.returnTo.startsWith("//")
      ? state.returnTo
      : "/dashboard";

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center py-8">
      <Card className="w-full border-[var(--border-default)] bg-[var(--surface-panel)] shadow-lg">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex items-center justify-between">
            <Badge variant="cyan" className="text-[11px]">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Auth0 Universal Login
            </Badge>
            <Lock className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <CardTitle className="text-xl text-[var(--text-primary)]">
            Sign in to StructuraX
          </CardTitle>
          <CardDescription className="text-sm text-[var(--text-secondary)]">
            Continue with your Google account to sync your DSA mastery progress, saved topics, and
            native C execution history across sessions.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {authErrorNotice && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-lg border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs text-[var(--error)]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{authErrorNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                className="underline hover:opacity-80"
              >
                Dismiss
              </button>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full justify-between"
            onClick={() => void loginWithGoogle(returnTo)}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-900">
                G
              </span>
              Continue with Google
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="text-center text-xs text-[var(--text-muted)]">
            Google single sign-on via Auth0 PKCE. No password is stored in StructuraX.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
