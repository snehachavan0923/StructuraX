import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import * as api from "../lib/api";
import { IDLE_TIMEOUT_MS, useStudyTimerStore } from "../stores/study-timer-store";
import { StudyTimerController } from "../components/timer/StudyTimerController";
import { AppHeader } from "../components/layout/AppHeader";

const mockAuthState = {
  isConfigured: true,
  isLoading: false,
  isAuthenticated: true,
  user: { sub: "google-oauth2|timer-student", name: "Timer Student", email: "timer@example.com" },
  studentProfile: null,
  error: null,
  authErrorNotice: null,
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn().mockResolvedValue("mock-token"),
  clearAuthError: vi.fn(),
};

vi.mock("../auth/Auth0ProviderWithNavigate", () => ({
  useAuthSession: () => mockAuthState,
}));

function makeSessionItem(
  overrides: Partial<api.StudySessionItem> = {},
): api.StudySessionItem {
  return {
    id: "sess-uuid-1",
    topic_id: "singly-linked-list",
    topic_title: "Singly Linked List",
    status: "studying",
    started_at: "2026-12-31T00:00:00Z",
    last_activity_at: "2026-12-31T00:00:00Z",
    ended_at: null,
    accumulated_seconds: 0,
    duration_minutes: 0,
    study_date: "2026-12-31",
    source: "automatic",
    ...overrides,
  };
}

const DEFAULT_TODAY: api.TodayStudySummaryItem = {
  study_date: "2026-12-31",
  automatic_minutes: 12,
  manual_minutes: 30,
  combined_minutes: 42,
};

function NavTestHarness() {
  const navigate = useNavigate();
  return (
    <div>
      <AppHeader />
      <StudyTimerController />
      <button type="button" onClick={() => navigate("/learn/stacks")}>
        Go Stacks
      </button>
      <button type="button" onClick={() => navigate("/learn/heaps")}>
        Go Heaps
      </button>
      <button type="button" onClick={() => navigate("/dashboard")}>
        Go Dashboard
      </button>
    </div>
  );
}

describe("Silent Background Study Timer & Daily Aggregation Controller", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(api, "fetchHealth").mockResolvedValue({
      status: "ok",
      api: "healthy",
      database: { status: "healthy" },
      engine: { status: "healthy" },
      checked_at: "2026-12-31T00:00:00Z",
    });
    useStudyTimerStore.setState({
      studentSub: null,
      sessionId: null,
      status: "ready",
      pauseReason: null,
      topicId: null,
      topicTitle: null,
      accumulatedSecondsBase: 0,
      activeSegmentStartedAtMs: null,
      lastActivityAtMs: Date.now(),
      lastHeartbeatSentAtMs: Date.now(),
      displaySeconds: 0,
      todaySummary: DEFAULT_TODAY,
      isLeaderTab: true,
      syncPending: false,
      syncNotice: null,
      studyDataVersion: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
  });

  it("tracks silently without a visible header timer, continues across topics, pauses on hidden/idle, and saves on exit/logout", async () => {
    vi.spyOn(api, "recoverStudySessionApi").mockResolvedValue({
      session: null,
      today: DEFAULT_TODAY,
      already_ended: false,
    });
    const startSpy = vi.spyOn(api, "startStudySessionApi").mockImplementation(async (payload) => ({
      session: makeSessionItem({
        topic_id: payload.topic_id ?? "singly-linked-list",
        topic_title: payload.topic_title ?? "Singly Linked List",
      }),
      today: DEFAULT_TODAY,
      already_ended: false,
    }));
    const hbSpy = vi.spyOn(api, "heartbeatStudySessionApi").mockImplementation(async (_id, payload) => ({
      session: makeSessionItem({
        topic_id: payload.topic_id ?? "stack-operations",
        topic_title: payload.topic_title ?? "Array & Linked Stacks",
        accumulated_seconds: 600,
      }),
      today: DEFAULT_TODAY,
      already_ended: false,
    }));
    const pauseSpy = vi.spyOn(api, "pauseStudySessionApi").mockImplementation(async (_id, { reason }) => ({
      session: makeSessionItem({
        status: reason === "idle" ? "idle" : "paused",
        accumulated_seconds: 600,
      }),
      today: DEFAULT_TODAY,
      already_ended: false,
    }));
    const resumeSpy = vi.spyOn(api, "resumeStudySessionApi").mockResolvedValue({
      session: makeSessionItem({ status: "studying", accumulated_seconds: 600 }),
      today: DEFAULT_TODAY,
      already_ended: false,
    });
    const endSpy = vi.spyOn(api, "endStudySessionApi").mockResolvedValue({
      session: makeSessionItem({ status: "ended", accumulated_seconds: 2700, duration_minutes: 45 }),
      today: { ...DEFAULT_TODAY, automatic_minutes: 57, combined_minutes: 87 },
      already_ended: false,
    });

    render(
      <MemoryRouter initialEntries={["/learn/singly-linked-list"]}>
        <Routes>
          <Route path="*" element={<NavTestHarness />} />
        </Routes>
      </MemoryRouter>,
    );

    // Header must NOT render any visible timer indicator
    expect(screen.queryByTestId("study-timer-pill")).not.toBeInTheDocument();

    // 1. Starts automatically upon entering studio
    await waitFor(() => {
      expect(startSpy).toHaveBeenCalledTimes(1);
    });
    expect(useStudyTimerStore.getState().status).toBe("studying");

    // 2. Switching topics keeps the same session and accumulates without resetting
    fireEvent.click(screen.getByRole("button", { name: "Go Stacks" }));
    await waitFor(() => {
      expect(hbSpy).toHaveBeenCalledWith(
        "sess-uuid-1",
        expect.objectContaining({ topic_id: "stack-operations" }),
      );
    });
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(useStudyTimerStore.getState().accumulatedSecondsBase).toBe(600);

    fireEvent.click(screen.getByRole("button", { name: "Go Heaps" }));
    await waitFor(() => {
      expect(useStudyTimerStore.getState().topicId).toBe("min-max-heap");
    });
    expect(startSpy).toHaveBeenCalledTimes(1);

    // 3. Browser tab hidden pauses background timer
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent(document, new Event("visibilitychange"));
    await waitFor(() => {
      expect(pauseSpy).toHaveBeenCalledWith(
        "sess-uuid-1",
        expect.objectContaining({ reason: "paused" }),
      );
    });
    expect(useStudyTimerStore.getState().status).toBe("paused");

    // 4. Returning & interacting resumes without creating a new session
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent(document, new Event("visibilitychange"));
    await act(async () => {
      useStudyTimerStore.getState().recordActivity(Date.now());
    });
    await waitFor(() => {
      expect(resumeSpy).toHaveBeenCalled();
    });
    expect(useStudyTimerStore.getState().status).toBe("studying");

    // 5. Two minutes of inactivity triggers idle pause
    const futureIdleMs = useStudyTimerStore.getState().lastActivityAtMs + IDLE_TIMEOUT_MS + 1000;
    await act(async () => {
      await useStudyTimerStore.getState().tick(futureIdleMs);
    });
    expect(pauseSpy).toHaveBeenCalledWith(
      "sess-uuid-1",
      expect.objectContaining({ reason: "idle" }),
    );
    expect(useStudyTimerStore.getState().status).toBe("idle");

    // 6. Leaving studio stops & saves unsaved accumulated time once
    fireEvent.click(screen.getByRole("button", { name: "Go Dashboard" }));
    await waitFor(() => {
      expect(endSpy).toHaveBeenCalledTimes(1);
    });
    expect(useStudyTimerStore.getState().sessionId).toBeNull();
    expect(useStudyTimerStore.getState().todaySummary.combined_minutes).toBe(87);
  });

  it("saves accumulated duration on logout once and guards cross-tab double counting", async () => {
    vi.spyOn(api, "recoverStudySessionApi").mockResolvedValue({
      session: makeSessionItem({ accumulated_seconds: 1800, status: "studying" }),
      today: DEFAULT_TODAY,
      already_ended: false,
    });
    const endSpy = vi.spyOn(api, "endStudySessionApi").mockResolvedValue({
      session: makeSessionItem({ status: "ended", accumulated_seconds: 1800, duration_minutes: 30 }),
      today: { ...DEFAULT_TODAY, automatic_minutes: 42, combined_minutes: 72 },
      already_ended: false,
    });

    render(
      <MemoryRouter initialEntries={["/learn/trees"]}>
        <Routes>
          <Route path="*" element={<NavTestHarness />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(useStudyTimerStore.getState().sessionId).toBe("sess-uuid-1");
    });

    // Simulate logout -> calls endSession once and resets store
    await act(async () => {
      await useStudyTimerStore.getState().resetForLogout();
      await useStudyTimerStore.getState().resetForLogout();
    });
    expect(endSpy).toHaveBeenCalledTimes(1);
    expect(useStudyTimerStore.getState().studentSub).toBeNull();

    // Cross-tab leader guard: second tab sees active lease and skips API calls
    const startSpy = vi.spyOn(api, "startStudySessionApi");
    useStudyTimerStore.getState().setAuthenticatedStudent("google-oauth2|multi-tab");
    window.localStorage.setItem(
      "structurax_study_leader_google-oauth2_multi-tab",
      JSON.stringify({
        tabId: "other-leader-tab",
        updatedAt: Date.now(),
        sessionId: "remote-sess-99",
        status: "studying",
        pauseReason: null,
        topicId: "graphs",
        topicTitle: "Graphs",
        accumulatedSecondsBase: 180,
        activeSegmentStartedAtMs: Date.now(),
        today: DEFAULT_TODAY,
      }),
    );

    await act(async () => {
      await useStudyTimerStore.getState().enterStudio("graphs", "Graphs");
    });
    expect(useStudyTimerStore.getState().isLeaderTab).toBe(false);
    expect(startSpy).not.toHaveBeenCalled();
  });
});
