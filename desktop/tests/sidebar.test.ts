// The left bar (src/chrome/Sidebar.tsx) in its two states, as the machine's document says them (alta.system/1
// `setup`, `todo`): while the first install is not finished, Setup alone with how far it is; once it is, what runs in
// the workspace shown (Decisions with what waits in it, Threads, Activity, Projects), a line, what is installed in it
// (Team, Knowledge, Charts), a line, the machine (Flows, Apps, System with its pages under it while it is open and the
// count of todos); at its foot, the workspace shown.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Sidebar } from "../src/chrome/Sidebar";
import { DEMO_SYSTEM } from "@altasystem/ui-core/testing";
import type { SystemDoc } from "../src/system/source";
import type { SystemDocument } from "@altasystem/ui-core";
import type { Page, SpacesRoute, SystemRoute } from "../src/chrome/pages";

const bar = (system: SystemDoc, o: { page?: Page; systemRoute?: SystemRoute; spacesRoute?: SpacesRoute; demo?: boolean; lang?: "en" | "fr" } = {}) => renderToStaticMarkup(createElement(Sidebar, {
  lang: o.lang ?? "en", setLang: () => {}, demo: o.demo ?? false, page: o.page ?? "spaces", apps: [], system, systemRoute: o.systemRoute, spacesRoute: o.spacesRoute,
  spaceWaiting: (space: string) => (space === "default" ? 2 : 0),
}));
const hrefs = (html: string) => [...html.matchAll(/class="nav-item[^"]*"[^>]*href="([^"]+)"/g)].map(m => m[1]);
/** The views of the workspace `default`, then Charts, Flows, Apps, System. */
const SET_UP = ["#spaces/default/decisions", "#spaces/default/threads", "#spaces/default/activity", "#spaces/default/projects",
  "#spaces/default", "#spaces/default/knowledge", "#charts", "#flows", "#apps", "#system"];
const ready = (setup: SystemDocument["setup"], todo = DEMO_SYSTEM.todo): SystemDoc =>
  ({ state: "ready", demo: false, doc: { ...DEMO_SYSTEM, setup, todo } });

describe("the left bar", () => {
  it("while the first install is not finished: Setup alone, with how far it is", () => {
    const html = bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup" });
    expect(hrefs(html)).toEqual(["#setup"]);
    expect(html).toContain(">3 / 7<");
    expect(html).toContain('aria-label="3 of 7 steps done"');
    expect(bar(ready({ done: false, steps: 7, left: 4 }), { page: "setup", lang: "fr" })).toContain('aria-label="3 étapes faites sur 7"');
  });
  it("a machine not read yet: Setup alone; nothing while the document is read; every page when the server does not answer", () => {
    expect(hrefs(bar({ state: "unread" }))).toEqual(["#setup"]);
    expect(hrefs(bar({ state: "loading" }))).toEqual([]);
    expect(hrefs(bar({ state: "error" }))).toEqual(["#setup", ...SET_UP]);
  });
  it("once it is finished: what runs in the workspace shown, what is installed in it, the machine; no Setup", () => {
    const html = bar(ready({ done: true, at: "2026-11-28T10:42:00Z", steps: 8, left: 0 }));
    expect(hrefs(html)).toEqual(SET_UP);
    expect(html.match(/<hr class="nav-sep"\/>/g)).toHaveLength(2);
    expect(html).toMatch(/<a class="nav-count" href="#system" aria-label="1 thing to do"[^>]*>1<\/a>/);
    expect(html).toMatch(/href="#spaces\/default\/decisions"><svg[^]*?<span>Decisions<\/span><\/a><span class="nav-count" role="note" aria-label="2 decisions waiting"/);
    const fr = bar(ready({ done: true, steps: 8, left: 0 }), { lang: "fr" });
    for (const w of ["Décisions", "Échanges", "Activité", "Projets", "Équipe", "Savoir"]) expect(fr).toContain(`<span>${w}</span>`);
  });
  it("the view of the workspace shown is the page shown; something in it (a document, an agent, a project) marks it", () => {
    const set = ready({ done: true, steps: 8, left: 0 });
    const cur = (r: SpacesRoute) => [...bar(set, { spacesRoute: r }).matchAll(/aria-current="(page|true)" href="([^"]+)"/g)].map(m => `${m[1]} ${m[2]}`);
    expect(cur({ view: "space", space: "default", tab: "knowledge" })).toEqual(["page #spaces/default/knowledge"]);
    expect(cur({ view: "space", space: "default", tab: "knowledge", doc: "a" })).toEqual(["true #spaces/default/knowledge"]);
    expect(cur({ view: "instance", space: "default", chart: "core-agents" })).toEqual(["true #spaces/default"]);
    expect(cur({ view: "project", space: "default", project: "site" })).toEqual(["true #spaces/default/projects"]);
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
  it("the demo shows the menu of a machine set up", () => {
    expect(hrefs(bar(ready({ done: false, steps: 8, left: 8 }), { demo: true }))).toEqual(SET_UP);
  });
});
