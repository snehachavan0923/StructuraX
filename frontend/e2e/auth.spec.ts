import { expect, test } from "@playwright/test";
import {
  authenticateAndOpenRoute,
  DEFAULT_E2E_STUDENT,
  installAuth0ProtocolMock,
  SECOND_E2E_STUDENT,
} from "./helpers/auth-mock";

test.describe("Auth0 Google Authentication & Public/Dashboard Separation", () => {
  test("1-2. Unauthenticated / renders Public Home without dashboard sidebar or student data", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Learn Data Structures & Algorithms Visually/i }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Login with Google/i }).first()).toBeVisible();

    // Dashboard sidebar and student progress metrics must not be rendered on /
    await expect(page.locator("aside")).toHaveCount(0);
    await expect(page.getByText("DSA Topics")).not.toBeVisible();
    await expect(page.getByText("Topics in Progress")).not.toBeVisible();
  });

  test("3-4. Clicking Login with Google initiates google-oauth2 PKCE login and redirects to /dashboard", async ({
    page,
  }) => {
    const mock = await installAuth0ProtocolMock(page, DEFAULT_E2E_STUDENT);
    await page.goto("/");

    await page.getByRole("button", { name: /Login with Google/i }).first().click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("DSA Topics")).toBeVisible();

    const authorizeUrls = mock.getAuthorizeUrls();
    expect(authorizeUrls.length).toBeGreaterThan(0);
    expect(authorizeUrls[0].searchParams.get("connection")).toBe("google-oauth2");
    expect(authorizeUrls[0].searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorizeUrls[0].searchParams.get("audience")).toBe("https://api.structurax.app");
  });

  test("5-6. Visiting /dashboard or /learn/heaps unauthenticated requires Google login and restores target route", async ({
    page,
  }) => {
    // 5. Unauthenticated request hits Auth0 /authorize preserving returnTo
    let interceptedUrl: URL | null = null;
    await page.route("https://**.auth0.com/authorize**", async (route) => {
      interceptedUrl = new URL(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body><h1>Auth0 Universal Login Redirect</h1></body></html>",
      });
    });

    await page.goto("/dashboard");
    await expect.poll(() => interceptedUrl !== null).toBe(true);
    expect(interceptedUrl!.searchParams.get("connection")).toBe("google-oauth2");

    // 6. Complete full OAuth callback round-trip targeting a deep DSA route (/learn/heaps)
    await page.unroute("https://**.auth0.com/authorize**");
    await authenticateAndOpenRoute(page, "/learn/heaps", DEFAULT_E2E_STUDENT);
    await expect(page).toHaveURL(/\/learn\/heaps$/);
    await expect(page.getByText(/Stage 01: Learn Heap Concepts/i)).toBeVisible();
  });

  test("7-8. Refreshing /dashboard preserves authenticated session; visiting / shows Dashboard+Logout; Logout returns to /", async ({
    page,
  }) => {
    await authenticateAndOpenRoute(page, "/dashboard", DEFAULT_E2E_STUDENT);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    // 7. Refresh /dashboard preserves authenticated session without bouncing back to Auth0
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText(DEFAULT_E2E_STUDENT.name).first()).toBeVisible();

    // Navigating to / while authenticated shows public home with Dashboard & Logout
    await page.goto("/");
    await expect(page.getByRole("link", { name: /^Dashboard$/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Open Dashboard/i })).toBeVisible();
    await expect(page.locator("aside")).toHaveCount(0);

    // 8. Logout returns to public home / and shows Login with Google again
    await Promise.all([
      page.waitForResponse((res) => res.url().includes("/v2/logout")),
      page.getByRole("button", { name: /Logout/i }).click(),
    ]);
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
    await expect(page.getByRole("button", { name: /Login with Google/i }).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("9. Real reload restores bookmarks, topic progress, activity, and last active topic", async ({
    page,
  }) => {
    await installAuth0ProtocolMock(page);
    await authenticateAndOpenRoute(page, "/dashboard", DEFAULT_E2E_STUDENT);

    await page.getByRole("button", { name: "Save topic" }).first().click();
    await expect(page.getByText("Saved Topics").locator("..").getByText("1", { exact: true })).toBeVisible();

    await page.goto("/learn/singly-linked-list");
    await page.getByRole("button", { name: "Mark Lesson Complete" }).click();
    await page.goto("/dashboard");

    await expect(page.getByText("Singly Linked List", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("1 topic practiced this session")).toBeVisible();
    await expect(page.getByText("Static & Dynamic Memory", { exact: true }).first()).toBeVisible();

    await page.reload();
    await page.waitForURL((url) => url.pathname === "/dashboard");

    await expect(page.getByText("1 topic practiced this session")).toBeVisible();
    await expect(page.getByText("Singly Linked List", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Static & Dynamic Memory", { exact: true }).first()).toBeVisible();
  });

  test("10. Switching Google accounts isolates per-student progress and never leaks previous user data", async ({
    page,
  }) => {
    const mock = await installAuth0ProtocolMock(page, DEFAULT_E2E_STUDENT);
    mock.seedServerProgress(DEFAULT_E2E_STUDENT.sub, {
      saved_topics: ["heaps", "graphs"],
      topics: {
        heaps: {
          completed_stages: ["concept", "watch"],
          topic_details: {
            stagesVisited: ["concept", "watch"],
            conceptsStudied: ["intro"],
            animationsWatched: [],
            tryItOperations: [],
            predictionsSolved: [],
            debuggingSolved: [],
            quizScore: 4,
            quizTotal: 5,
            tutorQuestionsAsked: [],
          },
        },
      },
    });
    mock.seedServerProgress(SECOND_E2E_STUDENT.sub, {
      saved_topics: [],
      topics: {},
    });

    // Log in as Alice and verify Alice's synced stage progress on /dashboard
    await page.goto("/dashboard");
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 15000 });
    await expect(page.getByText(DEFAULT_E2E_STUDENT.name).first()).toBeVisible();
    await expect(page.getByText("1 topic practiced this session")).toBeVisible();

    // Logout Alice
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });

    // Switch account to Bob and log back in
    mock.setStudent(SECOND_E2E_STUDENT);
    await page.getByRole("button", { name: /Login with Google/i }).first().click();
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 15000 });
    await expect(page.getByText(SECOND_E2E_STUDENT.name).first()).toBeVisible();

    // Bob must have 0 topics in progress (no Alice data leaked)
    await expect(page.getByText("Start an interactive topic to begin tracking stages.")).toBeVisible();
  });

  test("11. Backend protected endpoints reject unauthenticated requests with 401", async ({
    request,
  }) => {
    const meResp = await request.get("http://127.0.0.1:8011/api/v1/auth/me");
    expect(meResp.status()).toBe(401);

    const progressResp = await request.get("http://127.0.0.1:8011/api/v1/progress");
    expect(progressResp.status()).toBe(401);

    const execLogsResp = await request.get("http://127.0.0.1:8011/api/v1/progress/executions");
    expect(execLogsResp.status()).toBe(401);
  });
});
