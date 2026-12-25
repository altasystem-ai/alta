// The System view of @altasystem/ui-core (packages/ui-core/src/flows/system.ts): the items of an alta.system/1
// document (the core's shapes, core/system/document.ts) and of the catalog, their two states, groups and actions, what
// runs outside any chart; words for every value; the demo source (the demo machine's document as it is), the server's
// source and the switch from the demo to the server as soon as GET /api/system answers.
import { describe, expect, it } from "vitest";
import {
  CONDITION_STATES, HEALTH_MARK, HEALTH_STATUSES, SYNC_MARK, SYNC_REASONS, SYNC_STATUSES, SYSTEM_STALE_MINUTES, SYSTEM_TABS, checkSystem,
  alertText, hasKey, isStale, itemOf, statusWord, systemReasonWords, liveOrDemo, loadSystem, localId, systemSourceOver, systemView, tabCounts, tabGroups, tabItems, todoObject,
} from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM, systemDemo } from "../packages/ui-core/src/testing/fake-client";
import { HEALTH_STATUSES as CORE_HEALTH, REPAIR_RESULTS, SYSTEM_FORMAT, SYSTEM_REASONS, TODO_NEEDS } from "../core/system/document";
import { REPAIR_KIND_IDS } from "../core/charts/repairs";
import { en } from "../packages/ui-core/src/strings/en";
import { fr } from "../packages/ui-core/src/strings/fr";
import rhythms from "../modules/rhythms/chart.json";
import demoDoc from "../content/demo/system.demo.json";
import copyEn from "../content/copy/en/system.json";
import copyFr from "../content/copy/fr/system.json";
import conditionsFr from "../content/copy/fr/conditions.json";

const view = () => systemView(DEMO_SYSTEM, DEMO_CATALOG);
/** An object's id: its release's space (or `machine`) comes after the machine's name. */
const K = (chart: string, kind: string, id: string) => `maya-mac/${demoDoc.releases.find(r => r.chart === chart)?.space ?? "machine"}/${chart}/${kind}/${id}`;

describe("the demo: the demo machine's document, as it is", () => {
  it("is content/demo/system.demo.json unchanged, valid by checkSystem", () => {
    expect(DEMO_SYSTEM).toEqual(demoDoc);
    expect(checkSystem(DEMO_SYSTEM)).toEqual([]);
  });
  it("the shapes are the core's, re-exported", () => {
    expect(HEALTH_STATUSES).toBe(CORE_HEALTH);
  });
  it("its catalog is the charts' own: every installed chart in it, at its version, and the ones only available", () => {
    for (const r of DEMO_SYSTEM.releases.filter(x => x.chart !== "rhythms")) expect(DEMO_CATALOG.find(c => c.id === r.chart)).toMatchObject({ version: r.version, installed: r.version });
    // Rhythms waits for its update, its automatic updates off.
    expect(DEMO_CATALOG.find(c => c.id === "rhythms")).toMatchObject({ version: rhythms.version, installed: "0.1.1", update: "pinned" });
    expect(DEMO_CATALOG.filter(c => !c.installed).map(c => c.id)).toEqual(["local-voice", "people-digest", "ipad", "remarkable", "local-transcription", "external-drive-ingest"]);
    expect(DEMO_CATALOG.find(c => c.id === "alta-os")!.agents!.at(-1)).toEqual({ id: "main", name: { en: "Main agent", fr: "Agent principal" } });
  });
});

describe("every value has words", () => {
  const both = (key: string) => { expect(en, key).toHaveProperty([key]); expect(fr, key).toHaveProperty([key]); };
  it("each repair result, each repair kind, each need, each reason", () => {
    for (const r of REPAIR_RESULTS) both(`system.result.${r}`);
    for (const k of REPAIR_KIND_IDS) both(`system.repairKind.${k}`);
    for (const n of TODO_NEEDS) both(`system.needs.${n}`);
    // Every reason, a condition's or one the document adds: the standard's words.
    for (const lang of ["en", "fr"]) {
      for (const r of SYSTEM_REASONS) expect(systemReasonWords(r, lang), r).not.toMatch(/^system\.|^$/);
      for (const st of SYNC_STATUSES) expect(statusWord("sync", st, lang)).not.toMatch(/^system\.|^$/);
      for (const h of HEALTH_STATUSES) expect(statusWord("health", h, lang)).not.toMatch(/^system\.|^$/);
    }
    // The standard's words, the ones the game and the command line show (content/copy/<lang>/system.json).
    expect([statusWord("sync", "out-of-sync", "fr"), statusWord("sync", "unknown", "en")]).toEqual([copyFr["system.sync.out-of-sync"], copyEn["system.sync.unknown"]]);
  });
  it("a reason the standard adds after this library: its words once it has them, never a key or the id", () => {
    expect(systemReasonWords("Unreadable", "fr")).toBe(conditionsFr["condition.reason.Unreadable"]);
    expect(systemReasonWords("SomethingNew" as never, "en")).toBe("");
    expect(systemReasonWords("NeedUnmet", "fr")).toBe(conditionsFr["condition.reason.NeedUnmet"]);
  });
  it("the alert channel in the standard's words, each status, the provider's name", () => {
    expect(view().alert).toEqual({ status: "none" });
    expect(alertText({ status: "none" }, "en")).toBe(copyEn["system.alert.none"]);
    expect(alertText({ status: "unusable" }, "fr")).toBe(copyFr["system.alert.unusable"]);
    expect(alertText({ status: "ready", provider: "telegram" }, "en")).toMatch(/^Alerts go to Telegram/);
    expect(systemView(undefined, DEMO_CATALOG).alert).toBeUndefined();
  });
  it("the marks are the standard's condition marks", () => {
    for (const m of [...Object.values(HEALTH_MARK), ...Object.values(SYNC_MARK)]) expect(CONDITION_STATES).toContain(m);
  });
});

describe("systemView(): charts and objects, grouped", () => {
  it("one item per chart (installed and available) and per object; the counts, with or without what runs outside", () => {
    const v = view();
    expect(tabCounts(v)).toEqual({ chart: 14, agent: 7, skill: 9, automation: 10, connection: 5, proof: 25 });
    expect(tabCounts(v, { outside: true }).agent).toBe(8);
    expect(Object.keys(tabCounts(v))).toEqual([...SYSTEM_TABS]);
    expect(new Set(v.items.map(i => i.key)).size).toBe(v.items.length);
  });
  it("\"to do\" is \"has a todo\": the chart of the todo, and the object its step names exactly", () => {
    expect(tabGroups(view(), "chart").map(x => [x.group, x.items.map(i => i.id)])).toEqual([
      ["todo", ["briefing"]], ["installed", ["alta-os", "core-agents", "google", "rhythms", "team-lead", "marketing-machine", "alta-architecture"]], ["available", ["local-voice", "people-digest", "ipad", "remarkable", "local-transcription", "external-drive-ingest"]],
    ]);
    expect(tabGroups(view(), "proof").find(g => g.group === "todo")!.items.map(i => i.key)).toEqual([K("briefing", "proof", "ready/1")]);
    expect(tabGroups(view(), "agent", { outside: true }).map(x => x.group)).toEqual(["installed", "outside"]);
  });
  it("a todo goes to an object only when its step names it exactly (part-, ready-, need-, the chart's own signin-), else stays with its chart", () => {
    expect(todoObject("part-install")).toEqual({ kind: "proof", local: "part/install" });
    expect(todoObject("ready-2")).toEqual({ kind: "proof", local: "ready/2" });
    expect(todoObject("need-channel")).toEqual({ kind: "connection", local: "channel" });
    expect(todoObject("signin-google")).toEqual({ kind: "connection", local: "signin-google" });
    for (const s of ["value-name", "signin-need-telegram"]) expect(todoObject(s)).toBeUndefined();
    const doc = structuredClone(DEMO_SYSTEM);
    // A degraded object with no todo of its own: shown as it is, not "to do", no action; its reason's todo is the chart's.
    Object.assign(doc.releases[0].objects.find(o => o.id.endsWith("connection/channel"))!, { health: "degraded", reason: "SigninMissing" });
    doc.releases[0].health = "degraded";
    doc.todo.push({ chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Sign in again", fr: "Se reconnecter" }, why: "SigninMissing", needs: "person" },
      { chart: "alta-os", space: "machine", step: "need-mind", title: { en: "Choose a mind", fr: "Choisir un esprit" }, why: "NeedUnmet", needs: "person" });
    expect(checkSystem(doc)).toEqual([]);
    const v = systemView(doc, DEMO_CATALOG);
    expect(itemOf(v, K("alta-os", "connection", "channel"))).toMatchObject({ health: "degraded", group: "installed" });
    expect(itemOf(v, K("alta-os", "connection", "channel"))!.action).toBeUndefined();
    expect(itemOf(v, K("alta-os", "connection", "mind"))).toMatchObject({ group: "todo", action: { do: "step", step: "need-mind" }, todo: [{ step: "need-mind" }] });
    expect(itemOf(v, "chart:alta-os")).toMatchObject({ group: "todo", action: { do: "step", step: "signin-need-telegram" } });
    expect(itemOf(v, "chart:alta-os")!.todo!.map(t => t.step)).toEqual(["signin-need-telegram", "need-mind"]);
  });
  it("a todo's own step is its object's action; a chart's action is its first todo; the plan for what is available", () => {
    const v = view();
    expect(itemOf(v, K("briefing", "proof", "ready/1"))).toMatchObject({ action: { chart: "briefing", do: "step", step: "ready-1" }, todo: [{ why: "ProofFails", needs: "person" }] });
    expect(itemOf(v, "chart:briefing")!.action).toMatchObject({ do: "step", step: "ready-1" });
    expect(itemOf(v, "chart:local-voice")!.action).toEqual({ chart: "local-voice", do: "install" });
    expect(itemOf(v, "outside/agent/scratch")).toMatchObject({ group: "outside", chart: "", name: "Scratch" });
    expect(itemOf(v, "outside/agent/scratch")!.action).toBeUndefined();
  });
  it("no repair is ever picked here: under `ask` a failing proof has no repair action, only its todo's step", () => {
    const doc = structuredClone(DEMO_SYSTEM);
    doc.repair = "ask";
    Object.assign(doc.releases[0].objects.find(o => o.id.endsWith("alive/ollama-up"))!, { health: "degraded", reason: "ProofFails" });
    const v = systemView(doc, DEMO_CATALOG);
    expect(itemOf(v, K("alta-os", "proof", "alive/ollama-up"))!.action).toBeUndefined();
    expect(v.items.some(i => (i.action?.do as string) === "repair")).toBe(false);
  });
  it("two states per object, as the document says; available and outside have none; an alive proof has no sync", () => {
    for (const i of view().items) {
      if (i.group === "available" || i.group === "outside") { expect(i.health).toBeUndefined(); expect(i.sync).toBeUndefined(); continue; }
      expect(HEALTH_STATUSES).toContain(i.health);
      if (i.sync) expect(SYNC_STATUSES).toContain(i.sync);
    }
    expect(itemOf(view(), K("alta-os", "proof", "alive/ollama-up"))!.sync).toBeUndefined();
  });
  it("an agent's grey line: its object's summary, else its chart's from the catalog, else nothing (the main agent)", () => {
    expect(itemOf(view(), K("alta-os", "agent", "main"))).toMatchObject({ role: "", name: { fr: "Agent principal" } });
    const doc = structuredClone(DEMO_SYSTEM);
    const g = doc.releases.find(r => r.chart === "core-agents")!.objects.find(o => o.id.endsWith("agent/guardian"))!;
    const said = { en: "Keeps watch", fr: "Veille" };
    const cat = DEMO_CATALOG.map(c => c.id !== "core-agents" ? c : { ...c, agents: c.agents!.map(a => a.id === "guardian" ? { ...a, summary: said } : a) });
    expect(itemOf(systemView(doc, cat), K("core-agents", "agent", "guardian"))!.role).toEqual(said);
    g.summary = { en: "Its own", fr: "La sienne" };
    expect(itemOf(systemView(doc, cat), K("core-agents", "agent", "guardian"))!.role).toEqual(g.summary);
    expect(itemOf(systemView(doc, DEMO_CATALOG.map(({ agents, ...c }) => c)), K("core-agents", "agent", "operator"))!.role).toBe("");
  });
  it("the chart it comes from, the contents of a chart, a local id", () => {
    expect(itemOf(view(), K("briefing", "proof", "part/install"))).toMatchObject({ id: "part/install", chart: "briefing", chartName: { fr: "Briefs" } });
    expect(localId(K("alta-os", "proof", "alive/ollama-up"))).toBe("alive/ollama-up");
    expect(itemOf(view(), "chart:alta-os")!.contents).toHaveLength(9);
  });
  it("without a document: only the catalog, all available", () => {
    const v = systemView(undefined, DEMO_CATALOG);
    expect(tabItems(v, "chart").every(i => i.group === "available")).toBe(true);
    expect(tabItems(v, "agent")).toEqual([]);
  });
  it("a document is out of date past three rounds of the guard", () => {
    const now = Date.parse("2026-12-04T09:00:00Z");
    expect(SYSTEM_STALE_MINUTES).toBe(15);
    expect(isStale("2026-12-04T08:50:00Z", now)).toBe(false);
    expect(isStale("2026-12-04T08:44:00Z", now)).toBe(true);
    expect(isStale("not a date", now)).toBe(true);
  });
});

describe("the sources", () => {
  it("the demo answers a valid document and the catalog; loadSystem reads both", async () => {
    const v = await loadSystem(systemDemo());
    expect(v).toMatchObject({ target: "maya-mac", at: DEMO_SYSTEM.at, demo: true });
    expect(tabCounts(v).chart).toBe(14);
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
      seen.push({ path, token: init.headers["X-Alta-Token"] });
      return routes[path] ?? { status: 404, json: { error: "not found" } };
    };
    return { seen, transport };
  };
  const charts = { status: 200, json: { charts: DEMO_CATALOG } };

  it("the server's source reads GET /api/system and GET /api/charts with the token", async () => {
    const s = server({ "/api/system": { status: 200, json: DEMO_SYSTEM }, "/api/charts": charts });
    const v = await loadSystem(systemSourceOver(s.transport, { token: "tk" }));
    expect(v.items.length).toBe(view().items.length);
    expect(v.demo).toBeUndefined();
    expect(s.seen).toEqual([{ path: "/api/system", token: "tk" }, { path: "/api/charts", token: "tk" }]);
  });
  it("the demo until the server serves GET /api/system (404), then the server", async () => {
    const modes: string[] = [];
    const routes: Record<string, { status: number; json: unknown }> = { "/api/charts": charts };
    const s = server(routes);
    const src = liveOrDemo(systemSourceOver(s.transport), systemDemo(), m => modes.push(m));
    const before = await loadSystem(src);
    expect(modes).toEqual(["demo"]);
    expect(before.demo).toBe(true);
    // A server with the route: a new page reads it.
    routes["/api/system"] = { status: 200, json: DEMO_SYSTEM };
    const after = await loadSystem(liveOrDemo(systemSourceOver(s.transport), systemDemo(), m => modes.push(m)));
    expect(modes).toEqual(["demo", "live"]);
    expect(after.demo).toBeUndefined();
  });
  it("a machine the route has not read yet (404 NoTarget, NoDocument; 500 Invalid, an older Alta's file written again): what is available, said so; never the demo", async () => {
    for (const [status, reason] of [[404, "NoTarget"], [404, "NoDocument"], [500, "Invalid"]] as const) {
      const modes: string[] = [];
      const s = server({ "/api/system": { status, json: { error: "not yet", reason } }, "/api/charts": charts });
      const v = await loadSystem(liveOrDemo(systemSourceOver(s.transport), systemDemo(), m => modes.push(m)));
      expect(modes).toEqual(["live"]);
      expect(v.unread).toBe(true);
      expect(v.demo).toBeUndefined();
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
