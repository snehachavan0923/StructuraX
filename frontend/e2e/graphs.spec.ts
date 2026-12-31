import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 11: Graphs Learning Studio (Native C11 Graph Engine)", () => {
  test("exercises all 7 stages, Matrix/List parity, BFS, DFS, Cycle, Components, Dijkstra, themes & reload persistence", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/graphs");

    // 01 Learn Concept
    await expect(page.getByText(/Stage 01: Learn Graph Concepts/i)).toBeVisible();
    await page.getByRole("button", { name: /5\. Dijkstra's Shortest Path/i }).first().click();
    await expect(page.getByText(/fastest cumulative drive times/i)).toBeVisible();

    // 02 Watch Animation: Undirected BFS & Dijkstra Weighted + AlgorithmPanel Sync
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await expect(page.getByText(/Native C11 Trace/i).first()).toBeVisible();
    const algoPanel = page.locator('[data-testid="algorithm-panel"]');
    await expect(algoPanel).toBeVisible();
    await expect(page.getByTestId("bfs-queue-strip")).toBeVisible();
    await expect(page.getByTestId("graph-adj-matrix")).toBeVisible();

    const nextBtn = page.getByRole("button", { name: "Next step" });
    await expect(nextBtn).toBeEnabled();
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByText(/visited all 5 vertices/i).first()).toBeVisible();

    // Switch to Weighted Dijkstra animation & step to end
    await page.getByRole("tab", { name: /6\. Dijkstra Shortest Path/i }).click();
    await expect(algoPanel.getByText(/GRAPH: Dijkstra Shortest Path/i)).toBeVisible();
    await expect(nextBtn).toBeEnabled();
    while (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    await expect(page.getByTestId("dijkstra-table")).toBeVisible();

    // Toggle Adjacency List view
    await page.getByRole("button", { name: /Adjacency List/i }).click();
    await expect(page.getByTestId("graph-adj-list")).toBeVisible();

    // 03 Try It Yourself
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText(/Stage 03: Interactive Graph Sandbox/i)).toBeVisible();

    // Add isolated Vertex V4 & verify Disconnected BFS + Components
    await page.locator("#graph-u-input").fill("4");
    await page.getByRole("button", { name: "Add Vertex", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Added vertex V4/i);

    await page.locator("#graph-u-input").fill("0");
    await page.getByRole("button", { name: "Run BFS", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/1 unreachable/i);

    await page.getByRole("button", { name: "Connected Components", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/2 connected component/i);

    // Switch to Directed + Weighted mode and test negative-weight rejection & Dijkstra
    await page.getByRole("button", { name: "Directed", exact: true }).click();
    await page.getByRole("button", { name: "Weighted", exact: true }).click();
    await page.locator("#graph-u-input").fill("2");
    await page.locator("#graph-v-input").fill("3");
    await page.locator("#graph-w-input").fill("-5");
    await page.getByRole("button", { name: "Add Edge", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Negative edge weight -5 rejected/i);

    await page.locator("#graph-u-input").fill("0");
    await page.getByRole("button", { name: "Run Dijkstra", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Dijkstra from V0 computed shortest paths/i);

    await page.getByRole("button", { name: "Detect Cycle", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/No cycle detected/i);

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /Enqueue V1 and V2 into the FIFO queue/i }).click();
    await page.getByRole("button", { name: "Check Prediction" }).click();
    await expect(page.getByText(/Correct Prediction!/i)).toBeVisible();

    // 05 Debugging
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("button", { name: /Update both adj\[u\]\[v\] = w and symmetric adj\[v\]\[u\]/i }).click();
    await page.getByRole("button", { name: "Apply Repair" }).click();
    await expect(page.getByText(/Bug Fixed!/i)).toBeVisible();

    // 06 Topic Quiz (6/6)
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /Directed graphs split into in-degree and out-degree/i }).click();
    await page.getByRole("button", { name: /Adjacency Matrix checks edges in O\(1\)/i }).click();
    await page.getByRole("button", { name: /FIFO Queue expanding vertices level by level/i }).click();
    await page.getByRole("button", { name: /Pushes onto recursion\/call stack diving down/i }).click();
    await page.getByRole("button", { name: /Directed flags an edge to a VISITING \(in-stack\) ancestor/i }).click();
    await page.getByRole("button", { name: /All edge weights must be non-negative/i }).click();
    await page.getByRole("button", { name: "Submit Quiz" }).click();
    await expect(page.getByText(/Score: 6 \/ 6 \(Passed\)/i)).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Why does Dijkstra require non-negative edge weights\?/i })
      .click();
    await expect(page.getByText(/Greedy settle min\(dist\[u\]\)/i)).toBeVisible();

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
    await openProtectedPath(page, "/learn/graphs");
    await page.getByRole("button", { name: "Animation", exact: true }).click();
    await expect(page.locator('[data-testid="algorithm-panel"]')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
  });
});
