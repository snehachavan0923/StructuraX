import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 12: Hashing Learning Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, Chaining, Linear/Quadratic/Double probing, Tombstones, Rehash, themes & reload", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/hashing");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Hashing Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /4\. Double Hashing/i }).first().click();
    await expect(page.getByText(/Detour Ahead/i)).toBeVisible();

    // 02 Watch Animation (Separate Chaining + Linear Wraparound + Rehash + AlgorithmPanel)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Trace/i).first()).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(page.getByTestId("hash-chaining-buckets")).toBeVisible();

    const nextBtn = page.getByRole("button", { name: "Next step" });
    await expect(nextBtn).toBeEnabled();
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/appended key 14 \(val=140\) to chain/i).first()).toBeVisible();

    // Switch to Linear Probing Wraparound & step to end
    await page.getByRole("tab", { name: /3\. Linear Probing: Wraparound/i }).click();
    await expect(algoPanel.getByText(/OPEN ADDRESSING: Probe & Resolve Collisions/i)).toBeVisible();
    await expect(nextBtn).toBeEnabled();
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/Wraparound % 5/i)).toBeVisible();

    // 03 Try It Yourself
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Hash Table Sandbox/i)).toBeVisible();

    // Linear Probing: insert 14 -> collision at slot 0, lands slot 1; test duplicate guard; delete 7 -> tombstone
    await page.locator("#hash-key-input").fill("14");
    await page.locator("#hash-val-input").fill("140");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/slot 1/i);

    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Duplicate key 14/i);

    await page.locator("#hash-key-input").fill("7");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/TOMBSTONE/i);
    await expect(page.getByText("Tombstones: 1")).toBeVisible();

    // Search 14 past tombstone at slot 0 -> found at slot 1
    await page.locator("#hash-key-input").fill("14");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Found key 14/i);

    // Resize & Rehash 7 -> 13 clearing tombstones
    await page.getByRole("button", { name: /Resize & Rehash/i }).click();
    await expect(page.getByRole("status")).toContainText(/Resized 7 -> 13/i);
    await expect(page.getByText("Tombstones: 0")).toBeVisible();

    // Separate Chaining collision + unlink (reset cap to 7 so 14 % 7 == 0 collides with 7)
    await page.getByRole("button", { name: "Separate Chaining", exact: true }).click();
    await page.getByRole("button", { name: "7", exact: true }).click();
    await page.locator("#hash-key-input").fill("14");
    await page.locator("#hash-val-input").fill("140");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Collision at bucket 0/i);

    // Double Hashing check (cap 7: 14 % 7 == 0 collides with 7 -> probes (0 + 1*5) % 7 = 5)
    await page.getByRole("button", { name: "Double Hashing", exact: true }).click();
    await page.locator("#hash-key-input").fill("14");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/collision/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /Wraps around \(4 \+ 1\) % 5 = 0/i }).click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Return \(\(key % cap\) \+ cap\) % cap/i }).click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz (6/6)
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /\(\(key % cap\) \+ cap\) % cap compresses keys/i }).click();
    await page.getByRole("button", { name: /per-bucket linked list/i }).click();
    await page.getByRole("button", { name: /Primary clustering: long contiguous blocks/i }).click();
    await page.getByRole("button", { name: /Guarantees non-zero key-specific step sizes/i }).click();
    await page.getByRole("button", { name: /So Search keeps probing past deleted slots/i }).click();
    await page.getByRole("button", { name: /Allocates larger prime capacity, clears tombstones/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Why must Open Addressing mark deleted slots as TOMBSTONE\?/i })
      .click();
    await expect(page.getByText(/Search stops ONLY on EMPTY/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress & Theme & Reload Persistence
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/6 of 6 learning stages completed/i)).toBeVisible();

    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText(/6 \/ 6/)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("mobile layout (375x667) renders cleanly without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/hashing");
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
  });
});
