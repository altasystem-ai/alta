import { expect, test, type Page } from "@playwright/test";
import { railNow, SERVERS, tickInRail } from "./fixtures";

const open = async (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/?t=e2e-token&nointro");
  await page.waitForFunction(() => (window as any).__world?.eval);
  await expect(page.locator("#guide")).toBeHidden();
  return errors;
};
// Each test starts from an empty save (the guide spec plays before and leaves its own progress), and `nointro`
// skips the guide: the HUD is tested here, the guide in guide.spec.ts.
test.beforeEach(async ({ request }) => {
  const r = await request.post("/api/save", { headers: { "X-World-Token": "e2e-token", Origin: SERVERS.demo.base, "Content-Type": "application/json" }, data: {} });
  expect(r.status()).toBe(200);
});
const W = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.__world; return ${fn}; })()`) as Promise<any>;

test("the same state under every universe", async ({ page }) => {
  const errors = await open(page);
  const buttons = page.locator("#switch button");
  await expect(buttons).toHaveCount(3);
  const counts: number[] = [];
  for (let i = 0; i < 3; i++) {
    await buttons.nth(i).click();
    const id = await buttons.nth(i).getAttribute("data-universe");
    await expect.poll(() => W(page, "w.universe")).toBe(id);
    await page.waitForTimeout(500);
    counts.push(await W(page, "w.state.entities.length"));
    await page.screenshot({ path: `test-results/universe-${id}.png` });
  }
  expect(new Set(counts).size).toBe(1);
  // The state card is in the Configure window, not on the map.
  await expect(page.locator("#liveBadge")).toHaveCount(0);
  await page.locator('#actionbar .slot[data-slot="openclaw"]').click();
  await expect(page.locator("#window #liveBadge")).toContainText("Demo");
  await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
});

test("the HUD shows progress at a glance and everything opens with a click", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator("#lvlOrb")).toHaveText(/\d/);
  await expect(page.locator("#progText")).toContainText("quests");
  await expect(page.locator("#party .frame")).toHaveCount(5);
  await expect(page.locator("#actionbar .slot")).toHaveCount(7);
  await expect(page.locator("#tracker .tq").first()).toBeVisible();
  // a party frame opens the giver's panel
  await page.locator('#party .frame[data-role="architect"]').click();
  await expect(page.locator("#panel")).toBeVisible();
  await expect(page.locator("#panel .giver")).toBeVisible();
  await page.keyboard.press("Escape");
  // clicking an agent in the world opens it too
  await page.waitForTimeout(800);
  const at = await W(page, `w.screenOf("agent:guardian")`);
  expect(at).toBeTruthy();
  await page.mouse.click(at.x, at.y);
  await expect(page.locator("#panel .giver")).toBeVisible();
  // action bar slots open the windows
  for (const tab of ["quests", "character", "skills"]) {
    await page.locator(`#actionbar .slot[data-slot="${tab}"]`).click();
    await expect(page.locator("#window")).toBeVisible();
    await page.screenshot({ path: `test-results/window-${tab}.png` });
  }
  await page.keyboard.press("Escape");
  await expect(page.locator("#window")).toBeHidden();
  // the tracker opens the quest log on its quest
  await page.locator("#tracker .tq").first().click();
  await expect(page.locator("#window .qcard.sel")).toBeVisible();
  expect(errors).toEqual([]);
});

test("ticking steps moves the quest forward and survives a reload", async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press("l");
  const xp0 = await W(page, "w.eval.xp");
  // A quest whose step to do now the player ticks by hand (the first one selected may be an action this demo server
  // does not run, such as the fresh start of a machine not marked clean yet).
  const uid = await W(page, `(w.eval.views.find(v => (v.status === "open" || v.status === "active") && v.steps.find(s => s.status !== "done" && s.status !== "declared")?.step.kind === "manual") || {}).quest?.uid`);
  expect(uid).toBeTruthy();
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  await expect(page.locator("#window .qcard.sel")).toHaveAttribute("data-uid", uid);
  // The step to do now is done in the quest panel: "I did it" there.
  await tickInRail(page);
  await expect.poll(() => W(page, "w.eval.xp")).toBeGreaterThan(xp0);
  const choice = railNow(page).locator('[data-part="choice"]').first();
  if (await choice.count()) { await choice.click(); await expect(page.locator('#rail [data-part="step"][data-state="done"] [data-part="step-value"]').first()).toBeVisible(); }
  const done = await W(page, `w.eval.views.find(v => v.quest.uid === ${JSON.stringify(uid)}).done`);
  expect(done).toBeGreaterThan(0);
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await W(page, `w.eval.views.find(v => v.quest.uid === ${JSON.stringify(uid)}).done`)).toBe(done);
  expect(errors).toEqual([]);
});

test("sending to an agent is off until the owner says go", async ({ page }) => {
  await open(page);
  const uid = await W(page, `(w.eval.views.find(v => v.status !== "locked" && v.status !== "done" && (v.quest.ask || v.steps.some(s => s.step.ask))) || {}).quest?.uid`);
  test.skip(!uid, "no open quest with a message in the demo state");
  await page.keyboard.press("l");
  await page.locator(`#window .branchTabs button`).first().click();
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  const send = page.locator("#window .askBox button.primary").first();
  await expect(send).toBeDisabled();
  await expect(page.locator("#window .askBox small.gloss").first()).toBeVisible();
});

test("the API refuses a call without the token, from another origin, and any write or ask", async ({ request }) => {
  const ok = { "X-World-Token": "e2e-token", Origin: SERVERS.demo.base, "Content-Type": "application/json" };
  expect((await request.get("/api/world")).status()).toBe(403);
  expect((await request.get("/api/game", { headers: ok })).status()).toBe(200);
  expect((await request.post("/api/save", { headers: { ...ok, Origin: "http://evil.example" }, data: {} })).status()).toBe(403);
  expect((await request.post("/api/quests/core.wake/run", { headers: ok, data: {} })).status()).toBe(403);
  expect((await request.post("/api/ask", { headers: ok, data: { agent: "main", text: "hello" } })).status()).toBe(403);
});
