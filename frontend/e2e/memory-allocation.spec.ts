import { expect, test } from "@playwright/test";

test.describe("Topic 1: Static & Dynamic Memory Allocation Studio", () => {
  test("completes all 8 stages, memory sandbox edge cases, theme switching, and progress persistence", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/learn/static-dynamic-memory");

    // Verify Topic 1 loaded without Linked List leakage
    await expect(
      page.getByRole("heading", { name: "Static & Dynamic Memory", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Memory Allocation Foundations")).toBeVisible();
    await expect(page.getByText("Node Anatomy in Memory")).not.toBeVisible();

    // 01 Learn Concept: switch lessons and view mode
    await page.getByRole("tab", { name: /05.*malloc\(\), calloc\(\), realloc\(\) & free\(\)/i }).click();
    await expect(page.getByRole("heading", { name: /malloc\(\), calloc\(\), realloc\(\) & free\(\)/i })).toBeVisible();
    await page.getByRole("button", { name: "C Pointer Details" }).click();
    await expect(page.getByText("Technical Memory Rules")).toBeVisible();

    // 02 Watch Animation: select realloc scenario and step through
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: /realloc\(\) — In-Place vs Relocation/i }).click();
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible();
    await page.getByRole("button", { name: "Step Forward" }).click();
    await expect(page.getByText(/Step 3 of 3/i)).toBeVisible();

    // 03 Try It Yourself: malloc, calloc, write, bounds check, realloc relocation, free
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(
      page.getByText("Deterministic Frontend Allocator", { exact: true }),
    ).toBeVisible();

    // Allocate p1 with malloc(12B) at 0x2000
    await page.getByRole("button", { name: /\+ malloc\(12B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/malloc\(12\) Allocated at 0x2000/i);

    // Allocate p2 with calloc(12B) at 0x200C to block p1's adjacent expansion
    await page.getByRole("button", { name: /\+ calloc\(3, 4B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/calloc\(3, 4\) Allocated & Zeroed at 0x200C/i);

    // Select p1, write slot 0 = 42, test out-of-bounds index 3
    await page.locator("#ptr-select").selectOption("p1");
    await page.locator("#slot-idx-input").fill("0");
    await page.locator("#slot-val-input").fill("42");
    await page.getByRole("button", { name: /Write p1\[i\]/i }).click();
    await expect(page.getByRole("status")).toContainText(/Wrote p1\[0\] = 42/i);

    await page.locator("#slot-idx-input").fill("3");
    await page.getByRole("button", { name: /Write p1\[i\]/i }).click();
    await expect(page.getByRole("status")).toContainText(/Buffer Boundary Violation Detected/i);

    // Realloc p1 to 20B -> relocates to 0x2018
    await page.locator("#realloc-bytes-input").fill("20");
    await page.getByRole("button", { name: "realloc()" }).click();
    await expect(page.getByRole("status")).toContainText(/realloc\(\) Relocated p1: 0x2000 → 0x2018/i);

    // Free p1 safely (+ NULL)
    await page.getByRole("button", { name: /free\(p1\) \+ NULL/i }).click();
    await expect(page.getByRole("status")).toContainText(/Freed 0x2018 & Cleared p1 = NULL/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /\[\?, \?, \?\] — Indeterminate leftover bytes/i }).click();
    await expect(page.getByText(/Correct! malloc\(\) reserves the 12B region/i)).toBeVisible();

    // 05 Debugging: repair Dangling Pointer & Buffer Boundary Violation
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("tab", { name: "Dangling Pointer" }).click();
    await page.getByRole("button", { name: /Assign ptr = NULL immediately after free\(ptr\)/i }).click();
    await expect(page.getByText(/NEUTRALIZED: ptr = NULL/i)).toBeVisible();

    await page.getByRole("tab", { name: "Buffer Boundary Violation" }).click();
    await page.getByRole("button", { name: /Fix loop condition to i < 3/i }).click();
    await expect(page.getByText(/BOUNDARY SAFE/i)).toBeVisible();

    // 06 Topic Quiz: answer all 6 questions & submit
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /The Call Stack \(Automatic storage duration\)/i }).click();
    await page.getByRole("button", { name: /calloc zero-initializes all allocated bytes/i }).click();
    await page.getByRole("button", { name: /overwriting ptr destroys your only reference/i }).click();
    await page.getByRole("button", { name: /Dangling Pointer — p still holds the freed address/i }).click();
    await page.getByRole("button", { name: /static variables have static storage duration/i }).click();
    await page.getByRole("button", { name: /nums\[5\] = 60;/i }).click();
    await page.getByRole("button", { name: "Submit Quiz Answers" }).click();
    await expect(page.getByText("Score: 6 / 6 (100%)")).toBeVisible();

    // 07 AI Tutor: verify offline honesty label
    await page.getByRole("button", { name: /07 AI Tutor/i }).click();
    await expect(page.getByText(/Offline Curated Guide • Gemini API Ready/i)).toBeVisible();
    await expect(page.getByText(/Live AI API calls are not connected/i)).toBeVisible();

    // 08 Progress: verify authentic stage tracking & reload persistence
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText("Static & Dynamic Memory Mastery Record")).toBeVisible();
    await expect(page.getByText("8 / 8").last()).toBeVisible();
    await expect(page.getByText("6 / 6", { exact: true })).toBeVisible();

    // Theme switching still works cleanly
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Reload and verify persisted progress remains on Stage 08
    await page.reload();
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText("8 / 8").last()).toBeVisible();
    await expect(page.getByText("6 / 6", { exact: true })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly at mobile viewport (375x667) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/learn/static-dynamic-memory");

    await expect(
      page.getByRole("heading", { name: "Static & Dynamic Memory", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Try It/i }).click();
    await page.getByRole("button", { name: /\+ malloc\(12B\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/malloc\(12\) Allocated at 0x2000/i);

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });
});
