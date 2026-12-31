import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 9: Complete Heaps Learning Studio (Native C11 Heap Engine)", () => {
  test("exercises all 7 stages, Max/Min Heap ops, Build Heap, Heap Sort, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/heaps");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Heap Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /2\. Array & Tree Mapping/i }).first().click();
    await expect(page.getByText(/implicit GPS coordinate/i)).toBeVisible();

    // 02 Watch Animation (Native C11 + synchronized Tree & Array + AlgorithmPanel)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Heap Engine/i)).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(page.getByTestId("heap-tree-node-0")).toBeVisible();
    await expect(page.getByTestId("heap-array-slot-0")).toBeVisible();

    // Watch Heap Sort animation preset to completion
    await page.getByRole("tab", { name: /7\. Heap Sort/i }).click();
    await expect(algoPanel.getByText(/HEAP SORT/i)).toBeVisible();
    const nextBtn = page.getByRole("button", { name: "Next step" });
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/Heap Sort completed/i).first()).toBeVisible();

    // 03 Try It Yourself (Max insert, Min mode, underflow/overflow, Build Heap)
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Heap Sandbox/i)).toBeVisible();

    // Insert 60 into Max Heap -> settles at index 0
    await page.locator("#heap-val-input").fill("60");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/settled at index 0/i);

    // Switch to Min Heap & Extract Root (5)
    await page.getByRole("button", { name: "Min Heap", exact: true }).click();
    await page.getByRole("button", { name: "Extract Root", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Extracted min root 5/i);

    // Clear empty & check Underflow
    await page.getByRole("button", { name: "Clear Empty", exact: true }).click();
    await page.getByRole("button", { name: "Extract Root", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Heap Underflow/i);

    // Custom Build Heap Bottom-Up
    await page.locator("#heap-build-input").fill("40, 30, 20, 10, 15");
    await page.getByRole("button", { name: "Build Heap Bottom-Up", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Bottom-up Build Min Heap completed/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /Swaps with 40 \(idx 2\), then swaps with 50/i }).click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Use \(i - 1\) \/ 2/i }).click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /Complete binary tree shape \+ heap-order property/i }).click();
    await page.getByRole("button", { name: /parent = \(i - 1\) \/ 2, left = 2i \+ 1, right = 2i \+ 2/i }).click();
    await page.getByRole("button", { name: "O(n)", exact: true }).click();
    await page.getByRole("button", { name: /Moves the last array element to index 0/i }).click();
    await page.getByRole("button", { name: /Ascending sorted order in O\(n log n\)/i }).click();
    await page.getByRole("button", { name: /O\(1\) — the root is always at index 0/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // AI Tutor (honest offline disclosure)
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /How does a Binary Heap differ from a Binary Search Tree/i })
      .click();
    await expect(page.getByText(/Use BST for range\/key search/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress & persistence across reload
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/6 of 6 learning stages completed/i)).toBeVisible();

    // Theme check
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/6 of 6 learning stages completed/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("supports Heap Build It Yourself across Max Heap, Min Heap, Heap Sort, themes & mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/heaps");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();
    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();

    // Manual Max Heap construction + violation Check + Restore Max Heap
    const valInput = page.getByLabel("Custom node value");
    await valInput.fill("20");
    await page.getByRole("button", { name: /Create Node/i }).click();
    await valInput.fill("30");
    await page.getByRole("button", { name: /Create Node/i }).click();
    await page.getByRole("button", { name: "Left child pointer of node 20" }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("alert")).toContainText(/Max Heap violation: child 30 is greater than parent 20/i);

    await page.getByRole("button", { name: /Restore Max Heap/i }).click();
    await expect(page.getByRole("status")).toContainText(/Array: \[30, 20\]/);

    // Insert 60 into Max Heap -> settles at root [0] in synchronized array & tree
    await page.getByLabel("Heap operation value").fill("60");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByTestId("heap-builder-array-slot-0")).toContainText("60");

    // Min Heap manual + Build Min Heap + Extract Min
    await page.getByRole("button", { name: "Min Heap", exact: true }).click();
    await page.getByLabel("Build heap array").fill("40, 20, 30, 5");
    await page.getByRole("button", { name: "Build Min Heap", exact: true }).click();
    await expect(page.getByTestId("heap-builder-array-slot-0")).toContainText("5");
    await page.getByRole("button", { name: "Extract Min", exact: true }).click();
    await expect(page.getByTestId("heap-action-banner")).toContainText(/Extracted Min root 5/i);

    // Heap Sort ascending step-by-step + Check
    await page.getByRole("button", { name: "Heap Sort", exact: true }).click();
    await page.getByLabel("Heap sort array").fill("4, 10, 3, 5, 1");
    await page.getByRole("button", { name: "Run Heap Sort", exact: true }).click();
    const nextBtn = page.getByRole("button", { name: "Next heap step" });
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/Sorted: \[1, 3, 4, 5, 10\]/);

    // Dark & Light themes + mobile overflow check
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.setViewportSize({ width: 375, height: 667 });
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly at mobile viewport (375x667) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/heaps");

    await expect(page.getByText(/Stage 01: Learn Heap Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
