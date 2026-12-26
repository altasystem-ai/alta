// The left bar (src/chrome/Sidebar.tsx) in its two states, as the machine's document says them (alta.system/1
// `setup`, `todo`): while the first install is not finished, Setup alone with how far it is; once it is, "New session",
// Home (with the decisions that wait in the workspace shown) and Dashboards, the projects and the sessions of the
// workspace shown (those that wait and those that run first, with how many wait), a line, and Configure, folded with
// the count of todos: Team, Knowledge, Threads, Charts, Flows, Apps, System (its pages under it while it is open). It
// is open while one of its pages is the one shown. At its foot, the workspace shown.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Sidebar } from "../src/chrome/Sidebar";
import { DEMO_SYSTEM } from "@altasystem/ui-core/testing";
import type { SystemDoc } from "../src/system/source";
import type { SessionRow, SystemDocument } from "@altasystem/ui-core";
import { restNow, type Rest } from "../src/setup/rest";
import type { Page, SessionsRoute, SpacesRoute, SystemRoute } from "../src/chrome/pages";

const bar = (system: SystemDoc, o: { page?: Page; systemRoute?: SystemRoute; spacesRoute?: SpacesRoute; sessionsRoute?: SessionsRoute; sessions?: SessionRow[]; demo?: boolean; lang?: "en" | "fr"; automationsLook?: number; rest?: Rest } = {}) => renderToStaticMarkup(createElement(Sidebar, {setUp: false, rest: o.rest, 
  lang: o.lang ?? "en", setLang: () => {}, demo: o.demo ?? false, page: o.page ?? "spaces", apps: [], system, systemRoute: o.systemRoute, spacesRoute: o.spacesRoute, sessionsRoute: o.sessionsRoute, sessions: o.sessions, automationsLook: o.automationsLook,
  spaceWaiting: (space: string) => (space === "default" ? 2 : 0),
}));
const hrefs = (html: string) => [...html.matchAll(/class="nav-item[^"]*"[^>]*href="([^"]+)"/g)].map(m => m[1]);
/** Home, the dashboards and the automations: what the menu lists while Configure is folded. */
const TOP = ["#home", "#dashboards", "#automations", "#memory"];
/** What Configure holds: the views of the workspace `default`, then Charts, Flows, Apps, System. */
const CONFIGURE = ["#spaces/default", "#spaces/default/knowledge", "#spaces/default/skills", "#spaces/default/threads", "#charts", "#flows", "#apps", "#system"];
const SET_UP = [...TOP, ...CONFIGURE];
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
    expect(hrefs(bar({ state: "error", error: "network" }))).toEqual(["#setup", ...SET_UP]);
  });
  it("once it is finished: Home and Dashboards, then Configure, folded with the count of todos; no Setup", () => {
    const html = bar(ready({ done: true, at: "2026-11-28T10:42:00Z", steps: 8, left: 0 }), { page: "home" });
    expect(hrefs(html)).toEqual(TOP);
    expect(html).toContain('aria-current="page" href="#home"');
    expect(html.match(/<hr class="nav-sep"\/>/g)).toHaveLength(1);
    // Home carries the decisions that wait in the workspace shown, as the queue counts them.
    expect(html).toMatch(/href="#home"><svg[^]*?<span>Home<\/span><\/a><span class="nav-count" role="note" aria-label="2 decisions waiting"/);
    const folded = html.slice(html.indexOf('data-part="nav-configure"'));
    expect(folded).toMatch(/<button type="button" class="nav-item nav-fold-button" aria-expanded="false" aria-controls="nav-configure">[^]*?<span>Configure<\/span>/);
    expect(folded).toMatch(/<span class="nav-count" role="note" aria-label="1 thing to do"[^>]*>1<\/span>/);
    expect(folded).not.toContain('id="nav-configure"');
    // Nothing to do: no count.
    expect(bar(ready({ done: true, steps: 8, left: 0 }, []), { page: "home" }).slice(html.indexOf('data-part="nav-configure"'))).not.toContain("nav-count");
    const fr = bar(ready({ done: true, steps: 8, left: 0 }), { lang: "fr", page: "home" });
    for (const w of ["Accueil", "Tableaux de bord", "Configurer"]) expect(fr).toContain(`<span>${w}</span>`);
    // One entry for the projects, their section: no other "Projects" in the menu.
    expect(html.match(/>Projects</g)).toHaveLength(1);
  });
  it("Configure is open while one of its pages is the one shown: what is installed, then the machine", () => {
    const set = ready({ done: true, steps: 8, left: 0 });
    for (const o of [{ page: "charts" as const }, { page: "flows" as const }, { page: "apps" as const }, { page: "spaces" as const, spacesRoute: { view: "space" as const, space: "default", tab: "threads" as const } }]) {
      const html = bar(set, o);
      expect(hrefs(html), o.page).toEqual(SET_UP);
      expect(html).toContain('aria-expanded="true" aria-controls="nav-configure"');
      expect(html).toMatch(/<a class="nav-count" href="#system" aria-label="1 thing to do"[^>]*>1<\/a>/);
      expect(html.slice(html.indexOf('data-part="nav-configure"'), html.indexOf('id="nav-configure"'))).not.toContain("nav-count");
    }
    // Decisions and Activity open from Home: neither is a page of Configure.
    for (const tab of ["decisions", "activity"] as const) expect(hrefs(bar(set, { spacesRoute: { view: "space", space: "default", tab } }))).toEqual(TOP);
    expect(hrefs(bar(set, { page: "sessions", sessionsRoute: { view: "list" } }))).toEqual(TOP);
    const fr = bar(set, { lang: "fr", page: "charts" });
    for (const w of ["Équipe", "Savoir", "Échanges", "Charts", "Flows", "Apps", "Système"]) expect(fr).toContain(`<span>${w}</span>`);
    for (const w of ["Décisions", "Activité"]) expect(fr).not.toContain(`<span>${w}</span>`);
  });
  it("the view of the workspace shown is the page shown; something in it (a document, an agent, a project) marks it", () => {
    const set = ready({ done: true, steps: 8, left: 0 });
    const cur = (r: SpacesRoute) => [...bar(set, { spacesRoute: r }).matchAll(/aria-current="(page|true)" href="([^"]+)"/g)].map(m => `${m[1]} ${m[2]}`);
    expect(cur({ view: "space", space: "default", tab: "knowledge" })).toEqual(["page #spaces/default/knowledge"]);
    expect(cur({ view: "space", space: "default", tab: "knowledge", doc: "a" })).toEqual(["true #spaces/default/knowledge"]);
    expect(cur({ view: "instance", space: "default", chart: "core-agents" })).toEqual(["true #spaces/default"]);
    expect(cur({ view: "project", space: "default", project: "site" })).toEqual([]);
    expect(cur({ view: "space", space: "default", tab: "projects" })).toEqual(["page #spaces/default/projects"]);
    expect(cur({ view: "space", space: "default", tab: "decisions" })).toEqual([]);
    expect(cur({ view: "list" })).toEqual([]);
  });
  it("System open: its five pages under it, the one shown current, the count on Overview", () => {
    const html = bar(ready({ done: true, steps: 8, left: 0 }), { page: "system", systemRoute: { view: "channels" } });
    expect(hrefs(html)).toEqual([...SET_UP, "#system", "#system/channels", "#system/sources", "#system/accounts", "#system/machine"]);
    expect(html).toContain('aria-current="page" href="#system/channels"');
    expect(html).toContain('<span class="nav-count nav-count-quiet" role="note" aria-label="1 thing to do" title="1 thing to do">1</span>');
    expect(html).not.toMatch(/class="nav-count" href="#system"/);
    const fr = bar(ready({ done: true, steps: 8, left: 0 }), { page: "system", systemRoute: { view: "overview" }, lang: "fr" });
    for (const w of ["Système", "Vue d&#x27;ensemble", "Canaux", "Sources", "Comptes", "Machine"]) expect(fr).toContain(w);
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
    expect(html.indexOf('data-part="nav-sessions"')).toBeLessThan(html.indexOf('data-part="nav-configure"'));
    const projects = html.slice(html.indexOf('data-part="nav-projects"'), html.indexOf('data-part="nav-sessions"'));
    expect([...projects.matchAll(/ href="([^"]+)"/g)].map(m => m[1])).toEqual(["#spaces/bakery/projects", "#spaces/bakery/projects/site", "#spaces/bakery/projects/app", "#spaces/bakery/projects"]);
    expect(projects).toContain('aria-label="New project"');
    expect(projects).toContain('data-project="app" aria-current="page" href="#spaces/bakery/projects/app"');
    expect(projects).toMatch(/data-part="projects-all"[^>]*>See all /);
    const fr = bar(set, { lang: "fr" });
    for (const w of ["Nouvelle session", ">Projets<", ">Sessions<", "Tout voir", 'aria-label="Nouveau projet"']) expect(fr).toContain(w);
    // The first install not finished: none of it.
    expect(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" })).not.toMatch(/nav-new|nav-group/);
  });
  it("the sessions of the workspace shown: those that wait and those that run first, five at most, and how many wait", () => {
    const row = (id: string, at: string, state?: "running" | "waiting"): SessionRow =>
      ({ id, space: "bakery", agent: { chart: "team-lead", agent: "director", title: "Ada" }, title: `Title of ${id}`, at, ...(state ? { state } : {}) });
    const sessions = [row("a", "2026-12-21T10:00:00Z"), row("b", "2026-12-21T09:00:00Z", "running"), row("c", "2026-12-20T09:00:00Z", "waiting"), row("d", "2026-12-21T08:00:00Z"),
      row("e", "2026-12-21T07:00:00Z", "waiting"), row("f", "2026-12-19T07:00:00Z"), row("g <b>", "2026-12-18T07:00:00Z")];
    const set = ready({ done: true, steps: 8, left: 0 });
    const html = bar(set, { page: "sessions", sessions, sessionsRoute: { view: "session", id: "b", space: "bakery" }, spacesRoute: undefined });
    const part = html.slice(html.indexOf('data-part="nav-sessions"'));
    expect([...part.matchAll(/data-session="([^"]+)"(?: data-state="([a-z]+)")?/g)].map(m => `${m[1]}${m[2] ? `:${m[2]}` : ""}`)).toEqual(["e:waiting", "c:waiting", "b:running", "a", "d"]);
    expect(part).toMatch(/<span class="nav-group-count" role="note" aria-label="2 sessions waiting for an answer"[^>]*>2<\/span>/);
    expect(part).toContain('aria-current="page" href="#sessions/id/b?space=bakery"');
    expect(part).toContain('role="img" aria-label="Waiting for an answer"');
    expect(part).toContain('role="img" aria-label="Running"');
    expect(part).toMatch(/data-part="sessions-all" href="#sessions\?space=default"/);
    // Side by side is a view of the sessions: "See all" is marked.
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
    expect(hrefs(bar(ready({ done: false, steps: 8, left: 8 }), { demo: true, page: "home" }))).toEqual(TOP);
  });
});
