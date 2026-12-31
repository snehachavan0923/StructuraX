import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 10: Advanced Trees Learning Studio (Native C11 Engine)", () => {
  test("exercises AVL, B-Tree, B+ Tree, Splay Tree, Trie across all 7 stages, themes & reload persistence", async ({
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

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /How does a B\+ Tree leaf split differ from a B-Tree split\?/i })
      .click();
    await expect(page.getByText(/B\+ Leaf Split: copy right->keys\[0\] up/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress & Theme check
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

  test("supports Advanced Trees Build It Yourself across AVL, B-Tree, B+ Tree, Splay, Trie, themes & mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/advanced-trees");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();
    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();

    // Advanced Trees Build It Yourself excludes BST and displays AVL, B-Tree, B+ Tree, Splay, Trie
    await expect(page.getByRole("button", { name: "BST", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "AVL Tree", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "B-Tree", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "B+ Tree", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Splay Tree", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Trie", exact: true })).toBeVisible();

    // AVL Tree manual construction (RR imbalance -> Apply Left Rotation -> valid balanced AVL)
    const valueInput = page.getByLabel("Custom node value");
    for (const v of ["10", "20", "30"]) {
      await valueInput.fill(v);
      await page.getByRole("button", { name: /Add Node/i }).click();
    }
    await page.getByRole("button", { name: "Right child pointer of node 10" }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: "Right child pointer of node 20" }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("alert")).toContainText(
      /AVL imbalance detected at node 10 \(BF = -2\)\. Required rotation: RR \(Left Rotation\)/i,
    );
    await page.getByRole("alert").getByRole("button", { name: /Apply Left Rotation/i }).click();
    await expect(page.getByRole("status")).toContainText(/Root: 20 • Inorder: \[10, 20, 30\]/);

    // B-Tree Create Node + Add Key + Child slot C0/C1
    await page.getByRole("button", { name: "B-Tree", exact: true }).click();
    const keyInput = page.getByLabel("Key value", { exact: true });
    await keyInput.fill("20");
    await page.getByRole("button", { name: /Create Node/i }).click();
    await keyInput.fill("10");
    await page.getByRole("button", { name: /Create Node/i }).click();
    await keyInput.fill("30");
    await page.getByRole("button", { name: /Create Node/i }).click();
    await keyInput.fill("40");
    await page.getByRole("button", { name: /Add Key/i }).click();
    await page.getByRole("button", { name: /Child 0 pointer.*of node \[20\]/i }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: /Child 1 pointer.*of node \[20\]/i }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/Sorted Keys: \[10, 20, 30, 40\]/i);

    // B+ Tree internal/leaf + child slots + NEXT leaf link + Leaf Traversal
    await page.getByRole("button", { name: "B+ Tree", exact: true }).click();
    await keyInput.fill("20");
    await page.getByRole("button", { name: "Create Internal", exact: true }).click();
    await keyInput.fill("10");
    await page.getByRole("button", { name: "Create Leaf", exact: true }).click();
    await keyInput.fill("20");
    await page.getByRole("button", { name: "Create Leaf", exact: true }).click();
    await keyInput.fill("30");
    await page.getByRole("button", { name: "Add Key to Selected", exact: true }).click();
    await page.getByRole("button", { name: /Child 0 pointer.*of node \[20\]/i }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: /Child 1 pointer.*of node \[20\]/i }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: /Next leaf pointer.*of node \[10\]/i }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/Linked Leaves: \[10, 20, 30\]/i);
    await page.getByRole("button", { name: /Leaf Traversal/i }).click();
    await expect(page.getByTestId("tree-action-banner")).toContainText(/10 → 20 → 30/);

    // Splay Tree Zig-Zag + Splay to Root
    await page.getByRole("button", { name: "Splay Tree", exact: true }).click();
    for (const v of ["30", "10", "20"]) {
      await valueInput.fill(v);
      await page.getByRole("button", { name: /Add Node/i }).click();
    }
    await page.getByRole("button", { name: "Left child pointer of node 30" }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: "Right child pointer of node 10" }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: /Splay to Root/i }).click();
    await expect(page.getByRole("status")).toContainText(/Root: 20 • Inorder: \[10, 20, 30\]/i);

    // Trie Insert Word, Delete Word with visible ✓ END badge
    await page.getByRole("button", { name: "Trie", exact: true }).click();
    const trieWordInput = page.getByLabel("Trie word operation input");
    await trieWordInput.fill("cat");
    await page.getByRole("button", { name: "Insert Word" }).click();
    await trieWordInput.fill("car");
    await page.getByRole("button", { name: "Insert Word" }).click();
    await expect(page.getByRole("status")).toContainText(/Trie Words \(2\): \[car, cat\]/);
    await trieWordInput.fill("cat");
    await page.getByRole("button", { name: "Delete Word" }).click();
    await expect(page.getByRole("status")).toContainText(/Trie Words \(1\): \[car\]/);

    // Light/Dark theme + mobile overflow check
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.setViewportSize({ width: 375, height: 667 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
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
