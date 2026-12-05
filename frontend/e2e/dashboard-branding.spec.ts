import { expect, test } from "@playwright/test";
import { authenticateAndOpenRoute, DEFAULT_E2E_STUDENT } from "./helpers/auth-mock";

test("authenticated dashboard branding, theme controls, and responsive navigation", async ({
  page,
}) => {
  await authenticateAndOpenRoute(page, "/dashboard", DEFAULT_E2E_STUDENT);

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.locator('header svg[viewBox="0 0 64 64"]')).toBeVisible();
  await expect(page.locator('aside svg[viewBox="0 0 64 64"]')).toBeVisible();
  await expect(page.locator("header").getByText("Dashboard", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Alice Learner/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByText("C-Engine")).toBeVisible();

  const topicLinks = page.locator("aside:visible a[href^='/learn/']");
  await expect(topicLinks).toHaveCount(12);

  const memoryCategory = page.getByRole("button", { name: /Memory Allocation/ });
  await expect(memoryCategory).toHaveAttribute("aria-expanded", "true");
  await memoryCategory.click();
  await expect(memoryCategory).toHaveAttribute("aria-expanded", "false");
  await memoryCategory.click();
  await expect(memoryCategory).toHaveAttribute("aria-expanded", "true");

  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect
    .poll(() =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--nav-bg-translucent").trim(),
      ),
    )
    .toBe("rgba(227, 238, 255, 0.94)");

  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(() =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--nav-bg-translucent").trim(),
      ),
    )
    .toBe("rgba(13, 20, 33, 0.85)");

  for (const width of [1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() =>
        page.locator("header").evaluate((header) => header.scrollWidth <= header.clientWidth),
      )
      .toBe(true);
  }

  await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("button", { name: "Close navigation" })).toBeVisible();
  await expect(page.locator("aside:visible a[href^='/learn/']")).toHaveCount(12);
});
