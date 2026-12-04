import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  GitCommit,
  Layers,
  PlayCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthSession } from "../auth/Auth0ProviderWithNavigate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { useProgressStore } from "../stores/progress-store";
import { CURRICULUM_TOPICS } from "../data/navigation";

export default function DashboardPage() {
  const { isConfigured, isAuthenticated, studentProfile, user, loginWithGoogle } = useAuthSession();
  const {
    lastVisitedTopic,
    completedStages,
    recentActivity,
    savedTopics,
    hydrationStatus,
    hydrationError,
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

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Header with Breadcrumbs & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
              Student Learning Hub
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Resume your visual DSA studies, inspect real stage progress, and practice operations.
          </p>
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
              <Compass className="h-4 w-4 mr-1.5" /> Browse All Topics
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Continue Learning Hero Card */}
      <Card className="relative overflow-hidden border-[var(--primary)]/30 bg-gradient-to-r from-[var(--surface-panel)] to-[var(--surface-subtle)]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <Badge variant="cyan" className="text-[10px]">
              <Sparkles className="h-3 w-3 mr-1" /> Continue Learning
            </Badge>
            {lastVisitedTopic && (
              <span className="text-xs font-mono text-[var(--text-muted)] flex items-center gap-1">
                <Clock className="h-3 w-3" /> Last Active Session
              </span>
            )}
          </div>

          <CardTitle className="text-xl font-bold text-[var(--text-primary)] mt-2">
            {isHydrating
              ? "Restoring your learning progress..."
              : lastVisitedTopic
                ? lastVisitedTopic.title
                : "Static & Dynamic Memory"}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm max-w-xl">
            {isHydrating
              ? "Please wait while your persisted dashboard data is loaded."
              : lastVisitedTopic
              ? "Resume where you left off. The 8-stage interactive studio preserves your current stage."
              : "Recommended starting point: Master memory frames, heap allocations, and pointer safety."}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <Link to={lastVisitedTopic ? lastVisitedTopic.path : "/learn/static-dynamic-memory"}>
              <Button variant="primary">
                <PlayCircle className="h-4 w-4 mr-1.5" />
                {lastVisitedTopic ? "Resume Learning Studio" : "Start First Topic"}
              </Button>
            </Link>
            <Link to="/curriculum">
              <Button variant="outline">
                Change Topic
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* 3. Real Progress Overview Grid (Never Invented Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="p-4 pb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Topics in Progress
            </span>
            <CardTitle className="text-2xl font-bold text-[var(--text-primary)]">
              {isHydrating ? "—" : activeTopicEntries.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-[var(--text-secondary)]">
            {activeTopicEntries.length > 0
              ? `${activeTopicEntries.length} topic${activeTopicEntries.length > 1 ? "s" : ""} practiced this session`
              : "Start an interactive topic to begin tracking stages."}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Stages Mastered
            </span>
            <CardTitle className="text-2xl font-bold text-[var(--accent-cyan)]">
              {isHydrating ? "—" : totalStagesCompleted}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-[var(--text-secondary)]">
            Across concepts, animations, prediction, and debugging.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Saved Topics
            </span>
            <CardTitle className="text-2xl font-bold text-[var(--secondary)]">
              {isHydrating ? "—" : savedTopics.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-[var(--text-secondary)]">
            Pinned for quick reference in your workspace.
          </CardContent>
        </Card>
      </div>

      {/* 4. Two-Column Layout: Recommended Track & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recommended Learning Path */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Recommended Learning Path
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Syllabus-aligned progression from foundational to advanced structures
              </p>
            </div>
            <Link to="/curriculum" className="text-xs font-medium text-[var(--primary)] hover:underline">
              View all tracks &rarr;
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
                  className="hover:border-[var(--border-strong)] transition-all flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] text-[var(--primary)] mt-0.5">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          STEP 0{index + 1}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">•</span>
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {topic.category}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {topic.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] max-w-md leading-relaxed">
                        {topic.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 flex-shrink-0">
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
                        {completedCount > 0 ? "Continue" : "Launch"} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Right Column: Authentic Recent Activity */}
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Recent Activity
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live log of your practicing sessions
            </p>
          </div>

          <Card className="p-4">
            {isHydrating ? (
              <div className="py-8 text-center">
                <p className="text-xs text-[var(--text-muted)]">Restoring recent activity...</p>
              </div>
            ) : hydrationError ? (
              <div className="py-8 text-center">
                <p className="text-xs text-[var(--error)]">{hydrationError}</p>
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <RotateCcw className="h-6 w-6 text-[var(--text-muted)] mx-auto opacity-50" />
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  No activity recorded yet
                </p>
                <p className="text-[11px] text-[var(--text-muted)] max-w-xs mx-auto">
                  Complete concept checks, animations, or debugging challenges in the studio to log your journey.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-2.5 pb-2.5 border-b border-[var(--border-subtle)] last:border-0 last:pb-0 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)] flex-shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-0.5">
                      <div className="font-medium text-[var(--text-primary)]">
                        {act.topicTitle}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {act.stageTitle}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {act.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Bookmarked Topics Card */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Bookmarked Topics
              </span>
              <Badge variant="default" className="text-[10px]">
                {savedTopics.length}
              </Badge>
            </div>

            <div className="space-y-1.5">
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
                    className="flex items-center justify-between text-xs py-1 px-2 rounded-md hover:bg-[var(--surface-elevated)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <span className="truncate">{title}</span>
                    <ArrowRight className="h-3 w-3 text-[var(--text-muted)]" />
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
