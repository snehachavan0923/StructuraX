import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 1: Static & Dynamic Memory Allocation Studio", () => {
  test("completes all 7 stages without Stage Guide, verifies simulation & progress separation", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/static-dynamic-memory");

    // Verify Topic 1 loaded without right-side Stage Guide or Linked List content
    await expect(
      page.getByRole("heading", { name: "Static & Dynamic Memory", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("How Memory Works")).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(page.getByText("Node Anatomy in Memory")).not.toBeVisible();

    // 01 Learn Concept: switch lessons & verify optional technical details collapsed by default
    const techBtn = page.getByRole("button", { name: /Technical Details \(Optional\)/i });
    await expect(techBtn).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("tab", { name: /05.*malloc\(\), calloc\(\), realloc\(\) & free\(\)/i }).click();
    await expect(
      page.getByRole("heading", { name: /malloc\(\), calloc\(\), realloc\(\) & free\(\)/i }),
    ).toBeVisible();

    // 02 Watch Animation: select realloc scenario and step through
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: /realloc\(\) — Resize or Move/i }).click();
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Step 3 of 3/i)).toBeVisible();

    // 03 Try It Yourself: malloc, calloc, write, bounds check, realloc relocation, free
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(
      page.getByText("Deterministic Frontend Simulation", { exact: true }),
    ).toBeVisible();

    // Allocate p1 with malloc(12B) at 0x2000
    await page.getByRole("button", { name: /\+ malloc\(12B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /malloc\(12\) allocated 3 uninitialized boxes at 0x2000/i,
    );

    // Allocate p2 with calloc(12B) at 0x200C to block p1's adjacent growth
    await page.getByRole("button", { name: /\+ calloc\(3, 4B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/These 3 boxes contain zero/i);

    // Select p1, write slot 0 = 42, test out-of-bounds index 3
    await page.locator("#ptr-select").selectOption("p1");
    await page.locator("#slot-idx-input").fill("0");
    await page.locator("#slot-val-input").fill("42");
    await page.getByRole("button", { name: /Write p1\[i\]/i }).click();
    await expect(page.getByRole("status")).toContainText(/Wrote 42 into p1\[0\]/i);

    await page.locator("#slot-idx-input").fill("3");
    await page.getByRole("button", { name: /Write p1\[i\]/i }).click();
    await expect(page.getByRole("status")).toContainText(/Buffer Boundary Violation/i);

    // Realloc p1 to 20B -> moves to 0x2018
    await page.locator("#realloc-bytes-input").fill("20");
    await page.getByRole("button", { name: "realloc()" }).click();
    await expect(page.getByRole("status")).toContainText(
      /p1 moved to a new block: 0x2000 → 0x2018/i,
    );

    // Free p1 safely (+ NULL)
    await page.getByRole("button", { name: /free\(p1\) \+ NULL/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /The memory has been released\. p1 is now NULL\./i,
    );

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page
      .getByRole("button", { name: /\[\?, \?, \?\] — Uninitialized memory/i })
      .click();
    await expect(page.getByText(/Correct! p now points to the newly allocated block/i)).toBeVisible();

    // 05 Debugging: repair Dangling Pointer & Buffer Boundary Violation
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("tab", { name: "Dangling Pointer" }).click();
    await page.getByRole("button", { name: /Set ptr = NULL right after free\(ptr\)/i }).click();
    await expect(page.getByText(/FIXED: The memory is released and ptr is now NULL/i)).toBeVisible();

    await page.getByRole("tab", { name: "Buffer Boundary Violation" }).click();
    await page.getByRole("button", { name: /Change the loop condition to i < 3/i }).click();
    await expect(page.getByText(/FIXED: Loop stops at i < 3/i)).toBeVisible();

    // 06 Topic Quiz: answer all 6 questions & submit
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /The Stack \(Automatic cleanup/i }).click();
    await page.getByRole("button", { name: /calloc sets all allocated boxes to zero/i }).click();
    await page.getByRole("button", { name: /overwriting ptr erases your only pointer/i }).click();
    await page.getByRole("button", { name: /Dangling Pointer — the memory was released/i }).click();
    await page.getByRole("button", { name: /static variables live for the entire program/i }).click();
    await page.getByRole("button", { name: /nums\[5\] = 60;/i }).click();
    await page.getByRole("button", { name: "Submit Quiz Answers" }).click();
    await expect(page.getByText("Score: 6 / 6 (100%)")).toBeVisible();

    // AI Tutor: verify offline notice & expand a question
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Why does malloc\(\) leave boxes uninitialized/i })
      .click();
    await expect(page.getByText(/Write values into malloc\(\) memory before reading/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress: verify separated visited vs completed counts & reload persistence
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("Stages Visited")).toBeVisible();
    await expect(page.getByText("Activities Completed")).toBeVisible();
    await expect(page.getByText("7 / 7").last()).toBeVisible();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();
    await expect(page.getByText("6 / 6", { exact: true })).toBeVisible();

    // Theme switching still works cleanly
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Reload and verify persisted progress remains
    await page.reload();
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();
    await expect(page.getByText("6 / 6", { exact: true })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly at mobile viewport (375x667) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/static-dynamic-memory");

    await expect(
      page.getByRole("heading", { name: "Static & Dynamic Memory", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Try It/i }).click();
    await page.getByRole("button", { name: /\+ malloc\(12B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /malloc\(12\) allocated 3 uninitialized boxes at 0x2000/i,
    );

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });
});
