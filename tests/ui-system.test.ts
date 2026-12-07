// The System view of @altasystem/ui-core (packages/ui-core/src/flows/system.ts, provisional): the items of an
// alta.system/1 document and of the catalog, their groups, words and actions, and the demo source.
import { describe, expect, it } from "vitest";
import {
  CONDITION_STATES, SYSTEM_FORMAT, SYSTEM_TABS, itemOf, loadSystem, objectWord, systemView, tabCounts, tabGroups, tabItems,
} from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM, systemDemo } from "../packages/ui-core/src/testing/fake-client";

const view = () => systemView(DEMO_SYSTEM, DEMO_CATALOG);

describe("systemView(): charts and objects, grouped", () => {
  it("one item per chart (installed and available) and per object; the counts of the tabs", () => {
    const v = view();
    expect(tabCounts(v)).toEqual({ chart: 8, agent: 6, skill: 2, automation: 7, connection: 4, proof: 5 });
    expect(Object.keys(tabCounts(v))).toEqual([...SYSTEM_TABS]);
    expect(new Set(v.items.map(i => i.key)).size).toBe(v.items.length);
  });
  it("the groups: to do (a state that waits for the owner, or a step of its quest), installed, available", () => {
    const g = tabGroups(view(), "chart").map(x => [x.group, x.items.map(i => i.id)]);
    expect(g).toEqual([
      ["todo", ["briefing", "note-keeper"]],
      ["installed", ["alta-os", "core-agents", "local-transcription", "runtime-openclaw"]],
      ["available", ["google", "local-voice"]],
    ]);
    // An empty group is left out.
    expect(tabGroups(view(), "skill").map(x => x.group)).toEqual(["installed"]);
  });
  it("every state is a condition of the standard; an available chart has none", () => {
    for (const i of view().items) {
      if (i.group === "available") { expect(i.condition).toBeUndefined(); expect(i.word).toBe("available"); continue; }
      expect(CONDITION_STATES).toContain(i.condition!.state);
    }
  });
  it("a row's line and the chart it comes from", () => {
    const keeper = itemOf(view(), "agent:note-keeper/keeper")!;
    expect(keeper).toMatchObject({ role: { fr: "Range les notes" }, chart: "note-keeper", chartName: { fr: "Gardien de notes" }, group: "todo" });
    expect(itemOf(view(), "chart:note-keeper")!.contents).toEqual(["agent:note-keeper/keeper", "automation:note-keeper/evening-sort", "proof:note-keeper/keeper-alive"]);
  });
  it("the actions: the first waiting step of the chart, a proof's repair, the install plan of an available chart", () => {
    const v = view();
    expect(itemOf(v, "chart:briefing")!.action).toEqual({ chart: "briefing", do: "step", step: "need-channel", label: { en: "Choose the channel", fr: "Choisir le canal" } });
    expect(itemOf(v, "automation:briefing/morning")!.action).toMatchObject({ do: "step", step: "need-channel" });
    expect(itemOf(v, "proof:note-keeper/keeper-alive")!.action).toEqual({ chart: "note-keeper", do: "repair", repair: "recreate-keeper" });
    expect(itemOf(v, "chart:google")!.action).toEqual({ chart: "google", do: "install" });
    expect(itemOf(v, "agent:core-agents/guardian")!.action).toBeUndefined();
  });
  it("an automation says on or off; what the runtime did not say stays unknown", () => {
    const v = view();
    expect(itemOf(v, "automation:core-agents/night-plan")!.word).toBe("on");
    expect(itemOf(v, "automation:briefing/morning")!.word).toBe("off");
    expect(itemOf(v, "automation:core-agents/disk-cleanup")).toMatchObject({ word: "unknown", group: "installed", condition: { state: "Unknown" } });
    expect(objectWord({ kind: "automation", id: "x", title: "x", state: "Drifted", seen: "off" })).toBe("drifted");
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
    expect(tabGroups(v, "chart").map(g => g.group)).toEqual(["available"]);
  });
});
