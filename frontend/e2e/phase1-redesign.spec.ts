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
    await expect(page.getByText("Singly Linked List Concepts")).toBeVisible();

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

    // Navigate to Stage 2: Watch Animation (native C11 trace)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: "05 Insert at Beginning" }).click();
    await expect(page.getByText(/Native C11 Engine • Step 1\/5/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Native C11 Engine • Step 2\/5/i)).toBeVisible();

    // Navigate to Stage 3: Try It Yourself (live C11 engine)
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Native C11 Engine/i)).toBeVisible();
    await page.locator("#sll-val-input").fill("50");
    await page.getByRole("button", { name: "Insert Front" }).click();
    await expect(page.getByText("Current list: [50, 10, 20, 30] (4 nodes)")).toBeVisible();

    // Navigate to Stage 4: Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /head points to 5, and 5->next points to 10/i }).click();
    await expect(page.getByText(/Correct! The new node 5 becomes the first node/i)).toBeVisible();

    // Navigate to Stage 5: Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Update head = newNode after linking newNode->next = head/i }).click();
    await expect(page.getByText(/Correct! Moving head to newNode makes 5/i)).toBeVisible();

    // Navigate to Stage 7: AI Tutor
    await page.getByRole("button", { name: /07 AI Tutor/i }).click();
    await expect(page.getByRole("heading", { name: /Singly Linked List Study Tutor/i })).toBeVisible();
    await page.getByRole("button", { name: /Why do we set new_node->next = head BEFORE/i }).click();
    await expect(page.getByText(/head is your only bookmark to the first node/i)).toBeVisible();

    // Navigate to Stage 8: Progress
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByRole("heading", { name: /Singly Linked List Progress/i })).toBeVisible();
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
