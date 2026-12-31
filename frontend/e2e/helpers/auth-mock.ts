import type { Page } from "@playwright/test";

export interface MockGoogleStudent {
  id: number;
  sub: string;
  name: string;
  email: string;
  picture?: string;
}

export const DEFAULT_E2E_STUDENT: MockGoogleStudent = {
  id: 101,
  sub: "google-oauth2|e2e-student-alice",
  name: "Alice Learner",
  email: "alice.learner@gmail.com",
  picture: "",
};

export const SECOND_E2E_STUDENT: MockGoogleStudent = {
  id: 102,
  sub: "google-oauth2|e2e-student-bob",
  name: "Bob Learner",
  email: "bob.learner@gmail.com",
  picture: "",
};

function toBase64Url(input: string): string {
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function buildJwt(payload: Record<string, unknown>): string {
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "e2e-kid" }));
  const body = toBase64Url(JSON.stringify(payload));
  return `${header}.${body}.e2e-mock-signature`;
}

export interface StudentServerState {
  last_visited_topic: { id: string; title: string; path: string } | null;
  recent_activity: unknown[];
  saved_topics: string[];
  topics: Record<string, { completed_stages: string[]; topic_details: Record<string, unknown> }>;
}

export interface AuthMockController {
  setStudent: (student: MockGoogleStudent) => void;
  getAuthorizeUrls: () => URL[];
  seedServerProgress: (sub: string, state: Partial<StudentServerState>) => void;
}

export async function installAuth0ProtocolMock(
  page: Page,
  initialStudent: MockGoogleStudent = DEFAULT_E2E_STUDENT,
): Promise<AuthMockController> {
  let activeStudent = initialStudent;
  let lastNonce = "";
  let clientId = "LODblTGETPxZXpyB0hgVbz1mSYBtbW5Z";
  const authorizeUrls: URL[] = [];
  const progressBySub = new Map<string, StudentServerState>();
  const studyBySub = new Map<
    string,
    Array<{
      id: number;
      study_date: string;
      duration_minutes: number;
      automatic_minutes: number;
      manual_minutes: number;
      updated_at: string;
    }>
  >();
  const studySessionsBySub = new Map<
    string,
    Array<{
      id: string;
      topic_id: string | null;
      topic_title: string | null;
      status: "studying" | "paused" | "idle" | "ended";
      started_at: string;
      last_activity_at: string;
      last_heartbeat_ms: number;
      ended_at: string | null;
      accumulated_seconds: number;
      persisted_minutes: number;
      study_date: string;
    }>
  >();
  let nextStudyRecordId = 1;
  let nextStudySessionSeq = 1;

  const todayLocalIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  };

  const addAutoMinutesForSub = (sub: string, dateIso: string, deltaMinutes: number) => {
    if (deltaMinutes <= 0) return;
    const list = studyBySub.get(sub) || [];
    const idx = list.findIndex((r) => r.study_date === dateIso);
    const nowIso = new Date().toISOString();
    if (idx >= 0) {
      const nextAuto = Math.min(1440, list[idx].automatic_minutes + deltaMinutes);
      list[idx] = {
        ...list[idx],
        automatic_minutes: nextAuto,
        duration_minutes: Math.min(1440, nextAuto + list[idx].manual_minutes),
        updated_at: nowIso,
      };
    } else {
      const capped = Math.min(1440, deltaMinutes);
      list.push({
        id: nextStudyRecordId++,
        study_date: dateIso,
        duration_minutes: capped,
        automatic_minutes: capped,
        manual_minutes: 0,
        updated_at: nowIso,
      });
    }
    studyBySub.set(sub, list);
  };

  const todaySummaryForSub = (sub: string) => {
    const tDate = todayLocalIso();
    const rec = (studyBySub.get(sub) || []).find((r) => r.study_date === tDate);
    return {
      study_date: tDate,
      automatic_minutes: rec?.automatic_minutes ?? 0,
      manual_minutes: rec?.manual_minutes ?? 0,
      combined_minutes: rec?.duration_minutes ?? 0,
    };
  };

  const formatSess = (s: {
    id: string;
    topic_id: string | null;
    topic_title: string | null;
    status: "studying" | "paused" | "idle" | "ended";
    started_at: string;
    last_activity_at: string;
    ended_at: string | null;
    accumulated_seconds: number;
    study_date: string;
  }) => ({
    id: s.id,
    topic_id: s.topic_id,
    topic_title: s.topic_title,
    status: s.status,
    started_at: s.started_at,
    last_activity_at: s.last_activity_at,
    ended_at: s.ended_at,
    accumulated_seconds: s.accumulated_seconds,
    duration_minutes: Math.floor(s.accumulated_seconds / 60),
    study_date: s.study_date,
    source: "automatic" as const,
  });

  const getOrCreateProgress = (sub: string): StudentServerState => {
    let existing = progressBySub.get(sub);
    if (!existing) {
      existing = {
        last_visited_topic: null,
        recent_activity: [],
        saved_topics: [],
        topics: {},
      };
      progressBySub.set(sub, existing);
    }
    return existing;
  };

  await page.route("https://fonts.googleapis.com/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/css", body: "" });
  });

  await page.route("https://**.auth0.com/authorize**", async (route) => {
    const url = new URL(route.request().url());
    authorizeUrls.push(url);
    const state = url.searchParams.get("state") || "";
    const redirectUri = url.searchParams.get("redirect_uri") || "http://localhost:5174";
    lastNonce = url.searchParams.get("nonce") || "";
    clientId = url.searchParams.get("client_id") || clientId;

    const callbackUrl = new URL(redirectUri);
    callbackUrl.searchParams.set("code", `pw-code-${activeStudent.sub}`);
    callbackUrl.searchParams.set("state", state);

    await route.fulfill({
      status: 302,
      headers: {
        Location: callbackUrl.toString(),
      },
    });
  });

  await page.route("https://**.auth0.com/oauth/token", async (route) => {
    const now = Math.floor(Date.now() / 1000);
    const idToken = buildJwt({
      iss: "https://dev-mu18igk8altqzh5d.us.auth0.com/",
      sub: activeStudent.sub,
      aud: clientId,
      iat: now,
      exp: now + 3600,
      nonce: lastNonce || undefined,
      name: activeStudent.name,
      email: activeStudent.email,
      email_verified: true,
      picture: activeStudent.picture || undefined,
    });
    const accessToken = buildJwt({
      iss: "https://dev-mu18igk8altqzh5d.us.auth0.com/",
      sub: activeStudent.sub,
      aud: "https://api.structurax.app",
      iat: now,
      exp: now + 3600,
      scope: "openid profile email",
    });

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        access_token: accessToken,
        id_token: idToken,
        refresh_token: `pw-refresh-${activeStudent.sub}`,
        token_type: "Bearer",
        expires_in: 3600,
        scope: "openid profile email offline_access",
      }),
    });
  });

  await page.route("https://**.auth0.com/v2/logout**", async (route) => {
    const url = new URL(route.request().url());
    const returnTo = url.searchParams.get("returnTo") || "http://localhost:5174/";
    await route.fulfill({
      status: 302,
      headers: {
        Location: returnTo,
      },
    });
  });

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;

    if (path.endsWith("/auth/me")) {
      const nowIso = new Date().toISOString();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: activeStudent.id,
          student_uuid: `00000000-0000-4000-8000-${String(activeStudent.id).padStart(12, "0")}`,
          role: "student",
          account_status: "active",
          auth0_sub: activeStudent.sub,
          email: activeStudent.email,
          email_verified: true,
          name: activeStudent.name,
          picture: activeStudent.picture || null,
          last_login_at: nowIso,
          created_at: nowIso,
          updated_at: nowIso,
        }),
      });
      return;
    }

    if (path.endsWith("/progress/executions")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
      return;
    }

    if (path.includes("/progress/bookmarks")) {
      const topicId = decodeURIComponent(path.split("/progress/bookmarks/")[1] || "");
      const state = getOrCreateProgress(activeStudent.sub);
      if (req.method() === "PUT" && topicId) {
        if (!state.saved_topics.includes(topicId)) {
          state.saved_topics = [...state.saved_topics, topicId];
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: `bookmark-${activeStudent.id}-${topicId}`,
            topic_id: topicId,
            created_at: new Date().toISOString(),
          }),
        });
        return;
      }
      if (req.method() === "DELETE" && topicId) {
        state.saved_topics = state.saved_topics.filter((id) => id !== topicId);
        await route.fulfill({ status: 204, body: "" });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          state.saved_topics.map((topicId) => ({
            id: `bookmark-${activeStudent.id}-${topicId}`,
            topic_id: topicId,
            created_at: new Date().toISOString(),
          })),
        ),
      });
      return;
    }

    if (path.includes("/progress/activities")) {
      const state = getOrCreateProgress(activeStudent.sub);
      if (req.method() === "POST") {
        const payload = req.postDataJSON() as {
          activity_type?: string;
          topic_id?: string;
          description?: string;
          stage_or_operation?: string;
        };
        const activity = {
          id: `activity-${Date.now()}-${Math.random()}`,
          activity_type: payload.activity_type || "learning_activity",
          topic_id: payload.topic_id || null,
          description: payload.description || "Learning activity",
          stage_or_operation: payload.stage_or_operation || null,
          timestamp: new Date().toISOString(),
        };
        state.recent_activity = [
          {
            id: activity.id,
            topicId: activity.topic_id || "",
            topicTitle: activity.topic_id || "Learning",
            stageTitle: activity.stage_or_operation || activity.description,
            timestamp: activity.timestamp,
          },
          ...state.recent_activity,
        ].slice(0, 25);
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(activity),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          state.recent_activity.map((item, index) => {
            const event = item as Record<string, unknown>;
            return {
              id: event.id || `activity-${index}`,
              activity_type: "stage_completed",
              topic_id: event.topicId || null,
              description: event.stageTitle || "Learning activity",
              stage_or_operation: event.stageTitle || null,
              timestamp: event.timestamp || new Date().toISOString(),
            };
          }),
        ),
      });
      return;
    }

    if (path.endsWith("/progress/state") && req.method() === "PUT") {
      const payload = req.postDataJSON() as Partial<StudentServerState>;
      const state = getOrCreateProgress(activeStudent.sub);
      if ("last_visited_topic" in payload) {
        state.last_visited_topic = payload.last_visited_topic ?? null;
      }
      if (Array.isArray(payload.recent_activity)) {
        state.recent_activity = payload.recent_activity;
      }
      if (Array.isArray(payload.saved_topics)) {
        state.saved_topics = payload.saved_topics;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ student_id: activeStudent.id, ...state }),
      });
      return;
    }

    if (path.includes("/progress/topics/")) {
      const topicId = decodeURIComponent(path.split("/progress/topics/")[1] || "");
      const state = getOrCreateProgress(activeStudent.sub);
      if (req.method() === "PUT") {
        const payload = req.postDataJSON() as {
          completed_stages?: string[];
          topic_details?: Record<string, unknown>;
        };
        state.topics[topicId] = {
          completed_stages: payload.completed_stages || [],
          topic_details: payload.topic_details || {},
        };
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            topic_id: topicId,
            completed_stages: state.topics[topicId].completed_stages,
            topic_details: state.topics[topicId].topic_details,
            concepts_viewed: false,
            operations_explored: [],
            interactive_attempts: 0,
            predictions_answered: 0,
            debugging_completed: 0,
            quiz_score: 0,
            quiz_total: 0,
            updated_at: new Date().toISOString(),
          }),
        });
        return;
      }
      if (req.method() === "DELETE") {
        delete state.topics[topicId];
        await route.fulfill({ status: 204, body: "" });
        return;
      }
    }

    if (path.endsWith("/progress")) {
      const state = getOrCreateProgress(activeStudent.sub);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ student_id: activeStudent.id, ...state }),
      });
      return;
    }

    if (path.includes("/study-hours")) {
      const listForStudent = () => {
        const list = studyBySub.get(activeStudent.sub) || [];
        return [...list].sort((a, b) => a.study_date.localeCompare(b.study_date));
      };

      const computeStreak = (byDate: Map<string, number>, todayStr: string): number => {
        const shiftDate = (iso: string, delta: number) => {
          const [y, m, d] = iso.split("-").map(Number);
          const dt = new Date(Date.UTC(y, m - 1, d + delta));
          return dt.toISOString().slice(0, 10);
        };
        let cursor = (byDate.get(todayStr) ?? 0) > 0 ? todayStr : shiftDate(todayStr, -1);
        if ((byDate.get(cursor) ?? 0) <= 0) return 0;
        let streak = 0;
        while ((byDate.get(cursor) ?? 0) > 0) {
          streak += 1;
          cursor = shiftDate(cursor, -1);
        }
        return streak;
      };

      if (path.endsWith("/study-hours/benchmark") && req.method() === "GET") {
        const apiOrigin = new URL(req.url()).origin;
        const resp = await page.request.get(`${apiOrigin}/api/v1/execution/segment-tree/benchmark`);
        await route.fulfill({
          status: resp.status(),
          contentType: "application/json",
          body: await resp.text(),
        });
        return;
      }

      if (path.endsWith("/study-hours/range-query") && req.method() === "POST") {
        const body = req.postDataJSON() as { start_date: string; end_date: string };
        const records = listForStudent();
        const byDate = new Map(records.map((r) => [r.study_date, r.duration_minutes]));
        const toIso = (dt: Date) => dt.toISOString().slice(0, 10);
        const parseUtc = (iso: string) => {
          const [y, m, d] = iso.split("-").map(Number);
          return new Date(Date.UTC(y, m - 1, d));
        };
        const minDate = records.length > 0 && records[0].study_date < body.start_date ? records[0].study_date : body.start_date;
        const maxDate = records.length > 0 && records[records.length - 1].study_date > body.end_date ? records[records.length - 1].study_date : body.end_date;
        const startDt = parseUtc(minDate);
        const endDt = parseUtc(maxDate);
        const timelineMinutes: number[] = [];
        const dayMs = 86400000;
        const totalDays = Math.floor((endDt.getTime() - startDt.getTime()) / dayMs) + 1;
        for (let i = 0; i < totalDays; i++) {
          const iso = toIso(new Date(startDt.getTime() + i * dayMs));
          timelineMinutes.push(byDate.get(iso) ?? 0);
        }
        const leftIdx = Math.floor((parseUtc(body.start_date).getTime() - startDt.getTime()) / dayMs);
        const rightIdx = Math.floor((parseUtc(body.end_date).getTime() - startDt.getTime()) / dayMs);

        const apiOrigin = new URL(req.url()).origin;
        const execResp = await page.request.post(`${apiOrigin}/api/v1/execution/run`, {
          data: {
            topic: "segment_tree",
            operation: 1,
            current_list: timelineMinutes,
            source_vertex: leftIdx,
            target_vertex: rightIdx,
          },
        });
        const trace = (await execResp.json()) as {
          final_state: { result_minutes?: number; tree_array?: number[]; ops_count?: number };
        };
        const rangeSlice = timelineMinutes.slice(leftIdx, rightIdx + 1);
        const totalMinutes = Number(trace.final_state.result_minutes ?? 0);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            start_date: body.start_date,
            end_date: body.end_date,
            total_minutes: totalMinutes,
            total_hours: Math.round((totalMinutes / 60) * 100) / 100,
            days_in_range: rangeSlice.length,
            recorded_days_in_range: rangeSlice.filter((m) => m > 0).length,
            daily_minutes: rangeSlice,
            tree_array: trace.final_state.tree_array ?? [],
            ops_count: Number(trace.final_state.ops_count ?? 0),
            c_engine_trace: trace,
          }),
        });
        return;
      }

      if ((req.method() === "PUT" || req.method() === "POST") && path.endsWith("/study-hours")) {
        const body = req.postDataJSON() as { study_date: string; hours?: number; minutes?: number; duration_minutes?: number };
        const mins = body.duration_minutes ?? (body.hours || 0) * 60 + (body.minutes || 0);
        const list = studyBySub.get(activeStudent.sub) || [];
        const existingIdx = list.findIndex((r) => r.study_date === body.study_date);
        const nowIso = new Date().toISOString();
        let saved;
        if (existingIdx >= 0) {
          const autoMins = list[existingIdx].automatic_minutes;
          list[existingIdx] = {
            ...list[existingIdx],
            manual_minutes: mins,
            duration_minutes: Math.min(1440, autoMins + mins),
            updated_at: nowIso,
          };
          saved = list[existingIdx];
        } else {
          saved = {
            id: nextStudyRecordId++,
            study_date: body.study_date,
            duration_minutes: mins,
            automatic_minutes: 0,
            manual_minutes: mins,
            updated_at: nowIso,
          };
          list.push(saved);
        }
        studyBySub.set(activeStudent.sub, list);
        const src = saved.automatic_minutes > 0 && saved.manual_minutes > 0 ? "mixed" : saved.automatic_minutes > 0 ? "automatic" : "manual";
        await route.fulfill({
          status: req.method() === "POST" ? 201 : 200,
          contentType: "application/json",
          body: JSON.stringify({ ...saved, source: src, hours_decimal: Math.round((saved.duration_minutes / 60) * 100) / 100 }),
        });
        return;
      }

      if (path.includes("/study-hours/") && req.method() === "PATCH") {
        const idNum = Number(path.split("/study-hours/")[1]);
        const body = req.postDataJSON() as { study_date?: string; hours?: number; minutes?: number; duration_minutes?: number };
        const list = studyBySub.get(activeStudent.sub) || [];
        const idx = list.findIndex((r) => r.id === idNum);
        if (idx < 0) {
          await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "Study record not found" }) });
          return;
        }
        const manualMins = body.duration_minutes ?? ((body.hours !== undefined || body.minutes !== undefined) ? (body.hours || 0) * 60 + (body.minutes || 0) : list[idx].manual_minutes);
        list[idx] = {
          ...list[idx],
          study_date: body.study_date ?? list[idx].study_date,
          manual_minutes: manualMins,
          duration_minutes: Math.min(1440, list[idx].automatic_minutes + manualMins),
          updated_at: new Date().toISOString(),
        };
        studyBySub.set(activeStudent.sub, list);
        const src = list[idx].automatic_minutes > 0 && list[idx].manual_minutes > 0 ? "mixed" : list[idx].automatic_minutes > 0 ? "automatic" : "manual";
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ...list[idx], source: src, hours_decimal: Math.round((list[idx].duration_minutes / 60) * 100) / 100 }),
        });
        return;
      }

      if (path.includes("/study-hours/") && req.method() === "DELETE") {
        const idNum = Number(path.split("/study-hours/")[1]);
        const list = studyBySub.get(activeStudent.sub) || [];
        const idx = list.findIndex((r) => r.id === idNum);
        if (idx < 0) {
          await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "Study record not found" }) });
          return;
        }
        if (list[idx].automatic_minutes > 0) {
          list[idx] = {
            ...list[idx],
            manual_minutes: 0,
            duration_minutes: list[idx].automatic_minutes,
            updated_at: new Date().toISOString(),
          };
          studyBySub.set(activeStudent.sub, list);
        } else {
          studyBySub.set(activeStudent.sub, list.filter((r) => r.id !== idNum));
        }
        await route.fulfill({ status: 204, body: "" });
        return;
      }

      if (path.endsWith("/study-hours") && req.method() === "GET") {
        const reqUrl = new URL(req.url());
        const period = reqUrl.searchParams.get("period") === "month" ? "month" : "week";
        const daysCount = period === "month" ? 30 : 7;
        const records = listForStudent();
        const byDate = new Map(records.map((r) => [r.study_date, r.duration_minutes]));
        const now = new Date();
        const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const chartSeries: Array<{ study_date: string; label: string; duration_minutes: number; hours_decimal: number }> = [];
        const periodMinutes: number[] = [];
        for (let i = daysCount - 1; i >= 0; i--) {
          const dt = new Date(todayUtc.getTime() - i * 86400000);
          const iso = dt.toISOString().slice(0, 10);
          const mins = byDate.get(iso) ?? 0;
          periodMinutes.push(mins);
          chartSeries.push({
            study_date: iso,
            label: iso.slice(5),
            duration_minutes: mins,
            hours_decimal: Math.round((mins / 60) * 100) / 100,
          });
        }
        const totalMins = periodMinutes.reduce((a, b) => a + b, 0);
        const allMins = records.reduce((a, r) => a + r.duration_minutes, 0);
        const pos = chartSeries.filter((p) => p.duration_minutes > 0);
        let peak: { study_date: string; duration_minutes: number; hours_decimal: number } | null = null;
        for (const p of pos) {
          if (!peak || p.duration_minutes >= peak.duration_minutes) {
            peak = { study_date: p.study_date, duration_minutes: p.duration_minutes, hours_decimal: p.hours_decimal };
          }
        }
        const todayIsoStr = todayUtc.toISOString().slice(0, 10);
        const sessList = [...(studySessionsBySub.get(activeStudent.sub) || [])].reverse().map(formatSess);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            records: [...records].reverse().map((r) => {
              const src = r.automatic_minutes > 0 && r.manual_minutes > 0 ? "mixed" : r.automatic_minutes > 0 ? "automatic" : "manual";
              return { ...r, source: src, hours_decimal: Math.round((r.duration_minutes / 60) * 100) / 100 };
            }),
            chart_series: chartSeries,
            summary: {
              period,
              total_minutes: totalMins,
              total_hours: Math.round((totalMins / 60) * 100) / 100,
              daily_average_minutes: Math.round((totalMins / daysCount) * 100) / 100,
              daily_average_hours: Math.round((totalMins / daysCount / 60) * 100) / 100,
              recorded_days: pos.length,
              most_productive_day: peak,
              study_streak_days: computeStreak(byDate, todayIsoStr),
              all_time_minutes: allMins,
              segment_tree_array_size: periodMinutes.length,
            },
            today_summary: todaySummaryForSub(activeStudent.sub),
            session_history: sessList,
          }),
        });
        return;
      }
    }

    if (path.includes("/study-sessions")) {
      const list = studySessionsBySub.get(activeStudent.sub) || [];
      const findActive = () => list.find((s) => s.status !== "ended") || null;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();

      const settleDelta = (s: NonNullable<ReturnType<typeof findActive>>) => {
        if (s.status !== "studying") return;
        const delta = Math.min(150, Math.max(0, Math.floor((nowMs - s.last_heartbeat_ms) / 1000)));
        s.accumulated_seconds += delta;
        s.last_heartbeat_ms = nowMs;
        s.last_activity_at = nowIso;
        const targetMins = Math.floor(s.accumulated_seconds / 60);
        const diffMins = targetMins - s.persisted_minutes;
        if (diffMins > 0) {
          addAutoMinutesForSub(activeStudent.sub, s.study_date, diffMins);
          s.persisted_minutes = targetMins;
        }
      };

      if (path.endsWith("/study-sessions/current") && req.method() === "GET") {
        const active = findActive();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session: active ? formatSess(active) : null,
            today: todaySummaryForSub(activeStudent.sub),
            already_ended: false,
          }),
        });
        return;
      }

      if (path.endsWith("/study-sessions/start") && req.method() === "POST") {
        const body = req.postDataJSON() as { topic_id?: string | null; topic_title?: string | null };
        let active = findActive();
        if (active) {
          settleDelta(active);
          active.status = "studying";
          if (body.topic_id) active.topic_id = body.topic_id;
          if (body.topic_title) active.topic_title = body.topic_title;
          active.last_heartbeat_ms = nowMs;
        } else {
          active = {
            id: `00000000-0000-4000-8000-${String(nextStudySessionSeq++).padStart(12, "0")}`,
            topic_id: body.topic_id ?? null,
            topic_title: body.topic_title ?? null,
            status: "studying",
            started_at: nowIso,
            last_activity_at: nowIso,
            last_heartbeat_ms: nowMs,
            ended_at: null,
            accumulated_seconds: 0,
            persisted_minutes: 0,
            study_date: todayLocalIso(),
          };
          list.push(active);
          studySessionsBySub.set(activeStudent.sub, list);
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session: formatSess(active),
            today: todaySummaryForSub(activeStudent.sub),
            already_ended: false,
          }),
        });
        return;
      }

      if (path.endsWith("/study-sessions/recover") && req.method() === "POST") {
        const body = req.postDataJSON() as { finalize?: boolean; topic_id?: string | null; topic_title?: string | null };
        const active = findActive();
        if (active) {
          settleDelta(active);
          if (body.finalize) {
            active.status = "ended";
            active.ended_at = nowIso;
          } else {
            if (body.topic_id) active.topic_id = body.topic_id;
            if (body.topic_title) active.topic_title = body.topic_title;
          }
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session: active ? formatSess(active) : null,
            today: todaySummaryForSub(activeStudent.sub),
            already_ended: false,
          }),
        });
        return;
      }

      const idMatch = path.match(/\/study-sessions\/([^/]+)\/(heartbeat|pause|resume|end)$/);
      if (idMatch && req.method() === "POST") {
        const sessId = decodeURIComponent(idMatch[1]);
        const action = idMatch[2];
        const target = list.find((s) => s.id === sessId);
        if (!target) {
          await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "Study session not found" }) });
          return;
        }
        if (action === "end") {
          const already = target.status === "ended";
          if (!already) {
            settleDelta(target);
            target.status = "ended";
            target.ended_at = nowIso;
          }
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              session: formatSess(target),
              today: todaySummaryForSub(activeStudent.sub),
              already_ended: already,
            }),
          });
          return;
        }
        if (action === "pause") {
          const body = req.postDataJSON() as { reason?: "paused" | "idle" };
          settleDelta(target);
          target.status = body.reason === "idle" ? "idle" : "paused";
        } else if (action === "resume") {
          const body = req.postDataJSON() as { topic_id?: string | null; topic_title?: string | null };
          target.status = "studying";
          target.last_heartbeat_ms = nowMs;
          target.last_activity_at = nowIso;
          if (body.topic_id) target.topic_id = body.topic_id;
          if (body.topic_title) target.topic_title = body.topic_title;
        } else if (action === "heartbeat") {
          const body = req.postDataJSON() as { topic_id?: string | null; topic_title?: string | null };
          settleDelta(target);
          if (body.topic_id) target.topic_id = body.topic_id;
          if (body.topic_title) target.topic_title = body.topic_title;
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session: formatSess(target),
            today: todaySummaryForSub(activeStudent.sub),
            already_ended: false,
          }),
        });
        return;
      }
    }

    // Forward real execution and health requests to FastAPI/C11 engine without mock Bearer tokens
    const headers = { ...req.headers() };
    delete headers["authorization"];
    delete headers["Authorization"];
    await route.continue({ headers });
  });

  return {
    setStudent: (student: MockGoogleStudent) => {
      activeStudent = student;
    },
    getAuthorizeUrls: () => [...authorizeUrls],
    seedServerProgress: (sub: string, partial: Partial<StudentServerState>) => {
      const current = getOrCreateProgress(sub);
      progressBySub.set(sub, {
        ...current,
        ...partial,
      });
    },
  };
}

export async function openProtectedPath(page: Page, targetPath: string): Promise<void> {
  await page.goto(targetPath);
  const expectedPath = targetPath.split("?")[0];
  await page.waitForURL((url) => url.pathname === expectedPath, { timeout: 15000 });
}

export async function authenticateAndOpenRoute(
  page: Page,
  targetPath: string,
  student: MockGoogleStudent = DEFAULT_E2E_STUDENT,
): Promise<AuthMockController> {
  const controller = await installAuth0ProtocolMock(page, student);
  await openProtectedPath(page, targetPath);
  return controller;
}
