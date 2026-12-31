import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.describe("StructureX Public Home, Dashboard & Unified Studio UI", () => {
  test("1. Public Home page renders Interactive DSA Universe, 12 topics, and no dashboard sidebar", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Understand Data Structures\./i }),
    ).toBeVisible();
    await expect(page.getByTestId("interactive-dsa-universe")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Login$/i }).first()).toBeVisible();
    await expect(page.locator("aside")).toHaveCount(0);
    await expect(page.getByText("Topics in Progress")).not.toBeVisible();

    // Interactive Hero switching + 8-stage timeline + AlgorithmPanel product preview
    await page.getByRole("tab", { name: "Binary Tree" }).click();
    await expect(
      page.getByRole("img", { name: /Interactive Binary Tree visualization/i }),
    ).toBeVisible();
    await page.getByRole("tab", { name: /04.*Predict Next Step/i }).click();
    await expect(page.getByText(/Forecast pointer mutations before reveal/i)).toBeVisible();
    await expect(page.getByTestId("algorithm-panel")).toBeVisible();
    await expect(page.getByRole("link", { name: /Binary Search Trees/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Hashing/i })).toBeVisible();

    // Verify Light and Dark themes on Public Home Page
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Verify mobile menu & zero horizontal overflow on /
    await page.setViewportSize({ width: 375, height: 667 });
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
    await page.getByRole("button", { name: "Close menu" }).click();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });

  test("2. Authenticated Student Dashboard authentic progress & continue learning", async ({
    page,
  }) => {
    await installAuth0ProtocolMock(page);
    await openProtectedPath(page, "/dashboard");

    // Verify Student Dashboard
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Continue Learning")).toBeVisible();
    await expect(page.getByText("Recommended Learning Path")).toBeVisible();

    // Verify authentic progress cards
    await expect(page.getByText("Topics in Progress")).toBeVisible();
    await expect(page.getByText("Stages Mastered")).toBeVisible();
    await expect(page.getByText("Saved Topics")).toBeVisible();

    // Test bookmark toggle
    const bookmarkButton = page.getByTitle("Save topic").first();
    if (await bookmarkButton.isVisible()) {
      await bookmarkButton.click();
    }
  });

  test("3. Authenticated Curriculum topic discovery without college unit numbering", async ({
    page,
  }) => {
    await installAuth0ProtocolMock(page);
    await openProtectedPath(page, "/curriculum");

    await expect(page.getByRole("heading", { name: "DSA Curriculum" })).toBeVisible();
    await expect(page.getByText(/Topic Discovery Map/i)).toBeVisible();

    // Verify topic naming without "Unit I" or "Unit II"
    await expect(page.getByRole("heading", { name: "Memory Allocation", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Linked Lists", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Stacks", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Trees", exact: true })).toBeVisible();

    // Test Search filter
    const searchInput = page.getByPlaceholder(/Search topics/i);
    await searchInput.fill("Singly Linked List");
    await expect(page.getByRole("main").getByRole("link", { name: "Singly Linked List" })).toBeVisible();
    await searchInput.clear();

    // Test Collapse / Expand
    const memoryCollapse = page.getByText("Memory Allocation").first();
    await memoryCollapse.click(); // collapse
    await memoryCollapse.click(); // re-expand
  });

  test("4. Reusable 8-stage Topic Workspace with central canvas & zero C-code pane", async ({
    page,
  }) => {
    await installAuth0ProtocolMock(page);
    await openProtectedPath(page, "/learn/singly-linked-list");

    // Verify Stage 1: Learn Concept
    await expect(page.getByRole("heading", { name: "Singly Linked List", exact: true }).first()).toBeVisible();
    await expect(page.getByText("Singly Linked List Concepts")).toBeVisible();

    // Verify all 7 stages are accessible
    await expect(page.getByRole("button", { name: /01 Learn Concept/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /02 Watch Animation/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /03 Try It Yourself/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /04 Predict Step/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /05 Debugging/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /06 Topic Quiz/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open AI tutor chat" })).toBeVisible();
    await expect(page.getByRole("button", { name: /07 Progress/i })).toBeVisible();

    // Verify STRICT EXCLUSION: No learner-facing C code inspector pane
    await expect(page.getByText("C Code")).not.toBeVisible();
    await expect(page.getByText("structurax_engine.h")).not.toBeVisible();

    // Navigate to Stage 2: Watch Animation (native C11 trace)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: "05 Insert at Beginning" }).click();
    await expect(page.getByText("Native C11 Trace", { exact: true })).toBeVisible();
    await expect(page.getByText(/Native C11 Engine • Step 1\//i)).toBeVisible();

    // Navigate to Stage 3: Try It Yourself
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText("Current list: [10, 20, 30] (3 nodes)")).toBeVisible();

    // Navigate to Stage 4: Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await expect(page.getByRole("heading", { name: "Predict the Next Pointer Change" })).toBeVisible();

    // Navigate to Stage 5: Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await expect(page.getByRole("tab", { name: "Broken Next Pointer" })).toBeVisible();

    // Navigate to Stage 6: Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /A data value and a next pointer/i }).click();

    // Open AI tutor panel
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByRole("heading", { name: /Singly Linked List Study Tutor/i })).toBeVisible();
    await page.getByRole("button", { name: /Why do we set new_node->next = head BEFORE/i }).click();
    await expect(page.getByText(/head is your only bookmark to the first node/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // Navigate to Stage 7: Progress
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByRole("heading", { name: /Singly Linked List Progress/i })).toBeVisible();
  });

  test("5. Light, Dark, and System theme switching with persistence", async ({ page }) => {
    await page.goto("/");

    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme");

    // Switch to Light theme
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect
      .poll(() =>
        html.evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--background").trim(),
        ),
      )
      .toBe("#f3f7fd");
    await expect
      .poll(() =>
        html.evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--text-muted").trim(),
        ),
      )
      .toBe("#66758a");

    // Reload and check persistence
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");

    // Switch to Dark theme
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() =>
        html.evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--background").trim(),
        ),
      )
      .toBe("#080d16");
    await expect
      .poll(() =>
        html.evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--surface-panel").trim(),
        ),
      )
      .toBe("#131d2d");
    await expect
      .poll(() =>
        html.evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--text-muted").trim(),
        ),
      )
      .toBe("#64748b");
  });

  test("6. Responsive mobile dashboard layout and drawer interaction without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await installAuth0ProtocolMock(page);
    await openProtectedPath(page, "/dashboard");

    // Verify no desktop sidebar on mobile
    await expect(page.locator("aside").first()).not.toBeVisible();

    // Open mobile menu
    const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    // Verify navigation drawer
    await expect(page.getByText("StructureX Navigation")).toBeVisible();
    await page.getByRole("link", { name: "Curriculum", exact: true }).click();
    await expect(page).toHaveURL(/\/curriculum/);

    // Verify no body horizontal overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });
});
