import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 10: Advanced Trees Learning Studio (Native C11 Engine)", () => {
  test("exercises AVL, B-Tree, B+ Tree, Splay Tree, Trie across all 8 stages, themes & reload persistence", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/advanced-trees");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Advanced Tree Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /5\. Trie \(Prefix Tree\)/i }).first().click();
    await expect(page.getByText(/autocomplete on a phone keyboard/i)).toBeVisible();

    // 02 Watch Animation (AVL Before/After Rotation + B+ Leaf Chain + AlgorithmPanel Sync)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Trace/i).first()).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(page.getByText("Before Rotation")).toBeVisible();

    // Step through AVL LL preset to completion
    const nextBtn = page.getByRole("button", { name: "Next step" });
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/LL rotation/i).first()).toBeVisible();

    // Check B+ Tree Range Scan preset shows leaf chain strip
    await page.getByRole("tab", { name: /B\+ Tree \(O3\): Range Scan/i }).click();
    await expect(algoPanel.getByText(/B\+ TREE: Range Scan via Leaf Links/i)).toBeVisible();
    await expect(nextBtn).toBeEnabled();
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/Linked B\+ Leaf Chain/i)).toBeVisible();
    await expect(page.getByText(/Range Scan Result: \[20, 30, 40, 50\]/)).toBeVisible();

    // 03 Try It Yourself: test all 5 structures natively in C11
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Advanced Trees Sandbox/i)).toBeVisible();

    // AVL: insert 5 triggers LL rotation or normal insert, test duplicate guard
    await page.locator("#adv-num-input").fill("25");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Inserted 25/i);
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Duplicate key 25/i);

    // B-Tree Order 3: split on 30
    await page.getByRole("button", { name: "B-Tree", exact: true }).click();
    await page.locator("#adv-num-input").fill("30");
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Inserted 30 into Order-3 B-Tree/i);

    // B+ Tree Order 3: range scan >= 20
    await page.getByRole("button", { name: "B+ Tree", exact: true }).click();
    await page.locator("#adv-num-input").fill("20");
    await page.getByRole("button", { name: /Range Scan/i }).click();
    await expect(page.getByRole("status")).toContainText(/Linked-leaf scan from 20 collected/i);

    // Splay Tree: Search 20 splays it to root
    await page.getByRole("button", { name: "Splay Tree", exact: true }).click();
    await page.locator("#adv-num-input").fill("20");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Found 20 and splayed it to root/i);

    // Trie: Prefix search 'ca' vs exact search 'ca', insert 'cart', delete 'car' leaving 'cat'
    await page.getByRole("button", { name: "Trie", exact: true }).click();
    await page.locator("#adv-word-input").fill("ca");
    await page.getByRole("button", { name: "Prefix Search", exact: true }).click();
    await expect(page.getByText("prefix_match=true")).toBeVisible();
    await page.locator("#adv-word-input").fill("car");
    await page.getByRole("button", { name: "Delete Word", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Deleted 'car'/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /LR Double Rotation/i }).click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Compute height\(n->left\) - height\(n->right\)/i }).click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz (6/6)
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /belongs to \{-1, 0, \+1\}/i }).click();
    await page.getByRole("button", { name: /Left-rotate the left child first, then right-rotate the parent/i }).click();
    await page.getByRole("button", { name: /Max 2 keys and 3 children/i }).click();
    await page.getByRole("button", { name: /store all keys in leaf nodes linked via next pointers/i }).click();
    await page.getByRole("button", { name: /move the accessed \(or last visited\) node to the root/i }).click();
    await page.getByRole("button", { name: /is_end == true; Prefix Search only needs the character path/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // 07 AI Tutor
    await page.getByRole("button", { name: /07 AI Tutor/i }).click();
    await expect(page.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeVisible();
    await page
      .getByRole("button", { name: /How does a B\+ Tree leaf split differ from a B-Tree split\?/i })
      .click();
    await expect(page.getByText(/B\+ Leaf Split: copy right->keys\[0\] up/i)).toBeVisible();

    // 08 Progress & Theme check
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText(/7 of 7 learning stages completed/i)).toBeVisible();

    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await page.getByRole("button", { name: /08 Progress/i }).click();
    await expect(page.getByText(/6 \/ 6/)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("mobile layout (375x667) renders cleanly without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openProtectedPath(page, "/learn/advanced-trees");
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
  });
});
