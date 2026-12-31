import * as React from "react";
import { useLocation } from "react-router-dom";
import { useAuthSession } from "../../auth/Auth0ProviderWithNavigate";
import { CURRICULUM_TOPICS } from "../../data/navigation";
import { useStudyTimerStore } from "../../stores/study-timer-store";

function resolveTopicMeta(pathname: string): { topicId: string; topicTitle: string } | null {
  if (!pathname.startsWith("/learn/")) return null;
  const slug = pathname.replace("/learn/", "").split("/")[0] || "";
  if (!slug) return null;

  for (const cat of CURRICULUM_TOPICS) {
    const sub = cat.subtopics?.find((s) => s.path === pathname || s.id === slug);
    if (sub) {
      return { topicId: sub.id, topicTitle: sub.title };
    }
  }
  return {
    topicId: slug,
    topicTitle: slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
  };
}

export function StudyTimerController() {
  const location = useLocation();
  const { isAuthenticated, user, getAccessToken } = useAuthSession();

  const studentSub = user?.sub ?? null;
  const topicMeta = React.useMemo(() => resolveTopicMeta(location.pathname), [location.pathname]);
  const wasInStudioRef = React.useRef(false);
  const lastActivitySentRef = React.useRef(0);

  const {
    setAuthenticatedStudent,
    enterStudio,
    leaveStudio,
    recordActivity,
    tick,
    pauseSession,
    syncTodaySummary,
    flushPendingOps,
    applyExternalBroadcast,
    handleUnloadKeepalive,
  } = useStudyTimerStore();

  // Bind student identity to timer store
  React.useEffect(() => {
    setAuthenticatedStudent(isAuthenticated && studentSub ? studentSub : null);
  }, [isAuthenticated, setAuthenticatedStudent, studentSub]);

  // Enter / continue / leave studio lifecycle
  React.useEffect(() => {
    if (!isAuthenticated || !studentSub) {
      wasInStudioRef.current = false;
      return;
    }

    if (topicMeta) {
      wasInStudioRef.current = true;
      void enterStudio(topicMeta.topicId, topicMeta.topicTitle);
    } else if (wasInStudioRef.current) {
      wasInStudioRef.current = false;
      void leaveStudio();
    } else {
      // Non-studio boot (e.g. opened /dashboard after crash/close): finalize any lingering session
      void syncTodaySummary();
    }
  }, [enterStudio, isAuthenticated, leaveStudio, studentSub, syncTodaySummary, topicMeta]);

  // 1-second timestamp tick & 2-minute idle check
  React.useEffect(() => {
    if (!isAuthenticated || !studentSub) return;
    const intervalId = window.setInterval(() => {
      void tick();
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isAuthenticated, studentSub, tick]);

  // User DOM activity & tab visibility listeners (no timer resets from background animations)
  React.useEffect(() => {
    if (!isAuthenticated || !studentSub || !topicMeta) return;

    const handleUserEvent = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastActivitySentRef.current < 1000) return;
      lastActivitySentRef.current = now;
      recordActivity(now);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        void pauseSession("hidden");
      } else {
        // Tab returned to foreground; wait for genuine activity to resume
        lastActivitySentRef.current = 0;
      }
    };

    const handleBlur = () => {
      if (document.hidden) {
        void pauseSession("hidden");
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];
    for (const evt of events) {
      window.addEventListener(evt, handleUserEvent, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleUserEvent);
      }
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isAuthenticated, pauseSession, recordActivity, studentSub, topicMeta]);

  // Online sync recovery & unexpected unload protection
  React.useEffect(() => {
    if (!isAuthenticated || !studentSub) return;

    const onOnline = () => {
      void flushPendingOps();
    };
    const onUnload = () => {
      void getAccessToken().then((token) => {
        handleUnloadKeepalive(token);
      });
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [flushPendingOps, getAccessToken, handleUnloadKeepalive, isAuthenticated, studentSub]);

  // Cross-tab BroadcastChannel + storage fallback coordination
  React.useEffect(() => {
    if (!isAuthenticated || !studentSub) return;
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("structurax_study_timer_v1");
      channel.onmessage = (event) => {
        const data = event.data as {
          type?: string;
          sub?: string;
          payload?: Parameters<typeof applyExternalBroadcast>[0];
        };
        if (data?.type === "TIMER_SYNC" && data.sub === studentSub && data.payload) {
          applyExternalBroadcast(data.payload);
        }
      };
    }

    const onStorage = (event: StorageEvent) => {
      if (!event.key?.startsWith("structurax_study_leader_") || !event.newValue) return;
      try {
        const payload = JSON.parse(event.newValue) as Parameters<typeof applyExternalBroadcast>[0];
        applyExternalBroadcast(payload);
      } catch {
        // ignore malformed payload
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [applyExternalBroadcast, isAuthenticated, studentSub]);

  return null;
}
