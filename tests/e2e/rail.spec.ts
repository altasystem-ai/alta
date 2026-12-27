// The quest panel (<alta-quest-rail>, client/quests/rail.ts) in the game: on by default; its width (or, on a phone,
// the sheet's height) leaves the world, so the camera looks at the middle of what is free; its sizes and its fold move
// the world with it, and the size is kept for the next visit. The journal reads the same steps and sends the player to
// the panel to act. In the three universes and in French. No file of the game's client makes a password field: the
// only one is the library's <alta-secret-field>, in a closed root. Screenshots go to test-results/.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { api, expect, openGame, openInRail, railNow, resetSave, test, W } from "./fixtures";

const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };
/** What the panel takes from the world, as the game set it (body's --rail-w and --rail-h). */
const taken = (page: Page) => page.evaluate(() => {
  const s = getComputedStyle(document.body);
  return { w: parseFloat(s.getPropertyValue("--rail-w")) || 0, h: parseFloat(s.getPropertyValue("--rail-h")) || 0, size: document.body.dataset.rail };
});
/** Where an entity of the map is drawn on the screen. */
const at = (page: Page, id: string) => W(page, `w.screenOf(${JSON.stringify(id)})`) as Promise<{ x: number; y: number }>;
const size = (page: Page, s: string) => page.locator(`#rail [data-part="size-button"][data-size="${s}"]`);

test.beforeEach(async ({ request }) => { await resetSave(request); });

test("on by default: its width leaves the world; wide, full screen and folded move the camera's centre", async ({ page }) => {
  await page.setViewportSize(DESK);
  const errors = await openGame(page);
  const rail = page.locator("#rail");
  await expect(rail).toBeVisible();
  await expect.poll(async () => (await taken(page)).w).toBeGreaterThan(300);
  const normal = await taken(page);
  expect(normal.size).toBe("normal");
  // The camera looks at the middle of what is free: the Guardian is drawn left of the window's middle.
  const x0 = (await at(page, "agent:guardian")).x;
  await page.waitForTimeout(500); // the HUD slides with the panel
  await page.screenshot({ path: "test-results/rail-normal.png" });

  // Wide: more is taken, the world moves left.
  await size(page, "wide").click();
  await expect.poll(async () => (await taken(page)).w).toBeGreaterThan(normal.w);
  await expect.poll(async () => (await at(page, "agent:guardian")).x).toBeLessThan(x0);
  await page.waitForTimeout(500); // the HUD slides with the panel
  await page.screenshot({ path: "test-results/rail-wide.png" });

  // Full screen: the panel is over the world; nothing is taken from it.
  await size(page, "full").click();
  await expect.poll(async () => (await taken(page)).size).toBe("full");
  expect((await taken(page)).w).toBe(0);

  // Back to normal, then folded: the world takes the whole window again.
  await size(page, "normal").click();
  await expect.poll(async () => (await taken(page)).w).toBe(normal.w);
  await rail.locator('[data-part="collapse"]').click();
  await expect.poll(async () => (await taken(page)).size).toBe("collapsed");
  await expect.poll(async () => (await at(page, "agent:guardian")).x).toBeGreaterThan(x0);
  await page.waitForTimeout(500); // the HUD slides with the panel
  await page.screenshot({ path: "test-results/rail-collapsed.png" });

  // The size is kept for the next visit.
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  await expect.poll(async () => (await taken(page)).size).toBe("collapsed");
  expect(errors).toEqual([]);
});

test("on a phone: a sheet that starts low; its height leaves the world", async ({ page }) => {
  await page.setViewportSize(PHONE);
  const errors = await openGame(page);
  await expect(page.locator("#rail")).toBeVisible();
  await expect.poll(async () => (await taken(page)).h).toBeGreaterThan(40);
  const t = await taken(page);
  expect(t.w).toBe(0);
  // The world's middle is above the sheet.
  expect(t.h).toBeLessThan(PHONE.height / 2);
  await page.waitForTimeout(500); // the HUD slides with the panel
  await page.screenshot({ path: "test-results/rail-phone.png" });
  expect(errors).toEqual([]);
});

test("the journal reads the same steps; its step to do now opens the quest panel, where it is done", async ({ page }) => {
  await page.setViewportSize(DESK);
  const errors = await openGame(page);
  await openInRail(page, "core.get");
  await expect(railNow(page)).toBeVisible();
  // The journal again: its chain is the panel's, to read, with one way to act.
  await page.keyboard.press("l");
  await page.locator('#window .qcard[data-uid="core.get"]').click();
  const chain = page.locator("#window alta-step-chain");
  await expect(chain).toBeVisible();
  await expect(chain.locator('[data-part="open-in-rail"]')).toHaveCount(1);
  await expect(chain.locator("alta-agreement, alta-signin, alta-plan-card")).toHaveCount(0);
  const panelSteps = await page.locator('#rail [data-part="step"]').evaluateAll(ss => ss.map(s => `${(s as HTMLElement).dataset.step}:${(s as HTMLElement).dataset.state}`));
  const journalSteps = await chain.locator('[data-part="step"]').evaluateAll(ss => ss.map(s => `${(s as HTMLElement).dataset.step}:${(s as HTMLElement).dataset.state}`));
  expect(journalSteps).toEqual(panelSteps);
  expect(errors).toEqual([]);
});

test("in the three universes and in French: the panel in the game's own look", async ({ page }) => {
  await page.setViewportSize(DESK);
  const errors = await openGame(page);
  const buttons = page.locator("#switch button");
  await expect(buttons).toHaveCount(3);
  const looks = new Set<string>();
  for (let i = 0; i < 3; i++) {
    await buttons.nth(i).click();
    const id = await buttons.nth(i).getAttribute("data-universe");
    await expect.poll(() => W(page, "w.universe")).toBe(id);
    await expect(page.locator("#rail")).toBeVisible();
    await page.waitForTimeout(300);
    // The panel takes the universe's colours: each universe its own.
    looks.add(await page.locator("#rail").evaluate(n => getComputedStyle(n).getPropertyValue("--aui-color-accent").trim() + "|" + getComputedStyle(n).backgroundColor));
    await page.screenshot({ path: `test-results/rail-${id}.png` });
  }
  expect(looks.size).toBe(3);
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.locator('#rail [data-part="size-button"][data-size="normal"]')).toHaveAttribute("aria-label", "Normale");
  await page.screenshot({ path: "test-results/rail-fr.png" });
  expect(errors).toEqual([]);
});

test("no file of the game's client makes a password field: secrets are typed in the library's own field", async () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|html)$/.test(f)) files.push(p); } };
  walk("client");
  const bad = files.filter(f => /type\s*=\s*["']password["']|\.type\s*=\s*["']password["']|"password"\)/.test(readFileSync(f, "utf8")));
  expect(bad).toEqual([]);
  // And no step row of the former quest card is left.
  const old = files.filter(f => /\bstepRow\b|\bchoiceCards\b/.test(readFileSync(f, "utf8")));
  expect(old).toEqual([]);
});

for (const [lang, said] of [["en", "Step 2 of 11"], ["fr", "Étape 2 sur 11"]] as const) {
  test(`${lang}: on demand, with only steps set aside left (the demo state), the panel's counter is the place of the step in front`, async ({ page, request }) => {
    await api(request, "demo", "POST", "/api/save", { v: 2, lang, introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
    await openGame(page, "demo", "nointro&guide");
    // The film and the agent are done; the consent (step 2) steps aside without the install right: none is current.
    const chain = () => page.evaluate(() => { const s = (document.querySelector("#rail alta-step-chain") as any)?.chainStore?.get(); return s && { ids: s.steps.slice(0, 3).map((x: any) => x.id), current: s.current ?? null }; });
    await expect.poll(chain).toEqual({ ids: ["film", "consent", "value-agent"], current: null });
    await expect(page.locator('#rail [data-part="step-count"]')).toHaveText(said);
  });
}

test("Enter on a button of the panel presses it, in the guide and after it, and does nothing else", async ({ page, request }) => {
  /** Puts the focus on the first button of the panel that shows, presses Enter; the clicks it got. */
  const enter = async () => {
    await expect(page.locator("#rail button:visible").first()).toBeVisible();
    await page.locator("#rail button:visible").first().evaluate((b: HTMLElement) => {
      (window as any).__clicks = 0;
      b.addEventListener("click", e => { (window as any).__clicks++; e.stopImmediatePropagation(); }, { capture: true });
      b.focus();
    });
    await page.keyboard.press("Enter");
    return page.evaluate(() => (window as any).__clicks);
  };
  await api(request, "demo", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await openGame(page, "demo", "nointro&guide");
  await expect(page.locator("#guide")).toBeVisible();
  await page.evaluate(() => (document.querySelector("#rail") as any).open("chain"));
  expect(await enter()).toBe(1);
  await api(request, "demo", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "next", done: true }, seen: { "trailer:space": true } });
  await openGame(page, "demo", "nointro");
  await expect(page.locator("#guide")).toBeHidden();
  expect(await enter()).toBe(1);
  await expect(page.locator("#panel")).toBeHidden();
});
