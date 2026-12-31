import * as React from "react";
import {
  Activity,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Flame,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { useStudyTimerStore } from "../../stores/study-timer-store";
import {
  deleteStudyHourRecord,
  fetchStudyHoursBenchmark,
  fetchStudyHoursDashboard,
  queryStudyHoursRange,
  updateStudyHourRecord,
  upsertStudyHourRecord,
  type StudyBenchmarkResponse,
  type StudyHourRecordItem,
  type StudyHoursDashboardResponse,
  type StudyRangeQueryResponse,
} from "../../lib/api";
import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";

function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysAgoIso(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function StudyHoursAnalytics() {
  const { isAuthenticated, isConfigured, loginWithGoogle } = useAuthSession();
  const studyDataVersion = useStudyTimerStore((s) => s.studyDataVersion);

  const [period, setPeriod] = React.useState<"week" | "month">("week");
  const [dashboard, setDashboard] = React.useState<StudyHoursDashboardResponse | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Record Study Time form state
  const dateInputRef = React.useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [formDate, setFormDate] = React.useState<string>(() => todayIso());
  const [formHours, setFormHours] = React.useState<string>("1");
  const [formMinutes, setFormMinutes] = React.useState<string>("30");
  const [savingRecord, setSavingRecord] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<number | null>(null);
  const [formMessage, setFormMessage] = React.useState<string | null>(null);

  // Date Range Segment Tree query state
  const [rangeStart, setRangeStart] = React.useState<string>(() => daysAgoIso(6));
  const [rangeEnd, setRangeEnd] = React.useState<string>(() => todayIso());
  const [rangeResult, setRangeResult] = React.useState<StudyRangeQueryResponse | null>(null);
  const [queryingRange, setQueryingRange] = React.useState(false);
  const [rangeError, setRangeError] = React.useState<string | null>(null);

  // Chart hover/focus tooltip state
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  // Algorithm Performance expandable section
  const [showPerf, setShowPerf] = React.useState(false);
  const [benchmark, setBenchmark] = React.useState<StudyBenchmarkResponse | null>(null);
  const [loadingBench, setLoadingBench] = React.useState(false);
  const [benchError, setBenchError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(
    async (targetPeriod: "week" | "month") => {
      if (!isAuthenticated) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await fetchStudyHoursDashboard(targetPeriod);
        setDashboard(data);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load study hours analytics.",
        );
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated],
  );

  React.useEffect(() => {
    void loadDashboard(period);
  }, [loadDashboard, period, studyDataVersion]);

  const refreshRangeIfActive = React.useCallback(async () => {
    if (!rangeResult || !isAuthenticated) return;
    try {
      const updated = await queryStudyHoursRange({
        start_date: rangeStart,
        end_date: rangeEnd,
      });
      setRangeResult(updated);
    } catch {
      // Keep existing range panel clean if range is temporarily invalid
    }
  }, [isAuthenticated, rangeEnd, rangeResult, rangeStart]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);
    setErrorMsg(null);
    const hrs = Number(formHours);
    const mins = Number(formMinutes);
    if (
      !formDate ||
      !Number.isInteger(hrs) ||
      !Number.isInteger(mins) ||
      hrs < 0 ||
      hrs > 24 ||
      mins < 0 ||
      mins > 59 ||
      hrs * 60 + mins > 1440
    ) {
      setErrorMsg("Enter a valid date, hours (0–24), and minutes (0–59), up to 24h total.");
      return;
    }

    setSavingRecord(true);
    try {
      if (editingId !== null) {
        await updateStudyHourRecord(editingId, {
          study_date: formDate,
          hours: hrs,
          minutes: mins,
        });
        setFormMessage(`Updated study duration for ${formDate}.`);
        setEditingId(null);
      } else {
        await upsertStudyHourRecord({
          study_date: formDate,
          hours: hrs,
          minutes: mins,
        });
        setFormMessage(`Saved ${formatDuration(hrs * 60 + mins)} for ${formDate}.`);
      }
      await loadDashboard(period);
      await refreshRangeIfActive();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save study record.");
    } finally {
      setSavingRecord(false);
    }
  };

  const handleEditStart = (rec: StudyHourRecordItem) => {
    setEditingId(rec.id);
    setFormDate(rec.study_date);
    setFormHours(String(Math.floor(rec.manual_minutes / 60)));
    setFormMinutes(String(rec.manual_minutes % 60));
    setFormMessage(null);
    setErrorMsg(null);
    dateInputRef.current?.focus();
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormDate(todayIso());
    setFormHours("1");
    setFormMinutes("30");
  };

  const handleDeleteRecord = async (rec: StudyHourRecordItem) => {
    setDeletingId(rec.id);
    setErrorMsg(null);
    setFormMessage(null);
    try {
      await deleteStudyHourRecord(rec.id);
      if (editingId === rec.id) {
        handleCancelEdit();
      }
      setFormMessage(`Deleted record for ${rec.study_date}.`);
      await loadDashboard(period);
      await refreshRangeIfActive();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete study record.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRangeQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    setRangeError(null);
    if (!rangeStart || !rangeEnd || rangeStart > rangeEnd) {
      setRangeError("Start date must be on or before end date.");
      return;
    }
    setQueryingRange(true);
    try {
      const result = await queryStudyHoursRange({
        start_date: rangeStart,
        end_date: rangeEnd,
      });
      setRangeResult(result);
    } catch (err) {
      setRangeError(err instanceof Error ? err.message : "Range query failed.");
    } finally {
      setQueryingRange(false);
    }
  };

  const loadBenchmark = React.useCallback(async () => {
    setLoadingBench(true);
    setBenchError(null);
    try {
      const res = await fetchStudyHoursBenchmark(500);
      setBenchmark(res);
    } catch (err) {
      setBenchError(err instanceof Error ? err.message : "Failed to run C11 benchmark.");
    } finally {
      setLoadingBench(false);
    }
  }, []);

  const handleTogglePerf = () => {
    const next = !showPerf;
    setShowPerf(next);
    if (next && !benchmark && !loadingBench && isAuthenticated) {
      void loadBenchmark();
    }
  };

  const summary = dashboard?.summary;
  const todaySummary = dashboard?.today_summary;
  const chartSeries = dashboard?.chart_series ?? [];
  const records = dashboard?.records ?? [];
  const maxMinutes = Math.max(60, ...chartSeries.map((pt) => pt.duration_minutes));
  const maxHoursCeil = Math.max(1, Math.ceil(maxMinutes / 60));
  const hoveredPoint = hoveredIdx !== null ? chartSeries[hoveredIdx] ?? null : null;

  const summaryCards = [
    {
      label: "Total Study Hours",
      value: summary ? `${summary.total_hours.toFixed(1)}h` : "0.0h",
      sub: summary
        ? `${formatDuration(summary.total_minutes)} (${period === "week" ? "last 7 days" : "last 30 days"})`
        : "No records yet",
      icon: Clock,
      accent: "text-[var(--primary)] bg-[var(--primary-subtle)]",
    },
    {
      label: "Daily Average",
      value: summary ? `${summary.daily_average_hours.toFixed(1)}h` : "0.0h",
      sub: summary
        ? `${Math.round(summary.daily_average_minutes)} min / day across ${period === "week" ? "7" : "30"} days`
        : "0 min / day",
      icon: TrendingUp,
      accent: "text-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]",
    },
    {
      label: "Most Productive Day",
      value: summary?.most_productive_day
        ? formatDuration(summary.most_productive_day.duration_minutes)
        : "—",
      sub: summary?.most_productive_day
        ? summary.most_productive_day.study_date
        : "Log a session to see peak day",
      icon: BarChart3,
      accent: "text-[var(--secondary)] bg-[var(--secondary-subtle)]",
    },
    {
      label: "Study Streak",
      value: summary ? `${summary.study_streak_days}d` : "0d",
      sub:
        summary && summary.study_streak_days > 0
          ? "Consecutive active days"
          : "No active consecutive streak",
      icon: Flame,
      accent: "text-[var(--success)] bg-[var(--success-subtle)]",
    },
  ];

  return (
    <section aria-labelledby="study-hours-heading" className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="study-hours-heading"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Study Hours Analytics
            </h2>
            <Badge variant="primary" className="text-[10px]">
              C11 Segment Tree
            </Badge>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Track daily study durations in PostgreSQL and run O(log n) date-range sum queries
            via the native C11 Segment Tree engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Study chart period"
            className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] p-0.5"
          >
            {(["week", "month"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                aria-pressed={period === p}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                  period === p
                    ? "bg-[var(--primary)] text-[var(--primary-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {p === "week" ? "Weekly (7d)" : "Monthly (30d)"}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTogglePerf}
            aria-expanded={showPerf}
            className="h-8 text-xs"
          >
            <Cpu className="mr-1.5 h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            View Algorithm Performance
            {showPerf ? (
              <ChevronUp className="ml-1.5 h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {!isAuthenticated && (
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Sign in to track your personal study hours
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Study records are saved privately to your authenticated account and queried via the
                native C11 Segment Tree.
              </p>
            </div>
            {isConfigured && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void loginWithGoogle("/dashboard")}
              >
                Sign in with Google
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* A. Four Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.label}
              className="transition-all duration-200 hover:border-[var(--border-strong)]"
            >
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {card.label}
                  </p>
                  <p className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    {loading && !dashboard ? "—" : card.value}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">{card.sub}</p>
                </div>
                <div
                  className={cn(
                    "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg",
                    card.accent,
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* B + C + D: Main Analytics Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left 2 cols: Daily Chart + Date Range Query */}
        <div className="space-y-4 lg:col-span-2">
          {/* B. Daily Study Hours Chart */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Daily Study Duration ({period === "week" ? "Last 7 Days" : "Last 30 Days"})
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {hoveredPoint
                      ? `${hoveredPoint.study_date}: ${formatDuration(hoveredPoint.duration_minutes)} (${hoveredPoint.hours_decimal.toFixed(2)} hrs)`
                      : "Hover or focus a bar to inspect exact date and duration (0h shown for unlogged days)."}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Y: Hours (0–{maxHoursCeil}h) • X: Date
                </span>
              </div>

              {chartSeries.length === 0 ? (
                <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/50 text-xs text-[var(--text-muted)]">
                  {isAuthenticated
                    ? "Loading daily study timeline..."
                    : "Sign in to load your daily study hours chart."}
                </div>
              ) : (
                <div className="relative space-y-2">
                  {/* Chart plot with Y-axis labels */}
                  <div className="flex items-stretch gap-2">
                    <div
                      aria-hidden="true"
                      className="flex w-8 flex-shrink-0 flex-col justify-between py-1 text-right font-mono text-[10px] text-[var(--text-muted)]"
                    >
                      <span>{maxHoursCeil}h</span>
                      <span>{(maxHoursCeil / 2).toFixed(1).replace(/\.0$/, "")}h</span>
                      <span>0h</span>
                    </div>

                    <div className="relative flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3">
                      {/* Horizontal guide lines */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3 inset-y-3 flex flex-col justify-between"
                      >
                        <div className="border-t border-dashed border-[var(--border-subtle)]" />
                        <div className="border-t border-dashed border-[var(--border-subtle)]" />
                        <div className="border-t border-[var(--border-default)]" />
                      </div>

                      <div
                        role="img"
                        aria-label={`Daily study hours bar chart for ${period === "week" ? "last 7 days" : "last 30 days"}`}
                        className="relative z-10 flex h-40 items-end gap-1 sm:gap-1.5"
                      >
                        {chartSeries.map((pt, idx) => {
                          const pct = Math.min(
                            100,
                            Math.round((pt.duration_minutes / (maxHoursCeil * 60)) * 100),
                          );
                          const isHovered = hoveredIdx === idx;
                          return (
                            <div
                              key={pt.study_date}
                              className="group relative flex h-full flex-1 flex-col items-center justify-end"
                            >
                              {isHovered && (
                                <div
                                  role="tooltip"
                                  className="pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-primary)] shadow-md"
                                >
                                  {pt.study_date}: {formatDuration(pt.duration_minutes)}
                                </div>
                              )}
                              <button
                                type="button"
                                aria-label={`${pt.study_date}: ${formatDuration(pt.duration_minutes)}`}
                                onMouseEnter={() => setHoveredIdx(idx)}
                                onMouseLeave={() => setHoveredIdx(null)}
                                onFocus={() => setHoveredIdx(idx)}
                                onBlur={() => setHoveredIdx(null)}
                                className="flex h-full w-full items-end justify-center focus:outline-none"
                              >
                                <span
                                  style={{
                                    height: pt.duration_minutes > 0 ? `${Math.max(6, pct)}%` : "2px",
                                  }}
                                  className={cn(
                                    "w-full max-w-[28px] rounded-t-md transition-all duration-200",
                                    pt.duration_minutes === 0
                                      ? "bg-[var(--border-default)]/70"
                                      : isHovered
                                        ? "bg-[var(--accent-cyan)] shadow-[0_0_12px_rgba(67,200,232,0.35)]"
                                        : "bg-gradient-to-t from-[var(--primary)] to-[var(--accent-cyan)]",
                                  )}
                                />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* X-axis tick labels */}
                  <div className="flex items-center gap-1 pl-10 font-mono text-[10px] text-[var(--text-muted)]">
                    {chartSeries.map((pt, idx) => {
                      const showLabel =
                        period === "week" ||
                        idx === 0 ||
                        idx === chartSeries.length - 1 ||
                        idx % 5 === 0;
                      return (
                        <div key={pt.study_date} className="flex-1 truncate text-center">
                          {showLabel ? pt.label : ""}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* C. Date Range Analytics (Segment Tree Range Sum) */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarRange className="h-4 w-4 text-[var(--accent-cyan)]" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Date Range Analytics (Segment Tree Query)
                  </h3>
                </div>
                <Badge variant="default" className="font-mono text-[10px]">
                  O(log n) Query
                </Badge>
              </div>

              <form
                onSubmit={(e) => void handleRangeQuery(e)}
                className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
              >
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">Start Date</span>
                  <input
                    type="date"
                    aria-label="Range Start Date"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">End Date</span>
                  <input
                    type="date"
                    aria-label="Range End Date"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!isAuthenticated || queryingRange}
                  className="h-9"
                >
                  {queryingRange ? "Querying C Engine..." : "Query Range Sum"}
                </Button>
              </form>

              {rangeError && (
                <p role="alert" className="text-xs text-[var(--error)]">
                  {rangeError}
                </p>
              )}

              {rangeResult && (
                <div
                  data-testid="segment-tree-range-result"
                  className="rounded-xl border border-[var(--primary)]/25 bg-[var(--primary-subtle)]/50 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Segment Tree Range Sum ({rangeResult.start_date} to {rangeResult.end_date})
                      </p>
                      <p className="font-display text-xl font-bold text-[var(--text-primary)]">
                        {formatDuration(rangeResult.total_minutes)}{" "}
                        <span className="text-sm font-normal text-[var(--text-secondary)]">
                          ({rangeResult.total_minutes} min / {rangeResult.total_hours.toFixed(2)}h)
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                      <Badge variant="primary">
                        {rangeResult.recorded_days_in_range}/{rangeResult.days_in_range} days logged
                      </Badge>
                      <Badge variant="default">{rangeResult.ops_count} C11 tree ops</Badge>
                    </div>
                  </div>
                  <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {rangeResult.c_engine_trace.validation.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Record Study Time + Persisted Log */}
        <Card className="flex flex-col">
          <CardContent className="flex flex-1 flex-col space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--primary)]" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {editingId !== null ? "Edit Study Record" : "Record Study Time"}
                </h3>
              </div>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSaveRecord(e)} className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Study Date</span>
                <input
                  ref={dateInputRef}
                  type="date"
                  aria-label="Study Date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">Hours</span>
                  <input
                    type="number"
                    aria-label="Study Hours"
                    min={0}
                    max={24}
                    step={1}
                    value={formHours}
                    onChange={(e) => setFormHours(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">Minutes</span>
                  <input
                    type="number"
                    aria-label="Study Minutes"
                    min={0}
                    max={59}
                    step={1}
                    value={formMinutes}
                    onChange={(e) => setFormMinutes(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!isAuthenticated || savingRecord}
                className="w-full"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                {savingRecord
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Record"
                    : "Save Study Record"}
              </Button>
            </form>

            {errorMsg && (
              <p role="alert" className="text-xs text-[var(--error)]">
                {errorMsg}
              </p>
            )}
            {formMessage && (
              <p role="status" className="text-xs text-[var(--success)]">
                {formMessage}
              </p>
            )}

            {/* Today's Automatic vs Manual Breakdown */}
            <div
              data-testid="today-study-breakdown"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Today&apos;s Study Summary
                </span>
                <span className="font-mono font-bold text-[var(--accent-cyan)]">
                  {formatDuration(todaySummary?.combined_minutes ?? 0)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-1.5">
                  <div className="text-[var(--text-muted)]">Automatic</div>
                  <div className="font-mono font-semibold text-[var(--success)]">
                    {formatDuration(todaySummary?.automatic_minutes ?? 0)}
                  </div>
                </div>
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-1.5">
                  <div className="text-[var(--text-muted)]">Manual</div>
                  <div className="font-mono font-semibold text-[var(--primary)]">
                    {formatDuration(todaySummary?.manual_minutes ?? 0)}
                  </div>
                </div>
              </div>
            </div>

            {/* Recorded Entries / Empty State */}
            <div className="flex-1 space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Saved Records
                </span>
                <Badge variant="default" className="text-[10px]">
                  {records.length}
                </Badge>
              </div>

              {records.length === 0 ? (
                <div className="space-y-2 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/60 p-4 text-center">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    No study records yet
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Add your first real study duration above to populate charts and Segment Tree
                    range queries.
                  </p>
                  {isAuthenticated && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => dateInputRef.current?.focus()}
                      className="h-7 text-[11px]"
                    >
                      Add First Record
                    </Button>
                  )}
                </div>
              ) : (
                <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {records.map((rec) => (
                    <li
                      key={rec.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {rec.study_date}
                          </span>
                          <Badge
                            variant={
                              rec.source === "automatic"
                                ? "success"
                                : rec.source === "mixed"
                                  ? "primary"
                                  : "default"
                            }
                            className="text-[9px] uppercase"
                          >
                            {rec.source === "mixed"
                              ? "Auto + Manual"
                              : rec.source === "automatic"
                                ? "Automatic"
                                : "Manual"}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {formatDuration(rec.duration_minutes)} ({rec.duration_minutes} min)
                          {rec.source === "mixed" && (
                            <span className="ml-1 text-[10px] text-[var(--text-muted)]">
                              [Auto {rec.automatic_minutes}m + Manual {rec.manual_minutes}m]
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="iconSm"
                          aria-label={`Edit record ${rec.study_date}`}
                          onClick={() => handleEditStart(rec)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {rec.manual_minutes > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="iconSm"
                            aria-label={`Delete record ${rec.study_date}`}
                            disabled={deletingId === rec.id}
                            onClick={() => void handleDeleteRecord(rec)}
                            className="text-[var(--error)] hover:bg-[var(--error-subtle)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expandable Segment Tree vs Brute Force Performance Comparison */}
      {showPerf && (
        <Card data-testid="algorithm-performance-panel">
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Segment Tree vs. Brute Force Algorithm Performance
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Theoretical asymptotic bounds compared alongside live native C11 timings and
                  operation counts.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadBenchmark()}
                disabled={!isAuthenticated || loadingBench}
                className="h-8 text-xs"
              >
                <RefreshCw
                  className={cn("mr-1.5 h-3.5 w-3.5", loadingBench && "animate-spin")}
                />
                {loadingBench ? "Running C11 Benchmark..." : "Re-run C11 Benchmark"}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Theoretical Complexity Table */}
              <div className="overflow-x-auto rounded-lg border border-[var(--border-default)]">
                <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Theoretical Complexity
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      <th className="px-3 py-2 font-semibold">Operation</th>
                      <th className="px-3 py-2 font-semibold text-[var(--accent-cyan)]">
                        Segment Tree
                      </th>
                      <th className="px-3 py-2 font-semibold">Brute Force</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
                    {(
                      benchmark?.theoretical_complexities ?? [
                        { operation: "Build", segment_tree: "O(n)", brute_force: "Not applicable" },
                        {
                          operation: "Range Sum Query",
                          segment_tree: "O(log n)",
                          brute_force: "O(n)",
                        },
                        {
                          operation: "Point Update",
                          segment_tree: "O(log n)",
                          brute_force: "O(1)",
                        },
                      ]
                    ).map((row) => (
                      <tr key={row.operation}>
                        <td className="px-3 py-2 font-sans font-medium text-[var(--text-primary)]">
                          {row.operation}
                        </td>
                        <td className="px-3 py-2 text-[var(--accent-cyan)]">{row.segment_tree}</td>
                        <td className="px-3 py-2 text-[var(--text-secondary)]">
                          {row.brute_force}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Measured C11 Benchmark Table */}
              <div className="overflow-x-auto rounded-lg border border-[var(--border-default)] lg:col-span-2">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Measured Native C11 Benchmark (
                    {benchmark ? `${benchmark.queries_per_size} queries & updates per size` : "8, 64, 512, 4096"}
                    )
                  </span>
                  {benchmark && (
                    <Badge variant="success" className="text-[10px]">
                      {benchmark.measurements.every((m) => m.checksum_match)
                        ? "Sums Match 100%"
                        : "Checksum Mismatch"}
                    </Badge>
                  )}
                </div>

                {benchError ? (
                  <p className="p-4 text-xs text-[var(--error)]">{benchError}</p>
                ) : !benchmark ? (
                  <p className="p-4 text-xs text-[var(--text-muted)]">
                    {loadingBench
                      ? "Measuring C11 Segment Tree vs brute-force performance..."
                      : "Sign in to execute the live C11 benchmark."}
                  </p>
                ) : (
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        <th className="px-3 py-2">n</th>
                        <th className="px-3 py-2">Build (µs)</th>
                        <th className="px-3 py-2 text-[var(--accent-cyan)]">
                          Seg Query (µs / ops)
                        </th>
                        <th className="px-3 py-2">Brute Query (µs / ops)</th>
                        <th className="px-3 py-2">Seg Update (µs / ops)</th>
                        <th className="px-3 py-2">Brute Update (µs / ops)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {benchmark.measurements.map((m) => (
                        <tr key={m.size}>
                          <td className="px-3 py-2 font-bold text-[var(--text-primary)]">
                            {m.size}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-secondary)]">
                            {m.seg_build_time_us.toFixed(1)} µs
                          </td>
                          <td className="px-3 py-2 text-[var(--accent-cyan)]">
                            {m.seg_query_time_us.toFixed(1)} µs / {m.seg_query_ops.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-secondary)]">
                            {m.brute_query_time_us.toFixed(1)} µs /{" "}
                            {m.brute_query_ops.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-[var(--secondary)]">
                            {m.seg_update_time_us.toFixed(1)} µs /{" "}
                            {m.seg_update_ops.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-secondary)]">
                            {m.brute_update_time_us.toFixed(1)} µs /{" "}
                            {m.brute_update_ops.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
