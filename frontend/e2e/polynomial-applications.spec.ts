import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 5: Polynomial Applications Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, AlgorithmPanel sync, Try It live C operations, validation, themes, and progress", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/polynomial-applications");

    // Verify full-width studio without right-side Stage Guide
    await expect(
      page.getByRole("heading", { name: "Polynomial Applications", exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(
      page.getByText(/Stage 01: Learn Polynomial Linked List Concepts/i),
    ).toBeVisible();

    // 01 Learn Concept: inspect tabs & optional technical details
    const techBtn = page.getByRole("button", { name: /Technical Details \(Optional\)/i });
    await expect(techBtn).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("tab", { name: /03\. Combining Like Terms/i }).click();
    await expect(page.getByText(/Zero-Coefficient Filter Demo/i)).toBeVisible();

    // 02 Watch Animation: verify AlgorithmPanel sync on C trace
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Polynomial Trace/i)).toBeVisible();

    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(algoPanel.getByText(/POLY: Add Two Polynomials/i)).toBeVisible();

    // Step through to final step of classic addition (5x^3+4x^2+2) + (3x^3+2x+1)
    for (let i = 0; i < 5; i++) {
      const nextBtn = page.getByRole("button", { name: "Step Forward" });
      if (await nextBtn.isEnabled()) {
        await nextBtn.click();
      }
    }
    await expect(page.getByRole("status")).toContainText(/8x\^3 \+ 4x\^2 \+ 2x \+ 3/i);

    // Switch to Multiplication animation preset
    await page.getByRole("tab", { name: /04 Multiply/i }).click();
    await expect(algoPanel.getByText(/POLY: Multiply P\(x\) \* Q\(x\)/i)).toBeVisible();

    // 03 Try It Yourself: live C11 execution + duplicate validation + empty/zero/cancel presets
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Polynomial Lab/i)).toBeVisible();

    // Duplicate exponent validation
    await page.locator("#poly-coeff-input").fill("2");
    await page.locator("#poly-exp-input").fill("3");
    await page.getByRole("button", { name: /Add Term/i }).click();
    await expect(page.getByText(/Duplicate exponent x\^3 already exists/i)).toBeVisible();
    await page.getByRole("button", { name: /Combine Like Terms/i }).click();
    await expect(page.getByText("7x^3", { exact: true })).toBeVisible();

    // Execute Add, Subtract, Multiply on C engine
    await page.getByRole("button", { name: "Classic P & Q" }).click();
    await expect(page.getByRole("status")).toContainText(/8x\^3 \+ 4x\^2 \+ 2x \+ 3/i);

    await page.getByRole("button", { name: /Subtract: P\(x\) - Q\(x\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/2x\^3 \+ 4x\^2 - 2x \+ 1/i);

    await page.getByRole("button", { name: /Cancellation \(±4x²\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/5x \+ 4/i);

    await page.getByRole("button", { name: /Empty P\(x\)/i }).click();
    await expect(page.getByRole("status")).toContainText(/3x\^3 \+ 2x \+ 1/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page
      .getByRole("button", { name: /Copy 5x³ to result because 3 > 2/i })
      .click();
    await expect(page.getByText(/Correct prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page
      .getByRole("button", { name: /Preserve common p1->exp instead of adding exponents/i })
      .click();
    await expect(page.getByText(/Adding 5x\^3 \+ 3x\^3 keeps the shared exponent/i)).toBeVisible();

    // 06 Topic Quiz
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /A coefficient, an exponent, and a next pointer/i }).click();
    await page.getByRole("button", { name: /It allows a single O\(m \+ n\) two-pointer pass/i }).click();
    await page.getByRole("button", { name: /It omits them so zero terms are never allocated/i }).click();
    await page.getByRole("button", { name: /Sparse high-degree polynomials only need 2 nodes/i }).click();
    await page.getByRole("button", { name: /Add coefficients \(5 \+ 3 = 8\), keep exponent 3/i }).click();
    await page.getByRole("button", { name: /6x⁶ \(multiply coefficients, add exponents\)/i }).click();
    await page.getByRole("button", { name: /Submit Quiz \(6\/6\)/i }).click();
    await expect(page.getByText("Score: 6 / 6 (100%)")).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Why use a Linked List instead of an Array/i })
      .click();
    await expect(page.getByText(/Sparse Representation & Dynamic Growth/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress & persistence across reload
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("Stages Visited")).toBeVisible();
    await expect(page.getByText("Activities Completed")).toBeVisible();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();

    // Themes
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

  test("renders cleanly at mobile viewport (375x667) without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/polynomial-applications");

    await expect(
      page.getByRole("heading", { name: "Polynomial Applications", exact: true }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
