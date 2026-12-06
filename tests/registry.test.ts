// The client's extension points and the example feature, in Node (the registry and the bus touch no DOM).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createBus } from "../client/app/bus";
import {
  initFeatures, registerKey, registerPanel, registerPartyBadge, registerQuestDecorator, registerJournalSection, registerEntityAction,
  registerBootStep, registerPoll, registerShot, registerUniverse, registerWindowTab, registerQuestSource, registry, sourceBranches, type App,
} from "../client/app/registry";
import * as example from "../client/features/_example/index";
import { checkGame, evaluate, record, upgradeGame, type Game } from "../core/quests/standard";
import { normalize } from "../core/worldmodel/normalize";
import real from "../content/branches.json";

const demo = JSON.parse(readFileSync(join(__dirname, "../content/demo/system-map.demo.json"), "utf8"));
const app = { S: {}, bus: createBus(), T: (k: string) => k, L: (x: any) => x?.en ?? "", api: { call: async () => ({}) },
  save: {} as any, ui: { el: () => ({}) as any, button: () => ({}) as any, toast() {}, openWindow: vi.fn(), openPanel() {}, refresh() {} },
  world: { walkTo() {}, positionOf: () => null, cam: { x: 0, y: 0, w: 0, h: 0, zoom: 1 } } } as unknown as App;

describe("the example feature", async () => {
  const ids = await initFeatures({ "../features/_example/index.ts": example }, app);
  it("loads and registers a tab, a step kind, a layer and a source", () => {
    expect(ids).toEqual(["_example"]);
    expect(registry.tabs.map(t => t.id)).toContain("example");
    expect(registry.stepKinds.has("example")).toBe(true);
    expect(registry.layers.map(l => l.id)).toContain("example");
    expect([...registry.sources.keys()]).toContain("example");
  });
  it("its source adds a valid generated branch while something is in error, played by the core", () => {
    const world = normalize(demo, { demo: true });
    expect(world.entities.some(e => e.state === "error")).toBe(true);
    const branches = sourceBranches({ world, save: {}, now: 0, server: {} });
    expect(branches.map(b => b.id)).toEqual(["_example"]);
    const game: Game = { ...upgradeGame(real), branches: [...upgradeGame(real).branches, ...branches] };
    expect(checkGame(game)).toEqual([]);
    const ctx = { game, os: "macos" as const, checks: {}, provenQuests: {}, save: {}, world, now: Date.UTC(2026, 11, 5) };
    const v = evaluate(ctx).views.find(x => x.quest.uid === "_example.calm")!;
    expect(v).toMatchObject({ type: "system", status: "active" });
    // The map heals: the quest is done and gives its xp once.
    const healed = { ...world, entities: world.entities.map(e => e.state === "error" ? { ...e, state: "ok" as const } : e) };
    const s1 = record(ctx, evaluate(ctx)).save;
    const c2 = { ...ctx, save: s1, world: healed, now: ctx.now + 3600_000 };
    const r = record(c2, evaluate(c2));
    expect(r.gained).toEqual([{ uid: "_example.calm", xp: 20 }]);
    expect(sourceBranches({ world: healed, save: {}, now: 0, server: {} })).toEqual([]);
  });
  it("its layer draws and can be picked", () => {
    const calls: string[] = [];
    const ctx = new Proxy({}, { get: (_t, k) => typeof k === "string" && ["beginPath", "arc", "stroke"].includes(k) ? () => calls.push(k) : undefined, set: () => true });
    registry.layers.find(l => l.id === "example")!.draw({ ctx: ctx as any, t: 1, palette: { accent: "#fff" } as any }, app.world.cam, {} as any);
    expect(calls).toEqual(["beginPath", "arc", "stroke"]);
    const hit = registry.layers.find(l => l.id === "example")!.pick!(220, 0);
    expect(hit?.tip).toBe("Example layer");
    hit!.click();
    expect(app.ui.openWindow).toHaveBeenCalledWith("example");
    expect(registry.layers.find(l => l.id === "example")!.pick!(0, 0)).toBeNull();
  });
});

describe("registry rules", () => {
  it("refuses twice the same id, the core's tabs, panels and keys", () => {
    expect(() => registerWindowTab({ id: "example", order: 1, icon: "", label: () => "", render() {} })).toThrow(/twice/);
    expect(() => registerWindowTab({ id: "quests", order: 1, icon: "", label: () => "", render() {} })).toThrow(/core/);
    expect(() => registerWindowTab({ id: "t2", order: 1, key: "l", icon: "", label: () => "", render() {} })).toThrow(/taken/);
    expect(() => registerKey("x", () => {})).toThrow(/taken/); // the example tab holds x
    expect(() => registerKey("e", () => {})).toThrow(/taken/);
    expect(() => registerPanel("giver", () => {})).toThrow(/core/);
  });
  it("keeps every other extension point, in order", async () => {
    registerPanel("demo-panel", () => {});
    registerEntityAction(e => e.state === "error" ? { label: "Repair", primary: true, run() {} } : null);
    registerQuestDecorator(() => {});
    registerJournalSection({ id: "b", order: 2, title: () => "B", match: () => false });
    registerJournalSection({ id: "a", order: 1, title: () => "A", match: () => false });
    registerPartyBadge(() => null);
    const order: number[] = [];
    registerBootStep(2, async () => { order.push(2); });
    registerBootStep(1, async () => { order.push(1); });
    registerPoll(10, async () => false);
    registerShot("card", async () => {});
    registerKey("j", () => {});
    expect(registry.sections.map(s => s.id)).toEqual(["a", "b"]);
    for (const b of registry.boot) await b.fn();
    expect(order).toEqual([1, 2]);
    expect(registry.polls.at(-1)!.everyMs).toBe(1000);
    expect(registry.panels.has("demo-panel") && registry.shots.has("card") && registry.keys.has("j")).toBe(true);
    expect(registry.entityActions[0]({ state: "error" } as any)?.label).toBe("Repair");
    const u = { manifest: { id: "pack-x" } } as any;
    registerUniverse(u);
    expect(() => registerUniverse(u)).toThrow(/twice/);
  });
  it("a source whose branch id is not reserved, or that throws, is left out", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    registerQuestSource("bad-id", () => ({ id: "plain", quests: [] }));
    registerQuestSource("throws", () => { throw new Error("x"); });
    const out = sourceBranches({ world: normalize(demo, { demo: true }), save: {}, now: 0, server: {} });
    expect(out.map(b => b.id)).toEqual(["_example"]);
    warn.mockRestore();
  });
  it("a feature that fails at init is reported and left out", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const ids = await initFeatures({ a: { feature: { id: "boom", init() { throw new Error("no"); } } }, b: { nothing: 1 } }, app);
    expect(ids).not.toContain("boom");
    warn.mockRestore();
  });
});

describe("bus", () => {
  it("delivers typed events; a failing listener breaks nothing", () => {
    const bus = createBus();
    const seen: number[] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    bus.on("level:up", () => { throw new Error("x"); });
    const off = bus.on("level:up", p => seen.push(p.level));
    bus.emit("level:up", { level: 3 });
    off();
    bus.emit("level:up", { level: 4 });
    expect(seen).toEqual([3]);
    warn.mockRestore();
  });
});
