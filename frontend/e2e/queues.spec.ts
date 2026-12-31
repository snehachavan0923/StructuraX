import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 7: Complete Queue Learning Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, all 5 queue variants on C11 engine, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/queues");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Queue Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /3\. Circular Queue/i }).click();
    await expect(page.getByText(/revolving sushi conveyor belt/i)).toBeVisible();

    // 02 Watch Animation (Native C11 + AlgorithmPanel)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Queue Engine/i)).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(algoPanel.getByText(/LINEAR ARRAY: Enqueue/i)).toBeVisible();

    // Step through Circular wraparound preset to completion
    await page.getByRole("tab", { name: /Circular: Modulo Wraparound/i }).click();
    await expect(algoPanel.getByText(/CIRCULAR QUEUE: Modulo Enqueue/i)).toBeVisible();
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByText(/Modulo Wraparound Active/i)).toBeVisible();
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("button", { name: "Next step" }).click();

    // 03 Try It Yourself across all 5 queue types
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Queue Sandbox/i)).toBeVisible();

    // Circular wraparound enqueue
    await page.getByRole("tab", { name: /Circular Queue/i }).click();
    await page.getByRole("button", { name: /^Enqueue$/i }).click();
    await expect(page.getByText(/Enqueued 40 at rear index 3/i).first()).toBeVisible();

    // Priority Queue urgent insert
    await page.getByRole("tab", { name: /Priority Queue/i }).click();
    await page.locator("#queue-val-input").fill("99");
    await page.locator("#queue-prio-input").fill("1");
    await page.getByRole("button", { name: /^Enqueue$/i }).click();
    await expect(page.getByText(/Inserted 99 \(priority P1\)/i).first()).toBeVisible();

    // Deque Insert Front
    await page.getByRole("tab", { name: /^Deque/i }).click();
    await page.getByRole("button", { name: "Insert Front", exact: true }).click();
    await expect(page.getByText(/Inserted 99 at front/i).first()).toBeVisible();

    // Linked-List Dequeue
    await page.getByRole("tab", { name: /Linked List/i }).click();
    await page.getByRole("button", { name: /^Dequeue$/i }).click();
    await expect(page.getByText(/Advanced front and freed dequeued node 10/i).first()).toBeVisible();

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page
      .getByRole("button", { name: /Removes 10 \(FIFO front\) and advances front to index 1/i })
      .click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page
      .getByRole("button", { name: /Switch to circular indexing: \(rear \+ 1\) % cap/i })
      .click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /FIFO — First-In, First-Out/i }).click();
    await page.getByRole("button", { name: /rear reaches capacity - 1 while vacated low indices/i }).click();
    await page.getByRole("button", { name: "rear = (rear + 1) % N", exact: true }).click();
    await page.getByRole("button", { name: /Set rear = NULL as well/i }).click();
    await page.getByRole("button", { name: /Input-restricted allows insertion at ONE end/i }).click();
    await page.getByRole("button", { name: /lowest priority number/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Why does a Simple Linear Array Queue trigger False Overflow/i })
      .click();
    await expect(page.getByText(/That limitation is called False Overflow/i)).toBeVisible();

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

  test("supports Queue Build It Yourself across all 5 variants, themes, and mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/queues");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();

    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();

    // Linear Queue
    await page.getByRole("button", { name: /Enqueue 10/i }).click();
    await page.getByRole("button", { name: /Enqueue 20/i }).click();
    await page.getByRole("button", { name: "Peek Front" }).click();
    await expect(page.getByTestId("queue-builder-feedback")).toContainText(/Peek Front: 10/i);
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/FRONT → \[10, 20\] → REAR/);

    // Circular Queue wraparound
    await page.getByRole("button", { name: "Circular Queue" }).click();
    await expect(page.getByTestId("circular-queue-ring")).toBeVisible();
    await page.getByLabel("Queue capacity").selectOption("4");
    await page.getByRole("button", { name: /Enqueue 10/i }).click();
    await page.getByRole("button", { name: /Enqueue 20/i }).click();
    await page.getByRole("button", { name: /Enqueue 30/i }).click();
    await page.getByRole("button", { name: /Enqueue 40/i }).click();
    await page.getByRole("button", { name: "Dequeue" }).click();
    await page.getByRole("button", { name: /Enqueue 50/i }).click();
    await expect(page.getByTestId("queue-builder-feedback")).toContainText(/Wrapped rear around/i);

    // Priority Queue
    await page.getByRole("button", { name: "Priority Queue" }).click();
    await expect(page.getByTestId("priority-queue-vessel")).toBeVisible();
    await page.getByLabel("Custom queue value").fill("10");
    await page.getByLabel("Element priority").fill("4");
    await page.getByRole("button", { name: /Enqueue 10 \(P4\)/i }).click();
    await page.getByLabel("Custom queue value").fill("99");
    await page.getByLabel("Element priority").fill("1");
    await page.getByRole("button", { name: /Enqueue 99 \(P1\)/i }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/99\(P1\) → 10\(P4\)/);

    // Linked Queue
    await page.getByRole("button", { name: "Linked Queue" }).click();
    await expect(page.getByTestId("linked-queue-vessel")).toBeVisible();
    await page.getByRole("button", { name: /Enqueue 10/i }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/front → 10 → NULL/);

    // Deque
    await page.getByRole("button", { name: "Deque", exact: true }).click();
    await expect(page.getByTestId("deque-vessel")).toBeVisible();
    await page.getByRole("button", { name: "Insert Rear" }).click();
    await page.getByLabel("Custom queue value").fill("5");
    await page.getByRole("button", { name: "Insert Front" }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/FRONT → \[5, 10\] → REAR/);

    // Themes + mobile check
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
    await openProtectedPath(page, "/learn/queues");

    await expect(page.getByText(/Stage 01: Learn Queue Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
