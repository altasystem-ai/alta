// What an open session makes, sessions side by side, Home and the menu, in Alta OS's own page. Without a server's
// token the page plays the demo (the UI library's demo source: the example space's sessions kept in memory): the
// panel of a session on a branch lists its changes and draws the patch of a file, its plan follows the stream, the
// panel folds; up to four sessions are followed side by side, an ask answered and a text sent in place; Home gathers
// what waits, what runs, the decisions and the latest events, and starts a session; the menu folds Configure.
// Nothing is run anywhere: the demo source talks to no server.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
};
/** The page with no token: the demo. */
const demo = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?demo#${hash}`);

test.describe("what an open session makes", () => {
  test("a session on a branch: its changes, the patch of a file, its plan live; the panel folds", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "sessions/id/demo-cart-vat?space=bakery");
    const panel = page.locator('#sessions [data-part="panel"]');
    await expect(panel.getByRole("tab")).toHaveText(["Changes 3", "Plan 4"]);
    await expect(panel.getByRole("tab", { name: "Changes" })).toHaveAttribute("aria-selected", "true");
    // The files with their counts; the first one is shown as a diff.
    const files = panel.locator('[data-part="changes"] button');
    await expect(files).toHaveText(["src/cart/tax.ts+28 −5", "src/cart/tax.test.ts+14 −0", "src/catalog/rates.ts+0 −2"]);
    await expect(files.first()).toHaveAttribute("aria-pressed", "true");
    const diff = panel.locator('[data-part="diff"]');
    await expect(diff.locator('[data-kind="add"]')).toHaveCount(28);
    await expect(diff.locator('[data-kind="del"]')).toHaveCount(5);
    await expect(diff.locator('[data-kind="del"]').first()).toContainText('import { VAT } from "../catalog/rates";');
    await expect(diff.locator('[data-kind="add"]').nth(2)).toHaveText("9+  const rate = RATES[item.category] ?? 0.2;");
    await expect(panel.locator('[data-part="changes-foot"]')).toHaveText("3 files changedRead in the session's folder · fix/cart-vat");
    // Another file.
    await files.nth(2).click();
    await expect(files.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(diff.locator('[data-kind="add"]')).toHaveCount(0);
    await expect(diff.locator('[data-kind="del"]')).toHaveText(["4−/** One rate for every item. */", "5−export const VAT = 0.2;"]);
    // The plan, then live: the answer given, its last entry is done.
    await panel.getByRole("tab", { name: "Plan" }).click();
    const plan = panel.locator('[data-part="plan"] li');
    await expect(plan).toHaveCount(4);
    await expect(plan.last()).toHaveAttribute("data-status", "running");
    await expect(plan.last()).toHaveText("Push the branch and open the PR");
    await page.locator('#sessions .session-main [data-part="ask"] [data-option="allow"]').click();
    await expect(plan.last()).toHaveAttribute("data-status", "done");
    await expect(page.locator('#sessions [data-part="agent-text"]').last()).toHaveText("Done.");
    // Folded: the conversation alone, and the way back; the choice is kept.
    await panel.locator('[data-part="panel-fold"]').click();
    await expect(panel).toHaveCount(0);
    await page.reload();
    await expect(page.locator("#sessions h1")).toHaveText("Cart: 5.5% VAT on bread");
    await expect(panel).toHaveCount(0);
    await page.locator('#sessions [data-part="panel-show"]').click();
    await expect(panel.getByRole("tab", { name: "Changes" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator('#sessions [data-part="panel-show"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("files written outside a git folder are listed; a session that makes nothing has no panel (in French)", async ({ page }) => {
    const errors = errorsOf(page);
    await page.addInitScript(() => sessionStorage.setItem("alta-os.lang", "fr"));
    await demo(page, "sessions/id/demo-sourdough?space=bakery");
    const panel = page.locator('#sessions [data-part="panel"]');
    await expect(panel).toHaveAttribute("aria-label", "Ce que la session produit");
    await expect(panel.getByRole("tab")).toHaveText(["Fichiers 1", "Plan 4"]);
    await expect(panel.locator('[data-part="files"] li')).toHaveText(["letters/january/sourdough.md"]);
    await panel.getByRole("tab", { name: "Plan" }).click();
    await expect(panel.locator('[data-part="plan"] li[data-status="running"]')).toHaveText("Rédiger la deuxième partie");
    await demo(page, "sessions/id/demo-morning?space=bakery");
    await expect(page.locator("#sessions h1")).toHaveText("Point du matin");
    await expect(panel).toHaveCount(0);
    await expect(page.locator('#sessions [data-part="panel-show"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("sessions side by side", () => {
  test("the sessions held open as live tiles: an ask answered in place, a text sent, a tile added, taken out, opened", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "sessions?space=bakery");
    await page.locator('#sessions [data-part="side"]').click();
    // No tile named: the sessions the server holds open, those that wait first; the address then names them.
    await expect(page).toHaveURL(/#sessions\/side\?space=bakery&ids=demo-christmas-orders,demo-cart-vat,demo-sourdough$/);
    const side = page.locator('#sessions[data-view="side"]');
    const tiles = side.locator("article.session-tile");
    await expect(tiles).toHaveCount(3);
    expect(await tiles.evaluateAll(as => as.map(a => a.getAttribute("data-session")))).toEqual(["demo-christmas-orders", "demo-cart-vat", "demo-sourdough"]);
    await expect(side.locator("h1")).toHaveText("3 sessions side by side");
    await expect(side.locator('[data-part="count"]')).toHaveText("2 waiting for an answer · 1 running");
    await expect(page.locator('[data-part="sessions-all"]')).toHaveAttribute("aria-current", "page");
    const orders = side.locator('article[data-session="demo-christmas-orders"]');
    await expect(orders.locator('[data-part="state"]')).toHaveText("Waiting for an answer");
    await expect(side.locator('article[data-session="demo-cart-vat"] [data-part="git"]')).toHaveText("fix/cart-vat · +42 −7");
    // An ask answered in its tile.
    await expect(orders.locator('[data-part="ask"]')).toContainText("Send the reminder to the 14 customers");
    await orders.locator('[data-part="ask"] [data-option="allow"]').click();
    await expect(orders.locator('[data-part="ask"]')).toHaveCount(0);
    await expect(orders.locator('[data-part="agent-text"]').last()).toHaveText("Done.");
    await expect(orders.locator('[data-part="state"]')).toHaveCount(0);
    await expect(side.locator('[data-part="count"]')).toHaveText("1 waiting for an answer · 1 running");
    // A text sent from a tile: its answer comes in the tile.
    await orders.locator("textarea").fill("Thank the customers who paid");
    await orders.locator("textarea").press("Enter");
    await expect(orders.locator("textarea")).toHaveValue("");
    await expect(orders.locator('[data-part="agent-text"]').last()).toContainText("This is an example: nothing is run on this machine.", { timeout: 15_000 });
    // A fourth tile, then no room for one more.
    await side.locator('[data-part="add"] > button').click();
    await side.locator('[data-part="add"] [data-option="demo-wedding-quote"]').click();
    await expect(page).toHaveURL(/#sessions\/side\?space=bakery&ids=demo-christmas-orders,demo-cart-vat,demo-sourdough,demo-wedding-quote$/);
    await expect(tiles).toHaveCount(4);
    await expect(side.locator("h1")).toHaveText("4 sessions side by side");
    await expect(side.locator('[data-part="add"]')).toHaveCount(0);
    // One taken out; a title opens the whole session.
    await side.locator('article[data-session="demo-sourdough"] [data-part="remove"]').click();
    await expect(tiles).toHaveCount(3);
    await expect(page).toHaveURL(/ids=demo-christmas-orders,demo-cart-vat,demo-wedding-quote$/);
    await side.locator('article[data-session="demo-wedding-quote"] h2 a').click();
    await expect(page).toHaveURL(/#sessions\/id\/demo-wedding-quote\?space=bakery$/);
    await expect(page.locator('#sessions[data-view="session"] h1')).toHaveText("Quote for the Lambert wedding");
    expect(errors).toEqual([]);
  });
});

test.describe("Home and the menu", () => {
  test("the window opens on Home: what waits, what runs, the decisions, the latest events; a session started from it", async ({ page }) => {
    const errors = errorsOf(page);
    // The example workspace is the one shown.
    await demo(page, "spaces/bakery");
    await expect(page.locator("#space h1")).toHaveText("Corner Bakery");
    await page.goto(`${SERVERS.demo.base}/?demo`);
    await expect(page).toHaveURL(/#home$/);
    const home = page.locator("#home");
    await expect(home.locator("h1")).toHaveText("Where to start?");
    await expect(home.locator(".eyebrow")).toContainText("Corner Bakery · ");
    await expect(page.locator('a.nav-item[href="#home"]')).toHaveAttribute("aria-current", "page");
    // Those that wait, with what each asks; the one that runs, with what it does.
    const waiting = home.locator('[data-part="waiting"]');
    await expect(waiting.locator("h2")).toHaveText("Waiting for an answer 2");
    await expect(waiting.locator(".home-row-title")).toHaveText(["Christmas orders to chase", "Cart: 5.5% VAT on bread"]);
    await expect(waiting.locator(".home-row-facts")).toHaveText(["Ada · Send the reminder to the 14 customers", "Architect · Site · Run git push origin fix/cart-vat"]);
    const running = home.locator('[data-part="running"]');
    await expect(running.locator("h2")).toHaveText("Running 1");
    await expect(running.locator(".home-row-facts")).toHaveText(["Iris · Write the second part"]);
    await expect(running.locator(".home-row-when")).toHaveText("now");
    // The decisions that wait in the workspace, as its queue counts them, and the way to all of them.
    const decisions = home.locator('[data-part="decisions"]');
    await expect(decisions.locator("h2")).toHaveText("Decisions 3");
    await expect(decisions.locator("a.home-row")).toHaveCount(3);
    await expect(decisions.locator(".home-all")).toHaveAttribute("href", "#decisions");
    await expect(page.locator('li:has(> a.nav-item[href="#home"]) .nav-count')).toHaveText("2");
    // The latest events, and the way to the day's activity.
    const activity = home.locator('[data-part="activity"]');
    expect(await activity.locator("li").count()).toBeGreaterThan(0);
    await expect(activity.locator(".home-all")).toHaveAttribute("href", "#spaces/bakery/activity");
    // The field of a new session, compact: the agent and the project in its row, the suggestions under it.
    const start = home.locator('[data-part="start"]');
    const field = start.locator("textarea");
    await expect(field).toHaveAttribute("placeholder", "Ask Ada something, or hand over a task");
    await expect(start.locator(".session-new-suggest button")).toHaveCount(4);
    await start.locator('[data-part="agent"] > button').click();
    await start.locator('[data-part="agent"] [data-option="marketing-machine/marketer"]').click();
    await expect(field).toHaveAttribute("placeholder", "Ask Iris something, or hand over a task");
    await field.fill("List the breads of the week");
    await field.press("Enter");
    await expect(page).toHaveURL(/#sessions\/id\/demo-new-\d+\?space=bakery$/);
    await expect(page.locator('#sessions[data-view="session"] h1')).toHaveText("List the breads of the week");
    await expect(page.locator("#sessions .session-agent > span").last()).toHaveText("Iris");
    // A row of Home opens its session; "See all" its page.
    await page.locator('a.nav-item[href="#home"]').click();
    await expect(home.locator('[data-part="running"] h2')).toHaveText("Running 2");
    // A decision of the machine belongs to no workspace: Home shows it too, and leads where all of them are.
    await expect(home.locator('[data-part="decisions"] a[href^="#decisions/"]')).toHaveCount(1);
    await expect(home.locator('[data-part="decisions"] a[href^="#spaces/bakery/decisions/"]')).toHaveCount(2);
    await home.locator('[data-part="decisions"] .home-all').click();
    await expect(page.locator("#decisions h1")).toHaveText("Decisions");
    await page.goBack();
    await home.locator('a.home-row[data-session="demo-cart-vat"]').click();
    await expect(page).toHaveURL(/#sessions\/id\/demo-cart-vat\?space=bakery$/);
    expect(errors).toEqual([]);
  });

  test("the menu: Home and Dashboards, the projects, the sessions, then Settings, each part with its pages as tabs, nothing to scroll (in French)", async ({ page }) => {
    const errors = errorsOf(page);
    await page.addInitScript(() => sessionStorage.setItem("alta-os.lang", "fr"));
    await demo(page, "spaces/bakery");
    await expect(page.locator("#space h1")).toHaveText("Corner Bakery");
    await demo(page, "home");
    await expect(page.locator("#home h1")).toHaveText("Par quoi commencer ?");
    await expect(page.locator("#home .home-group h2")).toHaveText(["Attend une réponse 2", "Décisions 3", "Au brief de 12:00 4", "En cours 1", "Activité récente"]);
    const nav = page.locator("aside.sidebar nav");
    await expect(nav.locator(".nav-new-name")).toHaveText("Nouvelle session");
    await expect(nav.locator("a.nav-item")).toHaveText(["Accueil", "Tableaux de bord", "Automatisations", "Mémoire", "Équipe", "Réglages"]);
    await expect(nav.locator(".nav-group-title")).toHaveText(["Projets ›", "Sessions ›"]);
    // Settings: the count of things to do of the machine's document.
    await expect(nav.locator('li:has(> a.nav-item[href="#system"]) .nav-count')).toHaveAttribute("aria-label", "1 chose à faire");
    // The smallest window of the app, then a tall one: nothing scrolls or is cut, more of the lists shows with room.
    const fits = () => page.evaluate(() => [".sidebar", ".sidebar > nav", ".nav-recent"].every(s => { const e = document.querySelector(s)!; return e.scrollHeight <= e.clientHeight; }));
    const rows = nav.locator(".nav-row");
    await page.setViewportSize({ width: 1180, height: 700 });
    await expect(rows).toHaveCount(2);
    expect(await fits()).toBe(true);
    await page.setViewportSize({ width: 1560, height: 960 });
    await expect.poll(() => rows.count()).toBeGreaterThan(5);
    expect(await fits()).toBe(true);
    // A part holds its pages as tabs, the one shown marked, kept when the page is read again.
    const tabs = page.locator(".part-tabs a");
    await nav.locator('a.nav-item[href="#spaces/bakery"]').click();
    await expect(tabs).toHaveText(["Agents", "Compétences", "Ajouter"]);
    await tabs.nth(1).click();
    await expect(page.locator('#space .space-body[data-tab="skills"]')).toBeVisible();
    await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
    await page.reload();
    await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
    await expect(nav.locator('a.nav-item[href="#spaces/bakery"]')).toHaveAttribute("aria-current", "true");
    await nav.locator('a.nav-item[href="#automations"]').click();
    await expect(tabs).toHaveText(["Programmées", "Flows"]);
    await tabs.nth(1).click();
    await expect(page.locator("#flows h1")).toBeVisible();
    // Memory and the documents of the workspace: the same tabs on both.
    await nav.locator('a.nav-item[href="#memory"]').click();
    await expect(tabs.filter({ hasText: "Chronologie" })).toBeVisible();
    const names = (await tabs.allTextContents()).map(x => x.replace(/\d+$/, ""));
    await tabs.filter({ hasText: "Documents" }).click();
    await expect(page.locator('#space .space-body[data-tab="knowledge"]')).toBeVisible();
    await expect(tabs).toHaveText(names);
    await nav.locator('a.nav-item[href="#home"]').click();
    await expect(page.locator(".part-head")).toHaveCount(0);
    // The workspace shown stays at the foot.
    await expect(page.locator('aside.sidebar [data-part="workspace"] .ws-button')).toContainText("Corner Bakery");
    expect(errors).toEqual([]);
  });
});
