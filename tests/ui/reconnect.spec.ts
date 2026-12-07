// An element moved elsewhere in the page (disconnected, then connected again) takes the page's children once: what it
// drew itself is not taken for the page's extra children, so a part it stops drawing goes away, and the page's own
// child stays, once, after the element's tree.
import { expect, test } from "@playwright/test";

test("a reconnected element keeps its own children out of its slots", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto("/?c=provider");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  const seen = await page.evaluate(async () => {
    const tick = () => new Promise(r => setTimeout(r, 0));
    const el = document.createElement("alta-resource-gate") as HTMLElement & { resources?: unknown };
    el.resources = { memory: "16Gi", disk: "20Gi" };
    const own = document.createElement("i");
    own.dataset.test = "own";
    el.append(own);
    const a = document.createElement("div"), b = document.createElement("div");
    document.body.append(a, b);
    a.append(el);
    await tick();
    const kids = () => [...el.children].map(c => (c as HTMLElement).dataset.test ?? (c as HTMLElement).dataset.part);
    const before = kids();
    b.append(el); // moved: disconnected, then connected again
    await tick();
    el.setAttribute("as", "chips"); // the sentence is no longer drawn
    await tick();
    return { before, after: kids() };
  });
  expect(seen.before).toEqual(["sentence", "own"]);
  expect(seen.after).toEqual(["chip", "chip", "own"]);
  expect(errors).toEqual([]);
});
