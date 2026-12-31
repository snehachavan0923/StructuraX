import { expect, test } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

test.describe("Topic 2: Singly Linked List Complete Studio (Native C11 Engine)", () => {
  test("exercises all 7 stages, live C11 operations, edge cases, themes, and progress persistence", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await openProtectedPath(page, "/learn/singly-linked-list");

    // Verify full-width workspace without right-side Stage Guide
    await expect(
      page.getByRole("heading", { name: "Singly Linked List", exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByLabel("Supporting stage information")).not.toBeVisible();
    await expect(page.getByText("Singly Linked List Concepts")).toBeVisible();

    // 01 Learn Concept: switch lessons & check optional technical details collapsed
    const techBtn = page.getByRole("button", { name: /Technical Details \(Optional\)/i });
    await expect(techBtn).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("tab", { name: /04.*Linked List vs Array/i }).click();
    await expect(page.getByText("Array (Contiguous Row)")).toBeVisible();

    // 02 Watch Animation: verify Insert at Position regression (10->20->40 insert 30 at pos 2)
    await page.getByRole("button", { name: /02 Watch Animation/i }).click();
    await page.getByRole("tab", { name: "07 Insert at Position" }).click();
    await expect(page.getByText(/Native C11 Engine • Step 1\/7/i)).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Step Forward" }).click();
    }
    await expect(page.getByText(/Native C11 Engine • Step 7\/7/i)).toBeVisible();
    await expect(page.getByTestId("sll-node-node-0")).toHaveAttribute("data-node-address", "0x10");
    await expect(page.getByTestId("sll-node-node-0")).toHaveAttribute("data-next-address", "0x20");
    await expect(page.getByTestId("sll-node-node-1")).toHaveAttribute("data-node-address", "0x20");
    await expect(page.getByTestId("sll-node-node-1")).toHaveAttribute("data-next-address", "0x40");
    await expect(page.getByTestId("sll-node-node-3")).toHaveAttribute("data-node-address", "0x40");
    await expect(page.getByTestId("sll-node-node-3")).toHaveAttribute("data-next-address", "0x30");
    await expect(page.getByTestId("sll-node-node-2")).toHaveAttribute("data-node-address", "0x30");
    await expect(page.getByTestId("sll-node-node-2")).toHaveAttribute("data-next-address", "NULL");
    await expect(page.getByTestId("sll-arrow-node-0-to-node-1")).toBeVisible();
    await expect(page.getByTestId("sll-arrow-node-1-to-node-3")).toBeVisible();
    await expect(page.getByTestId("sll-arrow-node-3-to-node-2")).toBeVisible();
    await expect(page.getByTestId("sll-null-terminal")).toBeVisible();
    await expect(page.locator('[data-testid^="sll-gap-"]')).toHaveCount(0);

    // Also verify Reverse List preset
    await page.getByRole("tab", { name: "12 Reverse List" }).click();
    await expect(page.getByText("Native C11 Trace", { exact: true })).toBeVisible();
    await expect(page.getByText(/Native C11 Engine • Step 1\/9/i)).toBeVisible();

    // Step through to final step so animation counts as watched
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Step Forward" }).click();
    }
    await expect(page.getByText(/Native C11 Engine • Step 9\/9/i)).toBeVisible();
    await expect(page.getByRole("status")).toContainText(/List reversed! head now points to 30/i);

    // 03 Try It Yourself: live native C11 engine operations & edge cases
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await expect(page.getByText("Current list: [10, 20, 30] (3 nodes)")).toBeVisible();

    // Empty list + error handling on Delete Front
    await page.getByRole("button", { name: "Create Empty" }).click();
    await expect(page.getByText("Current list: [] (0 nodes)")).toBeVisible();
    await page.getByRole("button", { name: "Delete Front" }).click();
    await expect(page.getByRole("status")).toContainText(/Cannot delete from an empty list/i);

    // Single-node list: Insert Front into empty -> Delete Back -> empty
    await page.locator("#sll-val-input").fill("42");
    await page.getByRole("button", { name: "Insert Front" }).click();
    await expect(page.getByText("Current list: [42] (1 node)")).toBeVisible();
    await page.getByRole("button", { name: "Delete End" }).click();
    await expect(page.getByText("Current list: [] (0 nodes)")).toBeVisible();

    // Multi-node + duplicates + Insert Back / Insert At / Invalid Position / Delete At / Search / Reverse
    await page.getByRole("button", { name: "Duplicates [10,20,10]" }).click();
    await expect(page.getByText("Current list: [10, 20, 10] (3 nodes)")).toBeVisible();

    await page.locator("#sll-val-input").fill("99");
    await page.getByRole("button", { name: "Insert End" }).click();
    await expect(page.getByText("Current list: [10, 20, 10, 99] (4 nodes)")).toBeVisible();

    await page.locator("#sll-val-input").fill("15");
    await page.locator("#sll-pos-input").fill("1");
    await page.getByRole("button", { name: "Insert at Pos" }).click();
    await expect(page.getByText("Current list: [10, 15, 20, 10, 99] (5 nodes)")).toBeVisible();

    // Invalid position rejected by C engine
    await page.locator("#sll-pos-input").fill("99");
    await page.getByRole("button", { name: "Insert at Pos" }).click();
    await expect(page.getByRole("status")).toContainText(/Invalid position 99/i);

    // Delete at Pos 1
    await page.locator("#sll-pos-input").fill("1");
    await page.getByRole("button", { name: "Delete at Pos" }).click();
    await expect(page.getByText("Current list: [10, 20, 10, 99] (4 nodes)")).toBeVisible();

    // Search found & not found
    await page.locator("#sll-val-input").fill("99");
    await page.getByRole("button", { name: "Search Value" }).click();
    await expect(page.getByRole("status")).toContainText(/Search succeeded: found 99 at index 3/i);

    await page.locator("#sll-val-input").fill("777");
    await page.getByRole("button", { name: "Search Value" }).click();
    await expect(page.getByRole("status")).toContainText(/777 is not in the list/i);

    // Traverse & Iterative Reverse & Recursive Reverse
    await page.getByRole("button", { name: "Traverse" }).click();
    await expect(page.getByRole("status")).toContainText(/Traversal finished across 4 node\(s\)/i);

    await page.getByRole("button", { name: "Reverse (Iterative)" }).click();
    await expect(page.getByText("Current list: [99, 10, 20, 10] (4 nodes)")).toBeVisible();

    await page.getByRole("button", { name: "Reverse (Recursive)" }).click();
    await expect(page.getByText("Current list: [10, 20, 10, 99] (4 nodes)")).toBeVisible();

    // 04 Predict Step
    await page.getByRole("button", { name: /04 Predict Step/i }).click();
    await page.getByRole("button", { name: /head points to 5, and 5->next points to 10/i }).click();
    await expect(page.getByText(/Correct! The new node 5 becomes the first node/i)).toBeVisible();

    // 05 Debugging: repair Broken Next Pointer & Missing NULL Termination
    await page.getByRole("button", { name: /05 Debugging/i }).click();
    await page.getByRole("tab", { name: "Broken Next Pointer" }).click();
    await page.getByRole("button", { name: /Connect node20->next = node30/i }).click();
    await expect(page.getByText(/20->next points to 30 again/i)).toBeVisible();

    await page.getByRole("tab", { name: "Missing NULL Termination" }).click();
    await page.getByRole("button", { name: /Set the last node's next pointer to NULL/i }).click();
    await expect(page.getByText(/Setting 30->next = NULL gives traversal a clear stop condition/i)).toBeVisible();

    // 06 Topic Quiz: answer all 6 questions & submit
    await page.getByRole("button", { name: /06 Topic Quiz/i }).click();
    await page.getByRole("button", { name: /A data value and a next pointer/i }).click();
    await page.getByRole("button", { name: /The list is currently empty/i }).click();
    await page.getByRole("button", { name: /You only wire new_node->next = head/i }).click();
    await page.getByRole("button", { name: "O(n)", exact: true }).click();
    await page.getByRole("button", { name: /So you still have the address to call free\(temp\)/i }).click();
    await page.getByRole("button", { name: /Because flipping curr->next to prev would otherwise lose/i }).click();
    await page.getByRole("button", { name: "Submit Quiz Answers" }).click();
    await expect(page.getByText("Score: 6 / 6 (100%)")).toBeVisible();

    // AI Tutor
    await page.getByRole("button", { name: "Open AI tutor chat" }).click();
    await expect(page.getByText(/Live Gemini \+ Curated Offline/i)).toBeVisible();
    await page.getByRole("button", { name: /Why do we set new_node->next = head BEFORE/i }).click();
    await expect(page.getByText(/head is your only bookmark to the first node/i)).toBeVisible();

    await page.getByRole("button", { name: "Close AI tutor" }).click();

    // 07 Progress: verify separated visited vs completed & persistence across reload
    await page.getByRole("button", { name: /07 Progress/i }).click();
    await expect(page.getByText("Stages Visited")).toBeVisible();
    await expect(page.getByText("Activities Completed")).toBeVisible();
    await expect(page.getByText("6 / 6 stages")).toBeVisible();
    await expect(page.getByText("6 / 6", { exact: true })).toBeVisible();

    // Light & Dark themes
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Reload persistence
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
    await openProtectedPath(page, "/learn/singly-linked-list");

    await expect(
      page.getByRole("heading", { name: "Singly Linked List", exact: true }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: /Try It/i }).click();
    await expect(page.getByText(/Native C11 Engine/i)).toBeVisible();

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });
});
