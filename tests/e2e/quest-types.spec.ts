// Lot Q1: the seven quest types seen in the journal and the tracker under the three universes, a daily played over
// midnight and a repeatable turned in twice, with Playwright's clock (the page's Date and timers are injected).
import type { Page, Route } from "@playwright/test";
import { expect, openGame, railNow, resetSave, test, tickInRail, W } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const TYPES = ["campaign", "daily", "repeatable", "instant", "repair", "system", "personal"] as const;
test.use({ timezoneId: "Europe/Paris", locale: "en-GB" });
test.beforeEach(async ({ request }) => { await resetSave(request); });

/**
 * The demo has no generated quests yet (lot Q2 brings them): for this test only, /api/game gets one quest of each
 * type the demo lacks, written as the standard says (repair proven by its entity, personal with a task origin).
 */
async function withEveryType(page: Page) {
  await page.route("**/api/game", async (route: Route) => {
    const res = await route.fetch();
    const body = await res.json();
    const core = body.game.branches.find((b: { id: string }) => b.id === "core");
    const t = (en: string) => ({ en, fr: en });
    core.quests.push(
      { id: "t-instant", uid: "core.t-instant", act: 1, giver: "daemon", type: "instant", title: t("Instant: one look"), reward: { xp: 15 },
        steps: [{ id: "on", kind: "check", title: t("The operator runs"), check: { type: "entity", id: "agent:operator", state: ["incomplete"] } }] },
      { id: "t-repair", uid: "core.t-repair", act: 1, giver: "operator", type: "repair", origin: { kind: "entity", ref: "automation:demo-4" }, target: "automation:demo-4",
        title: t("Repair: the automation in error"), reward: { xp: 40 },
        steps: [{ id: "ok", kind: "check", title: t("It runs again"), check: { type: "entity", id: "automation:demo-4", state: ["running", "ok"] } }] },
      { id: "t-system", uid: "core.t-system", act: 1, giver: "guardian", type: "system", origin: { kind: "probe", ref: "modules" }, title: t("System: modules complete"), reward: { xp: 20 },
        steps: [{ id: "m", kind: "check", title: t("No module incomplete"), check: { type: "world", kind: "module", state: ["incomplete"], max: 0 } }] },
      { id: "t-personal", uid: "core.t-personal", act: 1, giver: "daemon", type: "personal", origin: { kind: "task", ref: "t1" }, title: t("Personal: call the bank"), reward: { xp: 5 },
        steps: [{ id: "call", kind: "manual", title: t("Call the bank") }] },
    );
    await route.fulfill({ response: res, json: body });
  });
}

const openJournal = async (page: Page) => {
  await page.keyboard.press("l");
  await expect(page.locator("#window")).toBeVisible();
};
const openQuest = async (page: Page, uid: string) => {
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  await expect(page.locator("#window .qcard.sel")).toHaveAttribute("data-uid", uid);
};
const view = (page: Page, uid: string) => W(page, `(({ status, xp, count, ready, period }) => ({ status, xp, count, ready, period }))(w.eval.views.find(v => v.quest.uid === ${JSON.stringify(uid)}))`);
/** The quest open in the journal: its step to do now (`id`) done in the quest panel, then the journal again. */
const tickStep = async (page: Page, id: string) => {
  await expect(page.locator(`#window [data-part="step"][data-step="${id}"][aria-current="step"]`)).toBeVisible();
  const uid = (await page.locator("#window .qcard.sel").getAttribute("data-uid"))!;
  const s = await tickInRail(page);
  await expect(s).toHaveAttribute("data-step", id);
  await expect(s).toHaveAttribute("data-state", "done");
  await openJournal(page);
  await openQuest(page, uid);
};

test("the seven types are told apart in the journal and the tracker, under the three universes", async ({ page }) => {
  await withEveryType(page);
  const errors = await openGame(page);
  const buttons = page.locator("#switch button");
  await expect(buttons).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Escape");
    await buttons.nth(i).click();
    const id = await buttons.nth(i).getAttribute("data-universe");
    await expect.poll(() => W(page, "w.universe")).toBe(id);
    await openJournal(page);
    // Sections: Today, Repeatables, Repairs, System, Personal, then the campaign's acts.
    const heads = await page.locator("#window .actHead[data-section]").evaluateAll(hs => hs.map(h => (h as HTMLElement).dataset.section));
    expect(heads).toEqual(["qt-daily", "qt-repeatable", "qt-repair", "qt-system", "qt-personal", "qt-campaign"]);
    // Every type has its pill; a pill holds a glyph and a word (readable without colour); no card is shown twice.
    const words = new Set<string>(), glyphs = new Set<string>();
    for (const t of TYPES) {
      const p = page.locator(`#window .qcard .qt-pill.qt-${t}`).first();
      await expect(p, t).toBeVisible();
      words.add((await p.locator(".qt-word").innerText()).trim());
      glyphs.add((await p.locator(".qt-glyph").innerText()).trim());
    }
    expect(words.size).toBe(7);
    expect(glyphs.size).toBe(7);
    const uids = await page.locator("#window .qcard[data-uid]").evaluateAll(cs => cs.map(c => (c as HTMLElement).dataset.uid));
    expect(new Set(uids).size).toBe(uids.length);
    await expect(page.locator('#window .qcard[data-uid="core.daily-hello"] .qt-time')).toHaveText(/00:00/);
    // The tracker: four lines in the order of the types, the campaign first; no type pill (the journal tells types).
    const types = await page.locator("#tracker .tq").evaluateAll(ls => ls.map(l => (l as HTMLElement).dataset.qtype));
    expect(types.length).toBe(4);
    expect(types[0]).toBe("campaign");
    await expect(page.locator("#tracker .qt-pill")).toHaveCount(0);
    await expect(page.locator("#tracker .qt-group")).toHaveCount(0);
    await page.screenshot({ path: `test-results/quest-types-${id}.png` });
    await page.locator('#window .actHead[data-section="qt-repair"]').evaluate(h => h.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: `test-results/quest-types-${id}-sections.png` });
    await page.keyboard.press("Escape");
    await expect(page.locator("#window")).toBeHidden();
    await page.screenshot({ path: `test-results/quest-types-${id}-tracker.png` });
  }
  // In French too.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Français" }).click();
  await openJournal(page);
  await expect(page.locator('#window .actHead[data-section="qt-daily"]')).toContainText("Du jour");
  await expect(page.locator('#window .actHead[data-section="qt-repair"]')).toContainText("Réparations");
  await expect(page.locator('#window .qcard[data-uid="core.daily-hello"] .qt-time')).toHaveText("Remise à zéro à 00:00");
  await page.screenshot({ path: "test-results/quest-types-fr.png" });
  expect(errors).toEqual([]);
});

test("a daily over midnight: done today, reset at midnight, nothing lost", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-05T23:40:00+01:00") });
  const errors = await openGame(page);
  await openJournal(page);
  await openQuest(page, "core.daily-hello");
  await expect(page.locator("#window .qt-detail .qt-time")).toHaveText("Resets at 00:00");
  await expect(page.locator("#window .qt-note")).toContainText("No streak");
  // Campaign progress made the same evening, to check that midnight keeps it.
  const xp0 = await W(page, "w.eval.xp");
  await tickStep(page, "hello");
  await expect.poll(() => view(page, "core.daily-hello")).toMatchObject({ status: "done", xp: 15, count: 1, period: "2026-12-05" });
  expect(await W(page, "w.eval.xp")).toBe(xp0 + 15); // the daily's reward only: its steps give nothing alone
  await openQuest(page, "core.get");
  await tickInRail(page);
  await openJournal(page);
  const getDone = (await view(page, "core.get")).status;
  const xpEvening = await W(page, "w.eval.xp");
  await openQuest(page, "core.daily-hello");
  await expect(page.locator('#window .qcard[data-uid="core.daily-hello"] .qt-state')).toHaveText("Done for today");
  await page.screenshot({ path: "test-results/quest-types-daily-evening.png" });

  // Midnight passes: the poll of the feature sees the reset time and asks for an evaluation.
  await page.clock.fastForward("30:00");
  await expect.poll(() => view(page, "core.daily-hello"), { timeout: 10_000 }).toMatchObject({ status: "active", xp: 15, count: 1, period: "2026-12-06" });
  expect(await W(page, "w.eval.xp")).toBe(xpEvening); // yesterday's 15 and the campaign stay
  expect((await view(page, "core.get")).status).toBe(getDone);
  await expect(page.locator(`#window [data-part="step"][data-step="hello"] [data-part="open-in-rail"]`)).toBeVisible();
  await page.screenshot({ path: "test-results/quest-types-daily-midnight.png" });

  await tickStep(page, "hello");
  await expect.poll(() => view(page, "core.daily-hello")).toMatchObject({ status: "done", xp: 30, count: 2 });
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await view(page, "core.daily-hello")).toMatchObject({ status: "done", xp: 30, count: 2 });
  expect(errors).toEqual([]);
});

test("a repeatable: turned in with the button, at rest, then turned in again", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-05T10:00:00+01:00") });
  const errors = await openGame(page);
  await openJournal(page);
  await openQuest(page, "core.repeat-checkin");
  await expect(page.locator("#window .qt-turnin")).toHaveCount(0);
  await tickStep(page, "tell");
  await expect(page.locator('#window .qcard[data-uid="core.repeat-checkin"] .qt-state')).toHaveText("Ready to turn in");
  // A ready repeatable has its own line in the tracker.
  // (The tracker is behind the window while it is open.)
  await expect(page.locator('#tracker .tq[data-uid="core.repeat-checkin"]')).toHaveCount(1);
  const before = await W(page, "w.eval.xp");
  await page.screenshot({ path: "test-results/quest-types-repeatable-ready.png" });
  await page.locator("#window .qt-turnin").click();
  await expect.poll(() => view(page, "core.repeat-checkin")).toMatchObject({ status: "cooldown", count: 1, xp: 10 });
  expect(await W(page, "w.eval.xp")).toBe(before + 10);
  await expect(page.locator("#window .qt-detail .qt-time")).toHaveText("Again at 16:00");
  await expect(page.locator('#window .qcard[data-uid="core.repeat-checkin"] .qt-state')).toHaveText("Turned in 1×");

  await page.clock.fastForward("06:00:30");
  await expect.poll(() => view(page, "core.repeat-checkin"), { timeout: 10_000 }).toMatchObject({ status: "active", count: 1 });
  await tickStep(page, "tell");
  await page.locator("#window .qt-turnin").click();
  await expect.poll(() => view(page, "core.repeat-checkin")).toMatchObject({ status: "cooldown", count: 2, xp: 20 });
  expect(errors).toEqual([]);
});

test("no xp for a quest without a step proven by the machine", async ({ page }) => {
  const errors = await openGame(page);
  await openJournal(page);
  // The demo map has an automation in error: looking over the automations (declarable) does not make the daily.
  await openQuest(page, "core.daily-automations");
  const xp0 = await W(page, "w.eval.xp");
  // The step to do now, "Look over", is ticked in the quest panel.
  const look = await tickInRail(page);
  await expect(look).toHaveAttribute("data-step", "look");
  await page.waitForTimeout(300);
  expect(await view(page, "core.daily-automations")).toMatchObject({ status: "active", xp: 0, count: 0 });
  // Its machine step offers no button: a failing check is never declared.
  await expect(railNow(page)).toHaveAttribute("data-step", "no-error");
  await expect(railNow(page).locator('[data-part="controls"] [data-variant="primary"]')).toHaveCount(0);
  expect(await W(page, "w.eval.xp")).toBe(xp0);
  expect(errors).toEqual([]);
});
