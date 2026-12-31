// System's pages in Alta OS's own page, on the demo server (a machine set up: its document says `setup.done`): the
// menu (no Setup; what is used, then System with the count of todos, its five pages under it once open), the address
// with no page going to the spaces and Setup alone going to System's overview, the overview (its todo with the button
// that opens its step in Setup, the four cards, what runs and the way to every object), Channels, Sources and
// Accounts (their rows from the document's `connections`, a connector's "Connect" opening its drawer in Charts), and
// Machine (what the routes say: the system chart, the language switch, the guard, what the server may do). Accounts'
// "Which does what" and "An agent on its own" (the document's `defaults`), the drawer that changes a default (the demo
// plan, its agreement refused: this server changes nothing), "Add a source" and "Add an account"; the Charts
// page's three tabs (their own addresses) and the "Uses" line of a card.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const open = (page: Page, hash = "") => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`);
const nav = (page: Page) => page.locator("nav .nav-item");

test("the menu of a machine set up, the home, and Setup alone going to System", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page);
  // The window opens on Home: what waits in the workspace shown (the first, none kept yet).
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator("#home h1")).toHaveText("Where to start?");
  // One level: the parts, and Settings at the foot with the count of things to do.
  expect(await nav(page).evaluateAll(as => as.map(a => a.getAttribute("href")))).toEqual(["#home", "#dashboards", "#automations", "#memory", "#spaces/default", "#system"]);
  await expect(page.locator('a.nav-item[href="#home"]')).toHaveAttribute("aria-current", "page");
  const count = page.locator('li:has(> a.nav-item[href="#system"]) .nav-count');
  await expect(count).toHaveText("1");
  await expect(count).toHaveAttribute("aria-label", "1 thing to do");
  // "New session" above them; the projects and the sessions of the workspace shown, each title opens the whole list.
  await expect(page.locator("nav a.nav-new")).toHaveAttribute("href", "#sessions/new?space=default");
  await expect(page.locator("nav .nav-group-title a")).toHaveText(["Projects ›", "Sessions ›"]);

  await page.evaluate(() => { location.hash = "#setup"; });
  await expect(page).toHaveURL(/#system$/);
  await expect(page.locator("#system h1")).toHaveText("This Mac's settings");
  await expect(page.locator(".part-tabs a")).toHaveText(["To do1", "Channels", "Notifications", "Sources", "Accounts", "This Mac", "Apps"]);
  await expect(page.locator('.part-tabs a[href="#system"]')).toHaveAttribute("aria-current", "page");
  expect(errors).toEqual([]);
});

test("the overview: the todo opens its step, the cards open their pages, what runs opens every object", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system");
  const todo = page.locator(".system-todo-row");
  await expect(todo).toHaveCount(1);
  await expect(todo.locator("b")).toHaveText("Link the tablet");
  await expect(todo.getByRole("link", { name: "Resume: Link the tablet" })).toHaveAttribute("href", "#setup/briefing/ready-1");
  // A todo of an instance of a space names its space, so Setup opens the step in that instance's own install.
  await page.route("**/api/system", async route => {
    const doc = await (await route.fetch()).json();
    doc.todo.push({ chart: "team-lead", space: "bakery", step: "part-agent", title: { en: "Create the agent director", fr: "Créer l'agent director" }, why: "ObjectModified", needs: "person" });
    // A channel's sign-in opens that channel's own page, where its bot is connected (desktop/src/system/resume.ts).
    doc.todo.push({ chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Connect the Telegram bot.", fr: "Connecter le bot Telegram." }, why: "SigninMissing", needs: "person", connection: "provider/telegram" });
    // Its last run failed: what the program said is under it.
    doc.todo.push({ chart: "alta-os", space: "machine", step: "part-agents", title: { en: "The agents", fr: "Les agents" }, why: "ApplyFailed", message: "agents: the runtime did not answer", needs: "person" });
    await route.fulfill({ json: doc });
  });
  await page.reload();
  await expect(page.locator(".system-todo-row")).toHaveCount(4);
  await expect(page.locator('.system-todo-row [data-part="message"]')).toHaveText(["agents: the runtime did not answer"]);
  if (process.env.ALTA_E2E_SHOTS) await page.locator("#system").screenshot({ path: `${process.env.ALTA_E2E_SHOTS}/todo-why.png` });
  await expect(page.getByRole("link", { name: "Resume: Create the agent director" })).toHaveAttribute("href", "#setup/team-lead/part-agent?space=bakery");
  await expect(page.getByRole("link", { name: "Resume: Connect the Telegram bot." })).toHaveAttribute("href", "#system/channels/provider/telegram");
  await page.unroute("**/api/system");
  await page.reload();
  await expect(page.locator(".system-todo-row")).toHaveCount(1);
  await expect(page.locator(".system-card")).toHaveCount(4);
  await expect(page.locator('.system-card[data-kind="channel"]')).toContainText("Telegram");
  await expect(page.locator('.system-card[data-kind="machine"]')).toContainText("Repairs: automatic");
  await expect(page.locator(".system-runs b")).toHaveText(/^\d+ agents · \d+ charts · \d+ objects$/);
  await page.getByRole("link", { name: "See everything, object by object" }).click();
  await expect(page).toHaveURL(/#system\/objects$/);
  await expect(page.locator("alta-system-list")).toHaveAttribute("data-state", "ready");
  // Every object is under the overview: it stays the current entry, the page itself is not.
  await expect(page.locator('.part-tabs a[href="#system"]')).toHaveAttribute("aria-current", "true");
  await open(page, "#system");
  await page.locator('.system-card[data-kind="source"]').click();
  await expect(page).toHaveURL(/#system\/sources$/);
  expect(errors).toEqual([]);
});

test("a step Setup cannot find: a notice and a way to System, never the whole install in its place", async ({ page }) => {
  await open(page, "#setup/briefing/part-not-in-the-plan");
  await expect(page.locator('[data-part="step-lost"]')).toContainText("This step (part-not-in-the-plan) is not in the install of briefing");
  await expect(page.locator("alta-journey")).toHaveCount(0);
  await page.locator('[data-part="step-lost"]').getByRole("link", { name: "Open Settings" }).click();
  await expect(page).toHaveURL(/#system$/);
});

test("channels, sources and accounts: the document's connections; a connector's Connect opens its drawer", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/channels");
  await expect(page.locator("#system h1")).toHaveText("Channels");
  const row = (id: string) => page.locator(`alta-connection-list [data-part="row"][data-id="${id}"]`);
  await expect(row("provider/telegram").locator('[data-part="state-word"]')).toHaveText("Works");
  await expect(row("provider/slack").locator('[data-part="state-word"]')).toHaveText("Not connected");

  await page.locator('.part-tabs a[href="#system/sources"]').click();
  await expect(page.locator("#system h1")).toHaveText("Sources and devices");
  await row("chart/google").locator('[data-part="who"]').click();
  await expect(row("chart/google").locator('[data-part="from"]')).toHaveText("Set by hand");
  await row("chart/remarkable").getByRole("button", { name: "Connect: reMarkable" }).click();
  await expect(page).toHaveURL(/#charts\/remarkable\/add$/);

  await open(page, "#system/accounts");
  await expect(page.locator("#system h1")).toHaveText("Accounts");
  await expect(page.locator('.acc-list a[aria-current="page"]')).toHaveAttribute("data-id", "provider/claude");
  await expect(page.locator(".acc-head")).toContainText(/Used by \d+ agents?/);

  // French: the same pages, words that address nobody.
  await speak(page, "fr");
  await expect(page.locator("#system h1")).toHaveText("Comptes");
  await expect(page.locator(".acc-group").first()).toHaveText("Connectés");
  // A connection with no page of its own yet: its row alone, the way back.
  await open(page, "#system/channels/provider/inbox");
  await expect(page.locator('alta-connection-list [data-part="row"]')).toHaveCount(1);
  await expect(page.locator(".system-back a")).toHaveAttribute("href", "#system/channels");
  expect(errors).toEqual([]);
});

test("machine: the system chart, the language switch, the guard, what the server may do, the first install", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/machine");
  await expect(page.locator("#system h1")).toHaveText("This Mac");
  await expect(page.locator(".system-kv-row", { hasText: "System chart" })).toContainText("Works");
  await expect(page.locator(".system-kv-row", { hasText: "Repairs" })).toContainText("Automatic when nobody is needed");
  await expect(page.locator(".system-kv-row", { hasText: "Install and change charts" })).toContainText(/Yes|No/);
  await expect(page.locator(".system-runs")).toContainText("Finished on");
  await expect(page.getByRole("link", { name: "See the steps" })).toHaveAttribute("href", "#setup/alta-os");
  // What runs on this machine is here, used or not, each with what can be done with it.
  const local = page.locator('[data-part="machine-local"] .system-kv-row');
  await expect(local.filter({ hasText: "Ollama, on this machine" })).toContainText("Works");
  // Every row has its button: a part in use changes like its default; a part nothing can use yet is not listed.
  await local.filter({ hasText: "Ollama, on this machine" }).getByRole("button", { name: "Change" }).click();
  await expect(page.getByRole("dialog", { name: /^Change/ })).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(local.filter({ hasText: "A dedicated Chrome" })).toHaveCount(0);
  for (const row of await local.all()) expect(await row.locator("a, button").count(), await row.innerText()).toBeGreaterThan(0);
  await local.filter({ hasText: "A model on this machine" }).getByRole("button", { name: "Use" }).click();
  const change = page.getByRole("dialog", { name: "Change what the agents think with" });
  await expect(change.locator('.sys-choice[data-provider="local"] input')).toBeChecked();
  await page.keyboard.press("Escape");
  // The Postgres already there asks a password: given from here, played alone in a drawer.
  await local.filter({ hasText: "The Postgres already on this machine" }).getByRole("button", { name: "Connect" }).click();
  await expect(page.getByRole("dialog", { name: "Connect The Postgres already on this machine" }).locator("alta-signin")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Show the pages in French" }).click();
  await expect(page.locator("#system h1")).toHaveText("Ce Mac");
  await expect(page.locator(".part-tabs a")).toHaveText(["À faire1", "Canaux", "Notifications", "Sources", "Comptes", "Ce Mac", "Apps"]);
  expect(errors).toEqual([]);
});

test("accounts: no defaults beside the list, add an account opens the change drawer (this server changes nothing)", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/accounts");
  // An account is chosen model by model: nothing beside the list says which does what.
  await expect(page.locator('[data-part="accounts"]')).toBeAttached();
  await expect(page.locator(".sys-which")).toHaveCount(0);

  // Add an account: those the Mac can take; a provider is used for its kind (the change drawer), a chart is added.
  await page.getByRole("button", { name: "Add an account" }).click();
  const add = page.getByRole("dialog", { name: "Add an account" });
  // A part of the machine (a local voice) is no account: it is added from Machine.
  await expect(add.locator('li[data-id="chart/local-voice"]')).toHaveCount(0);
  await add.locator('li[data-id="provider/codex"]').getByRole("button", { name: "Use ChatGPT for thinking" }).click();
  const d = page.getByRole("dialog", { name: "Change what the agents think with" });
  await expect(d.locator(".sys-drawer-lead")).toHaveText("Today: Claude, a strong model, for Alta OS.");
  await expect(d.locator('.sys-choice[data-provider="claude"] .sys-tag')).toHaveText("Current");
  await expect(d.locator('.sys-choice[data-provider="codex"] input')).toBeChecked();
  await expect(d.locator('[data-line="signin"] b')).toHaveText("ChatGPT is connected next");
  await d.locator('.sys-choice[data-provider="gemini"]').click();
  await expect(d.locator('[data-line="follow"] b')).toHaveText("Alta OS thinks with Gemini");
  await expect(d.locator('[data-line="follow"] small')).toContainText("Kept as they are:");
  await expect(d.locator('[data-line="data"] b')).toHaveText("What they are asked goes to Gemini API");
  await d.getByRole("button", { name: "Change to Gemini" }).click();
  // This server is started without the capability install: the page says so, nothing is changed.
  await expect(d.locator(".sys-note")).toHaveText("This server changes nothing on the machine: it was started without the right to install.");
  await page.keyboard.press("Escape");
  await expect(d).toHaveCount(0);

  // Accounts lists only what asks a sign-in; an available one has Connect, played alone in a drawer.
  for (const id of ["provider/ollama", "provider/postgres-existing", "provider/agent-chrome", "provider/local", "chart/local-voice", "chart/local-transcription"])
    await expect(page.locator(`.acc-list a[data-id="${id}"]`), id).toHaveCount(0);
  await page.locator('.acc-list a[data-id="provider/codex"]').click();
  await expect(page).toHaveURL(/#system\/accounts\/provider\/codex$/);
  // ChatGPT is used by the agents only through a login the machine keeps: Connect adds the first one, behind its plan.
  await expect(page.locator('.acc-detail [data-part="no-account"]')).toHaveText("No ChatGPT account the agents can use yet.");
  await page.locator(".acc-detail").getByRole("button", { name: "Connect" }).click();
  const si = page.getByRole("dialog", { name: "Add a ChatGPT account" });
  await expect(si.locator("alta-plan-card")).toBeAttached();
  await si.getByRole("button", { name: "Done" }).click();
  await expect(si).toHaveCount(0);

  // French: the same, in its words.
  await speak(page, "fr");
  await expect(page.getByRole("button", { name: "Ajouter un compte" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("accounts: an AI's accounts in their order of use; adding, reconnecting, moving and removing one each play behind a plan card", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/accounts");
  const accounts = page.locator(".acc-accounts li");
  await expect(accounts).toHaveCount(2);
  await expect(accounts.nth(0).locator(".acc-state")).toHaveText("In use");
  await expect(accounts.nth(1).locator(".acc-state")).toHaveText("Next");
  await expect(accounts.nth(1).locator(".acc-who b")).toHaveText("team@corner-bakery.fr");
  // Every account can be reconnected and removed, the Claude Code sign-in of this Mac too (its own sign-in, its own
  // sign-out).
  for (const i of [0, 1]) {
    await expect(accounts.nth(i).getByRole("button", { name: /^Reconnect/ })).toHaveCount(1);
    await expect(accounts.nth(i).getByRole("button", { name: /^Remove/ })).toHaveCount(1);
  }
  await accounts.nth(1).getByRole("button", { name: "Reconnect: team@corner-bakery.fr" }).click();
  await expect(page.getByRole("dialog", { name: "Reconnect a Claude account" }).locator("alta-plan-card")).toBeAttached();
  await page.keyboard.press("Escape");
  await accounts.nth(0).getByRole("button", { name: /^Remove/ }).click();
  await expect(page.getByRole("dialog", { name: "Remove a Claude account" }).locator("alta-plan-card")).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(page.locator(".acc-rotation")).toContainText("when its limit is reached");
  await accounts.nth(1).getByRole("button", { name: "Move up: team@corner-bakery.fr" }).click();
  const order = page.getByRole("dialog", { name: "Change the order of the Claude accounts" });
  await expect(order.locator("alta-plan-card")).toBeAttached();
  await order.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Add another Claude account" }).click();
  await expect(page.getByRole("dialog", { name: "Add another Claude account" }).locator("alta-plan-card")).toBeAttached();
  await page.keyboard.press("Escape");
  // Another AI: its own accounts.
  await page.locator('.acc-list a[data-id="provider/gemini"]').click();
  await expect(accounts).toHaveCount(1);
  await speak(page, "fr");
  await expect(page.getByRole("button", { name: "Ajouter un autre compte Gemini" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("sources: add a source lists what can be connected, each with what adds it", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/sources");
  await page.getByRole("button", { name: "Add a source" }).click();
  const add = page.getByRole("dialog", { name: "Add a source" });
  await expect(add.locator('li[data-id="chart/remarkable"] a')).toHaveAttribute("href", "#charts/remarkable/add");
  await expect(add.locator('li[data-id="chart/notion"] .sys-tag')).toHaveText("Soon");
  await add.locator('li[data-id="chart/ipad"] a').click();
  await expect(page).toHaveURL(/#charts\/ipad\/add$/);
  expect(errors).toEqual([]);
});

test("sources: each connection's sign-ins with their state and date; Renew plays the sign-in alone, in a drawer", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/sources");
  const sites = page.locator('li[data-id="sites/bakery"] [data-part="signin"]');
  await expect(sites).toHaveCount(2);
  await expect(sites.nth(0).locator('[data-part="signin-name"]')).toHaveText("www.instagram.com");
  await expect(sites.nth(0).locator('[data-part="signin-state"]')).toHaveText("Ends soon");
  await expect(sites.nth(0).locator('[data-part="signin-when"]')).toContainText("kept until");
  await expect(sites.nth(1).locator('[data-part="signin-state"]')).toHaveText("Expired");
  const google = page.locator('li[data-id="chart/google"] [data-part="signin"]');
  await expect(google.nth(1).getByRole("button")).toHaveText("Sign in");
  await expect(page.getByRole("button", { name: "Check the sign-ins" })).toBeVisible();
  await page.getByRole("button", { name: "Check the sign-ins" }).click();
  await expect(page.getByRole("button", { name: "Check the sign-ins" })).toBeEnabled();
  await sites.nth(1).getByRole("button", { name: "Renew: www.linkedin.com" }).click();
  const d = page.getByRole("dialog", { name: "Renew www.linkedin.com" });
  await expect(d).toBeVisible();
  await expect(d.locator("alta-plan-card")).toBeAttached();
  await expect(page).toHaveURL(/#system\/sources$/);
  await d.getByRole("button", { name: "Done" }).click();
  await expect(d).toHaveCount(0);
  // Google's Search Console, never signed in: Sign in, the connector's access played alone.
  await google.nth(1).getByRole("button", { name: /^Sign in/ }).click();
  await expect(page.getByRole("dialog", { name: /^Connect Google/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("charts: three tabs with their own addresses, a Uses line on each card, the search in every tab", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#charts");
  const catalog = page.locator("alta-chart-catalog");
  await expect(catalog).toHaveAttribute("data-state", "ready");
  const tab = (name: RegExp) => catalog.getByRole("tab", { name });
  await expect(tab(/^Discover/)).toHaveAttribute("aria-selected", "true");
  await expect(catalog.locator('[data-part="uses"]').first()).toBeVisible();
  await expect(catalog.locator('[data-part="legend"]')).toContainText("already connected in Settings");
  await tab(/^Added/).click();
  await expect(page).toHaveURL(/#charts\?tab=added$/);
  await expect(catalog.locator('[data-part="card"]').first()).toBeVisible();
  await catalog.getByRole("searchbox", { name: "Search" }).fill("zzzz");
  await expect(catalog.locator('[data-part="empty"]')).toHaveText("No chart matches.");
  await open(page, "#charts?tab=updates");
  await expect(page.locator("alta-chart-catalog")).toHaveAttribute("data-tab", "updates");
  await page.locator("alta-chart-catalog").getByRole("tab", { name: /^Discover/ }).click();
  await expect(page).toHaveURL(/#charts$/);
  expect(errors).toEqual([]);
});

test("a connector others use is not removed: they are named, even before the document lists them", async ({ page }) => {
  await page.route("**/api/charts/remove/plan", r => r.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ error: "in use", reason: "InUse", usedBy: ["machine/briefing"] }) }));
  await open(page, "#charts/local-voice/remove");
  await page.locator(".charts-remove-acts button").click();
  await expect(page.locator(".charts-in-use")).toHaveText("Local voice is used by Briefs: remove them first, or change what they use.");
});

test("the page of a chart says what is left to do on it, and resumes it", async ({ page }) => {
  await open(page, "#charts/briefing");
  const row = page.locator('#charts .system-todo-row[data-step="ready-1"]');
  await expect(row).toContainText("Link the tablet");
  await row.getByRole("link", { name: "Resume: Link the tablet" }).click();
  await expect(page).toHaveURL(/#setup\/briefing\/ready-1$/);
  // One step: its title and its button in the page, with no page title, list or "0 of 1" over it, and no panel to open.
  const step = page.locator("#setup alta-journey");
  await expect(step.getByRole("heading")).toHaveText("Check Briefs (1 of 2)");
  await expect(step.getByRole("button", { name: "Check now" })).toBeVisible();
  await expect(page.locator("#setup h1")).toHaveCount(0);
  await expect(step.locator('> [data-part="list"], > [data-part="header"], alta-quest-rail')).toHaveCount(0);
  await expect(page.locator("#setup .eyebrow")).toHaveText("Charts / Briefs");
  // Another chart, with nothing left to do: no list.
  await open(page, "#charts/google");
  await expect(page.locator("#charts .charts-detail alta-chart-detail")).toBeVisible();
  await expect(page.locator("#charts .system-todo")).toHaveCount(0);
});

test("the switch of a chart's automatic updates: what the newer version waits for follows it", async ({ page }) => {
  let pinned = true;
  await page.route("**/api/system", async route => {
    const doc = await (await route.fetch()).json();
    for (const r of doc.releases) if (r.chart === "google") { if (pinned) r.pinned = true; else delete r.pinned; }
    await route.fulfill({ json: doc });
  });
  await page.route("**/api/charts", async route => {
    const list = await (await route.fetch()).json();
    for (const c of list.charts) if (c.id === "google") Object.assign(c, { installed: "0.0.1", update: pinned ? "pinned" : "due" });
    await route.fulfill({ json: list });
  });
  await page.route("**/api/charts/unpin", route => { pinned = false; return route.fulfill({ json: { ok: true, chart: "google", version: "0.0.1", pinned: false } }); });
  await open(page, "#charts/google");
  const newer = page.locator("#charts alta-chart-detail [data-update]");
  await expect(newer).toHaveAttribute("data-update", "pinned");
  await expect(page.locator("#charts alta-chart-detail").getByRole("switch")).toHaveAttribute("aria-checked", "false");
  await page.locator("#charts alta-chart-detail").getByRole("switch").click();
  await expect(newer).toHaveAttribute("data-update", "due");
  await expect(newer.getByRole("button")).toBeVisible();
});

test("machine: a device is paired with a code on the page, then withdrawn after a second press", async ({ page }) => {
  const origin = "https://mac.example.ts.net", fold = { id: "d-0123456789abcdef", name: "Fold", platform: "android", at: "2026-12-31T06:00:00Z" };
  let devices: object[] = [], on: string | null = null, can = false;
  const posted: string[] = [];
  await page.route("**/api/devices**", r => r.fulfill({ json: { origin: on, canSet: can, devices } }));
  await page.route("**/api/devices/pairings", r => { posted.push("pair"); return r.fulfill({ status: 201, json: { origin, code: "c".repeat(32), expiresAt: new Date(Date.now() + 300_000).toISOString() } }); });
  await page.route("**/api/devices/*/revoke", r => { posted.push("revoke"); devices = []; return r.fulfill({ json: { ok: true } }); });
  await page.route("**/api/runs/plan", r => { posted.push(JSON.stringify(r.request().postDataJSON())); return r.fulfill({ json: { planId: "d1", executor: "devices.access", card: { summary: "Open", title: { en: "Let paired devices reach this Mac", fr: "Laisser" }, lead: { en: "Nothing is open to the internet.", fr: "Rien n'est ouvert à internet." }, writes: [] } } }); });
  await open(page, "#system/machine");
  const part = page.locator('[data-part="devices"]');
  await expect(part).toContainText("No device can reach this Mac");
  // The access is opened behind its card; the list is read again when the card closes.
  can = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await part.getByRole("button", { name: "Open the access" }).click();
  await expect(page.getByRole("dialog", { name: "Open the access" }).getByText("Nothing is open to the internet.")).toBeVisible();
  expect(JSON.parse(posted.pop()!)).toMatchObject({ executor: "devices.access", args: { state: "on" } });
  on = origin;
  await page.keyboard.press("Escape");
  await expect(part.getByRole("button", { name: "Close the access" })).toBeVisible();
  await part.getByRole("button", { name: "Pair a device" }).click();
  await expect(part.getByRole("img", { name: "Pairing code" })).toBeVisible();
  await expect(part).toContainText("ends in 4:5");
  expect(await part.innerHTML()).not.toContain("c".repeat(32));
  devices = [fold];
  await expect(part.getByRole("status")).toHaveText("Fold is paired.");
  await expect(part.getByRole("img")).toHaveCount(0);
  await part.getByRole("button", { name: "Withdraw Fold" }).click();
  expect(posted).toEqual(["pair"]);
  await expect(part).toContainText("It loses its access at once");
  await part.getByRole("button", { name: "Withdraw Fold" }).click();
  await expect(part).toContainText("No device paired yet.");
  expect(posted).toEqual(["pair", "revoke"]);
});

test("machine: the backup proposes the disks plugged in, then says its age, its night and its restore test, each with its card", async ({ page }) => {
  const errors = errorsOf(page), planned: unknown[] = [];
  let state: Record<string, unknown> = { supported: true, installed: true, night: false, targets: [], disks: ["My Book"] };
  await page.route("**/api/backup", r => r.fulfill({ json: state }));
  await page.route("**/api/runs/plan", r => { planned.push(r.request().postDataJSON()); return r.fulfill({ json: { planId: "b1", executor: "backup.init", card: { summary: "Backup", title: { en: "Prepare the encrypted backup", fr: "Préparer" }, lead: { en: "Nothing on the disk is erased.", fr: "Rien n'est effacé." }, body: { en: "More.", fr: "Plus." }, writes: [] } } }); });
  await open(page, "#system/machine");
  const part = page.locator('[data-part="backup"]'), row = (k: string) => part.locator(`[data-setting="${k}"]`);
  await expect(part.getByRole("status")).toContainText("No backup yet");
  await part.getByRole("button", { name: "Use My Book" }).click();
  const drawer = page.getByRole("dialog", { name: "Use My Book" });
  await expect(drawer.getByText("Nothing on the disk is erased.")).toBeVisible();
  expect(planned[0]).toMatchObject({ executor: "backup.init", args: { connector: "local-disk", target: "/Volumes/My Book" } });
  state = { ...state, night: true, targets: [{ connector: "local-disk", disk: "My Book", here: true, ageHours: 7.1, fresh: true, restore: "passed" }] };
  await page.keyboard.press("Escape");
  await expect(part.getByRole("status")).toContainText("Backed up: every night");
  await expect(row("local-disk-last")).toContainText("7 h ago");
  await row("night").getByRole("button", { name: "Turn off" }).click();
  await expect.poll(() => planned.at(-1)).toMatchObject({ executor: "backup.schedule", args: { state: "off" } });
  await page.keyboard.press("Escape");
  // Late, and its disk away: said, with nothing offered that cannot run.
  state = { ...state, disks: [], targets: [{ connector: "local-disk", disk: "My Book", here: false, ageHours: 96, fresh: false, restore: "none" }] };
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(part.getByRole("status")).toContainText("needs attention");
  await expect(row("local-disk-place")).toContainText("My Book, not plugged in");
  await expect(row("local-disk-last")).toContainText("4 days ago");
  await expect(row("local-disk-last").getByRole("button")).toHaveCount(0);
  await speak(page, "fr");
  await expect(part.getByRole("status")).toContainText("La sauvegarde demande de l'attention");
  expect(errors).toEqual([]);
});

test("machine: the restart after a power cut says each setting, opens the others in System Settings, turns on the app's own", async ({ page }) => {
  const errors = errorsOf(page);
  let settings = { power: "on", filevault: "on", autologin: "off", app: "off" };
  const answer = () => ({ supported: true, ready: Object.values(settings).join() === "on,off,on,on", settings, updates });
  const updates = { versions: "unknown", security: "unknown" };
  const opened: unknown[] = [];
  await page.route("**/api/restart", r => r.fulfill({ json: answer() }));
  await page.route("**/api/restart/app", r => { settings = { ...settings, app: r.request().postDataJSON().on ? "on" : "off" }; return r.fulfill({ json: answer() }); });
  await page.route("**/api/runs/direct", r => { opened.push(r.request().postDataJSON()); return r.fulfill({ json: { state: "ok" } }); });
  await open(page, "#system/machine");
  const part = page.locator('[data-part="restart"]'), row = (k: string) => part.locator(`[data-setting="${k}"]`);
  await expect(part).toContainText("Optional.");
  await expect(part).toContainText("anyone who has this Mac in hand can read what it holds");
  await expect(part.getByRole("status")).toContainText("In place: 1 of 4");
  await expect(row("autologin")).toContainText("macOS offers it once FileVault is off");
  await row("filevault").getByRole("button").click();
  await expect.poll(() => opened).toEqual([{ executor: "mac.open-pane", args: { pane: "filevault" } }]);
  await row("app").getByRole("button", { name: "Turn on" }).click();
  await expect(part.getByRole("status")).toContainText("In place: 2 of 4");
  // The updates of macOS: unknown while nobody chose, both ways offered, a plan card before anything runs.
  await page.route("**/api/runs/plan", r => r.fulfill({ json: { planId: "u1", executor: "mac.updates", card: { summary: "Hold", title: { en: "Hold the new versions of macOS", fr: "Retenir" }, lead: { en: "The way back, then the password.", fr: "Le retour, puis le mot de passe." }, body: { en: "macOS asks for the password.", fr: "macOS demande le mot de passe." }, writes: [] } } }));
  const macos = page.locator('[data-part="updates"]');
  await expect(macos.locator('[data-setting="versions"]')).toContainText("Not known");
  await expect(macos.getByRole("button", { name: "Leave it to macOS" })).toBeVisible();
  await macos.getByRole("button", { name: "Hold them" }).click();
  // Said before the agreement, not folded under Details; then macOS's window closed: nothing changed, in plain sight.
  const drawer = page.getByRole("dialog", { name: "Updates of macOS" });
  await expect(drawer.getByText("The way back, then the password.")).toBeVisible();
  await page.route("**/api/runs/run", r => r.fulfill({ json: { id: "u1r", executor: "mac.updates", state: "failed", result: { ok: false, changed: false, error: "macOS's window was closed: nothing changed" }, log: [] } }));
  await drawer.getByRole("button", { name: "Go ahead" }).click();
  await expect(drawer.getByText("Nothing was changed.")).toBeVisible();
  await page.keyboard.press("Escape");
  // Changed in System Settings: read again when the window is back in front.
  settings = { power: "on", filevault: "off", autologin: "on", app: "on" };
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(part.getByRole("status")).toContainText("Ready: after a power cut");
  await speak(page, "fr");
  await expect(part.getByRole("status")).toContainText("Prêt : après une coupure de courant");
  expect(errors).toEqual([]);
});
