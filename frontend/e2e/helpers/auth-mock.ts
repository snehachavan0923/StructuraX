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
    const redirectUri = url.searchParams.get("redirect_uri") || "http://127.0.0.1:5174";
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
    const returnTo = url.searchParams.get("returnTo") || "http://127.0.0.1:5174/";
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
