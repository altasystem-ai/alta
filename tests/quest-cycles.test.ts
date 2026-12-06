// alta.game/0.2: quest types and their life cycles, played with an injected clock (Context.now, tzOffsetMin).
import { describe, expect, it } from "vitest";
import {
  checkFragment, checkGame, checkKey, evaluate, mergeFragments, periodOf, record, stepKey, turnIn, upgradeGame, upgradeSave,
  type Context, type Game, type QuestDef, type QuestFragment, type Save,
} from "../core/quests/standard";
import type { Entity, EntityState, WorldState } from "../core/worldmodel/types";
import real from "../content/branches.json";

const H = 3600_000, TZ = 60; // Paris in winter
const at = (d: number, h: number, m = 0) => Date.UTC(2026, 11, d, h - 1, m); // local Paris time → ms

const world = (states: Record<string, EntityState>): WorldState => ({
  schema: "alta.map/1", generatedAt: null, owner: null, demo: true,
  entities: Object.entries(states).map(([id, state]): Entity => ({ id, kind: id.startsWith("automation") ? "automation" : "module", name: id.split(":")[1], state, prov: "measured", src: null })),
  balance: { value: null, pairs: [] }, counts: { measured: 0, declared: 0, mock: 0, total: 0 },
});

const file = { type: "file", path: "~/x" };
const quests: QuestDef[] = [
  { id: "daily", uid: "t.daily", act: 1, giver: "operator", type: "daily", reset: { every: "day", at: "04:00" }, title: { en: "Daily" }, reward: { xp: 20 },
    steps: [{ id: "look", kind: "manual", optional: true, title: { en: "look" } },
      { id: "runs", kind: "check", title: { en: "runs" }, check: { type: "world", kind: "automation", state: ["ok"], min: 1 } }] },
  { id: "rep", uid: "t.rep", act: 1, giver: "architect", type: "repeatable", repeat: { cooldownS: 3600, max: 3 }, title: { en: "Rep" }, reward: { xp: 15 },
    steps: [{ id: "note", kind: "manual", optional: true, title: { en: "note" } }, { id: "file", kind: "check", title: { en: "file" }, check: file }] },
  { id: "fix", uid: "t.fix", act: 1, giver: "operator", type: "repair", origin: { kind: "entity", ref: "automation:a" }, target: "automation:a", title: { en: "Fix" }, reward: { xp: 40 },
    steps: [{ id: "look", kind: "manual", optional: true, title: { en: "look" } },
      { id: "healthy", kind: "check", title: { en: "healthy" }, check: { type: "entity", id: "automation:a", state: ["running", "ok"] } }] },
  { id: "now", uid: "t.now", act: 1, giver: "daemon", type: "instant", title: { en: "Now" }, reward: { xp: 15 },
    steps: [{ id: "on", kind: "check", title: { en: "on" }, check: { type: "entity", id: "module:m", state: ["running"] } }] },
  { id: "camp", uid: "t.camp", act: 1, giver: "daemon", title: { en: "Camp" }, reward: { xp: 100 },
    steps: [{ id: "m", kind: "manual", title: { en: "m" } }] },
];
const game: Game = { schema: "alta.game/0.2", langs: ["en"], branches: [{ id: "t", version: "1", title: { en: "T" }, acts: [{ id: 1, title: { en: "A" } }], skills: [], quests }] };

function play(start: Save = {}) {
  let save = start;
  const ctx = (now: number, states: Record<string, EntityState>, checks: Context["checks"] = {}): Context =>
    ({ game, os: "macos", checks, provenQuests: {}, save, now, tzOffsetMin: TZ, world: world(states) });
  return {
    get save() { return save; },
    eval(now: number, states: Record<string, EntityState>, checks?: Context["checks"]) { return evaluate(ctx(now, states, checks)); },
    /** Evaluates, writes the history, returns the view after and what was gained. */
    step(uid: string, now: number, states: Record<string, EntityState>, checks?: Context["checks"]) {
      const c = ctx(now, states, checks);
      const r = record(c, evaluate(c));
      save = r.save;
      const v = evaluate(ctx(now, states, checks)).views.find(x => x.quest.uid === uid)!;
      return { v, gained: r.gained.filter(g => g.uid === uid).reduce((n, g) => n + g.xp, 0) };
    },
    turnIn(uid: string, now: number, states: Record<string, EntityState>, checks?: Context["checks"]) {
      const c = ctx(now, states, checks);
      save = turnIn(c, evaluate(c).views.find(x => x.quest.uid === uid)!);
      return evaluate(ctx(now, states, checks)).views.find(x => x.quest.uid === uid)!;
    },
    tick(key: string) { save = { ...save, ticked: { ...(save.ticked ?? {}), [key]: true } }; },
  };
}

describe("periods", () => {
  it("a day starts at its reset hour, local time", () => {
    expect(periodOf({ every: "day" }, at(5, 3, 59), TZ).key).toBe("2026-12-04");
    expect(periodOf({ every: "day" }, at(5, 4, 0), TZ)).toEqual({ key: "2026-12-05", endsAt: at(6, 4) });
    expect(periodOf({ every: "day", at: "00:00" }, at(5, 0, 30), TZ).key).toBe("2026-12-05");
  });
  it("a week starts on its weekday", () => {
    // 5 December 2026 is a Saturday; the Monday week started on 30 November.
    expect(periodOf({ every: "week" }, at(5, 12), TZ)).toEqual({ key: "w2026-11-30", endsAt: at(7, 4) });
    expect(periodOf({ every: "week", weekday: 6 }, at(5, 12), TZ).key).toBe("w2026-12-05");
  });
  it("step keys carry the period for daily and repeatable quests", () => {
    expect(stepKey(quests[0], quests[0].steps[1], "2026-12-05")).toBe("t.daily@2026-12-05/runs");
    expect(stepKey(quests[4], quests[4].steps[0])).toBe("t.camp/m");
  });
});

describe("a daily quest, through days", () => {
  it("is done once a day, resets at 04:00 with nothing lost, and its old ticks are purged", () => {
    const g = play();
    let r = g.step("t.daily", at(5, 11), { "automation:a": "error" });
    expect(r.v.status).toBe("active");
    expect(r.v.period).toBe("2026-12-05");
    expect(r.v.resetsAt).toBe(at(6, 4));
    g.tick("t.daily@2026-12-05/look");
    r = g.step("t.daily", at(5, 12), { "automation:a": "ok" });
    expect(r).toMatchObject({ gained: 20, v: { status: "done", xp: 20, count: 1 } });
    // Later the same day: nothing more, even if the machine stays green.
    expect(g.step("t.daily", at(5, 23), { "automation:a": "ok" }).gained).toBe(0);
    // 03:00 the next day is still the same period: done.
    expect(g.step("t.daily", at(6, 3), { "automation:a": "error" }).v.status).toBe("done");
    // 04:00: a new day; the quest is open again, the xp of yesterday is kept, no streak, no penalty.
    r = g.step("t.daily", at(6, 5), { "automation:a": "error" });
    expect(r.v).toMatchObject({ status: "active", period: "2026-12-06", xp: 20, count: 1 });
    expect(g.save.ticked?.["t.daily@2026-12-05/look"]).toBeUndefined();
    r = g.step("t.daily", at(6, 9), { "automation:a": "ok" });
    expect(r).toMatchObject({ gained: 20, v: { status: "done", xp: 40, count: 2 } });
    expect(g.save.log?.["t.daily"]?.period).toBe("2026-12-06");
    // Skipping days costs nothing.
    expect(g.step("t.daily", at(12, 9), { "automation:a": "ok" })).toMatchObject({ gained: 20, v: { xp: 60, count: 3 } });
  });
});

describe("a repeatable quest", () => {
  it("is turned in, cools down, comes back, and stops at its cap", () => {
    const g = play();
    const pass = { [checkKey(file)]: { status: "pass" as const, detail: "ok" } };
    let v = g.eval(at(5, 10), {}, {}).views.find(x => x.quest.uid === "t.rep")!;
    expect(v).toMatchObject({ status: "open", period: "r0", count: 0 });
    g.tick("t.rep@r0/note");
    v = g.eval(at(5, 10), {}, pass).views.find(x => x.quest.uid === "t.rep")!;
    expect(v).toMatchObject({ status: "done", ready: true, xp: 0 });
    // Turning in writes the history; the round's ticks are purged; the cooldown starts.
    v = g.turnIn("t.rep", at(5, 10), {}, pass);
    expect(v).toMatchObject({ status: "cooldown", xp: 15, count: 1, resetsAt: at(5, 11) });
    expect(g.save.ticked?.["t.rep@r0/note"]).toBeUndefined();
    // record() never turns a repeatable quest in by itself.
    expect(g.step("t.rep", at(5, 12), {}, pass)).toMatchObject({ gained: 0, v: { status: "done", ready: true, period: "r1" } });
    expect(g.turnIn("t.rep", at(5, 12), {}, pass)).toMatchObject({ status: "cooldown", count: 2, xp: 30 });
    expect(g.turnIn("t.rep", at(5, 14), {}, pass)).toMatchObject({ status: "locked", count: 3, xp: 45 });
    // A quest not ready is not turned in.
    expect(g.turnIn("t.rep", at(5, 20), {}, pass)).toMatchObject({ count: 3 });
  });
});

describe("a repair quest", () => {
  it("opens an incident, gives 40 xp once when the entity heals, merges a relapse within 24 h, and is never declarable", () => {
    const g = play();
    let r = g.step("t.fix", at(5, 10), { "automation:a": "error" });
    expect(r.v.status).toBe("active");
    expect(r.v.steps.find(s => s.step.id === "healthy")?.status).toBe("failing");
    expect(g.save.incidents?.["automation:a"]?.since).toBe(new Date(at(5, 10)).toISOString());
    // Ticking the proof does nothing: only the map decides.
    g.tick("t.fix/healthy");
    expect(g.step("t.fix", at(5, 10, 30), { "automation:a": "error" }).v.status).toBe("active");
    r = g.step("t.fix", at(5, 11), { "automation:a": "ok" });
    expect(r).toMatchObject({ gained: 40, v: { status: "done", xp: 40, count: 1 } });
    expect(g.save.incidents?.["automation:a"]?.doneAt).toBeTruthy();
    // Relapse 5 h later: the same incident, no second xp.
    g.step("t.fix", at(5, 16), { "automation:a": "error" });
    expect(g.step("t.fix", at(5, 17), { "automation:a": "ok" }).gained).toBe(0);
    // A relapse more than 24 h after the repair is a new incident.
    expect(g.step("t.fix", at(7, 12), { "automation:a": "error" }).v.status).toBe("active");
    expect(g.save.incidents?.["automation:a"]?.doneAt).toBeUndefined();
    expect(g.step("t.fix", at(7, 13), { "automation:a": "running" })).toMatchObject({ gained: 40, v: { xp: 80, count: 2 } });
    // The entity gone from the map: the check fails (the source removes the quest).
    expect(g.eval(at(7, 14), {}).views.find(x => x.quest.uid === "t.fix")!.steps[1].check?.detail).toMatch(/not on the map/);
  });
});

describe("instant, personal and campaign history", () => {
  it("an instant quest gives its xp once, through the history", () => {
    const g = play();
    expect(g.step("t.now", at(5, 9), { "module:m": "running" })).toMatchObject({ gained: 15, v: { status: "done", xp: 15 } });
    expect(g.step("t.now", at(5, 10), { "module:m": "error" })).toMatchObject({ gained: 0, v: { status: "done", xp: 15 } });
  });
  it("a campaign quest done once keeps its xp when its proof falls back, and asks to be redone", () => {
    const g = play({ ticked: { "t.camp/m": true } });
    expect(g.step("t.camp", at(5, 9), {})).toMatchObject({ gained: 110, v: { status: "done", xp: 110 } });
    const after = evaluate({ game, os: "macos", checks: {}, provenQuests: {}, save: { ...g.save, ticked: {} }, now: at(5, 10), tzOffsetMin: TZ });
    expect(after.views.find(v => v.quest.uid === "t.camp")).toMatchObject({ status: "active", reopened: true, xp: 110 });
  });
  it("record can leave campaign quests to the recomputation (the client's choice in P0b)", () => {
    const g = { game, os: "macos" as const, checks: {}, provenQuests: {}, save: { ticked: { "t.camp/m": true as const } }, now: at(5, 9) };
    expect(record(g, evaluate(g), { campaign: false }).save.log).toEqual({});
    expect(upgradeSave(g).log?.["t.camp"]).toMatchObject({ n: 1, xp: 110 });
  });
  it("personal quests give 5 xp, at most 25 a day", () => {
    const ps: QuestDef[] = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, uid: `_personal.p${i}`, act: 1, giver: "daemon", type: "personal" as const,
      origin: { kind: "task" as const, ref: `p${i}` }, title: { en: "p" }, reward: { xp: 5 }, steps: [{ id: "done", kind: "manual" as const, title: { en: "d" } }] }));
    const pg: Game = { schema: "alta.game/0.2", langs: ["en"], branches: [{ id: "_personal", generated: true, version: "1", title: { en: "P" }, acts: [{ id: 1, title: { en: "A" } }], skills: [], quests: ps }] };
    expect(checkGame(pg)).toEqual([]);
    const ticked = Object.fromEntries(ps.map(q => [`${q.uid}/done`, true as const]));
    const c = { game: pg, os: "macos" as const, checks: {}, provenQuests: {}, save: { ticked }, now: at(5, 9), tzOffsetMin: TZ };
    const r = record(c, evaluate(c));
    expect(r.gained.reduce((n, x) => n + x.xp, 0)).toBe(25);
  });
});

describe("checks resolved in the core", () => {
  const q = (check: any): Game => ({ schema: "alta.game/0.2", langs: ["en"], branches: [{ id: "c", version: "1", title: {}, acts: [{ id: 1, title: {} }], skills: [],
    quests: [{ id: "q", uid: "c.q", act: 1, giver: "daemon", title: {}, reward: { xp: 0 }, steps: [{ id: "s", kind: check.type === "mission" ? "mission" : "check", title: {}, check, ...(check.type === "mission" ? { mission: { brief: { en: "go" } } } : {}) }] }] }] });
  const st = (g: Game, extra: Partial<Context>) => evaluate({ game: g, os: "macos", checks: {}, provenQuests: {}, save: {}, ...extra }).views[0].steps[0].status;
  it("world counts entities of a kind and state", () => {
    const g = q({ type: "world", kind: "automation", state: ["error"], max: 0 });
    expect(st(g, { world: world({ "automation:a": "ok" }) })).toBe("done");
    expect(st(g, { world: world({ "automation:a": "error" }) })).toBe("failing");
    expect(st(g, {})).toBe("open");
  });
  it("mission and item come from the client's state", () => {
    const m = q({ type: "mission" });
    expect(st(m, { missions: { "c.q/s": "ok" } })).toBe("done");
    expect(st(m, { missions: { "c.q/s": "out" } })).toBe("open");
    expect(st(m, { missions: { "c.q/s": "failed" } })).toBe("failing");
    const i = q({ type: "item", id: "pack" });
    expect(st(i, { items: { pack: "installed" } })).toBe("done");
    expect(st(i, { items: { pack: "archived" } })).toBe("failing");
  });
});

describe("support: unavailable quests", () => {
  const g: Game = { schema: "alta.game/0.2", langs: ["en"], branches: [{ id: "u", version: "1", title: {}, acts: [{ id: 1, title: {} }, { id: 2, title: {}, optional: true }], skills: [], quests: [
    { id: "lin", uid: "u.lin", act: 1, giver: "daemon", title: {}, reward: { xp: 50 }, support: { platforms: [{ os: "linux" }] }, steps: [{ id: "m", kind: "manual", title: {} }] },
    { id: "after", uid: "u.after", act: 1, giver: "daemon", title: {}, reward: { xp: 0 }, requires: ["u.lin"], steps: [{ id: "m", kind: "manual", title: {} }] },
    { id: "opt", uid: "u.opt", act: 2, giver: "daemon", title: {}, reward: { xp: 0 }, steps: [{ id: "m", kind: "manual", os: ["windows"], title: {} }] },
    { id: "after2", uid: "u.after2", act: 1, giver: "daemon", title: {}, reward: { xp: 0 }, requires: ["u.opt"], steps: [{ id: "m", kind: "manual", title: {} }] },
  ] }] };
  it("a quest for another system is unavailable, never done, and only an optional act lets the chain go on", () => {
    const e = evaluate({ game: g, os: "macos", checks: {}, provenQuests: {}, save: { ticked: { "u.lin/m": true } } });
    const v = (uid: string) => e.views.find(x => x.quest.uid === uid)!;
    expect(v("u.lin")).toMatchObject({ status: "unavailable", xp: 0, unavailable: { reason: "os" } });
    expect(v("u.after").status).toBe("locked");
    expect(v("u.opt")).toMatchObject({ status: "unavailable" });
    expect(v("u.after2").status).toBe("open");
  });
  it("a hosted host hides what needs the machine", () => {
    const hg: Game = { ...g, branches: [{ ...g.branches[0], quests: [{ ...g.branches[0].quests[0], support: { platforms: [{ os: "linux" }], needs: ["keychain"] } }] }] };
    const e = evaluate({ game: hg, os: "linux", host: { os: "linux", arch: "x64", mode: "hosted", has: [] }, checks: {}, provenQuests: {}, save: {} });
    expect(e.views[0]).toMatchObject({ status: "unavailable", unavailable: { reason: "hosted" } });
  });
});

describe("0.1 and 0.2 read the same", () => {
  const up = upgradeGame(real);
  const sum = (g: Game, extra: Partial<Context>) => {
    const e = evaluate({ game: g, os: "macos", checks: {}, provenQuests: {}, save: {}, ...extra });
    return { xp: e.xp, level: e.level, skills: [...e.skills].sort(), views: e.views.map(v => [v.quest.uid, v.status, v.done, v.total, v.xp, v.missing.join()]) };
  };
  it("content/branches.json (0.3) and its upgraded version give the same evaluation", () => {
    expect(up.schema).toBe("alta.game/0.3");
    expect(up.branches.flatMap(b => b.quests).every(q => q.type === "campaign")).toBe(true);
    const checks = Object.fromEntries((real as Game).branches.flatMap(b => b.quests).flatMap(q => q.steps).filter(s => s.check)
      .map((s, i) => [checkKey(s.check!), { status: (["pass", "fail", "unverifiable"] as const)[i % 3], detail: "" }]));
    const ticked = Object.fromEntries((real as Game).branches.flatMap(b => b.quests.flatMap(q => q.steps.map(s => [`${q.uid}/${s.id}`, true as const]))));
    for (const extra of [{}, { checks }, { checks, save: { ticked } }, { provenQuests: { "core.get": "app" } }]) expect(sum(up, extra)).toEqual(sum(real as Game, extra));
  });
  it("the real game passes the validator, before and after the upgrade", () => {
    expect(checkGame(real as Game)).toEqual([]);
    expect(checkGame(up)).toEqual([]);
  });
  it("another schema is refused", () => {
    expect(() => upgradeGame({ schema: "alta.game/9", branches: [] })).toThrow(/schema/);
    expect(() => upgradeGame(null)).toThrow();
  });
});

describe("the 0.2 validator refuses", () => {
  const base = (q: Partial<QuestDef>, extra: Partial<Game["branches"][0]> = {}): Game => ({ schema: "alta.game/0.2", langs: ["en"], branches: [{ id: "b", version: "1", title: {}, acts: [{ id: 1, title: {} }], skills: [], ...extra,
    quests: [{ id: "q", uid: "b.q", act: 1, giver: "daemon", title: {}, reward: { xp: 10 }, steps: [{ id: "s", kind: "check", title: {}, check: { type: "file", path: "~/x" } }], ...q }] }] });
  const cases: [string, Game, RegExp][] = [
    ["unknown type", base({ type: "weekly" as any }), /unknown type/],
    ["daily without reset", base({ type: "daily" }), /reset is required/],
    ["reset on a campaign", base({ reset: { every: "day" } }), /reset is required/],
    ["bad reset", base({ type: "daily", reset: { every: "day", at: "4h" } }), /reset malformed/],
    ["daily without a machine step", base({ type: "daily", reset: { every: "day" }, steps: [{ id: "m", kind: "manual", title: {} }] }), /proven by the machine/],
    ["repeatable over 30 xp", base({ type: "repeatable", reward: { xp: 50 } }), /at most 30/],
    ["instant with two steps", base({ type: "instant", steps: [{ id: "a", kind: "manual", title: {} }, { id: "b", kind: "manual", title: {} }] }), /instant/],
    ["repair without origin", base({ type: "repair", steps: [{ id: "h", kind: "check", title: {}, check: { type: "entity", id: "x", state: ["ok"] } }] }), /origin/],
    ["repair without entity check", base({ type: "repair", origin: { kind: "entity", ref: "x" } }), /entity check/],
    ["mission without brief", base({ steps: [{ id: "m", kind: "mission", title: {} }] }), /mission.brief/],
    ["run outside the closed list", base({ steps: [{ id: "r", kind: "action", title: {}, run: { do: "shell.exec" } }] }), /not an executor/],
    ["run on a system the executor refuses", base({ steps: [{ id: "r", kind: "action", title: {}, run: { windows: { do: "agent.message" } } }] }), /does not run on windows/],
    ["open over http", base({ steps: [{ id: "o", kind: "link", title: {}, open: "http://x" }] }), /https/],
    ["uid of another branch", base({ uid: "other.q" }), /must start with/],
    ["reserved branch id", base({}, { id: "_repair" }), /reserved/],
    ["daily xp over 60 a day", { ...base({}), branches: [{ ...base({}).branches[0], quests: [1, 2, 3, 4].map(i => ({ id: `d${i}`, uid: `b.d${i}`, act: 1, giver: "daemon", title: {}, type: "daily" as const, reset: { every: "day" as const }, reward: { xp: 20 }, steps: [{ id: "c", kind: "check" as const, title: {}, check: { type: "file", path: "~" } }] })) }] }, /at most 60/],
    ["bad support", base({ support: { platforms: [] } }), /platforms/],
    ["per-system cmd that misses a declared system", base({ support: { platforms: [{ os: "macos" }, { os: "linux" }] }, steps: [{ id: "c", kind: "command", title: {}, cmd: { macos: "x" } }] }), /missing linux/],
  ];
  for (const [name, g, re] of cases) it(name, () => expect(checkGame(g).join("\n")).toMatch(re));
  it("and accepts each type written well", () => {
    for (const q of quests) expect(checkGame({ ...game, branches: [{ ...game.branches[0], quests: [q] }] })).toEqual([]);
  });
});

describe("fragments", () => {
  const frag: QuestFragment = { schema: "alta.quests/0.2", branch: "t", acts: [{ id: 2, title: { en: "B" } }], quests: [
    { id: "extra", uid: "t.extra", act: 2, giver: "daemon", title: { en: "Extra" }, reward: { xp: 10 }, steps: [{ id: "m", kind: "manual", title: {} }] }] };
  it("join their branch; an unknown branch or a repeated uid is left out", () => {
    const g = mergeFragments(game, [frag, { ...frag, branch: "nope" }, frag]);
    expect(g.branches[0].quests.map(q => q.uid)).toEqual([...quests.map(q => q.uid), "t.extra"]);
    expect(g.branches[0].acts.map(a => a.id)).toEqual([1, 2]);
    expect(game.branches[0].quests).toHaveLength(5); // the original is not changed
    expect(checkFragment(frag, game)).toEqual([]);
    expect(checkFragment({ ...frag, branch: "nope" }, game)).toEqual(["unknown branch nope"]);
    expect(checkFragment(frag, g)).toEqual(["t.extra: already in the game"]);
    expect(checkFragment({ ...frag, quests: [{ ...frag.quests[0], uid: "x.extra" }] }, game)[0]).toMatch(/must start with/);
  });
});
