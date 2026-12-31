import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 4: Circular Linked List Complete Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, live C11 operations, circular visualizer, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/circular-linked-list");

    // 1. Verify full-width workspace without right-side Stage Guide
    await expect(
      page.getByRole("heading", { name: "Circular Linked List", exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(page.getByText(/Stage 01: Learn Concept/i)).toBeVisible();

    // 01 Learn Concept: switch lessons & interactive controls
    await page.getByRole("button", { name: /2\. The Single-Node Self-Loop/i }).click();
    await expect(
      page.getByRole("heading", { name: /2\. The Single-Node Self-Loop/i }),
    ).toBeVisible();
    await expect(page.getByText("node->next = node", { exact: true })).toBeVisible();

    // 02 Watch Animation: verify C-engine-driven presets (Insert Back)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 CLL Engine Trace/i)).toBeVisible();

    // Select preset: "Create Single-Node Self-Loop"
    await page.getByRole("tab", { name: /Create Single-Node Self-Loop/i }).click();
    await expect(page.getByText(/Native C11 Engine • Step/i)).toBeVisible();

    // Step through to final step so animation counts as watched
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Self-Loop Invariant/i)).toBeVisible();

    // 03 Try It Yourself: live native C11 engine operations & edge cases
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Try It Yourself Sandbox/i)).toBeVisible();

    // Test Single-node [42] preset
    await page.getByRole("button", { name: "[42] (Self-Loop)" }).click();
    await expect(page.getByText("42", { exact: true })).toBeVisible();
    await expect(page.getByText(/Self-Loop Invariant/i)).toBeVisible();

    // Reset to [10, 20, 30]
    await page.getByRole("button", { name: "[10, 20, 30]" }).click();
    await expect(page.getByText("10", { exact: true })).toBeVisible();
    await expect(page.getByText("20", { exact: true })).toBeVisible();
    await expect(page.getByText("30", { exact: true })).toBeVisible();
    await expect(page.getByText(/tail \(30\)->next = head \(10\)/i)).toBeVisible();

    // Run Insert Front with value 5
    const valueInput = page.locator("#cll-value-input");
    await valueInput.fill("5");
    await page.getByRole("button", { name: "Insert Front", exact: true }).click();
    await expect(page.getByText("5", { exact: true })).toBeVisible();

    // Run Traverse Cycle
    await page.getByRole("button", { name: "Traverse Cycle" }).click();
    await expect(page.getByText(/Step/i).first()).toBeVisible();

    // 04 Predict Step: interactive challenge
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await expect(page.getByText(/Stage 04: Predict Next Pointer Step/i)).toBeVisible();
    // Answer Challenge 1
    const optTailNext = page.getByRole("button", { name: /tail->next must be set to new_node/i });
    await optTailNext.click();
    await expect(page.getByText(/Correct! Circular invariant upheld/i)).toBeVisible();

    // 05 Debugging: Visual Debugging Lab
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await expect(page.getByText(/Stage 05: Visual Debugging Lab/i)).toBeVisible();
    await expect(page.getByText(/Faulty Circular Topology/i)).toBeVisible();

    // Apply repair
    await page.getByRole("button", { name: /Reconnect tail->next = head/i }).click();
    await expect(page.getByText(/Circular topology restored!/i)).toBeVisible();
    await expect(page.getByText(/Repaired Circular Linked List/i)).toBeVisible();

    // 06 Topic Quiz: deterministic mastery test
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await expect(page.getByText(/Stage 06: Circular Linked List Mastery Quiz/i)).toBeVisible();

    // Answer Q1: Back to head node
    await page.getByRole("button", { name: /Back to the head node/i }).click();
    // Answer Q2: Terminating when returning to head
    await page.getByRole("button", { name: /By terminating when the advancing pointer returns to head/i }).click();
    // Answer Q3: Round-Robin scheduling
    await page.getByRole("button", { name: /Round-Robin CPU process scheduling/i }).click();
    // Answer Q4: Points to itself
    await page.getByRole("button", { name: /To itself \(self-loop\)/i }).click();
    // Answer Q5: O(1)
    await page.getByRole("button", { name: "O(1)", exact: true }).click();
    // Answer Q6: Both become NULL
    await page.getByRole("button", { name: /Both head and tail become NULL/i }).click();

    // Submit quiz
    await page.getByRole("button", { name: /Submit Quiz/i }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(100%\)/i)).toBeVisible();

    // AI Tutor: curated prompt exploration
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Circular Linked List Study Tutor/i)).toBeVisible();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();

    // Click first prompt
    await page.getByText(/How does a Circular Linked List fundamentally differ/i).click();
    await expect(page.getByText(/Key Differences Between SLL and CLL/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress: verify learning achievements
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/Circular Linked List Mastery/i)).toBeVisible();
    await expect(page.getByText(/Learning Activities Breakdown/i)).toBeVisible();

    // Filter out expected harmless dev logs
    const realErrors = consoleErrors.filter(
      (err) =>
        !err.includes("Download the React DevTools") &&
        !err.includes("[Fast Refresh]") &&
        !err.includes("favicon.ico"),
    );
    expect(realErrors).toHaveLength(0);
    expect(pageErrors).toHaveLength(0);
  });

  test("verifies responsive mobile layout and dark/light themes", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openProtectedPath(page, "/learn/circular-linked-list");

    // Title visible on mobile
    await expect(
      page.getByRole("heading", { name: "Circular Linked List", exact: true }).first(),
    ).toBeVisible();

    // Theme toggle
    const themeBtn = page.getByRole("button", { name: /Switch to (light|dark) mode/i }).first();
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      await page.waitForTimeout(200);
    }

    // Verify stage navigation via Next button
    await page.getByRole("button", { name: "Next learning stage" }).click();
    await expect(page.getByText(/Native C11 CLL Engine Trace/i)).toBeVisible();
    await page.getByRole("button", { name: "Next learning stage" }).click();
    await expect(page.getByText(/Stage 03: Try It Yourself Sandbox/i)).toBeVisible();

    // Verify no unexpected viewport horizontal overflow
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  });
});
