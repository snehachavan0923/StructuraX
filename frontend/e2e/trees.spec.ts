import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 8: Complete Trees Learning Studio (Native C11 BST Engine)", () => {
  test("exercises all 8 stages, live C11 BST operations & traversals, edge cases, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/trees");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Tree Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /4\. BST Deletion/i }).click();
    await expect(page.getByText(/Inorder successor always has at most 1 child/i)).toBeVisible();

    // 02 Watch Animation (Native C11 + AlgorithmPanel)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 BST Engine/i)).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();

    // Step through Two-Child Delete preset to completion so Animation stage completes
    await page.getByRole("tab", { name: /6\. Delete 2-Children \(50\)/i }).click();
    await expect(algoPanel.getByText(/BST: Delete Node/i)).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Next step" });
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/Deleted 50 using BST two-children/i).first()).toBeVisible();

    // Toggle Array View (2i+1) inside Visualizer
    await page.getByRole("button", { name: /Array View/i }).click();
    await expect(page.getByTestId("tree-array-slot-0")).toBeVisible();
    await page.getByRole("button", { name: /Linked View/i }).click();

    // 03 Try It Yourself (Insert, Duplicate guard, Search missing, Delete, Traversals)
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive BST Sandbox/i)).toBeVisible();

    // Insert 45
    await page.locator("#tree-val-input").fill("45");
    await page.getByRole("button", { name: "Insert Node", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Inserted 45 as right child of 40/i);

    // Duplicate 45 rejected
    await page.getByRole("button", { name: "Insert Node", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Duplicate key 45 ignored/i);

    // Search missing 999
    await page.locator("#tree-val-input").fill("999");
    await page.getByRole("button", { name: "Search Key", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Value 999 not found in BST/i);

    // Delete leaf 45
    await page.locator("#tree-val-input").fill("45");
    await page.getByRole("button", { name: "Delete Node", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Deleted 45 using BST leaf removal/i);

    // Run Level-Order traversal
    await page.locator("#tree-traversal-select").selectOption("7");
    await page.getByRole("button", { name: "Run Traversal", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Level-order \(BFS\) visited 7 node/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /50 -> 30 -> 40/i }).click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Send smaller keys/i }).click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /It has degree 0 \(zero children\)/i }).click();
    await page.getByRole("button", { name: /Inorder \(Left -> Root -> Right\)/i }).click();
    await page.getByRole("button", { name: /Replace its value with its Inorder Successor/i }).click();
    await page.getByRole("button", { name: /Left at 2i \+ 1, Right at 2i \+ 2/i }).click();
    await page.getByRole("button", { name: "A FIFO Queue", exact: true }).click();
    await page.getByRole("button", { name: /Children are freed first before their parent/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // 07 AI Tutor (honest offline disclosure)
    await page.getByRole("button", { name: /07 AI Tutor/i }).click();
    await expect(page.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeVisible();
    await page
      .getByRole("button", { name: /How does BST deletion handle a node with two children/i })
      .click();
    await expect(page.getByText(/Inorder Successor = minimum key in right subtree/i)).toBeVisible();

    // 08 Progress & persistence across reload
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText(/7 of 7 learning stages completed/i)).toBeVisible();

    // Dark/Light theme verification
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText(/7 of 7 learning stages completed/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly at mobile viewport (375x667) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/trees");

    await expect(page.getByText(/Stage 01: Learn Tree Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
