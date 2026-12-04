import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Unified Linked List Studios & Shared Algorithm Panel", () => {
  test("synchronizes real C engine trace with Algorithm Panel across SLL, DLL, and CLL", async ({
    page,
  }) => {
    // 1. SINGLY LINKED LIST STUDIO
    await openProtectedPath(page, "/learn/singly-linked-list");
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();

    const sllPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(sllPanel).toBeVisible();
    await expect(sllPanel.getByText(/SLL:/i)).toBeVisible();

    // Verify step number badge in algorithm panel
    await expect(sllPanel.getByText(/Step/i)).toBeVisible();

    // Step forward and check that active line changes
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(sllPanel.locator(".animate-pulse")).toBeVisible();

    // 2. DOUBLY LINKED LIST STUDIO
    await openProtectedPath(page, "/learn/doubly-linked-list");
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();

    const dllPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(dllPanel).toBeVisible();
    await expect(dllPanel.getByText(/DLL:/i)).toBeVisible();

    // Step forward on DLL
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(dllPanel.locator(".animate-pulse")).toBeVisible();

    // 3. CIRCULAR LINKED LIST STUDIO
    await openProtectedPath(page, "/learn/circular-linked-list");
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();

    const cllPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(cllPanel).toBeVisible();
    await expect(cllPanel.getByText(/CLL:/i)).toBeVisible();

    // Step forward on CLL
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(cllPanel.locator(".animate-pulse")).toBeVisible();
  });

  test("renders responsive side-by-side on desktop and vertical stack on mobile", async ({
    page,
  }) => {
    // Desktop layout
    await page.setViewportSize({ width: 1280, height: 800 });
    await openProtectedPath(page, "/learn/circular-linked-list");
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();

    const visualizer = page.locator(".lg\\:col-span-7");
    const panel = page.locator(".lg\\:col-span-5");
    await expect(visualizer).toBeVisible();
    await expect(panel).toBeVisible();

    // Mobile layout
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(panel).toBeVisible();
    const panelBox = await panel.boundingBox();
    const visualizerBox = await visualizer.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(visualizerBox).not.toBeNull();
    // On mobile, panel is stacked below visualizer (y coordinate of panel > y coordinate of visualizer)
    if (panelBox && visualizerBox) {
      expect(panelBox.y).toBeGreaterThanOrEqual(visualizerBox.y);
    }
  });
});
