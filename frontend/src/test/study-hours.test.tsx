import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "../pages/DashboardPage";
import { useProgressStore } from "../stores/progress-store";
import * as api from "../lib/api";

const mockAuthState = {
  isConfigured: true,
  isLoading: false,
  isAuthenticated: true,
  user: { sub: "google-oauth2|test-user", name: "Test Student", email: "student@example.com" },
  studentProfile: {
    id: 1,
    student_uuid: "uuid-1",
    auth0_sub: "google-oauth2|test-user",
    role: "student",
    account_status: "active",
    email: "student@example.com",
    email_verified: true,
    name: "Test Student",
    picture: null,
  },
  profileError: null,
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn().mockResolvedValue("mock-token"),
  refreshStudentProfile: vi.fn(),
};

vi.mock("../auth/Auth0ProviderWithNavigate", () => ({
  useAuthSession: () => mockAuthState,
}));

function makeDashboardPayload(
  records: Array<{ id: number; study_date: string; duration_minutes: number }>,
  period: "week" | "month" = "week",
): api.StudyHoursDashboardResponse {
  const days = period === "week" ? 7 : 30;
  const total = records.reduce((s, r) => s + r.duration_minutes, 0);
  const peak =
    records.length > 0
      ? records.reduce((a, b) => (b.duration_minutes >= a.duration_minutes ? b : a))
      : null;

  return {
    records: [...records].reverse().map((r) => ({
      ...r,
      automatic_minutes: 0,
      manual_minutes: r.duration_minutes,
      source: "manual" as const,
      hours_decimal: Math.round((r.duration_minutes / 60) * 100) / 100,
      updated_at: "2026-12-30T10:00:00Z",
    })),
    chart_series: Array.from({ length: days }, (_, idx) => {
      const rec = records[idx];
      const mins = rec ? rec.duration_minutes : 0;
      const fallbackDate = `2026-11-${String(idx + 1).padStart(2, "0")}`;
      return {
        study_date: rec ? rec.study_date : fallbackDate,
        label: `D${idx + 1}`,
        duration_minutes: mins,
        hours_decimal: Math.round((mins / 60) * 100) / 100,
      };
    }),
    summary: {
      period,
      total_minutes: total,
      total_hours: Math.round((total / 60) * 100) / 100,
      daily_average_minutes: Math.round((total / days) * 100) / 100,
      daily_average_hours: Math.round((total / days / 60) * 100) / 100,
      recorded_days: records.filter((r) => r.duration_minutes > 0).length,
      most_productive_day: peak
        ? {
          study_date: peak.study_date,
          duration_minutes: peak.duration_minutes,
          hours_decimal: Math.round((peak.duration_minutes / 60) * 100) / 100,
        }
        : null,
      study_streak_days: records.length,
      all_time_minutes: total,
      segment_tree_array_size: days,
    },
    today_summary: {
      study_date: "2026-12-30",
      automatic_minutes: 0,
      manual_minutes: total,
      combined_minutes: total,
    },
    session_history: [],
  };
}

describe("StudyHoursAnalytics on DashboardPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useProgressStore.setState({
      hydrationStatus: "hydrated",
      completedStages: {},
      savedTopics: [],
      lastVisitedTopic: null,
    });
  });

  it("renders empty state when no study records exist and preserves existing dashboard cards", async () => {
    vi.spyOn(api, "fetchStudyHoursDashboard").mockResolvedValue(makeDashboardPayload([]));

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Topics in Progress")).toBeInTheDocument();
    expect(screen.getByText("Stages Mastered")).toBeInTheDocument();
    expect(screen.getByText("Saved Topics")).toBeInTheDocument();
    expect(screen.getByText("Recommended Learning Path")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Study Hours Analytics" })).toBeInTheDocument();
    expect(screen.getByTestId("today-study-breakdown")).toBeInTheDocument();
    expect(screen.queryByTestId("study-session-history")).not.toBeInTheDocument();
    expect(screen.queryByTestId("study-timer-pill")).not.toBeInTheDocument();
    expect(await screen.findByText("No study records yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add First Record" })).toBeInTheDocument();
  });

  it("supports adding, editing, deleting records, range sum queries, period toggle, and benchmark view", async () => {
    let store: Array<{ id: number; study_date: string; duration_minutes: number }> = [];

    const fetchDashSpy = vi
      .spyOn(api, "fetchStudyHoursDashboard")
      .mockImplementation(async (period = "week") => makeDashboardPayload(store, period));

    vi.spyOn(api, "upsertStudyHourRecord").mockImplementation(async ({ study_date, hours, minutes }) => {
      const mins = hours * 60 + minutes;
      const item = { id: 1, study_date, duration_minutes: mins };
      store = [item];
      return {
        ...item,
        automatic_minutes: 0,
        manual_minutes: mins,
        source: "manual" as const,
        hours_decimal: mins / 60,
        updated_at: "2026-12-30T10:00:00Z",
      };
    });

    vi.spyOn(api, "updateStudyHourRecord").mockImplementation(async (id, payload) => {
      const mins = (payload.hours ?? 0) * 60 + (payload.minutes ?? 0);
      store = store.map((r) => (r.id === id ? { ...r, duration_minutes: mins } : r));
      const updated = store[0];
      return {
        ...updated,
        automatic_minutes: 0,
        manual_minutes: mins,
        source: "manual" as const,
        hours_decimal: mins / 60,
        updated_at: "2026-12-30T10:05:00Z",
      };
    });

    vi.spyOn(api, "deleteStudyHourRecord").mockImplementation(async (id) => {
      store = store.filter((r) => r.id !== id);
    });

    vi.spyOn(api, "queryStudyHoursRange").mockResolvedValue({
      start_date: "2026-12-24",
      end_date: "2026-12-30",
      total_minutes: 1320,
      total_hours: 22,
      days_in_range: 7,
      recorded_days_in_range: 5,
      daily_minutes: [180, 300, 120, 480, 240, 0, 0],
      tree_array: [1320],
      ops_count: 7,
      c_engine_trace: {
        schema_version: "1.0.0",
        operation_id: "seg-RANGE_SUM-3",
        operation: "RANGE_SUM",
        initial_state: { size: 7 },
        final_state: { size: 7, result_minutes: 1320 },
        events: [],
        validation: { valid: true, message: "Range sum [0..4] = 1320 minutes across 7 Segment Tree op(s)" },
        counters: { visits: 3, allocations: 0, steps: 3 },
      },
    });

    vi.spyOn(api, "fetchStudyHoursBenchmark").mockResolvedValue({
      schema_version: "1.0.0",
      queries_per_size: 500,
      theoretical_complexities: [
        { operation: "Build", segment_tree: "O(n)", brute_force: "Not applicable" },
        { operation: "Range Sum Query", segment_tree: "O(log n)", brute_force: "O(n)" },
        { operation: "Point Update", segment_tree: "O(log n)", brute_force: "O(1)" },
      ],
      measurements: [
        {
          size: 8,
          seg_build_time_us: 1.2,
          seg_build_ops: 22,
          seg_query_time_us: 12.4,
          seg_query_ops: 2100,
          brute_query_time_us: 3.1,
          brute_query_ops: 2500,
          seg_update_time_us: 9.8,
          seg_update_ops: 3500,
          brute_update_time_us: 1.1,
          brute_update_ops: 500,
          checksum_match: true,
        },
        {
          size: 4096,
          seg_build_time_us: 112.0,
          seg_build_ops: 12287,
          seg_query_time_us: 48.0,
          seg_query_ops: 14000,
          brute_query_time_us: 1420.5,
          brute_query_ops: 1024000,
          seg_update_time_us: 36.2,
          seg_update_ops: 12000,
          brute_update_time_us: 1.3,
          brute_update_ops: 500,
          checksum_match: true,
        },
      ],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await screen.findByText("No study records yet");

    // Add a record (2h 30m)
    fireEvent.change(screen.getByLabelText("Study Date"), { target: { value: "2026-12-30" } });
    fireEvent.change(screen.getByLabelText("Study Hours"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Study Minutes"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Study Record/i }));

    expect(await screen.findByText("2h 30m (150 min)")).toBeInTheDocument();
    expect(screen.getByText("2.5h")).toBeInTheDocument();

    // Edit record to 4h 0m
    fireEvent.click(screen.getByRole("button", { name: "Edit record 2026-12-30" }));
    fireEvent.change(screen.getByLabelText("Study Hours"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Study Minutes"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: /Update Record/i }));

    expect(await screen.findByText("4h (240 min)")).toBeInTheDocument();

    // Query date range
    fireEvent.click(screen.getByRole("button", { name: /Query Range Sum/i }));
    const rangePanel = await screen.findByTestId("segment-tree-range-result");
    expect(rangePanel).toHaveTextContent("22h");
    expect(rangePanel).toHaveTextContent("1320 min");

    // Toggle monthly view
    fireEvent.click(screen.getByRole("button", { name: "Monthly (30d)" }));
    await waitFor(() => {
      expect(fetchDashSpy).toHaveBeenCalledWith("month");
    });

    // Expand Algorithm Performance
    fireEvent.click(screen.getByRole("button", { name: /View Algorithm Performance/i }));
    const perfPanel = await screen.findByTestId("algorithm-performance-panel");
    expect(perfPanel).toHaveTextContent("O(log n)");
    expect(perfPanel).toHaveTextContent("4096");
    expect(perfPanel).toHaveTextContent("Sums Match 100%");

    // Delete record -> returns to empty state
    fireEvent.click(screen.getByRole("button", { name: "Delete record 2026-12-30" }));
    expect(await screen.findByText("No study records yet")).toBeInTheDocument();
  });
});
