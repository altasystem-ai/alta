// The System view of @altasystem/ui-core (packages/ui-core/src/flows/system.ts, provisional): the items of an
// alta.system/1 document (RFC 0004 §4) and of the catalog, their two states, groups and actions, what runs outside any
// chart, and the demo source.
import { describe, expect, it } from "vitest";
import {
  CONDITION_STATES, HEALTH_MARK, HEALTH_STATES, SYNC_MARK, SYNC_REASONS, SYNC_STATES, SYSTEM_FORMAT, SYSTEM_TABS, hasKey, itemOf,
  loadSystem, localId, systemView, tabCounts, tabGroups, tabItems,
} from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM, systemDemo } from "../packages/ui-core/src/testing/fake-client";

const view = () => systemView(DEMO_SYSTEM, DEMO_CATALOG);
const K = (chart: string, kind: string, id: string) => `mac-mini/${chart}/${kind}/${id}`;

describe("systemView(): charts and objects, grouped", () => {
  it("one item per chart (installed and available) and per object; the counts of the tabs, with or without what runs outside", () => {
    const v = view();
    expect(tabCounts(v)).toEqual({ chart: 8, agent: 6, skill: 2, automation: 7, connection: 4, proof: 5 });
    expect(tabCounts(v, { outside: true }).agent).toBe(7);
    expect(Object.keys(tabCounts(v))).toEqual([...SYSTEM_TABS]);
    expect(new Set(v.items.map(i => i.key)).size).toBe(v.items.length);
  });
  it("the groups: to do (it waits for the owner, or a step is left), installed, available; outside only on request", () => {
    const g = tabGroups(view(), "chart").map(x => [x.group, x.items.map(i => i.id)]);
    expect(g).toEqual([
      ["todo", ["briefing", "note-keeper"]],
      ["installed", ["alta-os", "core-agents", "local-transcription", "runtime-openclaw"]],
      ["available", ["google", "local-voice"]],
    ]);
    expect(tabGroups(view(), "skill").map(x => x.group)).toEqual(["installed"]);
    expect(tabGroups(view(), "agent").map(x => x.group)).toEqual(["todo", "installed"]);
    expect(tabGroups(view(), "agent", { outside: true }).map(x => x.group)).toEqual(["todo", "installed", "outside"]);
  });
  it("two states per object, as the document says; unknown stays unknown; available and outside have none", () => {
    for (const i of view().items) {
      if (i.group === "available" || i.group === "outside") { expect(i.health).toBeUndefined(); expect(i.sync).toBeUndefined(); continue; }
      expect(HEALTH_STATES).toContain(i.health);
      if (i.sync) expect(SYNC_STATES).toContain(i.sync);
    }
    expect(itemOf(view(), K("core-agents", "automation", "disk-cleanup"))).toMatchObject({ sync: "unknown", health: "unknown", reason: "NotObserved", group: "installed" });
    // An alive proof has no sync axis.
    expect(itemOf(view(), K("alta-os", "proof", "alive/embeddings"))!.sync).toBeUndefined();
  });
  it("the marks are the standard's condition marks; the new reasons have words", () => {
    for (const m of [...Object.values(HEALTH_MARK), ...Object.values(SYNC_MARK)]) expect(CONDITION_STATES).toContain(m);
    for (const r of SYNC_REASONS) expect(hasKey(`reason.${r}`)).toBe(true);
  });
  it("a row's line, the chart it comes from, the contents of a chart", () => {
    const keeper = itemOf(view(), K("note-keeper", "agent", "keeper"))!;
    expect(keeper).toMatchObject({ id: "keeper", role: { fr: "Range les notes" }, chart: "note-keeper", chartName: { fr: "Gardien de notes" }, group: "todo", reason: "ObjectMissing" });
    expect(localId(K("note-keeper", "proof", "alive/keeper"))).toBe("alive/keeper");
    expect(itemOf(view(), "chart:note-keeper")!.contents).toEqual([K("note-keeper", "agent", "keeper"), K("note-keeper", "automation", "evening-sort"), K("note-keeper", "proof", "alive/keeper")]);
  });
  it("the actions: the chart's first todo step; the install plan of an available chart; none for what works", () => {
    const v = view();
    expect(itemOf(v, "chart:briefing")!.action).toEqual({ chart: "briefing", do: "step", step: "need-channel", label: { en: "Choose the channel", fr: "Choisir le canal" } });
    expect(itemOf(v, K("note-keeper", "agent", "keeper"))!.action).toMatchObject({ do: "step", step: "part-agents" });
    expect(itemOf(v, "chart:google")!.action).toEqual({ chart: "google", do: "install" });
    expect(itemOf(v, K("core-agents", "agent", "guardian"))!.action).toBeUndefined();
    expect(itemOf(v, "outside/agent/scratch")).toMatchObject({ group: "outside", chart: "", name: "scratch" });
    expect(itemOf(v, "outside/agent/scratch")!.action).toBeUndefined();
  });
  it("under `ask`, a failing proof offers its repair; under `auto` (the default), its last repair is shown", () => {
    const ask = systemView({ ...DEMO_SYSTEM, repair: "ask" }, DEMO_CATALOG);
    expect(itemOf(ask, K("note-keeper", "proof", "alive/keeper"))!.action).toEqual({ chart: "note-keeper", do: "repair", repair: "recreate-keeper" });
    const v = view();
    expect(v.repair).toBe("auto");
    expect(itemOf(v, K("alta-os", "proof", "alive/need-ollama"))!.object!.lastRepair).toMatchObject({ result: "fixed", repair: "restart-ollama" });
  });
  it("without a document: only the catalog, all available", () => {
    const v = systemView(undefined, DEMO_CATALOG);
    expect(tabItems(v, "chart").every(i => i.group === "available")).toBe(true);
    expect(tabItems(v, "agent")).toEqual([]);
  });
});

describe("the demo source", () => {
  it("answers an alta.system/1 document and the catalog; loadSystem reads both", async () => {
    const s = systemDemo();
    expect((await s.system()).format).toBe(SYSTEM_FORMAT);
    const v = await loadSystem(s);
    expect(v.target).toBe("mac-mini");
    expect(tabCounts(v).chart).toBe(8);
  });
  it("fails as a server that does not answer; refuses another format", async () => {
    await expect(loadSystem(systemDemo({ fail: true }))).rejects.toMatchObject({ code: "network" });
    await expect(loadSystem({ system: async () => ({ format: "other" }) as never, charts: async () => [] })).rejects.toMatchObject({ code: "format" });
  });
  it("a bare machine: no release, the catalog's charts available", async () => {
    const v = await loadSystem(systemDemo({ empty: true }));
    expect(tabGroups(v, "chart", { outside: true }).map(g => g.group)).toEqual(["available"]);
  });
});
