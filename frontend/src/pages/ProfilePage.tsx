import * as React from "react";
import { CheckCircle2, Clock, LogOut, ShieldCheck, Terminal, User } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { fetchMyExecutions, type ExecutionLogItem } from "../lib/api";
import { useProgressStore } from "../stores/progress-store";

export default function ProfilePage() {
  const { user, studentProfile, logout } = useAuthSession();
  const { completedStages, savedTopics } = useProgressStore();
  const [executions, setExecutions] = React.useState<ExecutionLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetchMyExecutions()
      .then((rows) => {
        if (active) setExecutions(rows);
      })
      .catch(() => {
        if (active) setExecutions([]);
      })
      .finally(() => {
        if (active) setLoadingLogs(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayName = studentProfile?.name || user?.name || "Student Account";
  const displayEmail = studentProfile?.email || user?.email || "Verified Google Session";
  const pictureUrl = studentProfile?.picture || user?.picture;
  const isVerified = studentProfile?.email_verified ?? user?.email_verified ?? false;

  const totalCompletedStages = Object.values(completedStages).reduce(
    (acc, list) => acc + list.length,
    0,
  );

  return (
    <div className="sx-page space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[var(--primary)]/20 bg-[var(--primary-subtle)] px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
            <ShieldCheck className="h-3 w-3" />
            Authenticated Student Account
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Student Profile
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              PostgreSQL-backed learning state synchronized to your verified Google identity.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => void logout()}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-4">
              {pictureUrl ? (
                <img
                  src={pictureUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full border-2 border-[var(--primary)]/25 object-cover shadow-[var(--shadow-subtle)] ring-4 ring-[var(--primary-subtle)]"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--primary)]/25 bg-[var(--primary-subtle)] text-[var(--primary)] ring-4 ring-[var(--primary-subtle)]">
                  <User className="h-7 w-7" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="truncate font-display text-xl">{displayName}</CardTitle>
                  {isVerified && (
                    <Badge variant="cyan" className="text-[10px]">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> Google Verified
                    </Badge>
                  )}
                </div>
                <CardDescription className="truncate text-xs">{displayEmail}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Identity Subject
              </div>
              <div className="mt-1 truncate font-mono text-[var(--text-primary)]">
                {studentProfile?.auth0_sub || user?.sub || "—"}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Last Sign-In
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[var(--text-primary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {studentProfile?.last_login_at
                  ? new Date(studentProfile.last_login_at).toLocaleString()
                  : "Active Session"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-display text-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
              Synced Progress Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <span className="text-[var(--text-secondary)]">Stages Mastered</span>
              <span className="font-mono text-sm font-bold text-[var(--primary)]">
                {totalCompletedStages}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <span className="text-[var(--text-secondary)]">Topics in Progress</span>
              <span className="font-mono text-sm font-bold text-[var(--accent-cyan)]">
                {Object.keys(completedStages).length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <span className="text-[var(--text-secondary)]">Saved Topics</span>
              <span className="font-mono text-sm font-bold text-[var(--secondary)]">
                {savedTopics.length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-base">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-subtle)] text-[var(--primary)]">
              <Terminal className="h-4 w-4" />
            </span>
            Recent Native C Engine Executions
          </CardTitle>
          <CardDescription>
            Authenticated DSA execution runs persisted exclusively to your student profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingLogs ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="sx-skeleton h-10 rounded-lg" />
              ))}
            </div>
          ) : executions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/60 px-4 py-8 text-center">
              <p className="text-xs text-[var(--text-muted)]">
                No authenticated execution runs recorded yet. Open any topic studio to run the
                native C11 engine while signed in.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {executions.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs transition-colors hover:border-[var(--border-default)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[var(--primary)]">
                      {item.topic_id}
                    </span>
                    <span className="text-[var(--text-primary)]">{item.operation}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[var(--text-muted)]">
                    <span>{item.event_count} trace events</span>
                    <span>{new Date(item.created_at).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
