import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Studio focus mode & floating AI tutor", () => {
  test("auto-collapses chrome on studio entry and restores on demand", async ({ page }) => {
    await openProtectedPath(page, "/dashboard");

    const sidebarRail = page.locator('[data-ui="app-sidebar"]');
    const header = page.locator("header").first();

    // Outside a studio the full layout is shown
    await expect(sidebarRail).toHaveCSS("width", "256px");
    expect(Math.round((await header.boundingBox())!.height)).toBe(64);

    // Entering a studio auto-engages focus mode: sidebar slides away, header slims
    await page.locator("aside a[href='/learn/singly-linked-list']").first().click();
    await expect(
      page.getByRole("heading", { name: "Singly Linked List", exact: true }).first(),
    ).toBeVisible();
    await expect(sidebarRail).toHaveCSS("width", "0px", { timeout: 5000 });
    await expect.poll(async () => Math.round((await header.boundingBox())!.height)).toBe(44);

    // The essential studio chrome stays available
    await expect(page.locator('[data-ui="stage-navigation"]')).toBeVisible();
    await expect(page.locator('[data-ui="stage-tab"]')).toHaveCount(7);
    await expect(
      page.getByRole("button", { name: /03 Try It Yourself/i }),
    ).toBeVisible();

    // Manual restore brings the full layout back
    await page.getByRole("button", { name: "Exit focus mode" }).click();
    await expect(sidebarRail).toHaveCSS("width", "256px", { timeout: 5000 });
    await expect.poll(async () => Math.round((await header.boundingBox())!.height)).toBe(64);

    // And it can be re-engaged manually
    await page.getByRole("button", { name: "Enter focus mode" }).click();
    await expect(sidebarRail).toHaveCSS("width", "0px", { timeout: 5000 });
    await expect.poll(async () => Math.round((await header.boundingBox())!.height)).toBe(44);
  });

  test("floating AI tutor opens the topic tutor and closes cleanly", async ({ page }) => {
    await openProtectedPath(page, "/learn/circular-linked-list");

    const launcher = page.getByRole("button", { name: "Open AI tutor chat" });
    await expect(launcher).toBeVisible();

    await launcher.click();
    const dialog = page.getByRole("dialog", { name: "AI Tutor" });
    await expect(dialog).toBeVisible();
    await expect(page.getByText(/Circular Linked List Study Tutor/i)).toBeVisible();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();

    // Close button dismisses the panel and the launcher returns
    await page.getByRole("button", { name: "Close AI tutor" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(launcher).toBeVisible();

    // Backdrop click dismisses it too
    await launcher.click();
    await expect(dialog).toBeVisible();
    await page.locator('[data-ui="ai-tutor-backdrop"]').click({ position: { x: 40, y: 40 } });
    await expect(dialog).not.toBeVisible();
    await expect(launcher).toBeVisible();
  });
});
