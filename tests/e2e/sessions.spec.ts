// The sessions in Alta OS's own page. Without a server's token the page plays the demo (the UI library's demo source:
// the example space's sessions, kept in memory, an answer played as the live stream plays it): a new session is
// started from the menu, its answer comes piece by piece, a text sent while the turn runs waits for its end; the list
// groups the sessions and filters them; a session that waits shows what the agent asks, and its answer is taken. With
// the token, the page reads the server's routes: a runtime without session verbs gets one plain line.
// Nothing is run anywhere: the demo source talks to no server.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
};
/** The page with no token: the demo. */
const demo = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?demo#${hash}`);

test.describe("the sessions of the example space, in the demo", () => {
  test("the menu, a new session started, its answer streamed, a text queued while the turn runs", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "spaces/bakery");
    // The menu: New session, the projects, the sessions (those that wait first) and how many wait.
    const sessions = page.locator('[data-part="nav-sessions"]');
    await expect(sessions.locator("a[data-session]")).toHaveCount(7);
    await expect(sessions.locator("a[data-session]").first()).toHaveAttribute("data-state", "waiting");
    await expect(sessions.locator(".nav-group-count")).toHaveText("2");
    await expect(sessions.locator(".nav-group-count")).toHaveAttribute("aria-label", "2 sessions waiting for an answer");
    await expect(page.locator('[data-part="nav-projects"] a[data-project]')).toHaveText(["Site", "App"]);
    await page.locator("a.nav-new").click();
    await expect(page).toHaveURL(/#sessions\/new\?space=bakery$/);
    await expect(page.locator("a.nav-new")).toHaveAttribute("aria-current", "page");

    // The new session: the agent, one field, the project, four suggestions; nothing else.
    const view = page.locator('#sessions[data-view="new"]');
    await expect(view.locator(".session-new-name")).toHaveText("Ada");
    await expect(view.locator(".session-new-suggest button")).toHaveCount(4);
    await expect(view.locator("p")).toHaveCount(0);
    const field = view.locator("textarea");
    await expect(field).toHaveAttribute("placeholder", "Ask a question, or hand over a task");
    await expect(view.locator(".session-send")).toBeDisabled();
    // Another agent of the workspace, a project.
    await view.locator('[data-part="agent"] > button').click();
    await view.locator('[data-part="agent"] [data-option="marketing-machine/marketer"]').click();
    await expect(view.locator(".session-new-name")).toHaveText("Iris");
    await view.locator('[data-part="project"] > button').click();
    await view.locator('[data-part="project"] [data-option="site"]').click();
    await expect(view.locator('[data-part="project"] > button')).toContainText("Site");
    // A suggestion fills the field; the owner's own words replace it.
    await view.locator(".session-new-suggest button", { hasText: "Check the site" }).click();
    await expect(field).toHaveValue("Check the site");
    await field.fill("Write three lines on the January bread");
    await field.press("Enter");

    // The session opens: the owner's words, the turn running, the answer coming piece by piece.
    await expect(page).toHaveURL(/#sessions\/id\/demo-new-\d+\?space=bakery$/);
    const one = page.locator('#sessions[data-view="session"]');
    await expect(one.locator("h1")).toHaveText("Write three lines on the January bread");
    await expect(one.locator(".session-owner .session-bubble")).toHaveText(["Write three lines on the January bread"]);
    await expect(one.locator('[data-part="state"]')).toHaveText("Running");
    await expect(one.locator(".session-meta")).toContainText("Iris");
    await expect(one.locator(".session-meta")).toContainText("Site");
    await expect(one.locator('[data-part="stop"]')).toBeVisible();
    // From the first moment, a line says that the agent is at it, and for how long.
    await expect(one.locator('[data-part="working"]')).toHaveText(/^Iris is (preparing the answer|working)\d+ s$/);
    // A text sent while the turn runs waits for its end.
    const reply = one.locator("textarea");
    await expect(reply).toHaveAttribute("placeholder", "Reply to Iris");
    await reply.fill("And one line on the rye");
    await reply.press("Enter");
    await expect(one.locator('[data-part="sent"]')).toContainText("And one line on the rye");
    await expect(one.locator('[data-part="sent"]')).toContainText("Sent when the turn ends");
    const text = one.locator('[data-part="agent-text"]');
    // The answer grows: a part of it first, then all of it, drawn as markdown (a list, bold), never as markup.
    await expect(text.first()).toContainText("Noted.");
    await expect(text.first()).toContainText("nothing is run on this machine");
    await expect(text.first().locator("ol > li")).toHaveCount(3);
    await expect(text.first().locator("strong")).toHaveText("first version");
    await expect(one.locator('[data-part="steps"]').first()).toContainText("1 step · Read the knowledge of the workspace");
    // The first turn ended: the queued text became the owner's second words, and gets its own answer.
    await expect(one.locator('[data-part="sent"]')).toHaveCount(0);
    await expect(one.locator(".session-owner .session-bubble")).toHaveText(["Write three lines on the January bread", "And one line on the rye"]);
    await expect(text).toHaveCount(2);
    await expect(text.nth(1)).toContainText("nothing is run on this machine");
    await expect(one.locator('[data-part="state"]')).toHaveCount(0);
    await expect(one.locator('[data-part="stop"]')).toHaveCount(0);
    // The menu lists it, and marks it as the page shown.
    await expect(sessions.locator('a[data-session][aria-current="page"]')).toHaveText("Write three lines on the January bread");
    expect(errors).toEqual([]);
  });

  test("the list: the sessions held open, today's, yesterday's, earlier; the filters; a branch and its counts", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "sessions/new?space=bakery");
    await page.locator('[data-part="sessions-all"]').click();
    await expect(page).toHaveURL(/#sessions\?space=bakery$/);
    const list = page.locator('#sessions[data-view="list"]');
    await expect(list.locator("h1")).toHaveText("Sessions");
    await expect(list.locator(".eyebrow")).toHaveText("Corner Bakery");
    await expect(list.locator(".sessions-group-title")).toHaveText(["Open in the app 3", "Today 3", "Yesterday 2", "Earlier 1"]);
    await expect(list.locator(".sessions-cols span")).toHaveText(["Subject", "Agent", "Project", "Activity"]);
    const open = list.locator('[data-group="open"] .sessions-row');
    await expect(open).toHaveCount(3);
    await expect(open.nth(0)).toHaveAttribute("data-state", "waiting");
    await expect(open.nth(2)).toHaveAttribute("data-state", "running");
    await expect(open.nth(2).locator(".sessions-when")).toHaveText("now");
    const vat = list.locator('.sessions-row[data-session="demo-cart-vat"]');
    await expect(vat.locator('[data-part="git"]')).toHaveText("fix/cart-vat · +42 −7");
    await expect(vat.locator(".sessions-agent")).toHaveText("AArchitect");
    await expect(vat.locator(".sessions-project")).toHaveText("Site");
    await expect(vat.locator('.session-mark[data-state="waiting"]')).toHaveAttribute("aria-label", "Waiting for an answer");
    await expect(list.locator('.sessions-row[data-session="demo-morning"] .sessions-project')).toHaveText("—");
    // By agent, then by project.
    await expect(list.locator(".sessions-agents button")).toHaveText(["All agents", "Ada", "Iris", "Architect"]);
    await list.locator(".sessions-agents button", { hasText: "Iris" }).click();
    await expect(list.locator(".sessions-row")).toHaveCount(2);
    await expect(list.locator(".sessions-row .sessions-agent")).toHaveText(["IIris", "IIris"]);
    await list.locator('[data-part="project"] > button').click();
    await list.locator('[data-part="project"] [data-option="site"]').click();
    await expect(list.locator('[data-part="empty"]')).toHaveText("No session matches these filters.");
    await list.locator(".sessions-agents button", { hasText: "All agents" }).click();
    await expect(list.locator(".sessions-row")).toHaveCount(2);
    // In French.
    await speak(page, "fr");
    await expect(list.locator(".sessions-cols span")).toHaveText(["Sujet", "Agent", "Projet", "Activité"]);
    await expect(list.locator(".sessions-agents button").first()).toHaveText("Tous les agents");
    await expect(page.locator("a.nav-new .nav-new-name")).toHaveText("Nouvelle session");
    await speak(page, "en");
    // The page is read again: the shortcut answers once the machine is read, as the sessions of the menu do.
    await expect(page.locator('[data-part="nav-sessions"] a[data-session]').first()).toBeVisible();
    // Ctrl+N opens a new session in the workspace shown.
    await page.keyboard.press("Control+n");
    await expect(page).toHaveURL(/#sessions\/new\?space=bakery$/);
    expect(errors).toEqual([]);
  });

  test("a session is renamed with the owner's own title, then closed: it leaves the list and the menu", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "sessions/id/demo-morning?space=bakery");
    const view = page.locator('#sessions[data-view="session"]');
    await expect(view.locator("h1.session-title")).toBeVisible();
    await view.locator('[data-part="rename-open"]').click();
    const field = view.locator('[data-part="rename"] input');
    await field.fill("Briefing of Monday");
    await field.press("Enter");
    await expect(view.locator("h1.session-title")).toHaveText("Briefing of Monday");
    await expect(page.locator('[data-part="nav-sessions"]')).toContainText("Briefing of Monday");
    // Escape leaves the title as it was
    await view.locator('[data-part="rename-open"]').click();
    await view.locator('[data-part="rename"] input').fill("Something else");
    await view.locator('[data-part="rename"] input').press("Escape");
    await expect(view.locator("h1.session-title")).toHaveText("Briefing of Monday");
    await view.locator('[data-part="close"]').click();
    await expect(page).toHaveURL(/#sessions\?space=bakery$/);
    await expect(page.locator('#sessions[data-view="list"]')).not.toContainText("Briefing of Monday");
    await expect(page.locator('[data-part="nav-sessions"]')).not.toContainText("Briefing of Monday");
    expect(errors).toEqual([]);
  });

  test("a session that waits: what the agent asks, its answers, the mode; the answer is taken and the turn goes on", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "sessions?space=bakery");
    await page.locator('.sessions-row[data-session="demo-cart-vat"]').click();
    await expect(page).toHaveURL(/#sessions\/id\/demo-cart-vat\?space=bakery$/);
    const one = page.locator('#sessions[data-view="session"]');
    await expect(one.locator("h1")).toHaveText("Cart: 5.5% VAT on bread");
    await expect(one.locator('[data-part="state"]')).toHaveText("Waiting for an answer");
    await expect(one.locator(".session-meta")).toContainText("fix/cart-vat");
    // The agent's words as markdown, a block of code shown as text; its steps folded, with what is still to come.
    await expect(one.locator('[data-part="agent-text"] pre code')).toContainText("RATES[item.category]");
    const steps = one.locator('[data-part="steps"]');
    await expect(steps).toHaveCount(3);
    await expect(steps.first().locator(".session-steps-fold")).toContainText("5 steps");
    await expect(steps.first().locator("ol")).toHaveCount(0);
    await steps.first().locator(".session-steps-fold").click();
    await expect(steps.first().locator("ol > li")).toHaveCount(5);
    await expect(steps.first().locator("ol > li").nth(1)).toContainText("src/cart/tax.ts");
    await expect(steps.last().locator(".session-step-status")).toHaveText("To come");
    // The card of what it asks: its words, one button per answer.
    const ask = one.locator('[data-part="ask"]');
    await expect(ask.locator(".session-ask-title")).toHaveText("Run git push origin fix/cart-vat");
    await expect(ask.locator(".session-ask-title code")).toHaveText("Run git push origin fix/cart-vat");
    await expect(ask.locator("button")).toHaveText(["Allow", "Always allow", "Reject"]);
    await expect(ask.locator("p")).toHaveCount(1);
    await speak(page, "fr");
    await expect(ask.locator("button")).toHaveText(["Autoriser", "Toujours autoriser", "Refuser"]);
    await expect(one.locator('[data-part="state"]')).toHaveText("Attend une réponse");
    await speak(page, "en");
    // The mode.
    const mode = one.locator('[data-part="mode"]');
    await expect(mode.locator("> button")).toHaveText("Mode: Normal");
    await mode.locator("> button").click();
    await mode.locator('[data-option="plan"]').click();
    await expect(mode.locator("> button")).toHaveText("Mode: Plan first");
    // Allowed: the card goes, the turn goes on and ends; the menu no longer counts it.
    await ask.locator('button[data-kind="allow"]').click();
    await expect(ask).toHaveCount(0);
    await expect(one.locator('[data-part="agent-text"]').last()).toHaveText("Done.");
    await expect(one.locator('[data-part="state"]')).toHaveCount(0);
    await expect(steps.last().locator(".session-step-status")).toHaveCount(0);
    await expect(page.locator('[data-part="nav-sessions"] .nav-group-count')).toHaveText("1");
    // A session that is not there.
    await demo(page, "sessions/id/nowhere?space=bakery");
    await expect(page.locator('[data-part="missing"]')).toHaveText("This session is no longer there.");
    expect(errors).toEqual([]);
  });
});

test("with the server: a runtime without session verbs gets one plain line; a server's refusal is shown as written", async ({ page }) => {
  // The answers of the routes are given here, as the contract writes them: this page reads nothing else.
  await page.route("**/api/sessions?*", r => r.fulfill({ json: { sessions: [], support: "none" } }));
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#sessions?space=bakery`);
  const list = page.locator('#sessions[data-view="list"]');
  await expect(list.locator('[data-part="none"]')).toHaveText("The agent program of this machine does not list its sessions.");
  await expect(list.locator(".sessions-filters")).toHaveCount(0);
  // Starting a session on a server that turned it off: its own word, nothing opened.
  await page.route("**/api/sessions", r => (r.request().method() === "POST" ? r.fulfill({ status: 403, json: { error: "turned off" } }) : r.fallback()));
  await page.locator("a.nav-new").click();
  const view = page.locator('#sessions[data-view="new"]');
  await view.locator("textarea").fill("Morning briefing");
  await view.locator(".session-send").click();
  await expect(view.locator('[data-part="refused"]')).toHaveText("Refused by the server: turned off.");
  await expect(page).toHaveURL(/#sessions\/new\?space=bakery$/);
  await expect(view.locator("textarea")).toHaveValue("Morning briefing");
});

test.describe("with the server, while an answer of a route is awaited", () => {
  const row = (id: string) => ({ id, space: "bakery", agent: { chart: "team-lead", agent: "director", title: "Ada" }, title: `Talk ${id}`, at: new Date().toISOString(), state: null });
  /** The sessions s1 and s2, open and silent; `release` answers the call that waits (a start, a message sent). */
  const held = async (page: Page) => {
    let answer = () => {};
    const wait = () => new Promise<void>(ok => { answer = ok; });
    await page.route(/\/api\/sessions(\?.*)?$/, async r => {
      if (r.request().method() !== "POST") return r.fulfill({ json: { sessions: [row("s1"), row("s2")], support: "full" } });
      await wait();
      return r.fulfill({ json: { session: row("s1") } });
    });
    await page.route(/\/api\/sessions\/s[12]$/, r => r.fulfill({ json: { session: row(r.request().url().slice(-2)), items: [] } }));
    await page.route(/\/api\/sessions\/s[12]\/events$/, () => {});
    await page.route(/\/api\/sessions\/s[12]\/send$/, async r => { await wait(); return r.fulfill({ status: 409, json: { error: "a turn already runs" } }); });
    return () => answer();
  };
  const go = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`);

  for (const [where, hash, field, refused] of [
    ["a session", "sessions/id/s1?space=bakery", '#sessions[data-view="session"] textarea', '[data-part="refused"]'],
    ["a tile", "sessions/side?space=bakery&ids=s1,s2", '.session-tile[data-session="s1"] textarea', '.session-tile[data-session="s1"] [data-part="refused"]'],
  ] as const) test(`${where}: a message refused comes back before what was typed meanwhile`, async ({ page }) => {
    const release = await held(page);
    await go(page, hash);
    const f = page.locator(field);
    const asked = page.waitForRequest(/\/send$/);
    await f.fill("first message");
    await f.press("Enter");
    await asked;
    await expect(f).toHaveValue("");
    await f.fill("a second thought");
    release();
    await expect(page.locator(refused)).toContainText("a turn already runs");
    await expect(f).toHaveValue("first message\n\na second thought");
  });

  for (const [where, hash, field] of [
    ["a new session", "sessions/new?space=bakery", '#sessions[data-view="new"] textarea'],
    ["a project", "spaces/bakery/projects/site", '[data-part="overview"] textarea'],
  ] as const) test(`${where}: a session that starts once the person is elsewhere does not pull them back`, async ({ page }) => {
    const release = await held(page);
    await go(page, hash);
    const asked = page.waitForRequest(r => r.method() === "POST" && /\/api\/sessions$/.test(r.url()));
    await page.locator(field).fill("Check the site");
    await page.locator(field).press("Enter");
    await asked;
    await page.evaluate(() => { location.hash = "system/machine"; });
    await expect(page.locator('[data-part="activity-cap"]')).toBeVisible();
    const answered = page.waitForResponse(r => r.request().method() === "POST" && /\/api\/sessions$/.test(r.url()));
    release();
    await (await answered).finished();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/#system\/machine$/);
  });
});
