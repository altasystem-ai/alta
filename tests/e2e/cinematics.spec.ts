import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Lot C, cinematics, on the demo state: the world's trailer plays by itself at the first entry (shots played by the
// engine), never again after; skipping shows the recap; another world plays its own trailer on first entry; a
// quest's intro plays the first time its detail opens; the replay menu plays every scene again. Scenes play four
// times faster here (?cinespeed=4). Screenshots at several moments land in test-results/cinematics-*.png.

const H = (base = "http://127.0.0.1:8799") => ({ "X-Alta-Token": "e2e-token", Origin: new URL(base).origin, "Content-Type": "application/json" });
const W = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.__world; return ${fn}; })()`) as Promise<any>;
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/cinematics-${name}.png` });
const cut = (page: Page) => page.locator("#cut");
/** Waits until the scene reaches shot `i` (or later), then lets it fade in. */
const atShot = async (page: Page, i: number, settle = 400) => {
  await page.waitForFunction(n => Number(document.getElementById("cut")?.dataset.shot ?? -1) >= n, i, { timeout: 20_000 });
  await page.waitForTimeout(settle);
};

test.describe.configure({ mode: "serial" });
let errors: string[] = [];
const watch = (page: Page) => {
  errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
};
// The guide is done (it is tested in guide.spec.ts): only the scenes play here.
test.beforeAll(async ({ request, baseURL }) => {
  const r = await request.post("/api/save", { headers: H(baseURL), data: { onb: { at: "next", done: true }, introSeen: true, universe: "space" } });
  expect(r.status()).toBe(200);
});
// The other specs start from an empty save.
test.afterAll(async ({ request, baseURL }) => { await request.post("/api/save", { headers: H(baseURL), data: {} }); });

test("the trailer plays at the first entry, by the engine, then never by itself", async ({ page, request, baseURL }) => {
  test.setTimeout(60_000);
  watch(page);
  await page.goto("/apps/alta.world/?t=e2e-token&cinespeed=4");
  await expect(cut(page)).toBeVisible();
  await expect(cut(page)).toHaveAttribute("data-scene", "trailer");
  await expect(cut(page)).toHaveAttribute("data-mode", "shots");
  // Several moments of the same trailer: the title card, a line of the Daemon, an agent, the last card.
  for (const [i, name] of [[1, "trailer-title"], [6, "trailer-daemon"], [10, "trailer-agent"], [19, "trailer-end"]] as const) {
    await atShot(page, i);
    await shot(page, name);
  }
  await expect(cut(page)).toBeHidden({ timeout: 20_000 });
  await page.waitForFunction(() => (window as any).__world?.eval);
  const save = await (await request.get("/api/save", { headers: H(baseURL) })).json();
  expect(save.seen?.["trailer:space"]).toBe(true);

  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  await page.waitForTimeout(1200);
  await expect(cut(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test("another world plays its own trailer once; skipping shows its recap", async ({ page }) => {
  watch(page);
  await page.goto("/apps/alta.world/?t=e2e-token&cinespeed=4");
  await page.waitForFunction(() => (window as any).__world?.eval);
  await page.keyboard.press("3");
  await expect(cut(page)).toBeVisible({ timeout: 5000 });
  await expect.poll(() => W(page, "w.universe")).toBe("ember");
  await atShot(page, 3);
  await shot(page, "ember-trailer");
  await page.locator("#cutSkip").click();
  await expect(page.locator(".cutRecap li")).toHaveCount(3);
  await shot(page, "ember-recap");
  await page.locator(".cutRecap button.primary").click();
  await expect(cut(page)).toBeHidden();
  // Back and forth: neither trailer plays again by itself.
  await page.keyboard.press("1");
  await expect.poll(() => W(page, "w.universe")).toBe("space");
  await page.keyboard.press("3");
  await expect.poll(() => W(page, "w.universe")).toBe("ember");
  await page.waitForTimeout(1200);
  await expect(cut(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test("a quest's intro plays the first time its detail opens, over the live world", async ({ page }) => {
  watch(page);
  await page.goto("/apps/alta.world/?t=e2e-token&cinespeed=2");
  await page.waitForFunction(() => (window as any).__world?.eval);
  const uids = ["core.voice", "core.mail", "core.backup", "core.team", "core.wake"];
  const uid = await W(page, `(${JSON.stringify(uids)}).find(u => { const v = w.eval.views.find(x => x.quest.uid === u); return v && (v.status === "open" || v.status === "active"); })`);
  test.skip(!uid, "no quest with an intro is open in the demo state");
  // The journal may open on a quest that has an intro: it plays at once. Then the chosen quest's detail opens.
  const played: string[] = [];
  const catchScene = async () => {
    await page.waitForTimeout(500);
    if (!(await cut(page).isVisible())) return;
    played.push((await cut(page).getAttribute("data-scene")) ?? "");
    await atShot(page, 2, 600);
    await shot(page, "intro");
    await expect(cut(page)).toBeHidden({ timeout: 20_000 });
  };
  await page.keyboard.press("l");
  await catchScene();
  await page.locator(`#window .branchTabs button`).first().click();
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  await catchScene();
  expect(played).toContain(`${uid!.split(".")[1]}.intro`);
  // Its detail now offers it again; opening the detail again does not replay it by itself.
  await expect(page.locator("#window .cineDetail .cineIntro")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("l");
  await page.locator(`#window .branchTabs button`).first().click();
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  await page.waitForTimeout(800);
  await expect(cut(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test("the replay menu lists every scene and plays any of them again", async ({ page }) => {
  watch(page);
  await page.goto("/apps/alta.world/?t=e2e-token&cinespeed=4&u=space");
  await page.waitForFunction(() => (window as any).__world?.eval);
  await page.keyboard.press("v");
  await expect(page.locator("#window .cineMenu")).toBeVisible();
  await expect(page.locator('#window .cineRow[data-key="trailer:space"]')).toBeVisible();
  expect(await page.locator('#window .cineRow[data-key^="intro:"]').count()).toBeGreaterThanOrEqual(5);
  expect(await page.locator('#window .cineRow[data-key^="outro:"]').count()).toBeGreaterThanOrEqual(5);
  await shot(page, "menu");
  // The end of a quest, over the live world: a reveal of each agent.
  await page.locator('#window .cineRow[data-key="outro:core.team"] button').click();
  await expect(cut(page)).toHaveAttribute("data-scene", "team.outro");
  await atShot(page, 1, 420);
  await shot(page, "outro-reveal");
  await page.keyboard.press("Escape");
  await expect(page.locator(".cutRecap li").first()).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(cut(page)).toBeHidden();
  await expect(page.locator("#window .cineMenu")).toBeVisible();
  // The trailer, again, from the menu.
  await page.locator('#window .cineRow[data-key="trailer:space"] button').click();
  await expect(cut(page)).toHaveAttribute("data-scene", "trailer");
  await atShot(page, 12);
  await shot(page, "replay-trailer");
  await page.locator("#cutSkip").click();
  await page.locator(".cutRecap button.primary").click();
  await expect(cut(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test("the standalone player plays a world's scenes without the game", async ({ page }) => {
  test.setTimeout(60_000);
  // Built here (a second or so): the game's own build empties dist/. The server serves it with Alta World's page, at
  // /apps/alta.world/cinematics/.
  execFileSync(process.execPath, [join("node_modules", "vite", "bin", "vite.js"), "build", "--config", "client/features/cinematics/standalone/vite.config.ts", "--logLevel", "error"], { stdio: "inherit" });
  watch(page);
  const calls: string[] = [];
  page.on("request", r => calls.push(new URL(r.url()).pathname));
  await page.goto("/apps/alta.world/cinematics/index.html?u=claw&lang=fr&autoplay&speed=6");
  await expect(cut(page)).toHaveAttribute("data-scene", "trailer");
  await atShot(page, 6);
  await shot(page, "standalone-claw");
  await expect(page.locator("body")).toHaveAttribute("data-ended", "ended", { timeout: 20_000 });
  await expect(page.locator("#pick")).toBeVisible();
  // Skipping shows the recap, then the chooser comes back.
  await page.goto("/apps/alta.world/cinematics/index.html?u=space&scene=backup.outro&autoplay&speed=2");
  await expect(cut(page)).toHaveAttribute("data-scene", "backup.outro");
  await page.locator("#cutSkip").click();
  await expect(page.locator(".cutRecap li")).toHaveCount(2);
  await shot(page, "standalone-recap");
  await page.locator(".cutRecap button.primary").click();
  await expect(page.locator("body")).toHaveAttribute("data-ended", "skipped");
  // No API call, nothing but its own files.
  expect(calls.filter(p => !p.startsWith("/apps/alta.world/cinematics/"))).toEqual([]);
  expect(errors).toEqual([]);
});
