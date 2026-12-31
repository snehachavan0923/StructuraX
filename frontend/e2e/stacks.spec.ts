import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 6: Complete Stack Learning Studio (Native C11 Engine + Applications)", () => {
  test("exercises all 7 stages, Array & Linked List live C operations, applications, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/stacks");

    // 01 Learn Concept
    await expect(
      page.getByRole("heading", { name: "Array & Linked Stacks", exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(
      page.getByText(/Stage 01: Learn Stack Concepts & Applications/i),
    ).toBeVisible();

    await page.getByRole("tab", { name: /03\. Stack Using Linked List/i }).click();
    await expect(page.getByText(/Array vs Linked-List Stack Comparison/i)).toBeVisible();

    // 02 Watch Animation: Verify Native C11 Array Push + AlgorithmPanel sync
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Stack Trace/i)).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(algoPanel.getByText(/STACK \(Array\): Push Element/i)).toBeVisible();

    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(algoPanel.locator('[data-testid="algo-line-top_inc"]')).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await page.getByRole("button", { name: "Step Forward" }).click();

    // Verify Infix -> Postfix application animation & honest disclosure
    await page.getByRole("tab", { name: /06 App: Infix -> Postfix/i }).click();
    await expect(page.getByText(/Deterministic Client Simulation/i).first()).toBeVisible();
    await expect(algoPanel.getByText(/APP: Infix to Postfix/i)).toBeVisible();

    // Verify Tower of Hanoi visual rods
    await page.getByRole("tab", { name: /11 App: Tower of Hanoi/i }).click();
    await expect(page.getByText(/Tower of Hanoi & Recursion Stack/i)).toBeVisible();

    // 03 Try It Yourself: Core Array & Linked-List live C11 operations
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();

    // Set capacity 3, push until overflow
    await page.locator("#stack-cap-select").selectOption("3");
    await page.locator("#stack-val-input").fill("30");
    await page.getByRole("button", { name: "Push", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Pushed 30 at index 2/i);

    await page.locator("#stack-val-input").fill("40");
    await page.getByRole("button", { name: "Push", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Stack Overflow/i);

    // Pop & Peek
    await page.getByRole("button", { name: "Pop", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Popped 30/i);
    await page.getByRole("button", { name: "Peek", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Peeked top element 20/i);

    // Switch to Linked-List Stack & Push/Pop
    await page.getByRole("button", { name: "Linked-List Stack" }).click();
    await page.locator("#stack-val-input").fill("99");
    await page.getByRole("button", { name: "Push", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Allocated node 99/i);

    // Reset empty & check Underflow
    await page.getByRole("button", { name: /Reset Empty/i }).click();
    await page.getByRole("button", { name: "Pop", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Stack Underflow/i);

    // Applications Lab inside Try It Yourself
    await page.getByRole("button", { name: /Applications Lab/i }).click();
    await page.getByRole("button", { name: "Postfix Eval" }).click();
    await page.getByRole("button", { name: "Play application trace" }).click();
    await expect(page.getByText(/Postfix Expression Evaluation/i)).toBeVisible();

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page
      .getByRole("button", { name: /top increments to 2 first, then stack\[2\] = 30/i })
      .click();
    await expect(page.getByText(/Correct prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Initialize `top = -1`/i }).click();
    await expect(page.getByText(/Initializing top = -1 places the first pushed item/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /LIFO \(Last-In, First-Out\)/i }).click();
    await page.getByRole("button", { name: "-1", exact: true }).click();
    await page.getByRole("button", { name: "O(1)", exact: true }).click();
    await page.getByRole("button", { name: /When pushing while top == MAX - 1/i }).click();
    await page.getByRole("button", { name: /7 \(3\*2=6/i }).click();
    await page.getByRole("button", { name: /7 moves \(2\^3 - 1\)/i }).click();
    await page.getByRole("button", { name: /Submit Quiz \(6\/6\)/i }).click();
    await expect(page.getByText("Score: 6 / 6 (100%)")).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Should I choose an Array Stack or a Linked-List Stack/i })
      .click();
    await expect(page.getByText(/Choosing Between Array and Linked-List Stacks/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress & persistence
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("Stages Visited")).toBeVisible();
    await expect(page.getByText("Activities Completed")).toBeVisible();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();

    // Theme check
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Persistence across reload
    await page.reload();
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("supports Stack Build It Yourself across Array & Linked-List variants, themes, and mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/stacks");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();

    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();
    await expect(page.getByTestId("array-stack-vessel")).toBeVisible();

    // Empty check rejects
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("alert")).toContainText(/Stack is empty/i);

    // Push custom value, Push auto, Peek, Check, Pop, Reset
    await page.getByLabel("Custom stack value").fill("42");
    await page.getByRole("button", { name: /Push 42/i }).click();
    await page.getByRole("button", { name: /Push 52/i }).click();
    await page.getByRole("button", { name: "Peek" }).click();
    await expect(page.getByTestId("stack-builder-feedback")).toContainText(/Peek: TOP element is 52/i);

    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/TOP → \[52 \| 42\] → Bottom/);

    await page.getByRole("button", { name: "Pop" }).click();
    await expect(page.getByTestId("stack-builder-feedback")).toContainText(/Popped 52 from TOP/i);

    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText(/Empty Stack \(top = -1\)/i)).toBeVisible();

    // Switch to Linked-List Stack variant
    await page.getByRole("button", { name: "Linked-List Stack" }).click();
    await expect(page.getByTestId("linked-stack-vessel")).toBeVisible();
    await page.getByRole("button", { name: /Push 10/i }).click();
    await page.getByRole("button", { name: /Push 20/i }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/top → 20 → 10 → NULL/);

    // Light & Dark theme check
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Mobile responsiveness check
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
    await openProtectedPath(page, "/learn/stacks");

    await expect(
      page.getByRole("heading", { name: "Array & Linked Stacks", exact: true }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
