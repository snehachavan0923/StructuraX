import { ArrowRight, LayoutDashboard, LogIn, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";

export default function HomePage() {
  const { isAuthenticated, isLoading, loginWithGoogle } = useAuthSession();

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-8">
      <Card className="w-full max-w-2xl border-[var(--border-default)] bg-[var(--surface-panel)] shadow-lg">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex items-center justify-between">
            <Badge variant="cyan" className="text-[11px]">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> StructuraX Platform
            </Badge>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              Animation-First DSA Learning
            </span>
          </div>

          <CardTitle className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Learn Data Structures &amp; Algorithms Visually
          </CardTitle>

          <CardDescription className="text-sm leading-relaxed text-[var(--text-secondary)]">
            StructuraX combines step-by-step memory animations, interactive manipulation,
            deterministic native C execution traces, and structured mastery tracking.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-2">
          {isLoading ? (
            <div className="h-10 w-48 animate-pulse rounded-lg bg-[var(--surface-elevated)]" />
          ) : isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/dashboard">
                <Button variant="primary" size="lg">
                  <LayoutDashboard className="h-4 w-4" />
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <span className="text-xs text-[var(--text-secondary)]">
                Signed in with Google. Your learning workspace is ready.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => void loginWithGoogle("/dashboard")}
              >
                <LogIn className="h-4 w-4" />
                Login with Google
              </Button>
              <span className="text-xs text-[var(--text-muted)]">
                Sign in with your Google account to open your student dashboard.
              </span>
            </div>
          )}

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs text-[var(--text-secondary)]">
            Covers Memory Allocation, Linked Lists, Stacks, Queues, Trees, Heaps, Advanced Trees,
            Graphs, and Hashing across guided visual stages.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
