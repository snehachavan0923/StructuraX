import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test("Light Mode navigation and playback styling remains scoped from Dark Mode", async ({ page }) => {
  await installAuth0ProtocolMock(page);
  await openProtectedPath(page, "/dashboard");
  await page.getByRole("button", { name: "Light", exact: true }).click();

  await expect(page.locator("aside").first()).toHaveCSS("background-color", "rgb(234, 242, 255)");
  await expect(page.locator("header")).toHaveCSS(
    "background-color",
    "rgba(227, 238, 255, 0.94)",
  );

  await openProtectedPath(page, "/learn/stacks");
  await page.getByRole("button", { name: "Mark Lesson Studied" }).click();
  const conceptTab = page.getByRole("button", { name: /01 Learn Concept/ });
  const animationTab = page.getByRole("button", { name: /02 Watch Animation/ });
  const stageNavigation = page.locator('[data-ui="stage-navigation"]');

  await expect(stageNavigation).toHaveCSS("background-color", "rgb(232, 241, 255)");
  await expect(conceptTab).toHaveAttribute("data-completed", "true");
  await expect(conceptTab).toHaveAttribute("aria-current", "step");
  await expect(conceptTab).toHaveCSS("background-color", "rgb(56, 103, 214)");
  await expect(animationTab).toHaveCSS("background-color", "rgb(255, 255, 255)");

  await animationTab.hover();
  await expect(animationTab).toHaveCSS("background-color", "rgb(220, 234, 255)");
  await animationTab.click();
  await expect(page.locator('[data-ui="timeline-controls"]')).toHaveCSS(
    "background-color",
    "rgba(255, 255, 255, 0.96)",
  );

  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("aside").first()).toHaveCSS("background-color", "rgb(13, 20, 33)");
  await expect(animationTab).toHaveCSS("background-color", "rgb(19, 29, 45)");
});
