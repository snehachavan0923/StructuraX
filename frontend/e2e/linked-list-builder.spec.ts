import { expect, test, type Locator, type Page } from "@playwright/test";
import { installAuth0ProtocolMock, openProtectedPath } from "./helpers/auth-mock";

test.beforeEach(async ({ page }) => {
  await installAuth0ProtocolMock(page);
});

async function center(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Element has no bounding box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function mouseDrag(page: Page, start: { x: number; y: number }, end: { x: number; y: number }) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await page.mouse.up();
}

/** Wires one socket onto another node inside the canvas. */
async function dragSocketToNode(page: Page, socket: Locator, targetNode: Locator) {
  await page.locator("[data-builder-canvas]").scrollIntoViewIfNeeded();
  await mouseDrag(page, await center(socket), await center(targetNode));
}

async function openBuilder(page: Page, path: string) {
  await openProtectedPath(page, path);
  await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
  await expect(page.getByText(/Native C11 Engine/i).first()).toBeVisible();
  await page.getByRole("tab", { name: /Build It Yourself/i }).click();
  await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();
  await page.locator("[data-builder-canvas]").scrollIntoViewIfNeeded();
}

async function addNodeByDrag(page: Page) {
  const palette = page.getByRole("button", { name: /Drag node \d+ into the canvas/i });
  const canvas = page.locator("[data-builder-canvas]");
  await palette.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Canvas has no bounding box");
  await mouseDrag(page, await center(palette), {
    x: box.x + box.width * 0.62,
    y: box.y + box.height * 0.42,
  });
  await expect(page.locator("[data-builder-node]")).toHaveCount(2);
}

const node = (page: Page, id: string) => page.locator(`[data-builder-node="${id}"]`);
const socket = (page: Page, id: string, field: "prev" | "next") =>
  page.locator(`[data-socket-node="${id}"][data-socket-field="${field}"]`);

test.describe("Linked List 'Build It Yourself' node builder", () => {
  test("singly linked list: drag a node, wire next, highlight mistakes, then pass", async ({
    page,
  }) => {
    await openBuilder(page, "/learn/singly-linked-list");

    // Starter node is pre-placed as head.
    await expect(node(page, "node-1")).toContainText("10");
    await expect(node(page, "node-1")).toContainText("head");

    // Add the second node by dragging it from the palette into the canvas.
    await addNodeByDrag(page);

    // Dragging a node around the canvas works.
    const before = await node(page, "node-2").boundingBox();
    if (!before) throw new Error("node-2 missing");
    await mouseDrag(
      page,
      { x: before.x + before.width / 2, y: before.y + before.height / 2 },
      { x: before.x + before.width / 2 + 40, y: before.y + before.height / 2 + 110 },
    );
    const after = await node(page, "node-2").boundingBox();
    expect(Math.abs((after?.y ?? 0) - before.y)).toBeGreaterThan(20);

    // Check before wiring: error + highlighted socket / node.
    await page.getByRole("button", { name: "Check", exact: true }).click();
    const alert = page.getByRole("alert");
    await expect(alert).toContainText(/Not quite yet/i);
    await expect(socket(page, "node-1", "next")).toHaveClass(/var\(--error\)/);

    // Wire head.next -> node 2 by dragging from the socket onto the node.
    await dragSocketToNode(page, socket(page, "node-1", "next"), node(page, "node-2"));
    await expect(page.getByText("10.next → 20", { exact: true })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);

    // Adding a backwards link creates a cycle: Check must highlight the bad wire.
    await dragSocketToNode(page, socket(page, "node-2", "next"), node(page, "node-1"));
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(/cycle/i);
    const badWire = page.locator('[data-wire-id="node-2-next"]');
    await expect(badWire).toBeVisible();
    await expect(
      page.locator('g:has([data-wire-id="node-2-next"]) path').nth(1),
    ).toHaveAttribute("stroke", "var(--error)");

    // Remove the wrong link from the connections list and re-check.
    await page.getByRole("button", { name: "Remove connection 20 next 10" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Correct!/i);
    await expect(page.getByRole("status")).toContainText("10 → 20 → NULL");
  });

  test("doubly linked list: one next->prev drag wires both pointers", async ({ page }) => {
    await openBuilder(page, "/learn/doubly-linked-list");
    await addNodeByDrag(page);

    await expect(socket(page, "node-1", "prev")).toBeVisible();
    await expect(socket(page, "node-2", "next")).toBeVisible();

    await dragSocketToNode(page, socket(page, "node-1", "next"), node(page, "node-2"));

    await expect(page.getByText("10.next → 20", { exact: true })).toBeVisible();
    await expect(page.getByText("20.prev → 10", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Correct!/i);
  });

  test("circular linked list: loop the last node back to head", async ({ page }) => {
    await openBuilder(page, "/learn/circular-linked-list");
    await addNodeByDrag(page);

    // Head -> node 2
    await dragSocketToNode(page, socket(page, "node-1", "next"), node(page, "node-2"));

    // Not yet closed: Check reports the missing link back to head.
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(/loops? back to head/i);

    // Node 2 -> head closes the loop.
    await dragSocketToNode(page, socket(page, "node-2", "next"), node(page, "node-1"));
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Correct!/i);
    await expect(page.getByRole("status")).toContainText("10 → 20 → head");
  });

  test("doubly circular list: closing the loop mirrors both prev pointers", async ({ page }) => {
    await openBuilder(page, "/learn/doubly-linked-list");
    await page.getByRole("button", { name: "Doubly Circular" }).click();
    await addNodeByDrag(page);

    await dragSocketToNode(page, socket(page, "node-1", "next"), node(page, "node-2"));
    await dragSocketToNode(page, socket(page, "node-2", "next"), node(page, "node-1"));

    await expect(page.getByText("20.prev → 10", { exact: true })).toBeVisible();
    await expect(page.getByText("10.prev → 20", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/Correct!/i);
    await expect(page.getByRole("status")).toContainText("10 → 20 → head");
  });

  test("custom node values are optional and auto values continue otherwise", async ({ page }) => {
    await openBuilder(page, "/learn/singly-linked-list");

    const input = page.getByLabel("Custom node value");
    await input.fill("55");
    await expect(page.getByRole("button", { name: /Drag node 55 into the canvas/i })).toBeVisible();

    // Add via Enter on the input: uses 55, clears the input, previews 65.
    await input.press("Enter");
    await expect(node(page, "node-2")).toContainText("55");
    await expect(input).toHaveValue("");
    await expect(page.getByRole("button", { name: /Drag node 65 into the canvas/i })).toBeVisible();

    // Clicking the palette without a custom value keeps the continuous sequence.
    await page.getByRole("button", { name: /Drag node 65 into the canvas/i }).click();
    await expect(node(page, "node-3")).toContainText("65");
    await expect(page.getByRole("button", { name: /Drag node 75 into the canvas/i })).toBeVisible();
  });

  test("compact layout keeps picker, palette, Check and canvas in one viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 960 });
    await openProtectedPath(page, "/learn/singly-linked-list");
    await page.getByRole("button", { name: /03 Try It Yourself/i }).click();
    await page.getByRole("tab", { name: /Build It Yourself/i }).click();
    await expect(page.getByRole("heading", { name: "Build It Yourself" })).toBeVisible();

    const viewport = page.viewportSize();
    if (!viewport) throw new Error("Missing viewport");

    const checks: { label: string; locator: Locator }[] = [
      { label: "implementation picker", locator: page.getByRole("button", { name: "Doubly Circular" }) },
      { label: "Check", locator: page.getByRole("button", { name: "Check", exact: true }) },
      { label: "palette value input", locator: page.getByLabel("Custom node value") },
      { label: "canvas", locator: page.locator("[data-builder-canvas]") },
    ];
    for (const { label, locator } of checks) {
      const box = await locator.boundingBox();
      expect(box, `${label} missing`).not.toBeNull();
      expect(box!.y, `${label} top off-screen`).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height, `${label} bottom below viewport`).toBeLessThanOrEqual(
        viewport.height,
      );
    }

    // All four variants are offered.
    for (const label of ["Singly Linked List", "Doubly Linked List", "Singly Circular", "Doubly Circular"]) {
      await expect(page.getByRole("button", { name: label })).toBeVisible();
    }
  });
});
