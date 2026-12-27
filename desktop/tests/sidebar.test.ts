// The left bar (src/chrome/Sidebar.tsx) in its two states, as the machine's document says them (alta.system/1
// `setup`, `todo`): while the first install is not finished, Setup alone with the language; once it is, one level:
// "New session", Home (with the decisions that wait in the workspace shown), Dashboards, Automations, Memory and Team,
// the projects and the sessions of the workspace shown (as many as fit), and at the foot Settings with the count of
// todos and the workspace shown. Then the parts and their tabs (src/chrome/parts.ts): each page has its place.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { liveAlerts } from "../src/alerts/source";
import { MENU_ROWS, Sidebar, menuRows } from "../src/chrome/Sidebar";
import { DEMO_SYSTEM } from "@altasystem/ui-core/testing";
import type { SystemDoc } from "../src/system/source";
import type { SessionRow, SystemDocument } from "@altasystem/ui-core";
import { restNow, type Rest } from "../src/setup/rest";
import type { ChartsRoute, Page, SessionsRoute, SpacesRoute, SystemRoute } from "../src/chrome/pages";
import { partOf, tabsOf, type Place } from "../src/chrome/parts";

const bar = (system: SystemDoc, o: { page?: Page; systemRoute?: SystemRoute; spacesRoute?: SpacesRoute; chartsRoute?: ChartsRoute; sessionsRoute?: SessionsRoute; sessions?: SessionRow[]; demo?: boolean; lang?: "en" | "fr"; automationsLook?: number; rest?: Rest } = {}) => renderToStaticMarkup(createElement(Sidebar, {setUp: false, rest: o.rest, alerts: liveAlerts(() => undefined),
  lang: o.lang ?? "en", setLang: () => {}, demo: o.demo ?? false, place: { page: o.page ?? "spaces", spaces: o.spacesRoute, charts: o.chartsRoute, system: o.systemRoute }, system, sessionsRoute: o.sessionsRoute, sessions: o.sessions, automationsLook: o.automationsLook,
  spaceWaiting: (space: string) => (space === "default" ? 2 : 0),
}));
const hrefs = (html: string) => [...html.matchAll(/class="nav-item[^"]*"[^>]*href="([^"]+)"/g)].map(m => m[1]);
/** The whole menu, in order: one level. */
const MENU = ["#home", "#dashboards", "#automations", "#memory", "#spaces/default", "#system"];
const ready = (setup: SystemDocument["setup"], todo = DEMO_SYSTEM.todo): SystemDoc =>
  ({ state: "ready", demo: false, doc: { ...DEMO_SYSTEM, setup, todo } });

describe("the left bar", () => {
  it("while the first install is not finished: Setup alone, its page says how far it is", () => {
    expect(hrefs(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" }))).toEqual(["#setup"]);
  });
  it("a download left in the background: first in the menu, with its percentage, or that it stopped", () => {
    const at = (rest: Rest, lang?: "fr") => bar(ready({ done: true, at: "2026-12-24T06:00:00Z", steps: 7, left: 0, behind: true }), { rest, lang });
    const going = at({ now: "qwen3:8b", doing: "The model", percent: 42, minutes: 12, waits: false });
    expect(hrefs(going)[0]).toBe("#setup");
    expect(going).toContain(">42%<");
    expect(going).toContain('title="The model · 42% · About 12 minutes left"');
    expect(at({ now: "qwen3:8b", percent: 42, minutes: 1, waits: false }, "fr")).toContain('title="qwen3:8b · 42 % · Encore une minute environ"');
    const stopped = at({ now: "qwen3:8b", stopped: "no network", waits: false });
    expect(stopped).toContain(">Stopped<");
    expect(stopped).toContain('title="qwen3:8b · Stopped: no network"');
    expect(hrefs(bar(ready({ done: true, at: "2026-12-24T06:00:00Z", steps: 7, left: 0 })))).not.toContain("#setup");
  });
  it("a download left in the background is in the menu as soon as the machine says so, before the setup has read how far it is", () => {
    expect(restNow(true, true, false)).toEqual({ waits: false });
    const said = bar(ready({ done: true, at: "2026-12-24T06:00:00Z", steps: 7, left: 0, behind: true }), { rest: restNow(true, true, false) });
    expect(said).toContain(">Downloading<");
    expect(said).not.toMatch(/undefined|title=""/);
    expect(restNow(true, true, true, { percent: 42, waits: false })).toEqual({ percent: 42, waits: false });
    expect(restNow(true, true, true)).toBeUndefined();   // over for the setup, the machine says it a moment later
    expect(restNow(true, false, false)).toBeUndefined();   // the setup itself is still on the screen
    expect(restNow(false, true, true, { percent: 100, waits: false })).toBeUndefined();
  });
  it("a machine not read yet: Setup alone; nothing while the document is read; every page when the server does not answer", () => {
    expect(hrefs(bar({ state: "unread" }))).toEqual(["#setup"]);
    expect(hrefs(bar({ state: "loading" }))).toEqual([]);
    expect(hrefs(bar({ state: "error", error: "network" }))).toEqual(["#setup", ...MENU]);
  });
  it("once it is finished: one level, nothing folded, the same on every page; Settings counts what is left to do", () => {
    const set = ready({ done: true, at: "2026-11-28T10:42:00Z", steps: 8, left: 0 });
    const html = bar(set, { page: "home" });
    expect(hrefs(html)).toEqual(MENU);
    expect(html).toContain('aria-current="page" href="#home"');
    expect(html).not.toMatch(/aria-expanded="[a-z]+" aria-controls="nav|<hr/);
    // Home carries the decisions that wait in the workspace shown, as the queue counts them.
    expect(html).toMatch(/href="#home"><svg[^]*?<span>Home<\/span><\/a><span class="nav-count" role="note" aria-label="2 decisions waiting"/);
    expect(html).toMatch(/href="#system"><svg[^]*?<span>Settings<\/span><\/a><span class="nav-count" role="note" aria-label="1 thing to do"[^>]*>1<\/span>/);
    expect(bar(ready({ done: true, steps: 8, left: 0 }, []), { page: "home" })).not.toContain("thing to do");
    for (const page of ["charts", "flows", "apps", "system", "sessions", "decisions"] as const) expect(hrefs(bar(set, { page })), page).toEqual(MENU);
    const fr = bar(set, { lang: "fr", page: "home" });
    for (const w of ["Accueil", "Tableaux de bord", "Automatisations", "Mémoire", "Équipe", "Réglages"]) expect(fr).toContain(`<span>${w}</span>`);
    for (const w of ["Configurer", "Système", "Savoir", "Échanges", "Flows", "Charts", "Apps"]) expect(fr).not.toContain(`<span>${w}</span>`);
  });
  it("the language is in the menu during the setup only: it is changed in Settings", () => {
    expect(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" })).toContain('class="lang"');
    expect(bar(ready({ done: true, steps: 8, left: 0 }), { page: "home" })).not.toContain('class="lang"');
  });
  it("each page marks its part of the menu: the page shown at its own address, else what holds it", () => {
    const set = ready({ done: true, steps: 8, left: 0 });
    const cur = (o: Parameters<typeof bar>[1]) => [...bar(set, o).matchAll(/aria-current="(page|true)" href="([^"]+)"/g)].map(m => `${m[1]} ${m[2]}`);
    const space = (tab: "team" | "knowledge" | "skills" | "projects" | "decisions" | "activity", doc?: string) => cur({ spacesRoute: { view: "space", space: "default", tab, ...(doc ? { doc } : {}) } });
    expect(space("team")).toEqual(["page #spaces/default"]);
    expect(space("skills")).toEqual(["true #spaces/default"]);
    expect(space("knowledge")).toEqual(["true #memory"]);
    expect(space("knowledge", "a")).toEqual(["true #memory"]);
    expect(space("projects")).toEqual(["page #spaces/default/projects"]);
    for (const tab of ["decisions", "activity"] as const) expect(space(tab)).toEqual([]);
    expect(cur({ spacesRoute: { view: "instance", space: "default", chart: "core-agents" } })).toEqual(["true #spaces/default"]);
    expect(cur({ spacesRoute: { view: "project", space: "default", project: "site" } })).toEqual([]);
    expect(cur({ spacesRoute: { view: "list" } })).toEqual([]);
    expect(cur({ page: "charts", chartsRoute: {} })).toEqual(["true #spaces/default"]);
    expect(cur({ page: "flows" })).toEqual(["true #automations"]);
    expect(cur({ page: "system", systemRoute: { view: "overview" } })).toEqual(["page #system"]);
    for (const view of ["accounts", "objects"] as const) expect(cur({ page: "system", systemRoute: { view } })).toEqual(["true #system"]);
    for (const page of ["apps", "app"] as const) expect(cur({ page })).toEqual(["true #system"]);
  });
  it("once set up, the workspace shown at its foot, the first of the machine's when none is kept; none during the setup", () => {
    const html = bar(ready({ done: true, steps: 8, left: 0 }));
    expect(html).toContain(`class="ws-button"`);
    expect(html).toContain(`data-space="${DEMO_SYSTEM.spaces[0].id}"`);
    expect(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" })).not.toContain("ws-button");
  });
  it("New session at the top, then the projects of the workspace shown, as the document names them", () => {
    // The workspace shown is the machine's first: here the example space.
    const set: SystemDoc = { state: "ready", demo: false, doc: { ...DEMO_SYSTEM, setup: { done: true, steps: 8, left: 0 }, spaces: [...DEMO_SYSTEM.spaces].sort((a, b) => Number(b.id === "bakery") - Number(a.id === "bakery")) } };
    const html = bar(set, { spacesRoute: { view: "project", space: "bakery", project: "app" } });
    expect(html).toMatch(/<a class="nav-new" href="#sessions\/new\?space=bakery"[^>]*>.*?<span class="nav-new-name">New session<\/span><kbd class="nav-new-keys">(⌘N|Ctrl\+N)<\/kbd><\/a>/);
    expect(html.indexOf('class="nav-new"')).toBeLessThan(html.indexOf('class="nav-item"'));
    expect(html.indexOf('href="#dashboards"')).toBeLessThan(html.indexOf('data-part="nav-projects"'));
    expect(html.indexOf('data-part="nav-sessions"')).toBeLessThan(html.indexOf('href="#system"'));
    const projects = html.slice(html.indexOf('data-part="nav-projects"'), html.indexOf('data-part="nav-sessions"'));
    expect([...projects.matchAll(/ href="([^"]+)"/g)].map(m => m[1])).toEqual(["#spaces/bakery/projects", "#spaces/bakery/projects", "#spaces/bakery/projects/site", "#spaces/bakery/projects/app"]);
    expect(projects).toContain('aria-label="New project"');
    expect(projects).toContain('data-project="app" aria-current="page" href="#spaces/bakery/projects/app"');
    expect(projects).toMatch(/data-part="projects-all"[^>]* title="See all">Projects /);
    const fr = bar(set, { lang: "fr" });
    for (const w of ["Nouvelle session", ">Projets <", ">Sessions <", "Tout voir", 'aria-label="Nouveau projet"']) expect(fr).toContain(w);
    // The first install not finished: none of it.
    expect(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" })).not.toMatch(/nav-new|nav-group/);
  });
  it("the sessions of the workspace shown: those that wait and those that run first, as many as fit, and how many wait", () => {
    const row = (id: string, at: string, state?: "running" | "waiting"): SessionRow =>
      ({ id, space: "bakery", agent: { chart: "team-lead", agent: "director", title: "Ada" }, title: `Title of ${id}`, at, ...(state ? { state } : {}) });
    const sessions = [row("a", "2026-12-21T10:00:00Z"), row("b", "2026-12-21T09:00:00Z", "running"), row("c", "2026-12-20T09:00:00Z", "waiting"), row("d", "2026-12-21T08:00:00Z"),
      row("e", "2026-12-21T07:00:00Z", "waiting"), row("f", "2026-12-19T07:00:00Z"), row("g <b>", "2026-12-18T07:00:00Z")];
    const set = ready({ done: true, steps: 8, left: 0 });
    const html = bar(set, { page: "sessions", sessions, sessionsRoute: { view: "session", id: "b", space: "bakery" }, spacesRoute: undefined });
    const part = html.slice(html.indexOf('data-part="nav-sessions"'));
    expect([...part.matchAll(/data-session="([^"]+)"(?: data-state="([a-z]+)")?/g)].map(m => `${m[1]}${m[2] ? `:${m[2]}` : ""}`)).toEqual(["e:waiting", "c:waiting", "b:running", "a", "d", "f"]);
    expect(part).toMatch(/<span class="nav-group-count" role="note" aria-label="2 sessions waiting for an answer"[^>]*>2<\/span>/);
    expect(part).toContain('aria-current="page" href="#sessions/id/b?space=bakery"');
    expect(part).toContain('role="img" aria-label="Waiting for an answer"');
    expect(part).toContain('role="img" aria-label="Running"');
    expect(part).toMatch(/data-part="sessions-all" href="#sessions\?space=default"/);
    // Side by side is a view of the sessions: their title is marked.
    expect(bar(set, { page: "sessions", sessions, sessionsRoute: { view: "side", ids: ["b"] } })).toMatch(/data-part="sessions-all" aria-current="page"/);
    // No session read, or none: the section and its links, no count.
    const none = bar(set, { page: "sessions", sessionsRoute: { view: "list" } });
    expect(none).not.toContain("nav-group-count");
    expect(none).toMatch(/data-part="sessions-all" aria-current="page" href="#sessions\?space=default"/);
    expect(bar(set, { sessions: [row("x", "2026-12-21T10:00:00Z", "waiting")], lang: "fr" })).toContain('aria-label="1 session attend une réponse"');
  });
  it("Automations carries the count of those whose last run failed", () => {
    const set = ready({ done: true, steps: 8, left: 0 });
    expect(bar(set)).not.toContain("automations failed");
    expect(bar(set, { automationsLook: 2 })).toMatch(/href="#automations"><svg[^]*?<span>Automations<\/span><\/a><span class="nav-count" role="note" aria-label="2 automations failed last time"/);
    expect(bar(set, { automationsLook: 1, lang: "fr" })).toContain('aria-label="1 automatisation en échec la dernière fois"');
  });
  it("the demo shows the menu of a machine set up", () => {
    expect(hrefs(bar(ready({ done: false, steps: 8, left: 8 }), { demo: true, page: "home" }))).toEqual(MENU);
  });
});

describe("what fits in the menu", () => {
  it("shares the rows between the projects and the sessions, half each, what one leaves going to the other", () => {
    expect(menuRows(6, 9, 9)).toEqual({ projects: 3, sessions: 3 });
    expect(menuRows(5, 9, 9)).toEqual({ projects: 2, sessions: 3 });
    expect(menuRows(6, 1, 9)).toEqual({ projects: 1, sessions: 5 });
    expect(menuRows(6, 9, 1)).toEqual({ projects: 5, sessions: 1 });
    expect(menuRows(6, 0, 0)).toEqual({ projects: 0, sessions: 0 });
    // No room at all (a short window, an update to make): the titles alone, which open the lists.
    for (const n of [0, -2]) expect(menuRows(n, 4, 4)).toEqual({ projects: 0, sessions: 0 });
    expect(menuRows(100, 50, 50)).toEqual({ projects: MENU_ROWS, sessions: MENU_ROWS });
  });
});

describe("the parts of the menu and their tabs", () => {
  const tabs = (p: Place) => tabsOf(p, "bakery").map(x => `${x.href}${x.on ? ` ${x.on}` : ""}`);
  const at = (r: SpacesRoute): Place => ({ page: "spaces", spaces: r });
  it("Automations holds the flows, Team the skills and what can be added, Settings the rest", () => {
    expect(tabs({ page: "automations" })).toEqual(["#automations page", "#flows"]);
    expect(tabs({ page: "flows" })).toEqual(["#automations", "#flows page"]);
    expect(tabs(at({ view: "space", space: "bakery", tab: "team" }))).toEqual(["#spaces/bakery page", "#spaces/bakery/skills", "#charts"]);
    expect(tabs(at({ view: "space", space: "bakery", tab: "skills" }))).toEqual(["#spaces/bakery", "#spaces/bakery/skills page", "#charts"]);
    expect(tabs(at({ view: "instance", space: "bakery", chart: "team-lead" }))[0]).toBe("#spaces/bakery true");
    expect(tabs({ page: "charts", charts: {} })[2]).toBe("#charts page");
    expect(tabs({ page: "charts", charts: { chart: "briefs" } })[2]).toBe("#charts true");
    expect(tabs({ page: "system", system: { view: "overview" } })).toEqual(["#system page", "#system/channels", "#system/notifications", "#system/sources", "#system/accounts", "#system/machine", "#apps"]);
    expect(tabs({ page: "system", system: { view: "channels", connection: "provider/telegram" } })[1]).toBe("#system/channels true");
    expect(tabs({ page: "system", system: { view: "objects" } })[0]).toBe("#system true");
    expect(tabs({ page: "apps" })[6]).toBe("#apps page");
  });
  it("a guide that fills the page has no tabs; a page of no part has none either", () => {
    for (const p of [{ page: "charts", charts: { chart: "briefs", act: "add" } }, at({ view: "create", space: "bakery" }), { page: "home" }, { page: "dashboards" }, { page: "sessions" }, { page: "decisions" }, { page: "setup" },
      at({ view: "project", space: "bakery", project: "site" }), at({ view: "add", space: "bakery", project: "site" }), at({ view: "space", space: "bakery", tab: "activity" }), at({ view: "list" })] as Place[]) expect(tabs(p), JSON.stringify(p)).toEqual([]);
    expect(partOf(at({ view: "space", space: "bakery", tab: "knowledge" }))).toBe("memory");
    expect(partOf({ page: "sessions" })).toBeUndefined();
  });
});
