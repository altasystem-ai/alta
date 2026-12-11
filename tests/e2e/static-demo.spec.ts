// Lot DM (PLAN-V4 §6.3): the static demo, built into a temporary folder and served as plain files (no API, no
// game server): it makes no request outside its own files, no write button is active in it, and the captures come
// from a script with no human step. The normal build (the demo server, 8799) does not carry it.
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, tickInRail } from "./fixtures";

type Served = { base: string; hits: { method: string; path: string; status: number }[]; close(): Promise<void> };
let built: { out: string; dispose(): void };
let site: Served;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  test.setTimeout(120_000);
  const { buildTemp } = await import("../../scripts/demo-build.mjs" as any);
  const { serve } = await import("../../scripts/capture/serve.mjs" as any);
  built = await buildTemp({ quiet: true });
  site = await serve(built.out);
});
test.afterAll(async () => { await site?.close(); built?.dispose(); });

const W = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.__world; return ${fn}; })()`) as Promise<any>;

/** Opens the static demo; every request of the page is kept, and nothing may leave the demo's origin. */
async function open(page: Page, query = "nointro") {
  const requests: string[] = [], errors: string[] = [];
  page.on("request", r => requests.push(r.url()));
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  // A request that would leave is refused here as well, so the test can never reach the network.
  await page.route(u => !u.href.startsWith(site.base + "/"), r => r.abort());
  await page.goto(`${site.base}/?${query}`);
  await page.waitForFunction(() => (window as any).__world?.eval && (window as any).__staticDemo);
  return { requests, errors };
}

test("the static demo runs with no server and makes no request outside its own files", async ({ page }) => {
  const from = site.hits.length;
  const { requests, errors } = await open(page);
  await expect(page.locator("#staticDemo")).toBeVisible();
  // The state card (demo or live) is in the Configure window.
  await page.locator('#actionbar .slot[data-slot="openclaw"]').click();
  await expect(page.locator("#window #liveBadge")).toContainText("Demo");
  await page.keyboard.press("Escape");
  expect(await W(page, "w.state.entities.length")).toBeGreaterThan(5);

  // Play a little: the quest log, a tick, the other windows, the universes, a reload (the save stays in the browser).
  await page.keyboard.press("l");
  const xp0 = await W(page, "w.eval.xp");
  // The step to do now, ticked in the quest panel.
  await tickInRail(page);
  await expect.poll(() => W(page, "w.eval.xp")).toBeGreaterThan(xp0);
  for (const slot of ["character", "skills", "openclaw"]) await page.locator(`#actionbar .slot[data-slot="${slot}"]`).click();
  await page.keyboard.press("Escape");
  for (const b of await page.locator("#switch button").all()) { await b.click(); await page.waitForTimeout(200); }
  const xp1 = await W(page, "w.eval.xp");
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await W(page, "w.eval.xp")).toBe(xp1);
  expect(await page.evaluate(() => !!localStorage.getItem("world.save"))).toBe(true);

  // Even a call made on purpose does not leave: answered in the page, nothing on the network.
  const answers = await page.evaluate(async () => Promise.all([
    fetch("/api/ask", { method: "POST", body: "{}" }).then(r => r.status),
    fetch("/api/save", { method: "POST", body: "{}" }).then(r => r.status),
    fetch("https://elsewhere.example/beacon").then(r => r.status),
  ]));
  expect(answers).toEqual([403, 403, 403]);

  const own = (u: string) => u.startsWith(site.base + "/");
  expect(requests.filter(u => !own(u))).toEqual([]);
  const paths = requests.map(u => new URL(u).pathname);
  expect(paths.filter(p => p.includes("/api/"))).toEqual([]);
  // Every request is one of the demo's files, and it was there.
  expect(site.hits.slice(from).filter(h => h.status !== 200)).toEqual([]);
  for (const p of new Set(paths)) expect(existsSync(join(built.out, p === "/" ? "index.html" : p)), p).toBe(true);
  const journal = await page.evaluate(() => (window as any).__staticDemo);
  expect(journal.refused).toEqual([`POST ${site.base}/api/ask`, `POST ${site.base}/api/save`, "GET https://elsewhere.example/beacon"]);
  expect(errors).toEqual([]);
});

test("no write button is active in the static demo", async ({ page }) => {
  const { errors } = await open(page);
  // Messages to agents, in every quest that has one (its "Send" is off, and says why).
  await page.keyboard.press("l");
  let quests = 0;
  for (let t = 0; t < await page.locator("#window .branchTabs button").count(); t++) {
    await page.locator("#window .branchTabs button").nth(t).click();
    for (const uid of await page.locator("#window .qcard").evaluateAll(cs => cs.map(c => (c as HTMLElement).dataset.uid!))) {
      // Opening a card can re-render the list (a repair card narrows it): a card no longer shown is skipped.
      const card = page.locator(`#window .qcard[data-uid="${uid}"]`).first();
      if (!(await card.count())) continue;
      await card.click();
      quests++;
      // Its step to do now, in the quest panel: a message to an agent there has its Send off, and says why.
      const go = page.locator('#window [data-part="open-in-rail"]');
      if (!(await go.count())) continue;
      await go.click();
      await expect(page.locator("#window")).toBeHidden();
      for (const b of await page.locator('#rail [data-part="ask"] [data-part="send"]').all()) { await expect(b).toBeDisabled(); }
      expect(await page.locator('#rail [data-part="ask"]').count()).toBe(await page.locator('#rail [data-part="ask"] small').count());
      await page.keyboard.press("l");
      await page.locator("#window .branchTabs button").nth(t).click();
    }
  }
  expect(quests).toBeGreaterThan(5);
  // Missions: a new mission can be written, not sent.
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await expect(page.locator("#window")).toBeVisible();
  await page.locator("#window .mnew").click();
  await expect(page.locator("#panel")).toBeVisible();
  const sends = page.locator("#panel .msend");
  expect(await sends.count()).toBeGreaterThan(0);
  for (const b of await sends.all()) await expect(b).toBeDisabled();
  // Nothing was refused because nothing tried to write.
  expect((await page.evaluate(() => (window as any).__staticDemo)).refused).toEqual([]);
  expect(errors).toEqual([]);
});

test("the captures are produced by a script, with no human step", async () => {
  test.setTimeout(120_000);
  const { capture } = await import("../../scripts/capture/capture.mjs" as any);
  const out = mkdtempSync(join(tmpdir(), "alta-captures-"));
  try {
    const m = await capture({ demo: built.out, out, langs: ["en"], only: ["quest", "universes"], fps: 10, encode: false, keepFrames: true, quiet: true });
    const en = m.langs.en;
    expect(en.outside).toEqual([]);
    expect(en.refused).toEqual([]);
    expect(en.errors).toEqual([]);
    const quest = en.shots.find((s: any) => s.name === "quest-done");
    expect(quest.quest).toBeTruthy();
    expect(existsSync(join(out, "en", "quest-done.png"))).toBe(true);
    expect(readdirSync(join(out, "en", "quest-done.frames")).length).toBe(34);
    expect(readdirSync(join(out, "en")).filter(f => f.startsWith("universe-")).length).toBe(3);
    expect(existsSync(join(out, "manifest.json"))).toBe(true);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("the normal build does not carry the static demo", async ({ page }) => {
  await page.goto(`${SERVERS.demo.base}/apps/alta.world/?t=${SERVERS.demo.token}&nointro`);
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await page.evaluate(() => (window as any).__staticDemo)).toBeUndefined();
  await expect(page.locator("#staticDemo")).toHaveCount(0);
});
