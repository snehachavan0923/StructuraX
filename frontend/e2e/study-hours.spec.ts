import { expect, test } from "@playwright/test";
import {
  DEFAULT_E2E_STUDENT,
  SECOND_E2E_STUDENT,
  installAuth0ProtocolMock,
  openProtectedPath,
} from "./helpers/auth-mock";

function isoDaysAgo(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

test.describe("Dashboard Study Hours Analytics (Segment Tree)", () => {
  test("full CRUD, C11 Segment Tree range query, benchmark, themes, and per-user isolation", async ({
    page,
  }) => {
    const controller = await installAuth0ProtocolMock(page, DEFAULT_E2E_STUDENT);
    await openProtectedPath(page, "/dashboard");

    // Existing cards + new Study Hours Analytics section preserved
    await expect(page.getByText("Topics in Progress")).toBeVisible();
    await expect(page.getByText("Stages Mastered")).toBeVisible();
    await expect(page.getByText("Saved Topics")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Study Hours Analytics" })).toBeVisible();
    await expect(page.getByText("Recommended Learning Path")).toBeVisible();

    // Useful empty state initially
    await expect(page.getByText("No study records yet")).toBeVisible();

    // Add 3 real records: today (2h 0m = 120m), 1 day ago (4h 0m = 240m), 2 days ago (3h 0m = 180m)
    const d0 = isoDaysAgo(0);
    const d1 = isoDaysAgo(1);
    const d2 = isoDaysAgo(2);

    const addRecord = async (date: string, hrs: string, mins: string) => {
      await page.getByLabel("Study Date", { exact: true }).fill(date);
      await page.getByLabel("Study Hours", { exact: true }).fill(hrs);
      await page.getByLabel("Study Minutes", { exact: true }).fill(mins);
      await page.getByRole("button", { name: /Save Study Record/i }).click();
    };

    await addRecord(d2, "3", "0");
    await expect(page.getByText("3h (180 min)")).toBeVisible();

    await addRecord(d1, "4", "0");
    await expect(page.getByText("4h (240 min)")).toBeVisible();

    await addRecord(d0, "2", "0");
    await expect(page.getByText("2h (120 min)")).toBeVisible();

    // Summary shows 9.0h total & 3d streak
    await expect(page.getByText("9.0h", { exact: true })).toBeVisible();
    await expect(page.getByText("3d", { exact: true })).toBeVisible();

    // Date Range Segment Tree query for [d2..d0] = 540 min (9h) executed natively in C11
    await page.getByLabel("Range Start Date").fill(d2);
    await page.getByLabel("Range End Date").fill(d0);
    await page.getByRole("button", { name: /Query Range Sum/i }).click();
    const rangePanel = page.getByTestId("segment-tree-range-result");
    await expect(rangePanel).toBeVisible();
    await expect(rangePanel).toContainText("540 min");
    await expect(rangePanel).toContainText("Range sum");

    // Edit d1 from 4h to 5h -> Range sum updates to 600 min (10h)
    await page.getByRole("button", { name: `Edit record ${d1}` }).click();
    await page.getByLabel("Study Hours", { exact: true }).fill("5");
    await page.getByLabel("Study Minutes", { exact: true }).fill("0");
    await page.getByRole("button", { name: /Update Record/i }).click();
    await expect(page.getByText("5h (300 min)")).toBeVisible();
    await expect(rangePanel).toContainText("600 min");

    // Weekly vs Monthly toggle
    await page.getByRole("button", { name: "Monthly (30d)" }).click();
    await expect(page.getByText("Daily Study Duration (Last 30 Days)")).toBeVisible();
    await page.getByRole("button", { name: "Weekly (7d)" }).click();
    await expect(page.getByText("Daily Study Duration (Last 7 Days)")).toBeVisible();

    // Expand View Algorithm Performance -> runs native C11 benchmark
    await page.getByRole("button", { name: /View Algorithm Performance/i }).click();
    const perfPanel = page.getByTestId("algorithm-performance-panel");
    await expect(perfPanel).toBeVisible();
    await expect(perfPanel).toContainText("O(log n)");
    await expect(perfPanel).toContainText("4096");
    await expect(perfPanel).toContainText("Sums Match 100%");

    // Delete d0 record -> total drops to 8.0h
    await page.getByRole("button", { name: `Delete record ${d0}` }).click();
    await expect(page.getByText("8.0h", { exact: true })).toBeVisible();

    // Switch to Bob and verify Alice's study records do NOT leak to Bob
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL((url) => url.pathname === "/", { timeout: 15000 });
    controller.setStudent(SECOND_E2E_STUDENT);
    await openProtectedPath(page, "/dashboard");
    await expect(page.getByText("No study records yet")).toBeVisible();
  });

  test("renders cleanly in light/dark themes and mobile viewport (375x667)", async ({ page }) => {
    await installAuth0ProtocolMock(page, DEFAULT_E2E_STUDENT);
    await openProtectedPath(page, "/dashboard");

    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByRole("heading", { name: "Study Hours Analytics" })).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });

  test("automatic background study tracking aggregates daily hours across topics without header or topic-session clutter", async ({
    page,
  }) => {
    await installAuth0ProtocolMock(page, DEFAULT_E2E_STUDENT);
    await openProtectedPath(page, "/learn/singly-linked-list");

    // No continuous visible timer in header and no repeated studio notifications
    await expect(page.getByTestId("study-timer-pill")).toHaveCount(0);

    // Confirm background session started via API mock state.
    // Session boot is async (auth resolve -> recover -> start), and openProtectedPath
    // only waits for the URL, so poll until the background session exists.
    let currentBeforeNav: { session: { id?: string; topic_id?: string; status?: string } | null } = {
      session: null,
    };
    await expect
      .poll(
        async () => {
          currentBeforeNav = await page.evaluate(async () => {
            const res = await fetch("/api/v1/study-sessions/current");
            return res.json();
          });
          return currentBeforeNav.session?.topic_id ?? null;
        },
        { timeout: 15000 },
      )
      .toBe("singly-linked-list");
    expect(currentBeforeNav.session?.status).toBe("studying");
    const firstSessionId = currentBeforeNav.session?.id;
    expect(firstSessionId).toBeTruthy();

    // Focus mode auto-collapses the sidebar on studio entry; restore it to reach nav links
    await page.getByRole("button", { name: "Exit focus mode" }).click();

    // Switch topics -> continues the exact same session ID silently
    await page.getByRole("link", { name: "Array & Linked Stacks" }).click();
    await page.waitForURL((url) => url.pathname === "/learn/stacks");
    const currentAfterNav = await page.evaluate(async () => {
      const res = await fetch("/api/v1/study-sessions/current");
      return res.json();
    });
    expect(currentAfterNav.session?.id).toBe(firstSessionId);
    expect(currentAfterNav.session?.status).toBe("studying");

    // Leaving studio to Dashboard stops & saves session silently and shows only combined daily view
    await page.getByRole("link", { name: "Dashboard", exact: true }).click();
    await page.waitForURL((url) => url.pathname === "/dashboard");

    await expect(page.getByTestId("study-timer-pill")).toHaveCount(0);
    await expect(page.getByTestId("study-session-history")).toHaveCount(0);
    await expect(page.getByTestId("today-study-breakdown")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Study Hours Analytics" })).toBeVisible();
  });
});
