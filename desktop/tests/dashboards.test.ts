// The page of dashboards and the pages of a project's context: their addresses (#dashboards[/<id>], a project's tabs),
// their words (the same keys in both languages, nobody addressed), when a dashboard was updated in words, and the
// demo's sources (the example space's three dashboards; a project's context, whose changes are played in memory).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { fileSize } from "@altasystem/ui-core";
import { dashboardsDemo, spacesDemo } from "@altasystem/ui-core/testing";
import { PAGES, dashboardsHash, dashboardsRouteOf, pageOf, spacesHash, spacesRouteOf } from "../src/chrome/pages";
import { t, updatedWords } from "../src/dashboards/strings";
import { filesWords, projectAgents } from "../src/spaces/ProjectOverview";
import { shortPath } from "../src/spaces/ProjectsTab";

describe("the addresses", () => {
  it("#dashboards is the gallery, #dashboards/<id> one dashboard; an id that is not one is the gallery", () => {
    expect(PAGES).toContain("dashboards");
    expect(pageOf("#dashboards")).toBe("dashboards");
    expect(pageOf("#dashboards/p~site~visits")).toBe("dashboards");
    expect(dashboardsRouteOf("#dashboards")).toEqual({});
    expect(dashboardsRouteOf("#dashboards/a~team-lead~director~orders-week")).toEqual({ id: "a~team-lead~director~orders-week" });
    expect(dashboardsRouteOf("#dashboards/..%2Fx")).toEqual({});
    expect(dashboardsRouteOf("#system")).toBeUndefined();
    expect(dashboardsHash({})).toBe("#dashboards");
    expect(dashboardsHash({ id: "p~site~visits" })).toBe("#dashboards/p~site~visits");
  });
  it("a project's page has three parts: the overview at its own address, its sessions and its context", () => {
    expect(spacesRouteOf("#spaces/bakery/projects/site")).toEqual({ view: "project", space: "bakery", project: "site" });
    for (const tab of ["sessions", "context"] as const) {
      expect(spacesRouteOf(`#spaces/bakery/projects/site/${tab}`)).toEqual({ view: "project", space: "bakery", project: "site", tab });
      expect(spacesHash({ view: "project", space: "bakery", project: "site", tab })).toBe(`#spaces/bakery/projects/site/${tab}`);
    }
    expect(spacesHash({ view: "project", space: "bakery", project: "site" })).toBe("#spaces/bakery/projects/site");
    expect(spacesRouteOf("#spaces/bakery/projects/site/add")).toMatchObject({ view: "add", project: "site" });
  });
});

describe("the words of the page of dashboards", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
  it("say when a dashboard was updated", () => {
    const now = Date.parse("2026-12-21T12:00:00Z");
    expect(updatedWords("2026-12-21T11:59:40Z", now, "en")).toBe("updated just now");
    expect(updatedWords("2026-12-21T11:52:00Z", now, "fr")).toBe("mis à jour il y a 8 min");
    expect(updatedWords("2026-12-21T08:50:00Z", now, "en")).toBe("updated 3 h ago");
    expect(updatedWords("2026-12-12T08:50:00Z", now, "en")).toMatch(/^updated on .*12/);
    expect(updatedWords("not a date", now, "en")).toBe("not a date");
  });
});

describe("the demo's sources", () => {
  it("the example space has three dashboards, each with its frame; another space has none", async () => {
    const now = Date.parse("2026-12-21T12:00:00Z");
    const s = dashboardsDemo({ frames: { "orders-week": "/assets/orders.html" }, now: () => now });
    const rows = await s.list("bakery");
    expect(rows.map(r => r.id)).toEqual(["a~team-lead~director~orders-week", "p~site~site-visits", "a~team-lead~director~pending-invoices"]);
    expect(rows[0]).toMatchObject({ title: { en: "Orders of the week", fr: "Commandes de la semaine" }, frame: "/assets/orders.html", updatedAt: "2026-12-21T11:52:00.000Z" });
    expect(rows[1].project).toEqual({ id: "site", title: "Site" });
    expect(await s.list("default")).toEqual([]);
  });
  it("a project's context is read in the language shown; its changes are played, and a folder is listed", async () => {
    let lang: "en" | "fr" = "en";
    const s = spacesDemo({ lang: () => lang });
    const c = await s.projectContext("bakery", "site");
    expect(c.files.map(f => f.path)).toEqual(["docs/prices-2027.md", "docs/brand-guide.md", "docs/holiday-hours.md"]);
    expect(c.agents).toEqual(["team-lead/director", "marketing-machine/marketer"]);
    expect(c.instructions).not.toBe("");
    lang = "fr";
    expect((await spacesDemo({ lang: () => lang }).projectContext("bakery", "site")).instructions).not.toBe(c.instructions);
    expect((await s.projectContext("bakery", "app")).files).toEqual([]);
    expect((await s.projectFolder("bakery", "site", "docs")).entries.some(e => e.name === "prices-2027.md" && e.kind === "file")).toBe(true);
    const next = await s.setProjectContext("bakery", "site", { instructions: " Short sentences. ", files: ["docs/prices-2027.md", "nowhere.md"], agents: [] });
    expect(next).toEqual({ instructions: "Short sentences.", files: [{ path: "docs/prices-2027.md", size: 4812 }, { path: "nowhere.md", missing: true }], agents: [] });
    expect(await s.projectContext("bakery", "site")).toEqual(next);
    await expect(s.projectContext("bakery", "nowhere")).rejects.toMatchObject({ status: 404 });
    await expect(s.projectContext("default", "site")).rejects.toMatchObject({ status: 404 });
  });
});

describe("what a project's pages say", () => {
  const agents = [{ chart: "team-lead", agent: "director", title: "Ada" }, { chart: "marketing-machine", agent: "marketer", title: "Iris" }, { chart: "books", agent: "keeper", title: "Noor" }];
  it("the project's agents come first, in the order the context names them, then the others", () => {
    expect(projectAgents(agents, ["marketing-machine/marketer", "gone/agent"]).map(a => a.agent)).toEqual(["marketer", "director", "keeper"]);
    expect(projectAgents(agents, ["books/keeper", "team-lead/director"]).map(a => a.agent)).toEqual(["keeper", "director", "marketer"]);
    expect(projectAgents(agents).map(a => a.agent)).toEqual(["director", "marketer", "keeper"]);
    expect(projectAgents(agents, ["gone/agent"]).map(a => a.agent)).toEqual(["director", "marketer", "keeper"]);
  });
  it("sizes, counts and folders in few words", () => {
    expect(fileSize(812)).toBe("812 B");
    expect(fileSize(4812, "fr")).toBe("4,7 Ko");
    expect(fileSize(3 * 1024 * 1024)).toBe("3 MB");
    expect(filesWords(1, "fr")).toBe("1 fichier");
    expect(filesWords(3, "en")).toBe("3 files");
    expect(shortPath("/Users/maya/code/site")).toBe("~/code/site");
    expect(shortPath("/home/maya")).toBe("~");
    expect(shortPath("/srv/site")).toBe("/srv/site");
  });
});
