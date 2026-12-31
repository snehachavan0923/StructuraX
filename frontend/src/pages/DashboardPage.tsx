import {
  Activity,
  ArrowRight,
  Bookmark,
  BookMarked,
  Clock,
  Compass,
  Cpu,
  GitCommit,
  GraduationCap,
  Layers,
  PlayCircle,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { useProgressStore } from "../stores/progress-store";
import { CURRICULUM_TOPICS } from "../data/navigation";
import { LEARNING_STAGES } from "../components/studio/TopicWorkspaceLayout";
import { StudyHoursAnalytics } from "../components/dashboard/StudyHoursAnalytics";
import { cn } from "../lib/utils";

export default function DashboardPage() {
  const { isConfigured, isAuthenticated, studentProfile, user, loginWithGoogle } = useAuthSession();
  const {
    lastVisitedTopic,
    completedStages,
    savedTopics,
    hydrationStatus,
    toggleSaveTopic,
  } = useProgressStore();
  const isHydrating = isAuthenticated && hydrationStatus !== "hydrated";

  // Recommended tracks
  const recommendedTopics = [
    {
      id: "static-dynamic-memory",
      title: "Static & Dynamic Memory",
      category: "Memory Allocation",
      desc: "Understand stack vs heap memory frames, malloc, free, and pointer lifetimes.",
      path: "/learn/static-dynamic-memory",
      icon: Cpu,
    },
    {
      id: "singly-linked-list",
      title: "Singly Linked List",
      category: "Linked Lists",
      desc: "Step through dynamic node allocations, pointer rewiring, and loop detection.",
      path: "/learn/singly-linked-list",
      icon: GitCommit,
    },
    {
      id: "stacks",
      title: "Stacks",
      category: "Linear Structures",
      desc: "Explore LIFO push, pop, top marker movement, and parenthesis balancing.",
      path: "/learn/stacks",
      icon: Layers,
    },
  ];

  // Count topics with at least one completed stage
  const activeTopicEntries = Object.entries(completedStages);
  const totalStagesCompleted = activeTopicEntries.reduce(
    (acc, [, stages]) => acc + stages.length,
    0,
  );

  const resumeTitle = lastVisitedTopic ? lastVisitedTopic.title : "Static & Dynamic Memory";
  const resumePath = lastVisitedTopic ? lastVisitedTopic.path : "/learn/static-dynamic-memory";
  const resumeCompletedRaw = lastVisitedTopic
    ? completedStages[lastVisitedTopic.id] ?? []
    : completedStages["static-dynamic-memory"] ?? [];
  // Ignore legacy stage ids (e.g. the removed "tutor" stage)
  const resumeCompleted = resumeCompletedRaw.filter((id) =>
    LEARNING_STAGES.some((st) => st.id === id),
  ).length;
  const ResumeIcon = lastVisitedTopic
    ? CURRICULUM_TOPICS.find((cat) =>
        cat.subtopics?.some(
          (sub) => sub.id === lastVisitedTopic.id || sub.path === lastVisitedTopic.path,
        ),
      )?.icon ?? Cpu
    : Cpu;

  const displayName = studentProfile?.name || user?.name || "Learner";

  const statCards = [
    {
      label: "Topics in Progress",
      value: isHydrating ? "—" : activeTopicEntries.length,
      description:
        activeTopicEntries.length > 0
          ? `${activeTopicEntries.length} topic${activeTopicEntries.length > 1 ? "s" : ""} practiced this session`
          : "Start an interactive topic to begin tracking stages.",
      icon: Activity,
      accent: "primary" as const,
    },
    {
      label: "Stages Mastered",
      value: isHydrating ? "—" : totalStagesCompleted,
      description: "Across concepts, animations, prediction, and debugging.",
      icon: Trophy,
      accent: "cyan" as const,
    },
    {
      label: "Saved Topics",
      value: isHydrating ? "—" : savedTopics.length,
      description: "Pinned for quick reference in your workspace.",
      icon: BookMarked,
      accent: "secondary" as const,
    },
  ];

  const accentClasses = {
    primary: "bg-[var(--primary-subtle)] text-[var(--primary)]",
    cyan: "bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]",
    secondary: "bg-[var(--secondary-subtle)] text-[var(--secondary)]",
  };

  return (
    <div className="sx-page mx-auto w-full max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[var(--primary)]/20 bg-[var(--primary-subtle)] px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
              <GraduationCap className="h-3 w-3" />
              Student Learning Hub
            </span>
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Dashboard
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)]">
              Welcome back, {displayName}. Resume your visual DSA studies, inspect real stage
              progress, and practice operations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isConfigured && !isAuthenticated && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loginWithGoogle("/dashboard")}
            >
              Sign in with Google to Sync
            </Button>
          )}
          {isConfigured && isAuthenticated && (
            <Link to="/profile">
              <Button variant="outline" size="sm">
                {studentProfile?.name || user?.name || "Student Profile"}
              </Button>
            </Link>
          )}
          <Link to="/curriculum">
            <Button variant="primary" size="sm">
              <Compass className="mr-1.5 h-4 w-4" /> Browse All Topics
            </Button>
          </Link>
        </div>
      </div>

      {/* Continue Learning Hero */}
      <section
        className="relative overflow-hidden rounded-2xl border p-6 shadow-[var(--shadow-elevated)] sm:p-8"
        style={{
          background: "var(--hero-bg)",
          borderColor: "var(--hero-border)",
          color: "var(--hero-fg)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--hero-veil)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full blur-3xl"
          style={{ background: "var(--hero-orb)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full blur-3xl"
          style={{ background: "var(--hero-orb)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(currentColor 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{
                  borderColor: "var(--hero-border)",
                  background: "var(--hero-chip-bg)",
                  color: "var(--hero-fg)",
                }}
              >
                <Sparkles className="h-3 w-3" style={{ color: "var(--hero-accent)" }} />
                Continue Learning
              </span>
              {lastVisitedTopic && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px]"
                  style={{
                    borderColor: "var(--hero-border)",
                    background: "var(--hero-chip-bg)",
                    color: "var(--hero-muted)",
                  }}
                >
                  <Clock className="h-3 w-3" /> Last Active Session
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {isHydrating ? "Restoring your learning progress..." : resumeTitle}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--hero-muted)" }}>
                {isHydrating
                  ? "Please wait while your persisted dashboard data is loaded."
                  : lastVisitedTopic
                    ? "Resume where you left off. The 8-stage interactive studio preserves your current stage."
                    : "Recommended starting point: Master memory frames, heap allocations, and pointer safety."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to={resumePath}>
                <Button
                  variant="secondary"
                  className="border-0 bg-white text-[#274cae] shadow-lg hover:bg-white/90"
                >
                  <PlayCircle className="mr-1.5 h-4 w-4" />
                  {lastVisitedTopic ? "Resume Learning Studio" : "Start First Topic"}
                </Button>
              </Link>
              <Link to="/curriculum">
                <Button
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:border-white/50 hover:bg-white/20 hover:text-white"
                >
                  Change Topic
                </Button>
              </Link>
            </div>
          </div>

          <div className="hidden flex-shrink-0 lg:block">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-3xl border shadow-inner"
              style={{
                borderColor: "var(--hero-border)",
                background: "var(--hero-chip-bg)",
              }}
            >
              <ResumeIcon className="h-16 w-16" style={{ color: "var(--hero-accent)" }} />
              <div
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold whitespace-nowrap"
                style={{
                  borderColor: "var(--hero-border)",
                  background: "var(--hero-bg)",
                  color: "var(--hero-fg)",
                }}
              >
                {resumeCompleted} / {LEARNING_STAGES.length} stages
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)]"
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {stat.label}
                  </p>
                  <p className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                    {stat.value}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {stat.description}
                  </p>
                </div>
                <div
                  className={cn(
                    "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
                    accentClasses[stat.accent],
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </CardContent>
              <div
                className={cn(
                  "absolute inset-x-0 bottom-0 h-0.5 opacity-70",
                  stat.accent === "primary"
                    ? "bg-[var(--primary)]"
                    : stat.accent === "cyan"
                      ? "bg-[var(--accent-cyan)]"
                      : "bg-[var(--secondary)]",
                )}
              />
            </Card>
          );
        })}
      </div>

      {/* Study Hours Analytics (Segment Tree powered) */}
      <StudyHoursAnalytics />

      {/* Recommended + Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recommended Learning Path */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Recommended Learning Path
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Syllabus-aligned progression from foundational to advanced structures
              </p>
            </div>
            <Link
              to="/curriculum"
              className="flex items-center gap-1 text-xs font-semibold text-[var(--primary)] transition-colors hover:text-[var(--primary-hover)]"
            >
              View all tracks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {recommendedTopics.map((topic, index) => {
              const Icon = topic.icon;
              const completedCount = completedStages[topic.id]?.length || 0;
              const isSaved = savedTopics.includes(topic.id);

              return (
                <Card
                  key={topic.id}
                  className="group flex flex-col justify-between gap-4 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/40 hover:shadow-[var(--shadow-elevated)] sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--primary-subtle)] to-[var(--secondary-subtle)] text-[var(--primary)] ring-1 ring-[var(--border-subtle)] transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                          STEP 0{index + 1}
                        </span>
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {topic.category}
                        </span>
                        {completedCount > 0 && (
                          <Badge variant="success" className="text-[9px]">
                            {completedCount}/8 done
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {topic.title}
                      </h3>
                      <p className="max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                        {topic.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-shrink-0 items-center justify-end gap-2.5">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      onClick={() => toggleSaveTopic(topic.id)}
                      title={isSaved ? "Remove bookmark" : "Save topic"}
                      className={isSaved ? "text-[var(--secondary)]" : "text-[var(--text-muted)]"}
                    >
                      <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                    </Button>

                    <Link to={topic.path}>
                      <Button variant="subtle" size="sm" className="h-8">
                        {completedCount > 0 ? "Continue" : "Launch"}{" "}
                        <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Activity + Bookmarks */}
        <div className="space-y-4">
          {/* <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Recent Activity
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live log of your practicing sessions
            </p>
          </div> 
          <Card className="overflow-hidden">
            <CardContent className="p-4">
              {isHydrating ? (
                <div className="space-y-3 py-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="sx-skeleton h-7 w-7 rounded-full" />
                      <div className="flex-1 space-y-1.5">
                        <div className="sx-skeleton h-3 w-3/4 rounded" />
                        <div className="sx-skeleton h-2.5 w-1/2 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : hydrationError ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-[var(--error)]">{hydrationError}</p>
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="space-y-2 py-8 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-subtle)]">
                    <RotateCcw className="h-5 w-5 text-[var(--text-muted)] opacity-70" />
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    No activity recorded yet
                  </p>
                  <p className="mx-auto max-w-xs text-[11px] text-[var(--text-muted)]">
                    Complete concept checks, animations, or debugging challenges in the studio to log
                    your journey.
                  </p>
                </div>
              ) : (
                <div className="relative space-y-3">
                  <span
                    className="absolute bottom-3 left-[13px] top-3 w-px bg-[var(--border-subtle)]"
                    aria-hidden="true"
                  />
                  {recentActivity.map((act) => (
                    <div key={act.id} className="relative flex items-start gap-3 text-xs">
                      <span className="relative z-10 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-[var(--success)]/25 bg-[var(--success-subtle)] text-[var(--success)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5 pb-1">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {act.topicTitle}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">{act.stageTitle}</div>
                      </div>
                      <span className="flex-shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                        {act.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
              */}
          {/* Bookmarked Topics */}
          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Bookmark className="h-3.5 w-3.5 text-[var(--secondary)]" />
                Bookmarked Topics
              </span>
              <Badge variant="default" className="text-[10px]">
                {savedTopics.length}
              </Badge>
            </div>

            {savedTopics.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]/60 px-3 py-4 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">
                  Bookmark a topic to pin it here for quick access.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {savedTopics.map((id) => {
                  let title = id;
                  let path = `/learn/${id}`;

                  for (const cat of CURRICULUM_TOPICS) {
                    const sub = cat.subtopics?.find((s) => s.id === id);
                    if (sub) {
                      title = sub.title;
                      path = sub.path;
                      break;
                    }
                  }

                  return (
                    <Link
                      key={id}
                      to={path}
                      className="group flex items-center justify-between rounded-md px-2 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                    >
                      <span className="truncate">{title}</span>
                      <ArrowRight className="h-3 w-3 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
