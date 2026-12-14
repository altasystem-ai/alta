// Missions (lot M), on the write server (8798: --allow-ask, the fake `openclaw` only, a temporary home): from a step,
// send the Operator, see its orb leave and come back, read the answer, the step ticks. Also: a page reloaded during a
// flight finds the mission again, and the demo server (no --allow-ask) refuses to send.
import { api, expect, openGame, readCalls, resetSave, test, W } from "./fixtures";
import type { Page } from "@playwright/test";

const flights = (page: Page) => page.evaluate(() => (window as any).__missions.flights() as { id: string; agent: string; phase: string; x: number; y: number }[]);
const FIRST = "_missions.first";

test.beforeEach(async ({ request }) => {
  await resetSave(request, "write");
  // Missions of earlier tests: wait for them to come back, then put them away (they are never erased).
  await expect.poll(async () => (await api(request, "write", "GET", "/api/missions")).body.missions.filter((m: any) => m.state === "out").length).toBe(0);
  for (const m of (await api(request, "write", "GET", "/api/missions")).body.missions) if (!m.archived) await api(request, "write", "POST", `/api/missions/${m.id}/archive`);
});

/** The giver's panel, the quest in the journal, then its step in the quest panel. */
async function openFirstMission(page: Page) {
  await page.click('#party .frame[data-role="operator"]');
  await page.click(`#panel .qcard[data-uid="${FIRST}"]`);
  await page.locator('#window [data-part="open-in-rail"]').click();
  const row = page.locator('#rail [data-part="step"][data-step="send"]');
  await expect(row.locator("textarea")).toBeVisible();
  return row;
}

test("from a step, send the Operator: the orb leaves and comes back, the answer is read, the step ticks", async ({ page }, info) => {
  test.setTimeout(60_000);
  const errors = await openGame(page, "write");
  expect(await W(page, "w.features")).toContain("missions");
  const row = await openFirstMission(page);
  // The exact text is shown before anything leaves; the Operator is chosen; "Send" is there.
  const text = await row.locator("textarea").inputValue();
  expect(text).toMatch(/first test from the game|premier essai depuis le jeu/);
  await expect(row.locator('.magent.on[data-agent="operator"]')).toBeVisible();
  await page.screenshot({ path: info.outputPath("1-form.png") });
  const before = readCalls().filter(c => c.bin === "openclaw" && c.argv[0] === "agent").length;
  await row.locator(".msend").click();

  // On its way: the step says so, the party badge too; on the map, the orb leaves the Operator.
  await expect(row.locator(".mstate.out")).toBeVisible();
  await expect(page.locator('#party .frame[data-role="operator"] .badge.mission-out')).toBeAttached();
  await page.screenshot({ path: info.outputPath("2-on-the-way.png") });
  await row.locator(".mstate.out .btn").click(); // "See on the map": the camera goes to the Operator
  await expect(page.locator("#window")).toBeHidden();
  await expect.poll(async () => (await flights(page)).map(f => f.phase)).toContain("leaving");
  const start = (await flights(page))[0];
  await page.waitForTimeout(900);
  const mid = (await flights(page))[0];
  expect(Math.hypot(mid.x - start.x, mid.y - start.y)).toBeGreaterThan(20);
  await page.screenshot({ path: info.outputPath("3-orb-leaving.png") });
  await expect.poll(async () => (await flights(page)).map(f => f.phase), { timeout: 8000 }).toContain("returning");
  await page.waitForTimeout(700);
  await page.screenshot({ path: info.outputPath("4-orb-returning.png") });
  await expect.poll(async () => (await flights(page)).map(f => f.phase), { timeout: 8000 }).not.toContain("returning");

  // Back: the quest is done (an instant quest of one step), the answer reads as text.
  await expect.poll(() => W(page, `w.eval.views.find(v => v.quest.uid === "${FIRST}").status`), { timeout: 8000 }).toBe("done");
  await page.waitForTimeout(2500); // the celebration
  await page.keyboard.press("n");
  const card = page.locator("#window .mcard").first();
  await expect(card.locator(".mreply")).toHaveText(`operator heard you (${text.length} characters).`);
  await page.screenshot({ path: info.outputPath("5-board-answer.png") });
  await page.click("#winClose");
  // In the quest panel the step is done; opened again, it shows the answer.
  await expect(row).toHaveAttribute("data-state", "done");
  if (!(await row.locator(".mreply").isVisible())) await row.locator('[data-part="step-head"]').click();
  await expect(row.locator(".mreply")).toHaveText(/operator heard you/);
  await page.screenshot({ path: info.outputPath("6-step-done.png") });

  // The text went on stdin only.
  const c = readCalls().filter(x => x.bin === "openclaw" && x.argv[0] === "agent");
  expect(c.length).toBe(before + 1);
  expect(c.at(-1)).toMatchObject({ argv: ["agent", "--agent", "operator", "--timeout", "180", "--message-file", "-", "--json"] });
  expect(JSON.stringify(readCalls())).not.toContain("first test from the game");
  expect(errors).toEqual([]);
});

test("a page reloaded during a flight finds the mission again; the answer is never HTML", async ({ page }, info) => {
  const errors = await openGame(page, "write");
  // A free mission, from the board: "New mission", the Guardian, a text of the owner's.
  await page.keyboard.press("n");
  await page.click("#window .mnew");
  const form = page.locator("#panel .mform");
  await form.locator('.magent[data-agent="guardian"]').click();
  await form.locator("textarea").fill("<img src=x onerror=alert(1)> say hello");
  await expect(form.locator(".msend")).toHaveText(/Guardian/);
  await form.locator(".msend").click();
  await expect(page.locator("#panel .mstate.out")).toBeVisible();
  await expect(page.locator('#party .frame[data-role="guardian"] .badge.mission-out')).toBeVisible();
  await page.screenshot({ path: info.outputPath("1-panel-sent.png") });
  expect((await flights(page)).map(f => f.phase)).toEqual(["leaving"]);
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  // The mission came back while the page was away: it is found again, and lands at once.
  await expect.poll(async () => (await page.evaluate(() => (window as any).__missions.list.filter((m: any) => !m.archived).map((m: any) => `${m.agent}:${m.state}`)))).toEqual(["guardian:ok"]);
  await page.keyboard.press("n");
  const reply = page.locator("#window .mcard .mreply").first();
  await expect(reply).toHaveText("guardian heard you (38 characters).");
  await page.locator("#window .mcard .masked summary").first().click();
  await expect(page.locator("#window .mcard .mtextShown").first()).toHaveText("<img src=x onerror=alert(1)> say hello");
  expect(await page.locator("#window .mcard img").count()).toBe(0);
  await page.screenshot({ path: info.outputPath("2-after-reload-board.png") });
  expect(errors).toEqual([]);
});

test("the opinion of the Reviewer and the Guardian on a store item: two missions, each answer as text", async ({ page }, info) => {
  const errors = await openGame(page, "write");
  // What the store (lot S2) does: app.ui.openPanel("mission", { review: { item, name, source } }).
  await page.evaluate(() => (window as any).__missions.open({ review: { item: "community:demo-module", name: "Demo module", source: "https://example.org/demo.git @ 0123abc" } }));
  await expect(page.locator("#panel h2")).toHaveText(/Reviewer.*Guardian/);
  await expect(page.locator("#panel textarea")).toHaveValue(/Before I install Demo module|Avant que j'installe Demo module/);
  await page.click("#panel .msend");
  await expect.poll(async () => (await page.evaluate(() => (window as any).__missions.list.filter((m: any) => m.key?.startsWith("_review.community-demo-module/")).map((m: any) => `${m.agent}:${m.state}`).sort()))).toEqual(["guardian:ok", "reviewer:ok"]);
  await expect(page.locator("#panel .mstate.ok .mreply")).toHaveCount(2, { timeout: 10_000 });
  await expect(page.locator("#panel .mstate.ok .mreply").first()).toHaveText(/(reviewer|guardian) heard you/);
  await page.screenshot({ path: info.outputPath("review.png") });
  expect(errors).toEqual([]);
});

test("the demo server, without --allow-ask, shows no first mission and refuses to send (403)", async ({ page, request }) => {
  const errors = await openGame(page, "demo");
  expect(await W(page, `!!w.eval.views.find(v => v.quest.uid === "${FIRST}")`)).toBe(false);
  expect((await api(request, "demo", "POST", "/api/missions", { agent: "operator", text: "hello" })).status).toBe(403);
  await page.keyboard.press("n");
  await expect(page.locator("#window h2")).toHaveText(/Missions/);
  expect(errors).toEqual([]);
});
