import { expect, test } from "@playwright/test";

test.describe("StructuraX Phase 1 Complete UI Redesign", () => {
  test("1. Home page visual storytelling, interactive demo & drag-drop", async ({ page }) => {
    await page.goto("/");

    // Verify visual storytelling headline
    await expect(page.getByRole("heading", { name: /Understand DSA Visually/i })).toBeVisible();
    await expect(page.getByText(/Animation-First DSA Learning Platform/i)).toBeVisible();

    // Verify interactive demo canvas
    await expect(page.getByText(/Live Demonstration: Singly Linked List/i)).toBeVisible();

    // Test demo playback controls
    const playButton = page.getByRole("button", { name: "Play animation" });
    await expect(playButton).toBeVisible();
    await playButton.click();
    await expect(page.getByRole("button", { name: "Pause animation" })).toBeVisible();
    await page.getByRole("button", { name: "Pause animation" }).click();

    // Test step forward
    const stepForward = page.getByRole("button", { name: "Step forward" });
    await stepForward.click();
    await expect(page.getByText(/Step 2 of 4/i)).toBeVisible();

    // Test Drag-and-drop / Click-to-place interactive preview
    await expect(page.getByText(/Try It Yourself: Drag-and-Drop Node Insertion/i)).toBeVisible();
    const placeButton = page.getByRole("button", { name: /Click to Place Node/i });
    await placeButton.click();
    await expect(page.getByText(/Node \[ 99 \| • \] successfully wired into position!/i)).toBeVisible();
  });

  test("2. Student Dashboard authentic progress & continue learning", async ({ page }) => {
    await page.goto("/dashboard");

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

  test("3. Curriculum topic discovery without college unit numbering", async ({ page }) => {
    await page.goto("/curriculum");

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

  test("4. Reusable 8-stage Topic Workspace with central canvas & zero C-code pane", async ({ page }) => {
    await page.goto("/learn/singly-linked-list");

    // Verify Stage 1: Learn Concept
    await expect(page.getByRole("heading", { name: "Singly Linked List", exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Node Anatomy in Memory/i)).toBeVisible();

    // Verify all 8 stages are accessible
    await expect(page.getByRole("button", { name: /01 Learn Concept/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /02 Watch Animation/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /03 Try It Yourself/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /04 Predict Step/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /05 Debugging/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /06 Topic Quiz/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /07 AI Tutor/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /08 Progress/i })).toBeVisible();

    // Verify STRICT EXCLUSION: No learner-facing C code inspector pane
    await expect(page.getByText("C Code")).not.toBeVisible();
    await expect(page.getByText("structurax_engine.h")).not.toBeVisible();

    // Navigate to Stage 2: Watch Animation
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Initial List/i)).toBeVisible();
    await expect(page.getByTitle("Reset Animation")).toBeVisible();
    await expect(page.getByTitle("Step Forward")).toBeVisible();
    await page.getByTitle("Step Forward").click();
    await expect(page.getByText("Step 2 of 4: Memory Allocation")).toBeVisible();

    // Navigate to Stage 3: Try It Yourself
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByRole("heading", { name: /Interactive Node Manipulation/i })).toBeVisible();
    await page.getByRole("button", { name: /\+ Insert Front/i }).click();
    await expect(page.getByText(/Inserted node 50 at front/i)).toBeVisible();

    // Navigate to Stage 4: Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await expect(page.getByRole("heading", { name: /Predict the Pointer Destination/i })).toBeVisible();
    await page.getByText("new_node->next = head").click();
    await expect(page.getByText(/Correct! Wiring new_node->next to head ensures/i)).toBeVisible();

    // Navigate to Stage 5: Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await expect(page.getByRole("heading", { name: /Fix the Orphaned Node/i })).toBeVisible();
    const repairBtn = page.getByRole("button", { name: /Repair Pointer/i });
    await repairBtn.click();
    await expect(page.getByText(/Status: Reconnected & Valid/i)).toBeVisible();

    // Navigate to Stage 7: AI Tutor
    await page.getByRole("button", { name: /07 AI Tutor/i }).click();
    await expect(page.getByRole("heading", { name: /AI Learning Assistant/i })).toBeVisible();
    await page.getByText(/Why do we update new_node->next BEFORE head = new_node\?/i).click();
    await expect(page.getByText(/If you updated head = new_node first/i)).toBeVisible();

    // Navigate to Stage 8: Progress
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByRole("heading", { name: /Progress/i })).toBeVisible();
  });

  test("5. Light, Dark, and System theme switching with persistence", async ({ page }) => {
    await page.goto("/");

    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme");

    // Switch to Light theme
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(html).toHaveAttribute("data-theme", "light");

    // Reload and check persistence
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");

    // Switch to Dark theme
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(html).toHaveAttribute("data-theme", "dark");
  });

  test("6. Responsive mobile layout and drawer interaction without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    // Verify no desktop sidebar on mobile
    await expect(page.locator("aside").first()).not.toBeVisible();

    // Open mobile menu
    const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    // Verify navigation drawer
    await expect(page.getByText("StructuraX Navigation")).toBeVisible();
    await page.getByRole("link", { name: "Curriculum", exact: true }).click();
    await expect(page).toHaveURL(/\/curriculum/);

    // Verify no body horizontal overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });
});
