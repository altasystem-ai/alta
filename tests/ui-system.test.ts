// The System view of @altasystem/ui-core (packages/ui-core/src/flows/system.ts): the items of an alta.system/1
// document (the core's shapes, core/system/document.ts) and of the catalog, their two states, groups and actions, what
// runs outside any chart; the demo source (the standard's example, valid by checkSystem), the server's source and the
// switch from the demo to the server as soon as GET /api/system answers.
import { describe, expect, it } from "vitest";
import {
  CONDITION_STATES, HEALTH_MARK, HEALTH_STATUSES, SYNC_MARK, SYNC_REASONS, SYNC_STATUSES, SYSTEM_TABS, checkSystem, hasKey, itemOf,
  liveOrDemo, loadSystem, localId, systemSourceOver, systemView, tabCounts, tabGroups, tabItems,
} from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM, DEMO_SYSTEM_OBSERVED, systemDemo } from "../packages/ui-core/src/testing/fake-client";
import { HEALTH_STATUSES as CORE_HEALTH, SYSTEM_FORMAT } from "../core/system/document";
import example from "../examples/system/system.json";

const view = () => systemView(DEMO_SYSTEM, DEMO_CATALOG);
const K = (kind: string, id: string) => `mac-mini/morning-brief/${kind}/${id}`;

describe("the demo: the standard's example", () => {
  it("is valid by checkSystem, as it is and before the runtimes observe", () => {
    expect(checkSystem(example)).toEqual([]);
    expect(checkSystem(DEMO_SYSTEM_OBSERVED)).toEqual([]);
    expect(checkSystem(DEMO_SYSTEM)).toEqual([]);
  });
  it("the shapes are the core's, re-exported", () => {
    expect(HEALTH_STATUSES).toBe(CORE_HEALTH);
  });
  it("before the runtimes observe, agents, skills and automations are not read yet (sync and health unknown)", () => {
    for (const r of DEMO_SYSTEM.releases) for (const o of r.objects) {
      if (["agent", "skill", "automation"].includes(o.kind)) expect([o.sync, o.health]).toEqual(["unknown", "unknown"]);
    }
    expect(itemOf(view(), K("automation", "morning-brief"))).toMatchObject({ sync: "unknown", health: "unknown", reason: "NotObserved", group: "installed" });
    expect(itemOf(systemView(DEMO_SYSTEM_OBSERVED, DEMO_CATALOG), K("automation", "morning-brief"))).toMatchObject({ sync: "out-of-sync", reason: "ObjectModified", group: "todo" });
  });
});

describe("systemView(): charts and objects, grouped", () => {
  it("one item per chart (installed and available) and per object; the counts, with or without what runs outside", () => {
    const v = view();
    expect(tabCounts(v)).toEqual({ chart: 3, agent: 1, skill: 0, automation: 1, connection: 2, proof: 5 });
    expect(tabCounts(v, { outside: true }).agent).toBe(2);
    expect(Object.keys(tabCounts(v))).toEqual([...SYSTEM_TABS]);
    expect(new Set(v.items.map(i => i.key)).size).toBe(v.items.length);
  });
  it("the groups: to do, installed, available; outside only on request", () => {
    expect(tabGroups(view(), "chart").map(x => [x.group, x.items.map(i => i.id)])).toEqual([
      ["todo", ["morning-brief"]], ["available", ["google", "local-voice"]],
    ]);
    expect(tabGroups(view(), "agent").map(x => x.group)).toEqual(["installed"]);
    expect(tabGroups(view(), "agent", { outside: true }).map(x => x.group)).toEqual(["installed", "outside"]);
    expect(tabGroups(view(), "proof").map(x => [x.group, x.items.map(i => i.id)])).toEqual([
      ["todo", ["ready/1", "part/schedule"]], ["installed", ["installed/1", "alive/ran", "part/agent"]],
    ]);
  });
  it("two states per object, as the document says; available and outside have none; an alive proof has no sync", () => {
    for (const i of view().items) {
      if (i.group === "available" || i.group === "outside") { expect(i.health).toBeUndefined(); expect(i.sync).toBeUndefined(); continue; }
      expect(HEALTH_STATUSES).toContain(i.health);
      if (i.sync) expect(SYNC_STATUSES).toContain(i.sync);
    }
    expect(itemOf(view(), K("proof", "alive/ran"))!.sync).toBeUndefined();
  });
  it("the marks are the standard's condition marks; the reasons RFC 0004 adds have words", () => {
    for (const m of [...Object.values(HEALTH_MARK), ...Object.values(SYNC_MARK)]) expect(CONDITION_STATES).toContain(m);
    for (const r of SYNC_REASONS) expect(hasKey(`reason.${r}`)).toBe(true);
  });
  it("an agent's grey line: its object's summary, else its chart's from the catalog, else nothing (the main agent)", () => {
    expect(itemOf(view(), K("agent", "brief"))!.role).toEqual(example.releases[0].objects[0].summary);
    const doc = structuredClone(DEMO_SYSTEM);
    const brief = doc.releases[0].objects.find(o => o.kind === "agent")!;
    delete brief.summary;
    expect(itemOf(systemView(doc, DEMO_CATALOG), K("agent", "brief"))!.role).toEqual({ en: "Writes the morning brief and sends it on the channel", fr: "Écrit le point du matin et l'envoie sur le canal" });
    expect(itemOf(systemView(doc, DEMO_CATALOG.map(({ agents, ...c }) => c)), K("agent", "brief"))!.role).toBe("");
    // A system chart's main agent: no summary anywhere, its line says only where it comes from.
    doc.releases[0].objects.push({ kind: "agent", id: "mac-mini/morning-brief/agent/main", title: { en: "Main agent", fr: "Agent principal" }, sync: "unknown", health: "unknown", reason: "NotObserved", since: doc.at });
    expect(checkSystem(doc)).toEqual([]);
    expect(itemOf(systemView(doc, DEMO_CATALOG), K("agent", "main"))).toMatchObject({ role: "", name: { fr: "Agent principal" }, group: "installed" });
  });
  it("a part that is not ready is a proof part/<id>: its title, its two states, its own step", () => {
    expect(itemOf(view(), K("proof", "part/schedule"))).toMatchObject({
      name: example.releases[0].objects.find(o => o.id.endsWith("part/schedule"))!.title, sync: "out-of-sync", group: "todo",
      action: { do: "step", step: "part-schedule" },
    });
  });
  it("an install under way (progressing) and what was never read (unknown) stay installed, never to do", () => {
    const doc = structuredClone(DEMO_SYSTEM_OBSERVED);
    Object.assign(doc.releases[0].objects.find(o => o.kind === "agent")!, { health: "progressing", sync: "synced" });
    const v = systemView(doc, DEMO_CATALOG);
    expect(itemOf(v, K("agent", "brief"))).toMatchObject({ health: "progressing", group: "installed" });
    expect(itemOf(view(), K("agent", "brief"))).toMatchObject({ health: "unknown", group: "installed" });
  });
  it("the chart it comes from, the contents of a chart, a local id", () => {
    expect(itemOf(view(), K("connection", "channel"))).toMatchObject({ id: "channel", chart: "morning-brief", chartName: { fr: "Point du matin" }, group: "todo", reason: "SigninMissing" });
    expect(localId(K("proof", "alive/ran"))).toBe("alive/ran");
    expect(itemOf(view(), "chart:morning-brief")!.contents).toHaveLength(9);
  });
  it("the actions: an object's own step, else the one of its reason; the install plan; none for what works or is outside", () => {
    const v = view();
    expect(itemOf(v, "chart:morning-brief")!.action).toMatchObject({ do: "step", step: "signin-need-telegram" });
    expect(itemOf(v, K("connection", "channel"))!.action).toMatchObject({ do: "step", step: "signin-need-telegram" });
    expect(itemOf(v, K("proof", "part/schedule"))!.action).toMatchObject({ do: "step", step: "part-schedule" });
    expect(itemOf(v, "chart:google")!.action).toEqual({ chart: "google", do: "install" });
    expect(itemOf(v, K("connection", "mind"))!.action).toBeUndefined();
    expect(itemOf(v, "outside/agent/helper")).toMatchObject({ group: "outside", chart: "", name: "Helper" });
    expect(itemOf(v, "outside/agent/helper")!.action).toBeUndefined();
  });
  it("under `ask`, a failing proof offers its repair", () => {
    const doc = structuredClone(DEMO_SYSTEM);
    doc.repair = "ask";
    const ran = doc.releases[0].objects.find(o => o.id === K("proof", "alive/ran"))!;
    Object.assign(ran, { health: "degraded", reason: "ProofFails" });
    expect(itemOf(systemView(doc, DEMO_CATALOG), K("proof", "alive/ran"))!.action).toEqual({ chart: "morning-brief", do: "repair", repair: "rerun" });
  });
  it("without a document: only the catalog, all available", () => {
    const v = systemView(undefined, DEMO_CATALOG);
    expect(tabItems(v, "chart").every(i => i.group === "available")).toBe(true);
    expect(tabItems(v, "agent")).toEqual([]);
  });
});

describe("the sources", () => {
  it("the demo answers a valid document and the catalog; loadSystem reads both", async () => {
    const v = await loadSystem(systemDemo());
    expect(v.target).toBe("mac-mini");
    expect(tabCounts(v).chart).toBe(3);
  });
  it("fails as a server that does not answer; refuses a document checkSystem refuses", async () => {
    await expect(loadSystem(systemDemo({ fail: true }))).rejects.toMatchObject({ code: "network" });
    await expect(loadSystem({ system: async () => ({ format: "other" }) as never, charts: async () => [] })).rejects.toMatchObject({ code: "format" });
  });
  it("a bare machine: no release, the catalog's charts available", async () => {
    const v = await loadSystem(systemDemo({ empty: true }));
    expect(tabGroups(v, "chart", { outside: true }).map(g => g.group)).toEqual(["available"]);
  });

  /** A server: the routes it answers, and the requests it saw. */
  const server = (routes: Record<string, { status: number; json: unknown }>) => {
    const seen: { path: string; token?: string }[] = [];
    const transport = async (path: string, init: { headers: Record<string, string> }) => {
      seen.push({ path, token: init.headers["X-World-Token"] });
      return routes[path] ?? { status: 404, json: { error: "not found" } };
    };
    return { seen, transport };
  };
  const charts = { status: 200, json: { charts: DEMO_CATALOG } };

  it("the server's source reads GET /api/system and GET /api/charts with the token", async () => {
    const s = server({ "/api/system": { status: 200, json: DEMO_SYSTEM }, "/api/charts": charts });
    const v = await loadSystem(systemSourceOver(s.transport, { token: "tk" }));
    expect(v.items.length).toBe(view().items.length);
    expect(s.seen).toEqual([{ path: "/api/system", token: "tk" }, { path: "/api/charts", token: "tk" }]);
  });
  it("the demo until the server serves GET /api/system (404), then the server", async () => {
    const modes: string[] = [];
    const routes: Record<string, { status: number; json: unknown }> = { "/api/charts": charts };
    const s = server(routes);
    const src = liveOrDemo(systemSourceOver(s.transport), systemDemo({ observed: true }), m => modes.push(m));
    const before = await loadSystem(src);
    expect(modes).toEqual(["demo"]);
    expect(itemOf(before, K("automation", "morning-brief"))!.sync).toBe("out-of-sync");
    // A server with the route: a new page reads it.
    routes["/api/system"] = { status: 200, json: DEMO_SYSTEM };
    const after = await loadSystem(liveOrDemo(systemSourceOver(s.transport), systemDemo(), m => modes.push(m)));
    expect(modes).toEqual(["demo", "live"]);
    expect(itemOf(after, K("automation", "morning-brief"))!.sync).toBe("unknown");
  });
  it("a machine the route has not read yet (404 NoTarget, NoDocument): what is available, said so; never the demo", async () => {
    for (const reason of ["NoTarget", "NoDocument"]) {
      const modes: string[] = [];
      const s = server({ "/api/system": { status: 404, json: { error: "not yet", reason } }, "/api/charts": charts });
      const v = await loadSystem(liveOrDemo(systemSourceOver(s.transport), systemDemo(), m => modes.push(m)));
      expect(modes).toEqual(["live"]);
      expect(v.unread).toBe(true);
      expect(tabGroups(v, "chart").map(g => g.group)).toEqual(["available"]);
    }
  });
  it("any other failure of the server stays an error: never the demo instead", async () => {
    const s = server({ "/api/system": { status: 500, json: { error: "boom" } }, "/api/charts": charts });
    await expect(loadSystem(liveOrDemo(systemSourceOver(s.transport), systemDemo()))).rejects.toMatchObject({ status: 500 });
  });
  it("the format word is the standard's", () => {
    expect(DEMO_SYSTEM.format).toBe(SYSTEM_FORMAT);
  });
});
