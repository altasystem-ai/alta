// <alta-system-list> and <alta-system-drawer> in a browser, over the demo source of ui-core: the demo machine's
// alta.system/1 as it is (Maya's Mac: a proof of the briefs that fails with its todo, a proof repaired last night, an
// agent outside any chart). The tabs and their counts, the groups ("outside any chart" on a company's page, not in a
// game), when it was read and that it is the demo, a row's two states in words, the one drawer with its two axes, why,
// since, its todo with why and what it needs, its last repair in words, its links, its action as an event, Escape that
// closes it and gives the focus back, what is not read yet, the words that address nobody, and the states without a server.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?page=system&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const list = (page: Page) => page.locator("alta-system-list");
const drawer = (page: Page) => page.locator("alta-system-drawer");
/** An object's id: the demo machine's agents are in the space `default`, its other charts of the machine scope. */
const K = (chart: string, kind: string, id: string) => `maya-mac/${chart === "core-agents" ? "default" : "machine"}/${chart}/${kind}/${id}`;
const row = (page: Page, key: string) => page.locator(`alta-system-list [data-part="row"][data-key="${key}"]`);
const titles = (page: Page) => page.locator('alta-system-list [data-part="group-title"]');
/** Changes the view shown, as a page would give another one. */
const change = (page: Page, key: string, patch: Record<string, unknown>, object?: Record<string, unknown>) => page.evaluate(([key, patch, object]) => {
  const el = document.querySelector("alta-system-list") as HTMLElement & { view: { items: { key: string; object?: object }[] } };
  const v = structuredClone(el.view);
  const it = v.items.find(i => i.key === key)!;
  Object.assign(it, patch);
  if (object && it.object) Object.assign(it.object, object);
  el.view = v;
}, [key, patch, object] as const);

test("the tabs, the groups, when it was read, a row that opens the drawer, its todo, its links and its action", async ({ page }) => {
  await open(page, "&theme=alta&scheme=light");
  await expect(list(page)).toHaveAttribute("data-state", "ready");
  await expect(page.getByRole("tab")).toHaveText(["Charts14", "Agents8", "Skills9", "Automations10", "Connections5", "Proofs25"]);
  await expect(titles(page)).toHaveText(["To do · 1", "Installed · 7", "Available · 6"]);
  // The demo says it is the demo, with when its document was computed.
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveAttribute("data-flag", "demo");
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveText(/^Read .*2026.* · demo$/);
  await expect(drawer(page)).toBeHidden();

  // The proofs tab: the proof of the briefs that fails, its line "from <chart>", its state.
  await page.getByRole("tab", { name: /Proofs/ }).click();
  // The chosen tab stays readable under the pointer: its word is not the colour of its box.
  const chosen = page.getByRole("tab", { name: /Proofs/ });
  const [ink, box] = await chosen.evaluate(b => [getComputedStyle(b).color, getComputedStyle(b).backgroundColor]);
  expect(ink).not.toBe(box);
  const ready = row(page, K("briefing", "proof", "ready/1"));
  await expect(ready).toHaveAttribute("data-group", "todo");
  await expect(ready).toContainText("from Briefs");
  await expect(ready.locator('[data-part="row-word"]')).toHaveText("Broken");

  // A click opens the one drawer; the focus goes to its heading.
  await ready.click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page)).toHaveAttribute("data-kind", "proof");
  await expect(drawer(page).locator('[data-part="title"]')).toBeFocused();
  await expect(drawer(page).locator('[data-part="title"]')).toHaveText("The briefs reach the tablet");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Broken"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("Its check does not pass any more.");
  // The state's `message` is a technical detail: never shown (alta-system-1 §1).
  await expect(drawer(page).locator('[data-part="why-message"]')).toHaveCount(0);
  await expect(drawer(page)).not.toContainText("no tablet linked");
  await expect(drawer(page).locator('[data-part="since"]')).toHaveCount(1);
  // Its todo: what to do, why, and what it needs.
  await expect(drawer(page).locator('[data-section="todo"] [data-part="row-value"]')).toHaveText(["Link the tablet"]);
  await expect(drawer(page).locator('[data-section="todo"] [data-part="row-note"]')).toHaveText(["Its check does not pass any more. · A person must act"]);
  await expect(ready).toHaveAttribute("aria-expanded", "true");

  // Its action is an event for the page: the step of its todo.
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "briefing", do: "step", step: "ready-1" }));

  // "Comes from" opens the chart in the same drawer; its contents open an object again.
  await drawer(page).locator('[data-part="link"]', { hasText: "Briefs" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "chart");
  await expect(drawer(page).locator('[data-part="eyebrow"]')).toHaveText("Module · from Alta");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="section-row"]')).toHaveCount(6);
  await expect(drawer(page).locator('[data-section="todo"] [data-part="row-value"]')).toHaveText(["Link the tablet"]);
  await drawer(page).locator('[data-section="contents"] [data-part="link"]', { hasText: "The briefs are as installed" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "proof");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["As wanted", "Works"]);
  // Since when, even without a reason.
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveCount(0);
  await expect(drawer(page).locator('[data-part="since"]')).toHaveCount(1);
  await expect(list(page)).toHaveAttribute("open", K("briefing", "proof", "part/install"));

  // Escape closes it; the focus goes back to the row that opened it.
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(list(page)).toHaveAttribute("data-drawer", "closed");
  await expect(ready).toBeFocused();
});

test("the last repair in words: what the guard did, by its kind, and how many repairs the chart declares", async ({ page }) => {
  await open(page, `&tab=proof&open=${K("alta-os", "proof", "alive/ollama-up")}`);
  await expect(drawer(page).locator('[data-section="repaired"] [data-part="row-value"]')).toHaveText(["Service restart: it works again"]);
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]').last()).toHaveText("1");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveCount(0);
  await expect(drawer(page)).not.toContainText("restart-ollama");
});

test("the arrows move between the tabs; what the runtime has not read yet says so; a game leaves out what is outside", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: /Charts/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: /Proofs/ })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Automations/ })).toHaveAttribute("aria-selected", "true");
  const plan = K("core-agents", "automation", "guardian-night-plan");
  await change(page, plan, { sync: "unknown", health: "unknown", reason: "NotObserved" });
  // Neither axis read: said once.
  await expect(row(page, plan).locator('[data-part="row-word"]')).toHaveText("Not checked yet");
  await row(page, plan).click();
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("Nothing has been able to check it yet. The guard checks every 5 minutes.");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveCount(0);

  // Outside any chart: no state, a note, never an action.
  await page.getByRole("tab", { name: /Agents/ }).click();
  await row(page, "outside/agent/scratch").click();
  await expect(drawer(page).locator('[data-part="note"]')).toContainText("without coming from a chart");
  await expect(drawer(page).locator('[data-part="axes"]')).toHaveCount(0);

  await open(page, "&game&tab=agent");
  await expect(page.getByRole("tab", { name: /Agents/ })).toHaveText("Agents7");
  await expect(row(page, "outside/agent/scratch")).toHaveCount(0);
});

test("an install under way says so", async ({ page }) => {
  await open(page, "&tab=agent");
  const g = K("core-agents", "agent", "guardian");
  await change(page, g, { health: "progressing", sync: "synced" });
  await expect(row(page, g).locator('[data-part="row-word"]')).toHaveText("As wanted · In progress");
});

test("an automation turned off in the runtime: what was wanted and seen, in words", async ({ page }) => {
  const plan = K("core-agents", "automation", "guardian-night-plan");
  await open(page, `&tab=automation&open=${plan}`);
  await change(page, plan, { sync: "out-of-sync", reason: "ObjectModified" }, { sync: "out-of-sync", reason: "ObjectModified", wanted: "on", seen: "off" });
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Not as wanted", "Works"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("It was changed outside of its chart.");
  // Wanted, seen, last run.
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]')).toHaveText(["on", "off", /went well/]);
});

test("in French, addressing nobody: the words, an available chart and its plan", async ({ page }) => {
  await open(page, "&lang=fr&theme=alta&scheme=light&open=chart:local-voice");
  await expect(titles(page).first()).toHaveText("À faire · 1");
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveText(/^Lu le .* · démo$/);
  await expect(drawer(page).locator('[data-part="condition"]')).toHaveText("Pas installé.");
  await expect(drawer(page).locator('[data-part="action-note"]')).toHaveText("Le plan s'ouvre d'abord : il liste chaque changement.");
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "local-voice", do: "install" }));
  await drawer(page).locator('[data-part="close"]').click();
  await expect(drawer(page)).toBeHidden();
});

test("a document from the server that is out of date says so", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const el = document.querySelector("alta-system-list") as HTMLElement & { view: { demo?: true; at?: string } };
    const v = structuredClone(el.view);
    delete v.demo;
    v.at = new Date(Date.now() - 60 * 60_000).toISOString();
    el.view = v;
  });
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveAttribute("data-flag", "stale");
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveText(/ · out of date$/);
  await page.evaluate(() => {
    const el = document.querySelector("alta-system-list") as HTMLElement & { view: { at?: string } };
    el.view = { ...structuredClone(el.view), at: new Date().toISOString() };
  });
  await expect(page.locator('alta-system-list [data-part="read"]')).not.toHaveAttribute("data-flag", /./);
});

test("without a server: the error and its retry; a bare machine: only what is available; a machine not read yet", async ({ page }) => {
  await open(page, "&fail&lang=fr");
  await expect(list(page)).toHaveAttribute("data-state", "error");
  await expect(page.locator('alta-system-list [data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Nouvel essai possible dans un instant.");
  await open(page, "&empty");
  await expect(titles(page)).toHaveText(["Available · 6"]);
  await page.getByRole("tab", { name: /Agents/ }).click();
  await expect(page.locator('alta-system-list [data-part="empty"]')).toHaveText("Nothing here yet.");
  await open(page, "&unread");
  await expect(page.locator('alta-system-list [data-part="unread"]')).toHaveCount(1);
  await expect(page.locator('alta-system-list [data-part="read"]')).toHaveCount(0);
});

test("the alert channel: a line above the list when there is none or it cannot be used, nothing when ready, no button", async ({ page }) => {
  await open(page);
  const alert = page.locator('alta-system-list [data-part="alert"]');
  await expect(alert).toHaveAttribute("data-status", "none");
  await expect(alert).toHaveAttribute("role", "note");
  await expect(alert).toHaveText(/^No alert channel: /);
  await expect(alert.locator("button")).toHaveCount(0);
  const set = (a: unknown) => page.evaluate(a => {
    const el = document.querySelector("alta-system-list") as HTMLElement & { view: object };
    el.view = { ...structuredClone(el.view), alert: a };
  }, a);
  await set({ status: "unusable" });
  await expect(alert).toHaveAttribute("data-status", "unusable");
  await expect(alert).toHaveText(/^The alert channel cannot be used: /);
  await set({ status: "ready", provider: "telegram" });
  await expect(alert).toHaveCount(0);
  await open(page, "&lang=fr");
  await expect(alert).toHaveText(/^Pas de canal d'alerte : /);
});

test("Unreadable: its words and since when, never the runtime's message; a reason newer than the library: never raw", async ({ page }) => {
  await open(page, "&tab=automation");
  const plan = K("core-agents", "automation", "guardian-night-plan");
  await change(page, plan, { health: "unknown", reason: "Unreadable", message: "state file unreadable", since: "2026-12-08T09:00:00Z" });
  await row(page, plan).click();
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("Its check has not been readable for more than a day.");
  await expect(drawer(page).locator('[data-part="since"]')).toHaveCount(1);
  await expect(drawer(page).locator('[data-part="why"]')).not.toContainText("state file unreadable");
  await change(page, plan, { reason: "SomethingNew" });
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveCount(0);
  await expect(drawer(page).locator('[data-part="why"]')).not.toContainText(/SomethingNew|reason\./);
  await expect(drawer(page).locator('[data-part="since"]')).toHaveCount(1);
});

// The document the server writes once the runtime is observed (tests/fixtures/system/observed.json, checked against the
// server by tests/ui-system-observed.test.ts): each state of the sync axis, said in the standard's words.
const observed = async (page: Page, q: string, open: string) => {
  await open_(page, q);
  const doc = JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/system/observed.json"), "utf8"));
  await page.evaluate(async ([doc, open, root]) => {
    const m = await import(`/@fs${root}/packages/ui-core/src/index.ts`);
    const el = document.querySelector("alta-system-list") as HTMLElement & { view: unknown };
    el.view = m.systemView(doc, []);
    el.setAttribute("open", open);
  }, [doc, open, process.cwd()] as const);
};
const open_ = open;
const M = (kind: string, id: string) => `m-test01/default/morning-brief/${kind}/${id}`;

test("the server's sync states: modified, missing, extra, wanted and seen; outside on a company's page only", async ({ page }) => {
  await observed(page, "&tab=agent", M("agent", "brief"));
  await expect(row(page, M("agent", "brief")).locator('[data-part="row-word"]')).toHaveText("Not as wanted · Unknown");
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("It was changed outside of its chart.");
  // The document's message (written for revision 2, not 3) is not shown: the reason's words and the date are.
  await expect(drawer(page)).not.toContainText("written for revision 2, not 3");
  await expect(drawer(page).locator('[data-part="since"]')).toHaveCount(1);
  // The mark is seen, the words are read: never both.
  await expect(row(page, M("agent", "brief")).locator('alta-condition[data-part="mark"]')).toHaveAttribute("aria-hidden", "true");
  await expect(row(page, "outside/agent/mine")).toHaveCount(1);
  await row(page, M("agent", "old")).click();
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("Its chart no longer asks for it.");
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]')).toHaveText(["wanted absent, seen present"]);

  await page.getByRole("tab", { name: /Skills/ }).click();
  await row(page, M("skill", "summarize")).click();
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Not as wanted", "Missing"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("It is not there.");
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]')).toHaveText(["wanted present, seen absent"]);

  // The chart: the revision its objects carry, its contents each with its state.
  await observed(page, "&lang=fr", "chart:morning-brief");
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]').nth(1)).toHaveText("2");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="row-mark"]').first()).toHaveAttribute("aria-hidden", "true");
  await page.getByRole("tab", { name: /Automatismes/ }).click();
  await row(page, M("automation", "daily")).click();
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Pas comme voulu", "Fonctionne"]);
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]')).toHaveText(["éteint", "allumé", /bien passé/]);
  await expect(row(page, "outside/automation/by-hand")).toHaveCount(1);

  // A game leaves out what is outside any chart.
  await observed(page, "&game&tab=agent", M("agent", "old"));
  await expect(row(page, "outside/agent/mine")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /Agents/ })).toHaveText("Agents2");
});
