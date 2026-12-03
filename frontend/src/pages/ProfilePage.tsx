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
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Authenticated Student Account
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Student Profile
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
            PostgreSQL-backed learning state synchronized to your verified Google identity.
          </p>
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
                  className="h-14 w-14 rounded-full border border-[var(--border-default)] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--primary-subtle)] text-[var(--primary)]">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="truncate text-lg">{displayName}</CardTitle>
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
            <div className="rounded-lg bg-[var(--surface-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Identity Subject</div>
              <div className="mt-1 truncate font-mono text-[var(--text-primary)]">
                {studentProfile?.auth0_sub || user?.sub || "—"}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--surface-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Last Sign-In</div>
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
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
              Synced Progress Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-[var(--surface-subtle)] px-3 py-2">
              <span className="text-[var(--text-secondary)]">Stages Mastered</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {totalCompletedStages}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[var(--surface-subtle)] px-3 py-2">
              <span className="text-[var(--text-secondary)]">Topics in Progress</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {Object.keys(completedStages).length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[var(--surface-subtle)] px-3 py-2">
              <span className="text-[var(--text-secondary)]">Saved Topics</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {savedTopics.length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Terminal className="h-4 w-4 text-[var(--primary)]" />
            Recent Native C Engine Executions
          </CardTitle>
          <CardDescription>
            Authenticated DSA execution runs persisted exclusively to your student profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingLogs ? (
            <p className="text-xs text-[var(--text-muted)]">Loading execution history...</p>
          ) : executions.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No authenticated execution runs recorded yet. Open any topic studio to run the native
              C11 engine while signed in.
            </p>
          ) : (
            <div className="space-y-2">
              {executions.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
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
