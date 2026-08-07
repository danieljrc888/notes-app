import { test, expect, type Page } from "@playwright/test";

const PASSWORD = "cozy-notes-e2e-42";

function uniqueEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}@example.com`;
}

async function signup(page: Page, email: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Oops! I've never been here before" }).click();
  await expect(page.getByRole("heading", { name: "Yay, New Friend!" })).toBeVisible();
  await page.getByPlaceholder("Email address").fill(email);
  await page.getByPlaceholder("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await expect(page.getByRole("button", { name: "New Note" })).toBeVisible();
}

async function createNote(page: Page, title: string, body: string) {
  await page.getByRole("button", { name: "New Note" }).click();
  await page.getByPlaceholder("Note Title").fill(title);
  await page.getByPlaceholder("Pour your heart out...").fill(body);
  await expect(page.getByText(/Last Edited:/)).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator('[draggable="true"]', { hasText: title })).toBeVisible();
}

// HTML5 drag events can't be produced by mouse automation, so drive the app's
// real handlers with dispatched DragEvents: start on the source card, a
// dragover just above the target's top edge (dropTarget reads pure geometry),
// then drop on the grid container.
async function dragBefore(page: Page, sourceTitle: string, targetTitle: string) {
  const step = (type: "dragstart" | "dragover" | "drop") =>
    page.evaluate(
      ([src, tgt, kind]) => {
        const cards = [...document.querySelectorAll<HTMLElement>('[draggable="true"]')];
        const source = cards.find((c) => c.textContent?.includes(src));
        const target = cards.find((c) => c.textContent?.includes(tgt));
        if (!source || !target) throw new Error("card not found");
        const grid = source.parentElement!;
        const box = target.getBoundingClientRect();
        const init: DragEventInit = {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer(),
          clientX: box.left + box.width / 2,
          clientY: box.top - 5,
        };
        const el = kind === "dragstart" ? source : grid;
        el.dispatchEvent(new DragEvent(kind, init));
      },
      [sourceTitle, targetTitle, type] as const,
    );
  await step("dragstart");
  await page.waitForTimeout(100);
  await step("dragover");
  await page.waitForTimeout(100);
  await step("drop");
}

test("signup, autosave a note, edit it, and log back in", async ({ page }) => {
  const email = uniqueEmail("flow");
  await signup(page, email);
  await expect(page.getByText("waiting for your charming notes")).toBeVisible();

  await createNote(page, "Groceries", "- milk\n- bread");

  await page.locator('[draggable="true"]', { hasText: "Groceries" }).click();
  await expect(page.getByPlaceholder("Pour your heart out...")).toHaveValue("- milk\n- bread");
  await page.getByPlaceholder("Pour your heart out...").fill("- milk\n- bread\n- eggs");
  await expect(page.getByText(/Last Edited:/)).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByPlaceholder("Email address").fill(email);
  await page.getByPlaceholder("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.locator('[draggable="true"]', { hasText: "eggs" })).toBeVisible();
});

test("drag-and-drop reorder persists across reloads", async ({ page }) => {
  await signup(page, uniqueEmail("dnd"));
  await createNote(page, "First note", "one");
  await createNote(page, "Second note", "two");

  // Newest lands on top of the manual order.
  const cards = page.locator('[draggable="true"]');
  await expect(cards.first()).toContainText("Second note");

  await dragBefore(page, "First note", "Second note");
  await expect(cards.first()).toContainText("First note");

  await page.reload();
  await expect(cards.first()).toContainText("First note");
});
