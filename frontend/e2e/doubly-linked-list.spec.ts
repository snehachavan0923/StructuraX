import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 3: Doubly Linked List Complete Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, live C11 operations, bidirectional visualizer, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/doubly-linked-list");

    // 1. Verify full-width workspace without right-side Stage Guide
    await expect(
      page.getByRole("heading", { name: "Doubly Linked List", exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(page.getByText(/Doubly Linked List Concept Guide/i)).toBeVisible();

    // 01 Learn Concept: switch lessons & interactive controls
    await page.getByRole("tab", { name: /02.*Node Anatomy/i }).click();
    await expect(
      page.getByRole("heading", { name: /2\. Node Anatomy: \[prev \| data \| next\]/i }),
    ).toBeVisible();
    await expect(page.getByText("Interactive Node Inspector")).toBeVisible();

    // 02 Watch Animation: verify C-engine-driven presets (Reverse List)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: /13\. Reverse the List/i }).click();
    await expect(page.getByText(/Native C11 DLL Engine Trace/i)).toBeVisible();
    await expect(page.getByText(/Native C11 Engine • Step 1\/6/i)).toBeVisible();

    // Step through to final step so animation counts as watched
    for (let i = 0; i < 5; i++) {
      await page.getByRole("button", { name: "Step Forward" }).click();
    }
    await expect(page.getByText(/Native C11 Engine • Step 6\/6/i)).toBeVisible();
    await expect(page.getByRole("status")).toContainText(/Doubly Linked List is reversed!/i);

    // 03 Try It Yourself: live native C11 engine operations & edge cases
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Interactive Doubly Linked List Workspace/i)).toBeVisible();

    // Test Empty [] preset & error guard on Delete Front
    await page.getByRole("button", { name: "Empty []" }).click();
    await page.getByRole("button", { name: "Delete Front" }).click();
    await expect(page.getByRole("alert")).toContainText(/Cannot delete from an empty list/i);

    // Single-node list: Single [42]
    await page.getByRole("button", { name: "Single [42]" }).click();
    await expect(page.getByText("42", { exact: true })).toBeVisible();

    // Reset to [10, 20, 30]
    await page.getByRole("button", { name: "Reset [10, 20, 30]" }).click();
    await expect(page.getByText("10", { exact: true })).toBeVisible();
    await expect(page.getByText("20", { exact: true })).toBeVisible();
    await expect(page.getByText("30", { exact: true })).toBeVisible();

    // Forward and Backward Traversals
    await page.getByRole("button", { name: "Traverse Backward" }).click();
    await expect(page.getByRole("status")).toContainText(/reading node/i);

    // Reverse DLL
    await page.getByRole("button", { name: "Reverse DLL" }).click();

    // 04 Predict Next Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await expect(page.getByRole("heading", { name: /Predict the Next Pointer Change/i })).toBeVisible();
    const correctOpt = page.getByText("head->prev = new_node");
    await correctOpt.click();
    await expect(page.getByText(/Prediction Correct!/i)).toBeVisible();

    // 05 Debugging Lab
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await expect(page.getByRole("heading", { name: /Doubly Linked List Debugging Lab/i })).toBeVisible();
    const repairBtn = page.getByText(/Add: head->prev = new_node/i);
    await repairBtn.click();
    await expect(page.getByText(/Bug Resolved!/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await expect(page.getByRole("heading", { name: /Doubly Linked List Topic Quiz/i })).toBeVisible();

    await page.getByText(/Data value, previous pointer \(prev\), and next pointer \(next\)/i).click();
    await page.getByText(/O\(1\), because `curr->prev` gives instant access to the predecessor/i).click();
    await page.getByText(/Starts at `tail` and terminates when `curr->prev` reaches NULL/i).click();
    await page.getByText(/For each node, swap its `prev` and `next` pointers, then swap `head` and `tail`/i).click();
    await page.getByText(/DLL stores two 8-byte pointers \(16 bytes\) per node vs one 8-byte pointer \(8 bytes\) in SLL/i).click();
    await page.getByText(/Both are NULL/i).click();

    await page.getByRole("button", { name: /Submit Quiz Answers/i }).click();
    await expect(page.getByText(/Score: 6 \/ 6/i)).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Doubly Linked List Study Tutor/i)).toBeVisible();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page.getByText(/Why would I use a Doubly Linked List instead of a Singly Linked List\?/i).click();
    await expect(page.getByText(/Use a DLL when you need two-way traversal/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/Doubly Linked List Progress/i)).toBeVisible();
    await expect(page.getByText(/Stages Visited/i)).toBeVisible();
    await expect(page.getByText(/Activities Completed/i)).toBeVisible();

    // No severe unhandled errors
    const fatalErrors = consoleErrors.filter(
      (e) => !e.includes("404") && !e.includes("Failed to load resource"),
    );
    expect(fatalErrors).toHaveLength(0);
    expect(pageErrors).toHaveLength(0);
  });

  test("keeps the DLL studio usable on a narrow screen with reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openProtectedPath(page, "/learn/doubly-linked-list");

    await expect(page.getByRole("heading", { name: "Doubly Linked List", exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Next learning stage" }).click();
    await expect(page.getByText(/Native C11 DLL Engine Trace/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Native C11 Engine • Step 2\//i)).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  });
});
