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
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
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

  test("supports Tree Build It Yourself across BST, AVL, B-Tree, B+ Tree, Splay, Trie, themes & mobile", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/trees");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();

    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();

    // Empty check
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("alert")).toContainText(/Canvas is empty/i);

    // BST manual node creation + deliberate wrong-side check + valid manual wiring (10, 20, 5)
    const valueInput = page.getByLabel("Custom node value");
    for (const v of ["10", "20", "5"]) {
      await valueInput.fill(v);
      await page.getByRole("button", { name: /Add Node/i }).click();
    }

    // Wrong side: connect 20 to Left of 10
    await page.getByRole("button", { name: "Left child pointer of node 10" }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("alert")).toContainText(
      /Node 20 is connected to the wrong side of node 10/i,
    );

    // Correct: 10.R -> 20, 10.L -> 5
    await page.getByRole("button", { name: "Right child pointer of node 10" }).click();
    await page.locator('[data-builder-node="node-2"]').click();
    await page.getByRole("button", { name: "Left child pointer of node 10" }).click();
    await page.locator('[data-builder-node="node-3"]').click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status")).toContainText(/Inorder: \[5, 10, 20\]/);

    // AVL Tree manual construction (detects RR imbalance -> Apply Left Rotation -> valid balanced AVL)
    await page.getByRole("button", { name: "AVL Tree", exact: true }).click();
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

    // B-Tree Create Node + Add Key + Child slot C0/C1 + Split guidance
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

    // Splay Tree Zig-Zag + Splay to Root + Delete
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

    // Trie Insert Word, Search Word, and Delete Word with visible ✓ END badge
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

    // Themes & mobile layout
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
