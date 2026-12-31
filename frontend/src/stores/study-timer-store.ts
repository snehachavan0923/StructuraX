import { create } from "zustand";
import {
  endStudySessionApi,
  fetchCurrentStudySession,
  getApiBaseUrl,
  heartbeatStudySessionApi,
  pauseStudySessionApi,
  recoverStudySessionApi,
  resumeStudySessionApi,
  startStudySessionApi,
  type StudySessionItem,
  type TodayStudySummaryItem,
} from "../lib/api";

export type StudyTimerStatus = "ready" | "studying" | "paused" | "idle";
export type PauseReason = "hidden" | "idle" | "manual" | "follower" | null;

export const IDLE_TIMEOUT_MS = 120_000;
export const HEARTBEAT_INTERVAL_MS = 30_000;
export const LEADER_LEASE_TTL_MS = 10_000;

interface PendingSessionOp {
  sessionId: string;
  action: "pause" | "end";
  reason?: "paused" | "idle";
  idempotencyKey: string;
  queuedAtIso: string;
}

interface RecoverySnapshot {
  sessionId: string;
  status: StudyTimerStatus;
  topicId: string | null;
  topicTitle: string | null;
  accumulatedSecondsBase: number;
  activeSegmentStartedAtMs: number | null;
  lastActivityAtMs: number;
  pendingOps: PendingSessionOp[];
}

interface LeaderLeasePayload {
  tabId: string;
  updatedAt: number;
  sessionId: string | null;
  status: StudyTimerStatus;
  pauseReason: PauseReason;
  topicId: string | null;
  topicTitle: string | null;
  accumulatedSecondsBase: number;
  activeSegmentStartedAtMs: number | null;
  today: TodayStudySummaryItem;
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const TAB_ID = makeUuid();

function subKey(sub: string): string {
  return sub.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
}

function recoveryStorageKey(sub: string): string {
  return `structurax_study_recovery_${subKey(sub)}`;
}

function leaderStorageKey(sub: string): string {
  return `structurax_study_leader_${subKey(sub)}`;
}

function emptyToday(): TodayStudySummaryItem {
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return {
    study_date: iso,
    automatic_minutes: 0,
    manual_minutes: 0,
    combined_minutes: 0,
  };
}

function safeReadJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

let broadcastChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel("structurax_study_timer_v1");
  }
  return broadcastChannel;
}

function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export { formatTimerClock };

export interface StudyTimerState {
  studentSub: string | null;
  sessionId: string | null;
  status: StudyTimerStatus;
  pauseReason: PauseReason;
  topicId: string | null;
  topicTitle: string | null;
  accumulatedSecondsBase: number;
  activeSegmentStartedAtMs: number | null;
  lastActivityAtMs: number;
  lastHeartbeatSentAtMs: number;
  displaySeconds: number;
  todaySummary: TodayStudySummaryItem;
  isLeaderTab: boolean;
  syncPending: boolean;
  syncNotice: string | null;
  studyDataVersion: number;

  // Actions
  setAuthenticatedStudent: (sub: string | null) => void;
  enterStudio: (topicId: string, topicTitle: string) => Promise<void>;
  leaveStudio: () => Promise<void>;
  recordActivity: (nowMs?: number) => void;
  tick: (nowMs?: number) => Promise<void>;
  pauseSession: (reason: "hidden" | "idle" | "manual") => Promise<void>;
  resumeSession: (forceManual?: boolean) => Promise<void>;
  endSession: () => Promise<void>;
  syncTodaySummary: () => Promise<void>;
  flushPendingOps: () => Promise<void>;
  applyExternalBroadcast: (payload: LeaderLeasePayload) => void;
  handleUnloadKeepalive: (token: string | null) => void;
  resetForLogout: () => Promise<void>;
}

let inFlightTransition: Promise<void> | null = null;
async function serialize<T>(fn: () => Promise<T>): Promise<T> {
  while (inFlightTransition) {
    await inFlightTransition;
  }
  const promise = fn();
  inFlightTransition = promise.then(
    () => undefined,
    () => undefined,
  );
  try {
    return await promise;
  } finally {
    inFlightTransition = null;
  }
}

let activeWebLockRelease: (() => void) | null = null;
function acquireWebLock(sub: string): void {
  if (typeof navigator === "undefined" || !navigator.locks?.request || activeWebLockRelease) {
    return;
  }
  const lockName = `structurax_study_timer_lock_${subKey(sub)}`;
  void navigator.locks.request(lockName, { ifAvailable: true }, (lock) => {
    if (!lock) return Promise.resolve();
    return new Promise<void>((resolve) => {
      activeWebLockRelease = () => {
        activeWebLockRelease = null;
        resolve();
      };
    });
  });
}

function releaseWebLock(): void {
  if (activeWebLockRelease) {
    activeWebLockRelease();
  }
}

function tryAcquireLeaderLease(sub: string, state: StudyTimerState): boolean {
  const now = Date.now();
  const existing = safeReadJson<LeaderLeasePayload>(leaderStorageKey(sub));
  if (existing && existing.tabId !== TAB_ID && now - existing.updatedAt < LEADER_LEASE_TTL_MS) {
    return false;
  }
  acquireWebLock(sub);
  const payload: LeaderLeasePayload = {
    tabId: TAB_ID,
    updatedAt: now,
    sessionId: state.sessionId,
    status: state.status,
    pauseReason: state.pauseReason,
    topicId: state.topicId,
    topicTitle: state.topicTitle,
    accumulatedSecondsBase: state.accumulatedSecondsBase,
    activeSegmentStartedAtMs: state.activeSegmentStartedAtMs,
    today: state.todaySummary,
  };
  safeWriteJson(leaderStorageKey(sub), payload);
  getChannel()?.postMessage({ type: "TIMER_SYNC", sub, payload });
  return true;
}

function releaseLeaderLease(sub: string): void {
  releaseWebLock();
  const existing = safeReadJson<LeaderLeasePayload>(leaderStorageKey(sub));
  if (existing && existing.tabId === TAB_ID) {
    safeRemove(leaderStorageKey(sub));
  }
}

function persistRecoverySnapshot(sub: string, state: StudyTimerState, extraOp?: PendingSessionOp): void {
  const prev = safeReadJson<RecoverySnapshot>(recoveryStorageKey(sub));
  const pendingOps = [...(prev?.pendingOps ?? [])];
  if (extraOp) {
    pendingOps.push(extraOp);
  }
  if (!state.sessionId && pendingOps.length === 0) {
    safeRemove(recoveryStorageKey(sub));
    return;
  }
  const snap: RecoverySnapshot = {
    sessionId: state.sessionId || extraOp?.sessionId || "",
    status: state.status,
    topicId: state.topicId,
    topicTitle: state.topicTitle,
    accumulatedSecondsBase: state.accumulatedSecondsBase,
    activeSegmentStartedAtMs: state.activeSegmentStartedAtMs,
    lastActivityAtMs: state.lastActivityAtMs,
    pendingOps,
  };
  safeWriteJson(recoveryStorageKey(sub), snap);
}

function computeLiveSeconds(state: Pick<StudyTimerState, "status" | "accumulatedSecondsBase" | "activeSegmentStartedAtMs">, nowMs: number): number {
  if (state.status !== "studying" || state.activeSegmentStartedAtMs === null) {
    return state.accumulatedSecondsBase;
  }
  const delta = Math.max(0, Math.floor((nowMs - state.activeSegmentStartedAtMs) / 1000));
  return state.accumulatedSecondsBase + delta;
}

function applyServerSession(
  set: (partial: Partial<StudyTimerState>) => void,
  get: () => StudyTimerState,
  sess: StudySessionItem | null,
  today: TodayStudySummaryItem,
  opts?: { pauseReason?: PauseReason; bumpDataVersion?: boolean },
): void {
  const now = Date.now();
  const sub = get().studentSub;
  if (!sess || sess.status === "ended") {
    set({
      sessionId: null,
      status: "ready",
      pauseReason: null,
      accumulatedSecondsBase: 0,
      activeSegmentStartedAtMs: null,
      displaySeconds: 0,
      todaySummary: today,
      syncPending: false,
      syncNotice: null,
      studyDataVersion: opts?.bumpDataVersion
        ? get().studyDataVersion + 1
        : get().studyDataVersion,
    });
    if (sub) {
      persistRecoverySnapshot(sub, get());
      releaseLeaderLease(sub);
    }
    return;
  }

  const nextStatus: StudyTimerStatus =
    sess.status === "studying"
      ? "studying"
      : sess.status === "idle"
        ? "idle"
        : "paused";

  const nextState: Partial<StudyTimerState> = {
    sessionId: sess.id,
    status: nextStatus,
    pauseReason: nextStatus === "studying" ? null : (opts?.pauseReason ?? (nextStatus === "idle" ? "idle" : "manual")),
    topicId: sess.topic_id,
    topicTitle: sess.topic_title,
    accumulatedSecondsBase: sess.accumulated_seconds,
    activeSegmentStartedAtMs: nextStatus === "studying" ? now : null,
    displaySeconds: sess.accumulated_seconds,
    lastHeartbeatSentAtMs: now,
    todaySummary: today,
    syncPending: false,
    syncNotice: null,
  };
  set(nextState);
  if (sub) {
    const full = get();
    persistRecoverySnapshot(sub, full);
    if (full.isLeaderTab) {
      tryAcquireLeaderLease(sub, full);
    }
  }
}

export const useStudyTimerStore = create<StudyTimerState>()((set, get) => ({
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
  todaySummary: emptyToday(),
  isLeaderTab: true,
  syncPending: false,
  syncNotice: null,
  studyDataVersion: 0,

  setAuthenticatedStudent: (sub) => {
    const prev = get().studentSub;
    if (prev === sub) return;
    if (prev) releaseLeaderLease(prev);
    set({
      studentSub: sub,
      sessionId: null,
      status: "ready",
      pauseReason: null,
      topicId: null,
      topicTitle: null,
      accumulatedSecondsBase: 0,
      activeSegmentStartedAtMs: null,
      displaySeconds: 0,
      todaySummary: emptyToday(),
      isLeaderTab: true,
      syncPending: false,
      syncNotice: null,
    });
  },

  flushPendingOps: async () => {
    const sub = get().studentSub;
    if (!sub) return;
    const snap = safeReadJson<RecoverySnapshot>(recoveryStorageKey(sub));
    if (!snap?.pendingOps?.length) return;
    const remaining: PendingSessionOp[] = [];
    for (const op of snap.pendingOps) {
      try {
        if (op.action === "end") {
          const res = await endStudySessionApi(op.sessionId, {
            idempotency_key: op.idempotencyKey,
          });
          set({ todaySummary: res.today, studyDataVersion: get().studyDataVersion + 1 });
        } else {
          await pauseStudySessionApi(op.sessionId, {
            reason: op.reason ?? "paused",
            idempotency_key: op.idempotencyKey,
          });
        }
      } catch {
        remaining.push(op);
      }
    }
    safeWriteJson(recoveryStorageKey(sub), { ...snap, pendingOps: remaining });
    set({
      syncPending: remaining.length > 0,
      syncNotice: remaining.length > 0 ? "Offline — study session queued to sync." : null,
    });
  },

  syncTodaySummary: async () => {
    const sub = get().studentSub;
    if (!sub) return;
    await get().flushPendingOps();
    try {
      const recovery = safeReadJson<RecoverySnapshot>(recoveryStorageKey(sub));
      const lease = safeReadJson<LeaderLeasePayload>(leaderStorageKey(sub));
      const hasLiveRemoteLeader =
        lease && lease.tabId !== TAB_ID && Date.now() - lease.updatedAt < LEADER_LEASE_TTL_MS;

      if (!hasLiveRemoteLeader) {
        const recovered = await recoverStudySessionApi({
          finalize: true,
          client_last_activity_at: recovery?.lastActivityAtMs
            ? new Date(recovery.lastActivityAtMs).toISOString()
            : null,
        });
        if (recovered.session) {
          applyServerSession(set, get, null, recovered.today, { bumpDataVersion: true });
          return;
        }
        set({ todaySummary: recovered.today });
        return;
      }

      const res = await fetchCurrentStudySession();
      set({ todaySummary: res.today });
    } catch {
      // Keep existing cached summary if offline
    }
  },

  enterStudio: async (topicId, topicTitle) => {
    await serialize(async () => {
      const state = get();
      const sub = state.studentSub;
      if (!sub) return;

      await get().flushPendingOps();

      // Web Locks check + localStorage leader lease so multiple tabs don't double-count
      const hasLeader = tryAcquireLeaderLease(sub, state);
      if (!hasLeader) {
        const lease = safeReadJson<LeaderLeasePayload>(leaderStorageKey(sub));
        set({
          isLeaderTab: false,
          sessionId: lease?.sessionId ?? state.sessionId,
          status: lease?.status ?? "paused",
          pauseReason: "follower",
          topicId,
          topicTitle,
          accumulatedSecondsBase: lease?.accumulatedSecondsBase ?? state.accumulatedSecondsBase,
          activeSegmentStartedAtMs: lease?.activeSegmentStartedAtMs ?? null,
          todaySummary: lease?.today ?? state.todaySummary,
        });
        return;
      }

      set({ isLeaderTab: true, topicId, topicTitle, lastActivityAtMs: Date.now() });

      // Continue existing in-memory active session seamlessly when navigating between topics
      if (state.sessionId && state.status === "studying") {
        try {
          const hb = await heartbeatStudySessionApi(state.sessionId, {
            topic_id: topicId,
            topic_title: topicTitle,
            idempotency_key: `nav-${Date.now()}-${TAB_ID.slice(0, 6)}`,
          });
          applyServerSession(set, get, hb.session, hb.today);
        } catch {
          persistRecoverySnapshot(sub, get());
        }
        return;
      }

      // Recover any interrupted session from refresh/crash before starting
      const recovery = safeReadJson<RecoverySnapshot>(recoveryStorageKey(sub));
      try {
        const recovered = await recoverStudySessionApi({
          finalize: false,
          client_last_activity_at: recovery?.lastActivityAtMs
            ? new Date(recovery.lastActivityAtMs).toISOString()
            : null,
          topic_id: topicId,
          topic_title: topicTitle,
        });
        if (recovered.session) {
          if (recovered.session.status === "studying") {
            applyServerSession(set, get, recovered.session, recovered.today);
            return;
          }
          const resumed = await resumeStudySessionApi(recovered.session.id, {
            topic_id: topicId,
            topic_title: topicTitle,
            idempotency_key: `resume-${Date.now()}`,
          });
          applyServerSession(set, get, resumed.session, resumed.today);
          return;
        }

        const started = await startStudySessionApi({
          topic_id: topicId,
          topic_title: topicTitle,
        });
        applyServerSession(set, get, started.session, started.today);
      } catch {
        // Offline fallback: preserve local clock until backend reconnects
        const now = Date.now();
        set({
          status: "studying",
          pauseReason: null,
          activeSegmentStartedAtMs: now,
          lastActivityAtMs: now,
          syncPending: true,
          syncNotice: "Offline — tracking locally until connection restores.",
        });
      }
    });
  },

  leaveStudio: async () => {
    await serialize(async () => {
      const state = get();
      const sub = state.studentSub;
      if (!sub) return;

      // Only the leader tab (or un-leased recovery) stops/saves when leaving the studio
      if (!state.isLeaderTab) {
        set({ pauseReason: null });
        return;
      }

      if (!state.sessionId) {
        try {
          const recovered = await recoverStudySessionApi({ finalize: true });
          applyServerSession(set, get, null, recovered.today, { bumpDataVersion: true });
        } catch {
          // Safe noop if offline
        }
        return;
      }

      const targetSessionId = state.sessionId;
      const idempotencyKey = `end-leave-${Date.now()}-${TAB_ID.slice(0, 6)}`;
      try {
        const res = await endStudySessionApi(targetSessionId, {
          idempotency_key: idempotencyKey,
        });
        applyServerSession(set, get, null, res.today, { bumpDataVersion: true });
      } catch {
        persistRecoverySnapshot(sub, get(), {
          sessionId: targetSessionId,
          action: "end",
          idempotencyKey,
          queuedAtIso: new Date().toISOString(),
        });
        set({
          sessionId: null,
          status: "ready",
          pauseReason: null,
          activeSegmentStartedAtMs: null,
          accumulatedSecondsBase: 0,
          displaySeconds: 0,
          syncPending: true,
          syncNotice: "Offline — session saved locally and queued to sync.",
        });
        releaseLeaderLease(sub);
      }
    });
  },

  recordActivity: (nowMs = Date.now()) => {
    const state = get();
    if (!state.studentSub) return;

    // If this tab wasn't leader because another tab went hidden, try to take leadership
    if (!state.isLeaderTab) {
      const acquired = tryAcquireLeaderLease(state.studentSub, state);
      if (!acquired) return;
      set({ isLeaderTab: true });
    }

    set({ lastActivityAtMs: nowMs });

    // Auto-resume when returning from idle or hidden tab on activity
    if (
      (state.status === "idle" || state.status === "paused") &&
      (state.pauseReason === "idle" || state.pauseReason === "hidden")
    ) {
      void get().resumeSession(false);
    }
  },

  tick: async (nowMs = Date.now()) => {
    const state = get();
    const sub = state.studentSub;
    if (!sub) return;

    if (!state.isLeaderTab) {
      // Check if leader expired (tab closed or yielded)
      const lease = safeReadJson<LeaderLeasePayload>(leaderStorageKey(sub));
      if (!lease || nowMs - lease.updatedAt >= LEADER_LEASE_TTL_MS) {
        if (tryAcquireLeaderLease(sub, state)) {
          set({ isLeaderTab: true });
        }
      } else {
        set({
          displaySeconds: computeLiveSeconds(lease, nowMs),
          status: lease.status,
          todaySummary: lease.today,
        });
      }
      return;
    }

    if (state.status !== "studying") return;

    // Enforce 2-minute idle pause strictly using timestamps
    if (nowMs - state.lastActivityAtMs >= IDLE_TIMEOUT_MS) {
      await get().pauseSession("idle");
      return;
    }

    const liveSecs = computeLiveSeconds(state, nowMs);
    set({ displaySeconds: liveSecs });
    tryAcquireLeaderLease(sub, { ...state, displaySeconds: liveSecs });

    if (state.sessionId && nowMs - state.lastHeartbeatSentAtMs >= HEARTBEAT_INTERVAL_MS) {
      try {
        const res = await heartbeatStudySessionApi(state.sessionId, {
          topic_id: state.topicId,
          topic_title: state.topicTitle,
          idempotency_key: `hb-${nowMs}-${TAB_ID.slice(0, 6)}`,
        });
        if (res.session) {
          set({
            accumulatedSecondsBase: res.session.accumulated_seconds,
            activeSegmentStartedAtMs: Date.now(),
            lastHeartbeatSentAtMs: Date.now(),
            todaySummary: res.today,
            syncPending: false,
            syncNotice: null,
          });
          persistRecoverySnapshot(sub, get());
        }
      } catch {
        set({
          lastHeartbeatSentAtMs: Date.now(),
          syncPending: true,
          syncNotice: "Connection interrupted — active timer buffered safely.",
        });
      }
    }
  },

  pauseSession: async (reason) => {
    await serialize(async () => {
      const state = get();
      const sub = state.studentSub;
      if (!sub || !state.sessionId || state.status === "ready") return;
      if (state.status !== "studying" && state.pauseReason === reason) return;

      const frozen = computeLiveSeconds(state, Date.now());
      const nextStatus: StudyTimerStatus = reason === "idle" ? "idle" : "paused";
      set({
        status: nextStatus,
        pauseReason: reason,
        accumulatedSecondsBase: frozen,
        activeSegmentStartedAtMs: null,
        displaySeconds: frozen,
      });

      if (reason === "hidden") {
        releaseLeaderLease(sub);
      } else {
        tryAcquireLeaderLease(sub, get());
      }

      const idempotencyKey = `pause-${reason}-${Date.now()}-${TAB_ID.slice(0, 6)}`;
      try {
        const res = await pauseStudySessionApi(state.sessionId, {
          reason: reason === "idle" ? "idle" : "paused",
          idempotency_key: idempotencyKey,
        });
        applyServerSession(set, get, res.session, res.today, { pauseReason: reason });
      } catch {
        persistRecoverySnapshot(sub, get(), {
          sessionId: state.sessionId,
          action: "pause",
          reason: reason === "idle" ? "idle" : "paused",
          idempotencyKey,
          queuedAtIso: new Date().toISOString(),
        });
        set({ syncPending: true });
      }
    });
  },

  resumeSession: async (forceManual = true) => {
    await serialize(async () => {
      const state = get();
      const sub = state.studentSub;
      if (!sub) return;
      if (!tryAcquireLeaderLease(sub, state)) return;
      set({ isLeaderTab: true });

      const now = Date.now();
      set({ lastActivityAtMs: now });

      if (!state.sessionId) {
        if (state.topicId) {
          try {
            const started = await startStudySessionApi({
              topic_id: state.topicId,
              topic_title: state.topicTitle,
            });
            applyServerSession(set, get, started.session, started.today);
          } catch {
            // ignore
          }
        }
        return;
      }

      if (state.status === "studying" && !forceManual) return;

      const idempotencyKey = `resume-${now}-${TAB_ID.slice(0, 6)}`;
      try {
        const res = await resumeStudySessionApi(state.sessionId, {
          topic_id: state.topicId,
          topic_title: state.topicTitle,
          idempotency_key: idempotencyKey,
        });
        applyServerSession(set, get, res.session, res.today);
      } catch {
        set({
          status: "studying",
          pauseReason: null,
          activeSegmentStartedAtMs: now,
          syncPending: true,
        });
      }
    });
  },

  endSession: async () => {
    await get().leaveStudio();
  },

  applyExternalBroadcast: (payload) => {
    const state = get();
    if (!state.studentSub || payload.tabId === TAB_ID) return;
    set({
      isLeaderTab: false,
      sessionId: payload.sessionId,
      status: payload.status,
      pauseReason: payload.pauseReason,
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      accumulatedSecondsBase: payload.accumulatedSecondsBase,
      activeSegmentStartedAtMs: payload.activeSegmentStartedAtMs,
      displaySeconds: computeLiveSeconds(payload, Date.now()),
      todaySummary: payload.today,
    });
  },

  handleUnloadKeepalive: (token) => {
    const state = get();
    const sub = state.studentSub;
    if (!sub || !state.sessionId || !state.isLeaderTab) return;
    const frozen = computeLiveSeconds(state, Date.now());
    persistRecoverySnapshot(sub, {
      ...state,
      accumulatedSecondsBase: frozen,
      lastActivityAtMs: state.lastActivityAtMs,
    });
    releaseLeaderLease(sub);

    if (token && typeof fetch === "function") {
      const url = `${getApiBaseUrl().replace(/\/$/, "")}/study-sessions/${encodeURIComponent(state.sessionId)}/pause`;
      try {
        void fetch(url, {
          method: "POST",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reason: "paused",
            idempotency_key: `unload-${Date.now()}-${TAB_ID.slice(0, 6)}`,
          }),
        });
      } catch {
        // Recovery snapshot handles next boot
      }
    }
  },

  resetForLogout: async () => {
    const state = get();
    const sub = state.studentSub;
    if (state.sessionId && state.isLeaderTab) {
      await get().leaveStudio();
    }
    if (sub) {
      releaseLeaderLease(sub);
    }
    set({
      studentSub: null,
      sessionId: null,
      status: "ready",
      pauseReason: null,
      topicId: null,
      topicTitle: null,
      accumulatedSecondsBase: 0,
      activeSegmentStartedAtMs: null,
      displaySeconds: 0,
      todaySummary: emptyToday(),
      isLeaderTab: true,
      syncPending: false,
      syncNotice: null,
    });
  },
}));
