// Lot Q2, generated quests on the demo map, with no patch of /api/game: the automation in error gives one repair
// (the incomplete module none), the failing probe one system quest, the demo task file two personal quests. The
// "Repair" button on the entity opens its quest; the map then heals (the world as the server would send it), relapses
// and loses the entity: 40 xp once, no second xp, the quest removed. The Tasks tab adds a typed task.
import type { Page, Route } from "@playwright/test";
import { expect, openGame, resetSave, test, W } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const REPAIR = "_repair.automation-demo-4";
const SHOTS = process.env.Q2_SHOTS ?? "test-results";
/** The quest open in the journal, shown in the quest panel ("Do it in the quest panel"). */
const openInRailFromJournal = async (page: Page) => { await page.locator(`#window [data-part="open-in-rail"]`).click(); await expect(page.locator("#window")).toBeHidden(); };
test.use({ locale: "fr-FR" });
test.beforeEach(async ({ request }) => { await resetSave(request); });

const view = (page: Page, uid: string) =>
  W(page, `(v => v ? { status: v.status, xp: v.xp, count: v.count } : null)(w.eval.views.find(v => v.quest.uid === ${JSON.stringify(uid)}))`);
const generated = (page: Page) => W(page, `w.eval.views.filter(v => v.quest.uid.startsWith("_")).map(v => v.quest.uid).sort()`);

/** Brings the camera over an entity (the avatar stands under it), then clicks it: its panel opens. */
async function clickEntity(page: Page, id: string) {
  await page.evaluate(id => {
    const w = (window as any).__world, s = w.screenOf(id);
    w.avatar.x = w.cam.x + (s.x - innerWidth / 2) / w.cam.zoom;
    w.avatar.y = w.cam.y + (s.y + 25 * w.cam.zoom - innerHeight / 2) / w.cam.zoom + 120;
    w.avatar.moving = false;
  }, id);
  await page.waitForTimeout(1500);
  const at = await W(page, `w.screenOf(${JSON.stringify(id)})`);
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#panel")).toBeVisible();
  await expect(page.locator("#panel h2").first()).toBeVisible();
}

/** The world the server would send with the automation in another state ("gone": not on the map). */
async function mapWith(page: Page, state: "ok" | "error" | "gone") {
  await page.unroute("**/api/world");
  await page.route("**/api/world", async (route: Route) => {
    const res = await route.fetch();
    const body = await res.json();
    const list = body.map.automations as { id: string; state: string }[];
    body.map.automations = state === "gone" ? list.filter(a => a.id !== "demo-4") : list.map(a => a.id === "demo-4" ? { ...a, state } : a);
    await route.fulfill({ response: res, json: body });
  });
  // The save waits 250 ms before it is written; the reload reads the world again.
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
}

test("the demo map gives real generated quests, in their journal sections", async ({ page }) => {
  const errors = await openGame(page);
  expect(await generated(page)).toEqual([REPAIR, "_personal.f-821d2baa24", "_personal.f-8a9a78c952", "_system.gateway"].sort());
  // Exactly one repair: the automation in error; the incomplete module (briefing) opens none.
  const repairs = await W(page, `w.eval.views.filter(v => v.type === "repair" && v.branch.generated).map(v => v.quest.target)`);
  expect(repairs).toEqual(["automation:demo-4"]);
  await page.keyboard.press("l");
  await expect(page.locator("#window")).toBeVisible();
  for (const [section, uid] of [["qt-repair", REPAIR], ["qt-system", "_system.gateway"], ["qt-personal", "_personal.f-821d2baa24"]]) {
    await expect(page.locator(`#window .actHead[data-section="${section}"]`)).toBeVisible();
    await expect(page.locator(`#window .qcard[data-uid="${uid}"]`)).toBeVisible();
  }
  await expect(page.locator(`#window .qcard[data-uid="${REPAIR}"]`)).toContainText("Réparer Operator · inbox triage");
  await expect(page.locator('#window .qcard[data-uid="_system.gateway"]')).toContainText("La Gateway ne répond pas");
  await expect(page.locator('#window .qcard[data-uid="_personal.f-821d2baa24"]')).toContainText("Call the bank about the card");
  await page.locator('#window .actHead[data-section="qt-repair"]').evaluate(h => h.scrollIntoView({ block: "start" }));
  await page.locator(`#window .qcard[data-uid="${REPAIR}"]`).click();
  await expect(page.locator(`#window [data-part="step"][data-step="healthy"]`)).toBeVisible();
  // The proof is the map: no button to declare it (in the quest panel, where steps are done).
  await page.screenshot({ path: `${SHOTS}/q2-journal-sections.png` });
  await openInRailFromJournal(page);
  await expect(page.locator(`#rail [data-part="step"][data-step="healthy"] [data-part="controls"] [data-variant="primary"]`)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Repair on the entity; healed: 40 xp once; relapse: no second xp; gone: removed", async ({ page }) => {
  const errors = await openGame(page);
  await clickEntity(page, "automation:demo-4");
  await expect(page.locator("#panel h2").first()).toHaveText("Operator · inbox triage");
  const repair = page.locator("#panel .btns button.primary", { hasText: "Réparer" });
  await expect(repair).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/q2-repair-entity.png` });
  // A healthy entity has no Repair button.
  await page.keyboard.press("Escape");
  await clickEntity(page, "module:google");
  await expect(page.locator("#panel button", { hasText: "Réparer" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await clickEntity(page, "automation:demo-4");
  await page.locator("#panel .btns button.primary", { hasText: "Réparer" }).click();
  await expect(page.locator("#window")).toBeVisible();
  await expect(page.locator("#window .qcard.sel")).toHaveAttribute("data-uid", REPAIR);
  await expect(page.locator(`#window [data-part="step"][data-step="send"]`)).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/q2-repair-quest.png` });
  expect(await view(page, REPAIR)).toEqual({ status: "active", xp: 0, count: 0 });
  const xp0 = await W(page, "w.eval.xp");

  await mapWith(page, "ok");
  await expect.poll(() => view(page, REPAIR)).toEqual({ status: "done", xp: 40, count: 1 });
  // The healed map may finish other quests too (the daily "no automation in error"): the repair's own share is 40.
  const xpHealed = await W(page, "w.eval.xp");
  expect(xpHealed).toBeGreaterThanOrEqual(xp0 + 40);
  // No Repair button once it is healthy.
  await clickEntity(page, "automation:demo-4");
  await expect(page.locator("#panel button", { hasText: "Réparer" })).toHaveCount(0);

  await mapWith(page, "error");
  await expect.poll(() => view(page, REPAIR)).toEqual({ status: "active", xp: 40, count: 1 });
  await mapWith(page, "ok");
  await expect.poll(() => view(page, REPAIR)).toEqual({ status: "done", xp: 40, count: 1 });
  expect(await W(page, "w.eval.xp")).toBe(xpHealed);

  // Broken again, then gone from the map: the quest is removed, the xp already won stays.
  await mapWith(page, "error");
  await mapWith(page, "gone");
  expect(await view(page, REPAIR)).toBeNull();
  // Its 40 xp stay in the total, though no quest shows them any more.
  expect(await W(page, "w.eval.xp - w.eval.views.reduce((n, v) => n + v.xp, 0)")).toBe(40);
  await page.unroute("**/api/world");
  expect(errors).toEqual([]);
});

test("the Tasks tab: a typed task is a personal quest (5 xp); the task file is shown read only", async ({ page }) => {
  const errors = await openGame(page);
  await page.keyboard.press("t");
  await expect(page.locator("#window .gen-tasks")).toBeVisible();
  await expect(page.locator("#window .gen-source")).toContainText("content/demo/tasks.demo.md");
  await expect(page.locator("#window .gen-task.file")).toHaveCount(3);
  await expect(page.locator("#window .gen-task.file button")).toHaveCount(0);
  await page.locator("#window .gen-input").fill("Arroser les plantes");
  await page.locator("#window .gen-add button[type=submit]").click();
  await expect(page.locator("#window .gen-task:not(.file)")).toHaveCount(1);
  const id = await page.locator("#window .gen-task:not(.file)").getAttribute("data-task");
  const uid = `_personal.${id}`;
  expect(await view(page, uid)).toMatchObject({ status: "open", xp: 0 });
  const xp0 = await W(page, "w.eval.xp");
  await page.locator("#window .gen-task:not(.file) .gen-box").click();
  await expect.poll(() => view(page, uid)).toMatchObject({ status: "done", xp: 5 });
  expect(await W(page, "w.eval.xp")).toBe(xp0 + 5);
  await page.screenshot({ path: `${SHOTS}/q2-tasks.png` });
  // Removed: the quest leaves, its xp stays.
  await page.locator("#window .gen-task:not(.file) .gen-remove").click();
  await expect.poll(() => view(page, uid)).toBeNull();
  expect(await W(page, "w.eval.xp")).toBe(xp0 + 5);
  expect(errors).toEqual([]);
});
