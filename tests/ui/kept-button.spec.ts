// A button an element keeps across its renders does what the last render says, never what the first one said.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page) => {
  await page.goto("/?c=provider&theme=alta&scheme=light&motion=off");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};

test("the switch of a chart's updates asks for on, then for off, and for the chart shown", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const el = document.createElement("alta-chart-detail") as HTMLElement & { detail: unknown };
    const detail = (id: string, pinned: boolean) => ({ id, title: id, version: "1.0.0", pinned, settings: [], comesWith: [], lately: [] });
    const said: unknown[] = [];
    let id = "notes";
    // The page does what is asked, then shows the release as it is now.
    el.addEventListener("alta-chart-updates", e => { const d = (e as CustomEvent).detail; said.push([d.chart, d.on]); el.detail = detail(id, !d.on); });
    el.detail = detail(id, false);
    document.querySelector("alta-provider")!.append(el);
    Object.assign(window, { said, show: (next: string) => { id = next; el.detail = detail(id, false); } });
  });
  const sw = page.locator('alta-chart-detail [data-part="switch"]');
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await page.evaluate(() => (window as unknown as { show(id: string): void }).show("mail"));
  await expect(page.locator('alta-chart-detail [data-part="title"]')).toHaveText("mail");
  await sw.click();
  expect(await page.evaluate(() => (window as unknown as { said: unknown }).said)).toEqual([["notes", false], ["notes", true], ["mail", false]]);
});

test("an agreement refused, then waiting for its turn: its button stops the wait", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const el = document.createElement("alta-agreement") as HTMLElement & { store: unknown };
    let state: Record<string, unknown> = { state: "refused" };
    const heard = new Set<(s: unknown) => void>(), sent: string[] = [];
    el.store = { get: () => state, subscribe: (f: (s: unknown) => void) => { heard.add(f); return () => heard.delete(f); }, send: (e: { type: string }) => sent.push(e.type), stop() {} };
    document.querySelector("alta-provider")!.append(el);
    Object.assign(window, { sent, now: (s: Record<string, unknown>) => { state = s; for (const f of heard) f(s); } });
  });
  const again = page.locator('alta-agreement [data-part="again"]');
  await again.click();
  await page.evaluate(() => (window as unknown as { now(s: unknown): void }).now({ state: "queued" }));
  await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "queued");
  await again.click();
  expect(await page.evaluate(() => (window as unknown as { sent: unknown }).sent)).toEqual(["retry", "stop"]);
});
