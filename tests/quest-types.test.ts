// Lot Q1: the quest types and their cycles. The first dailies and repeatables (content/quests/daily.json) played with
// an injected clock, the rule "no xp without a step proven by the machine", and what the feature shows (pills that
// read without colour, sections, reset times that are clock times, never countdowns).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  QUEST_TYPES, checkFragment, checkGame, evaluate, mergeFragments, record, turnIn, upgradeGame,
  type Context, type Game, type QuestFragment, type QuestType, type QuestView, type Save,
} from "../core/quests/standard";
import { normalize } from "../core/worldmodel/normalize";
import type { WorldState } from "../core/worldmodel/types";
import { createBus } from "../client/app/bus";
import { initFeatures, registry, type App } from "../client/app/registry";
import * as feature from "../client/features/quest-types/index";
import { SECTIONS, TYPE_META, groupByType, sectionOf, stateLine, timeLine, trackerPlan, typesInOrder } from "../client/features/quest-types/model";
import real from "../content/branches.json";
import daily from "../content/quests/daily.json";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const copy = { en: json("content/copy/en/quest-types.json") as Record<string, string>, fr: json("content/copy/fr/quest-types.json") as Record<string, string> };
const demo = json("content/demo/system-map.demo.json");

const H = 3600_000, TZ = 60; // Paris in winter
const at = (d: number, h: number, m = 0) => Date.UTC(2026, 11, d, h - 1, m); // local Paris time → ms
const frag = daily as unknown as QuestFragment;
const base = upgradeGame(real);
const game: Game = mergeFragments(base, [frag]);
const demoWorld = normalize(demo, { demo: true });
/** The demo map with one entity's state changed. */
const withState = (id: string, state: WorldState["entities"][number]["state"]): WorldState =>
  ({ ...demoWorld, entities: demoWorld.entities.map(e => e.id === id ? { ...e, state } : e) });

function play(start: Save = {}, g: Game = game) {
  let save = start;
  const ctx = (now: number, world: WorldState): Context => ({ game: g, os: "macos", checks: {}, provenQuests: {}, save, now, tzOffsetMin: TZ, world });
  const view = (uid: string, now: number, world: WorldState) => evaluate(ctx(now, world)).views.find(v => v.quest.uid === uid)!;
  return {
    get save() { return save; },
    view,
    /** What the client does at each evaluation (engine.recompute): evaluate, then write the history. */
    step(now: number, world = demoWorld) {
      const c = ctx(now, world);
      const r = record(c, evaluate(c), { campaign: true });
      save = r.save;
      return r.gained;
    },
    tick(key: string) { save = { ...save, ticked: { ...(save.ticked ?? {}), [key]: true } }; },
    turnIn(uid: string, now: number, world = demoWorld) { save = turnIn(ctx(now, world), view(uid, now, world)); },
  };
}
const xpOf = (gained: { uid: string; xp: number }[], uid: string) => gained.filter(g => g.uid === uid).reduce((n, g) => n + g.xp, 0);

describe("content/quests/daily.json", () => {
  it("is a valid fragment of the core branch, and the game stays valid with it", () => {
    expect(checkFragment(frag, base)).toEqual([]);
    expect(checkGame(game)).toEqual([]);
  });
  it("holds dailies and repeatables only, each proven by the machine, without any pressure mechanic", () => {
    const types = new Set(frag.quests.map(q => q.type));
    expect(types).toEqual(new Set(["daily", "repeatable"]));
    for (const q of frag.quests) {
      const machine = q.steps.filter(s => !s.optional && s.check && !["answer"].includes(s.check.type));
      expect(machine.length, q.uid).toBeGreaterThan(0);
      // Checks the core resolves from the map: never declarable by a click.
      for (const s of machine) expect(["entity", "world"], q.uid).toContain(s.check!.type);
    }
    expect(frag.quests.filter(q => q.type === "daily").reduce((n, q) => n + q.reward.xp, 0)).toBeLessThanOrEqual(60);
    // No field that would count days in a row, expire or take something back.
    const keys = JSON.stringify(frag, (k, v) => v).match(/"(\w+)":/g)!.map(k => k.slice(1, -2));
    for (const w of ["streak", "expires", "penalty", "deadline"]) expect(keys, w).not.toContain(w);
  });
  it("is read by the server like any fragment, in English and French", () => {
    for (const q of frag.quests) for (const k of ["title", "summary"] as const) expect(Object.keys(q[k] ?? {}).sort(), `${q.uid}.${k}`).toEqual(["en", "fr"]);
  });
});

describe("a daily played over midnight (injected clock)", () => {
  const uid = "core.daily-hello";
  it("is done once a day; midnight resets it without losing anything", () => {
    const p = play({ v: 2, log: { "core.wake": { n: 1, xp: 150, last: "2026-12-01T10:00:00.000Z" } }, answers: { "core.wake.mind": "calm" } });
    p.step(at(5, 22));
    let v = p.view(uid, at(5, 22), demoWorld);
    expect(v.status).toBe("active"); // the machine step passes, the hello is still to say
    expect(v.resetsAt).toBe(at(6, 0));
    p.tick(v.steps.find(s => s.step.id === "hello")!.key);
    expect(xpOf(p.step(at(5, 23)), uid)).toBe(15);
    expect(p.view(uid, at(5, 23, 59), demoWorld).status).toBe("done");
    expect(xpOf(p.step(at(5, 23, 59)), uid)).toBe(0); // once per day

    // Midnight: a new period. The hello of yesterday is purged, the history and everything else are kept.
    expect(xpOf(p.step(at(6, 0, 1)), uid)).toBe(0);
    v = p.view(uid, at(6, 0, 1), demoWorld);
    expect(v.status).toBe("active");
    expect(v.period).toBe("2026-12-06");
    expect(v.xp).toBe(15);
    expect(Object.keys(p.save.ticked ?? {}).filter(k => k.startsWith(uid))).toEqual([]);
    expect(p.save.log?.["core.wake"]).toEqual({ n: 1, xp: 150, last: "2026-12-01T10:00:00.000Z" });
    expect(p.save.answers).toEqual({ "core.wake.mind": "calm" });

    p.tick(v.steps.find(s => s.step.id === "hello")!.key);
    expect(xpOf(p.step(at(6, 9)), uid)).toBe(15);
    expect(p.save.log?.[uid]).toMatchObject({ n: 2, xp: 30, period: "2026-12-06" });
  });
  it("a skipped day costs nothing: no streak, no penalty", () => {
    const p = play();
    p.tick(p.view(uid, at(5, 9), demoWorld).steps.find(s => s.step.id === "hello")!.key);
    p.step(at(5, 9));
    const v = p.view(uid, at(8, 9), demoWorld); // two days later
    expect(v.status).toBe("active");
    expect(v.xp).toBe(15);
    expect(p.save.log?.[uid]?.xp).toBe(15);
  });
  it("a weekly one resets on Monday at midnight", () => {
    const p = play();
    const healthy = withState("agent:reviewer", "running");
    expect(xpOf(p.step(at(5, 9), healthy), "core.weekly-team")).toBe(20); // Saturday 5 December
    expect(xpOf(p.step(at(6, 9), healthy), "core.weekly-team")).toBe(0);  // Sunday: same week
    const v = p.view("core.weekly-team", at(6, 9), healthy);
    expect(v.resetsAt).toBe(at(7, 0));
    expect(xpOf(p.step(at(7, 0, 1), healthy), "core.weekly-team")).toBe(20); // Monday
  });
});

describe("a repeatable turned in, rested, and turned in again", () => {
  const uid = "core.repeat-checkin";
  it("is ready once its steps are done, turned in with the button, then rests six hours", () => {
    const p = play();
    let v = p.view(uid, at(5, 10), demoWorld);
    expect(v.ready).toBeUndefined();
    p.tick(v.steps.find(s => s.step.id === "tell")!.key);
    v = p.view(uid, at(5, 10), demoWorld);
    expect(v.ready).toBe(true);
    expect(xpOf(p.step(at(5, 10)), uid)).toBe(0); // no xp before "Turn in"
    p.turnIn(uid, at(5, 10));
    expect(p.save.log?.[uid]).toMatchObject({ n: 1, xp: 10 });
    v = p.view(uid, at(5, 12), demoWorld);
    expect(v.status).toBe("cooldown");
    expect(v.resetsAt).toBe(at(5, 16));
    v = p.view(uid, at(5, 16, 1), demoWorld);
    expect(v.status).toBe("active"); // the "tell" of the last round was purged
    p.tick(v.steps.find(s => s.step.id === "tell")!.key);
    p.turnIn(uid, at(5, 16, 2));
    expect(p.save.log?.[uid]).toMatchObject({ n: 2, xp: 20 });
  });
  it("turning in a repeatable that is not ready does nothing", () => {
    const p = play();
    p.turnIn(uid, at(5, 10));
    expect(p.save.log?.[uid]).toBeUndefined();
  });
});

describe("no xp for a quest without a step proven by the machine", () => {
  it("ticking every declarable step of a daily whose machine step fails gives nothing", () => {
    const p = play();
    const down = withState("agent:daemon", "error");
    for (const uid of ["core.daily-hello", "core.daily-automations", "core.repeat-checkin"]) {
      for (const s of p.view(uid, at(5, 10), down).steps) if (s.step.kind === "manual") p.tick(s.key);
    }
    const gained = p.step(at(5, 10), down);
    expect(xpOf(gained, "core.daily-hello")).toBe(0);
    expect(xpOf(gained, "core.daily-automations")).toBe(0); // the demo map has an automation in error
    expect(p.view("core.repeat-checkin", at(5, 10), down).ready).toBeUndefined();
    expect(p.view("core.daily-hello", at(5, 10), down).xp).toBe(0);
  });
  it("a daily or a repeatable without a machine step is refused by the validator", () => {
    for (const q of frag.quests) {
      const bad = { ...frag, quests: [{ ...q, uid: `${q.uid}-bad`, steps: q.steps.filter(s => s.kind === "manual").concat(q.steps.some(s => s.kind === "manual") ? [] : [{ id: "say", kind: "manual", title: { en: "say" } }]) }] };
      expect(checkFragment(bad as QuestFragment, base).some(x => x.includes("proven by the machine")), q.uid).toBe(true);
    }
  });
});

describe("what the feature shows", () => {
  it("every type has its own glyph and its own word in both languages (readable without colour)", () => {
    expect(Object.keys(TYPE_META).sort()).toEqual([...QUEST_TYPES].sort());
    expect(new Set(QUEST_TYPES.map(t => TYPE_META[t].glyph)).size).toBe(7);
    for (const lang of ["en", "fr"] as const) expect(new Set(QUEST_TYPES.map(t => copy[lang][`qt.${t}`])).size, lang).toBe(7);
    expect(Object.keys(copy.fr).sort()).toEqual(Object.keys(copy.en).sort());
    expect(typesInOrder()[0]).toBe("campaign");
  });
  it("sections: Today, Repeatables, Repairs, System, Personal (campaign and instant stay in their acts)", () => {
    expect([...SECTIONS]).toEqual(["daily", "repeatable", "repair", "system", "personal"]);
    expect(copy.fr["qt.section.daily"]).toBe("Du jour");
    expect(copy.fr["qt.section.repair"]).toBe("Réparations");
    const v = (type: QuestType) => ({ type } as QuestView);
    expect(sectionOf(v("daily"))).toBe("daily");
    expect(sectionOf(v("campaign"))).toBeNull();
    expect(sectionOf(v("instant"))).toBeNull();
  });
  it("says when a daily resets and when a repeatable comes back as a clock time, never as a countdown", () => {
    const p = play();
    const d = p.view("core.daily-hello", at(5, 22, 30), demoWorld);
    expect(timeLine(d, at(5, 22, 30), TZ, "fr")).toEqual({ key: "qt.resetsAt", vars: { time: "00:00" } });
    const w = p.view("core.weekly-team", at(5, 9), demoWorld);
    expect(timeLine(w, at(5, 9), TZ, "fr")).toEqual({ key: "qt.resetsWeek", vars: { day: "lundi", time: "00:00" } });
    p.tick(p.view("core.repeat-checkin", at(5, 20), demoWorld).steps.find(s => s.step.id === "tell")!.key);
    p.turnIn("core.repeat-checkin", at(5, 20));
    const r = p.view("core.repeat-checkin", at(5, 21), demoWorld);
    expect(timeLine(r, at(5, 21), TZ, "en")).toEqual({ key: "qt.againOn", vars: { day: "Sunday", time: "02:00" } });
    expect(stateLine(r)).toEqual({ key: "qt.count", vars: { n: 1 } });
    for (const lang of ["en", "fr"] as const) for (const [k, s] of Object.entries(copy[lang])) {
      // A time is always "at 00:00", never "in 3 h" or "3 h left".
      if (s.includes("{time}")) expect(s, `${lang} ${k}`).toMatch(/(at|à) \{time\}/);
      expect(s, `${lang} ${k}`).not.toMatch(/\{\w+\} (left|restant)|hurry|dépêche/i);
    }
  });
  it("marks a campaign quest done once whose proof fell back as to redo", () => {
    const g: Game = { ...game, branches: [{ id: "t", version: "1", title: { en: "T" }, acts: [{ id: 1, title: { en: "A" } }], skills: [],
      quests: [{ id: "c", uid: "t.c", act: 1, giver: "daemon", title: { en: "C" }, reward: { xp: 50 }, steps: [{ id: "on", kind: "check", title: { en: "on" }, check: { type: "entity", id: "module:briefing", state: ["running"] } }] }] }] };
    const p = play({}, g);
    const up = withState("module:briefing", "running");
    expect(xpOf(p.step(at(5, 9), up), "t.c")).toBe(60); // 10 for the step, 50 for the quest
    const v = p.view("t.c", at(5, 10), demoWorld); // briefing is incomplete again
    expect(v.reopened).toBe(true);
    expect(v.xp).toBe(60); // kept
    expect(stateLine(v)).toEqual({ key: "qt.redo" });
  });
  it("groups the tracker by type, each type with its own share: the dailies never push the campaign out", () => {
    expect(groupByType(["daily", "campaign", "repair", "campaign"] as QuestType[], x => x).map(g => [g.type, g.items.length]))
      .toEqual([["campaign", 2], ["daily", 1], ["repair", 1]]);
    const p = play();
    p.tick(p.view("core.repeat-checkin", at(5, 9), demoWorld).steps.find(s => s.step.id === "tell")!.key);
    p.tick(p.view("core.daily-hello", at(5, 9), demoWorld).steps.find(s => s.step.id === "hello")!.key);
    p.step(at(5, 9));
    const views = () => evaluate({ game, os: "macos", checks: {}, provenQuests: {}, save: p.save, now: at(5, 9), tzOffsetMin: TZ, world: demoWorld }).views;
    const plan = (tracked?: string[]) => trackerPlan(views(), tracked).map(g => [g.type, g.items.map(v => v.quest.uid)]);
    // Empty save on the demo map: the first quest of the campaign, the dailies not done today, the repeatable ready first.
    expect(plan()).toEqual([
      ["campaign", ["core.get"]],
      ["daily", ["core.daily-automations", "core.weekly-team"]],
      ["repeatable", ["core.repeat-checkin"]],
    ]);
    // A tracked quest stands for the campaign; the cycles stay.
    expect(plan(["core.weekly-team"])[0]).toEqual(["daily", ["core.weekly-team", "core.daily-automations"]]);
    expect(plan(["core.weekly-team"]).some(([t]) => t === "campaign")).toBe(false);
    // Many quests of every type: the tracker stays at four lines, one per type in the order of the types.
    const many = QUEST_TYPES.flatMap(type => [1, 2, 3, 4].map(i => ({ type, status: "open", quest: { uid: `${type}.${i}`, act: 1 } } as unknown as QuestView)));
    const full = trackerPlan(many);
    expect(full.map(g => g.type)).toEqual(typesInOrder().slice(0, 4));
    expect(full.reduce((n, g) => n + g.items.length, 0)).toBe(4);
  });
  it("registers its five sections and a decorator, and the sections match the views", async () => {
    const app = { S: { lang: "en" }, bus: createBus(), T: (k: string) => k, L: (x: any) => x?.en ?? "", api: { call: async () => ({}) },
      save: {} as any, ui: { el: () => ({}) as any, button: () => ({}) as any, toast() {}, openWindow() {}, openPanel() {}, refresh() {} },
      world: { walkTo() {}, positionOf: () => null, cam: { x: 0, y: 0, w: 0, h: 0, zoom: 1 } } } as unknown as App;
    expect(await initFeatures({ "../features/quest-types/index.ts": feature }, app)).toEqual(["quest-types"]);
    expect(registry.sections.map(s => s.id)).toEqual(["qt-daily", "qt-repeatable", "qt-repair", "qt-system", "qt-personal"]);
    expect(registry.decorators.length).toBe(1);
    const views = evaluate({ game, os: "macos", checks: {}, provenQuests: {}, save: {}, now: at(5, 9), tzOffsetMin: TZ, world: demoWorld }).views;
    const daily = registry.sections[0];
    expect(views.filter(v => daily.match(v)).map(v => v.quest.uid)).toEqual(["core.daily-hello", "core.daily-automations", "core.weekly-team"]);
  });
});
