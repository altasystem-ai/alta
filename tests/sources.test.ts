// Lot Q2, generated quests: repair from the map, system from the probes, personal from the owner's tasks, played with
// an injected clock through the core (evaluate, record), and the server side (task file, task check, probes,
// /api/tasks, /api/game sources). No test reads the real home or runs a real program.
import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkGame, checkKey, evaluate, INCIDENT_MERGE_MS, mergeFragments, record, upgradeGame, XP,
  type Branch, type CheckResult, type Context, type Game, type QuestFragment, type Save,
} from "../core/quests/standard";
import {
  generatedBranches, personalBranch, personalUid, repairBranch, repairUid, sayFrom, seenKey, slug, systemBranch, systemUid,
  type FileTask, type Probe,
} from "../core/quests/sources";
import { normalize } from "../core/worldmodel/normalize";
import type { EntityState, WorldState } from "../core/worldmodel/types";
import demoMap from "../content/demo/system-map.demo.json";
import snapshot from "../content/branches.json";
import daily from "../content/quests/daily.json";
import en from "../content/copy/en/generated.json";
import fr from "../content/copy/fr/generated.json";
// @ts-ignore: plain JS modules
import task, { parseTasks, readTasks, taskFile } from "../server/checks/task.mjs";
// @ts-ignore
import { resetSources, sources } from "../server/sources.mjs";
// @ts-ignore
import { cleanSave } from "../server/save.mjs";
import { startServer, type Running } from "./helpers/server";

const say = sayFrom({ en, fr });
const H = 3600_000, TZ = 60;
const at = (d: number, h: number, m = 0) => Date.UTC(2026, 11, d, h - 1, m); // local Paris time → ms
const base = upgradeGame(snapshot);
const demo = (): WorldState => normalize(demoMap as any, { demo: true });
/** The demo map with some entities in another state, or gone (null). */
function demoWith(changes: Record<string, EntityState | null>): WorldState {
  const w = demo();
  return { ...w, entities: w.entities.filter(e => changes[e.id] !== null).map(e => e.id in changes ? { ...e, state: changes[e.id] as EntityState } : e) };
}

/** A small game driven like the client: generated branches rebuilt at each evaluation, history written by record(). */
function play(start: Save = {}) {
  let save: Save = start;
  const ctx = (now: number, world: WorldState, server: { probes?: Probe[]; tasks?: { source: string | null; tasks: FileTask[] } } = {}, checks: Record<string, CheckResult> = {}): Context => {
    const game: Game = { ...base, branches: [...base.branches, ...generatedBranches({ world, save, now, server }, say)] };
    return { game, os: "macos", checks, provenQuests: {}, save, now, tzOffsetMin: TZ, world };
  };
  return {
    get save() { return save; },
    set save(s: Save) { save = s; },
    step(now: number, world: WorldState, server?: Parameters<typeof ctx>[2], checks?: Record<string, CheckResult>) {
      const c = ctx(now, world, server, checks);
      const r = record(c, evaluate(c));
      save = r.save;
      const ev = evaluate(ctx(now, world, server, checks));
      return { ev, gained: r.gained, view: (uid: string) => ev.views.find(v => v.quest.uid === uid) };
    },
  };
}

describe("repair quests from the map", () => {
  const uid = repairUid("automation:demo-4");

  it("the demo map gives exactly one repair: the automation in error (the incomplete module opens none)", () => {
    const w = demo();
    expect(w.entities.find(e => e.id === "automation:demo-4")?.state).toBe("error");
    expect(w.entities.find(e => e.id === "module:briefing")?.state).toBe("incomplete");
    const b = repairBranch(w, {}, at(5, 10), say)!;
    expect(b.id).toBe("_repair");
    expect(b.generated).toBe(true);
    expect(b.quests.map(q => q.uid)).toEqual([uid]);
    const q = b.quests[0];
    expect(q).toMatchObject({ type: "repair", giver: "operator", target: "automation:demo-4", reward: { xp: 40 }, origin: { kind: "entity", ref: "automation:demo-4" } });
    expect(q.steps.map(s => [s.id, s.kind, !!s.optional])).toEqual([["look", "manual", true], ["send", "mission", true], ["healthy", "check", false]]);
    expect(q.steps[2].check).toEqual({ type: "entity", id: "automation:demo-4", state: ["running", "ok"] });
    // The mission is prefilled with the real name; the texts exist in both languages.
    expect(q.steps[1].mission?.brief?.en).toContain("Operator · inbox triage");
    expect(q.steps[1].mission?.brief?.fr).toContain("est en erreur");
    expect(q.title?.fr).toBe("Réparer Operator · inbox triage");
  });

  it("every generated branch of the demo passes the game validator, the daily cap included", () => {
    const g = mergeFragments(base, [daily as QuestFragment]);
    const server = { probes: [{ id: "gateway", ok: false }], tasks: { source: "x", tasks: [{ id: "f-0123456789", title: "Call the bank", done: false }] } };
    const all: Game = { ...g, branches: [...g.branches, ...generatedBranches({ world: demo(), save: { tasks: [{ id: "g-1", title: "Water the plants", at: "2026-12-05T09:00:00.000Z" }] }, now: at(5, 10), server }, say)] };
    expect(all.branches.map(b => b.id)).toEqual(expect.arrayContaining(["_repair", "_system", "_personal"]));
    expect(checkGame(all)).toEqual([]);
    // Dailies stay ≤ 60 a day per branch; generated branches hold no daily (and nothing counts a streak).
    for (const b of all.branches) {
      expect(b.quests.filter(q => q.type === "daily").reduce((n, q) => n + q.reward.xp, 0)).toBeLessThanOrEqual(XP.dailyPerBranch);
      if (b.generated) expect(b.quests.every(q => q.type !== "daily")).toBe(true);
    }
    expect(JSON.stringify(all.branches.filter(b => b.generated))).not.toMatch(/streak|série/i);
  });

  it("the author tool agrees: `alta check --strict` passes the demo game with its generated branches (dogfooding)", () => {
    const dir = mkdtempSync(join(tmpdir(), "q2-alta-"));
    const server = { probes: [{ id: "gateway", ok: false }], tasks: { source: "x", tasks: [{ id: "f-0123456789", title: "Call the bank", done: false }] } };
    const g: Game = { ...base, branches: [...base.branches, ...generatedBranches({ world: demo(), save: {}, now: at(5, 10), server }, say)] };
    writeFileSync(join(dir, "generated.game.json"), JSON.stringify(g, null, 1));
    const r = spawnSync(process.execPath, [join(__dirname, "..", "tools/cli/bin/alta.mjs"), "check", join(dir, "generated.game.json"), "--strict", "--json"], { encoding: "utf8" });
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });

  it("degraded opens a repair; the giver is the entity's role, else Operator (automation) or Architect (module)", () => {
    const w = demoWith({ "module:google": "degraded", "automation:demo-4": "ok" });
    const b = repairBranch(w, {}, at(5, 10), say)!;
    expect(b.quests.map(q => [q.uid, q.giver])).toEqual([["_repair.module-google", "architect"]]);
    expect(repairBranch(demoWith({ "automation:demo-4": "ok" }), {}, at(5, 10), say)).toBeNull();
    expect(slug("automation:Démo_4!")).toBe("automation-d-mo-4");
  });

  it("healed: done, 40 xp once; shown done for 24 h, then gone with its xp kept", () => {
    const g = play();
    const r0 = g.step(at(5, 10), demo());
    expect(r0.view(uid)?.status).toBe("active");
    expect(r0.view(uid)?.xp).toBe(0);
    expect(g.save.incidents?.["automation:demo-4"]).toEqual({ since: new Date(at(5, 10)).toISOString() });
    const xp0 = r0.ev.xp;

    const healed = demoWith({ "automation:demo-4": "ok" });
    const r1 = g.step(at(5, 11), healed);
    expect(r1.view(uid)).toMatchObject({ status: "done", xp: 40, count: 1 });
    expect(r1.gained).toEqual([{ uid, xp: 40 }]);
    expect(g.save.incidents?.["automation:demo-4"]?.doneAt).toBe(new Date(at(5, 11)).toISOString());
    expect(r1.ev.xp).toBe(xp0 + 40);
    // Played again: nothing more.
    expect(g.step(at(5, 12), healed).gained).toEqual([]);
    // Still shown (done) within the day, gone after; its xp stays.
    expect(g.step(at(6, 10), healed).view(uid)?.status).toBe("done");
    const later = g.step(at(6, 12), healed);
    expect(later.view(uid)).toBeUndefined();
    expect(later.ev.xp).toBe(xp0 + 40);
  });

  it("a relapse within 24 h is the same incident: no second xp; after 24 h it is a new one", () => {
    const g = play();
    g.step(at(5, 10), demo());
    g.step(at(5, 11), demoWith({ "automation:demo-4": "ok" }));
    const relapse = g.step(at(5, 15), demo());
    expect(relapse.view(uid)).toMatchObject({ status: "active", xp: 40, count: 1 });
    expect(g.save.incidents?.["automation:demo-4"]?.doneAt).toBe(new Date(at(5, 11)).toISOString());
    const again = g.step(at(5, 16), demoWith({ "automation:demo-4": "ok" }));
    expect(again.gained).toEqual([]);
    expect(again.view(uid)).toMatchObject({ status: "done", xp: 40, count: 1 });
    // Broken again more than a day after it was solved: a new incident, a new reward.
    const t = at(5, 11) + INCIDENT_MERGE_MS + H;
    g.step(t, demo());
    expect(g.save.incidents?.["automation:demo-4"]).toEqual({ since: new Date(t).toISOString() });
    const fixed = g.step(t + H, demoWith({ "automation:demo-4": "ok" }));
    expect(fixed.gained).toEqual([{ uid, xp: 40 }]);
    expect(fixed.view(uid)).toMatchObject({ xp: 80, count: 2 });
  });

  it("the entity leaves the map: the quest is removed, without xp", () => {
    const g = play();
    const r0 = g.step(at(5, 10), demo());
    const gone = g.step(at(5, 11), demoWith({ "automation:demo-4": null }));
    expect(gone.view(uid)).toBeUndefined();
    expect(gone.gained).toEqual([]);
    expect(gone.ev.xp).toBe(r0.ev.xp);
    expect(g.save.log?.[uid]).toBeUndefined();
  });

  it("never declarable: ticking the healthy step changes nothing", () => {
    const g = play({ ticked: { [`${uid}/healthy`]: true, [`${uid}/look`]: true } });
    const r = g.step(at(5, 10), demo());
    expect(r.view(uid)?.steps.find(s => s.step.id === "healthy")?.status).toBe("failing");
    expect(r.view(uid)?.status).toBe("active");
    expect(r.gained).toEqual([]);
  });

  it("incident keys and uids are accepted by the save whitelist", () => {
    const g = play();
    g.step(at(5, 10), demo());
    g.step(at(5, 11), demoWith({ "automation:demo-4": "ok" }));
    const clean = cleanSave(JSON.parse(JSON.stringify(g.save)));
    expect(clean.incidents).toEqual(g.save.incidents);
    expect(clean.log[uid]).toEqual(g.save.log?.[uid]);
  });
});

describe("system quests from the probes", () => {
  const uid = systemUid("gateway");
  const probe = (ok: boolean): Record<string, CheckResult> => ({ [checkKey({ type: "probe", id: "gateway" })]: { status: ok ? "pass" : "fail", detail: "" } });

  it("a failing probe opens one quest proven by the probe; unmeasured or passing probes open none", () => {
    const b = systemBranch([{ id: "gateway", ok: false }, { id: "openclaw", ok: true }, { id: "map", ok: null }], {}, at(5, 10), say)!;
    expect(b.quests.map(q => q.uid)).toEqual([uid]);
    expect(b.quests[0]).toMatchObject({ type: "system", giver: "guardian", reward: { xp: 20 }, origin: { kind: "probe", ref: "probe:gateway" } });
    expect(b.quests[0].steps[0].check).toEqual({ type: "probe", id: "gateway" });
    expect(b.quests[0].title).toEqual({ en: "The Gateway does not answer", fr: "La Gateway ne répond pas" });
    expect(systemBranch([{ id: "zzz", ok: false }], {}, 0, say)!.quests[0].title?.en).toBe("A probe fails: zzz");
    expect(systemBranch([{ id: "gateway", ok: true }], {}, 0, say)).toBeNull();
  });

  it("the probe passes again: done, 20 xp once per incident; a probe that fails is never declared", () => {
    const g = play({ ticked: { [`${uid}/passes`]: true } });
    const w = demoWith({ "automation:demo-4": "ok" });
    const r0 = g.step(at(5, 10), w, { probes: [{ id: "gateway", ok: false }] }, probe(false));
    expect(r0.view(uid)?.status).toBe("active");
    const r1 = g.step(at(5, 11), w, { probes: [{ id: "gateway", ok: true }] }, probe(true));
    expect(r1.view(uid)).toMatchObject({ status: "done", xp: 20 });
    expect(r1.gained).toEqual([{ uid, xp: 20 }]);
    g.step(at(5, 12), w, { probes: [{ id: "gateway", ok: false }] }, probe(false));
    expect(g.step(at(5, 13), w, { probes: [{ id: "gateway", ok: true }] }, probe(true)).gained).toEqual([]);
  });
});

describe("personal quests from the owner's tasks", () => {
  const file = (tasks: FileTask[]) => ({ source: "~/todo.md", tasks });
  const t = (n: number, done = false): FileTask => ({ id: `f-${String(n).padStart(10, "0")}`, title: `Task ${n}`, done });

  it("open tasks of the file and typed tasks become quests; a task ticked before the game saw it gives nothing", () => {
    const b = personalBranch(file([t(1), t(2, true)]), { tasks: [{ id: "g-a", title: " Water the plants ", at: "2026-12-05T09:00:00.000Z" }] }, say)!;
    expect(b.quests.map(q => q.uid)).toEqual(["_personal.g-a", "_personal.f-0000000001"]);
    expect(b.quests[0]).toMatchObject({ type: "personal", giver: "daemon", reward: { xp: 5 }, title: { en: "Water the plants", fr: "Water the plants" } });
    expect(b.quests[0].steps[0]).toMatchObject({ id: "done", kind: "manual" });
    expect(b.quests[1].steps[0].check).toEqual({ type: "task", id: "f-0000000001" });
    // Seen open before: ticked later, it shows (and gives its xp).
    expect(personalBranch(file([t(2, true)]), { seen: { [seenKey(t(2).id)]: true } }, say)!.quests).toHaveLength(1);
    expect(personalBranch(file([]), {}, say)).toBeNull();
  });

  it("5 xp a task, 25 a day at most, no streak; a task gone takes its quest, not its xp", () => {
    const tasks = Array.from({ length: 7 }, (_, i) => t(i + 1));
    const g = play();
    const w = demoWith({ "automation:demo-4": "ok" });
    const checks = (ts: FileTask[]) => Object.fromEntries(ts.map(x => [checkKey({ type: "task", id: x.id }), { status: x.done ? "pass" : "fail", detail: "" } as CheckResult]));
    const r0 = g.step(at(5, 9), w, { tasks: file(tasks) }, checks(tasks));
    expect(r0.ev.views.filter(v => v.type === "personal").map(v => v.status)).toEqual(Array(7).fill("active")); // proven by the file: failing until ticked
    const xp0 = r0.ev.xp;
    // The client marks the open tasks seen; then all seven are ticked in the file.
    g.save = { ...g.save, seen: Object.fromEntries(tasks.map(x => [seenKey(x.id), true])) };
    const ticked = tasks.map(x => ({ ...x, done: true }));
    const r1 = g.step(at(5, 18), w, { tasks: file(ticked) }, checks(ticked));
    expect(r1.gained.reduce((n, x) => n + x.xp, 0)).toBe(25);
    expect(r1.ev.xp).toBe(xp0 + 25);
    // The next day, a new task gives 5 again (no bonus for two days in a row).
    const t8 = { ...t(8), done: true };
    g.save = { ...g.save, seen: { ...g.save.seen, [seenKey(t8.id)]: true } };
    const r2 = g.step(at(6, 10), w, { tasks: file([...ticked, t8]) }, checks([...ticked, t8]));
    expect(r2.gained).toEqual([{ uid: personalUid(t8.id), xp: 5 }]);
    // Every task leaves the file: quests gone, xp kept.
    const r3 = g.step(at(6, 11), w, { tasks: file([]) }, {});
    expect(r3.ev.views.some(v => v.type === "personal")).toBe(false);
    expect(r3.ev.xp).toBe(xp0 + 30);
  });

  it("the cap counts quests that already left: removing a task does not reopen the day's cap", () => {
    const g = play();
    const w = demoWith({ "automation:demo-4": "ok" });
    const typed = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `g-${i}`, title: `T${i}`, at: "2026-12-05T08:00:00.000Z" }));
    const ticks = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`_personal.g-${i}/done`, true as const]));
    g.save = { tasks: typed(5), ticked: ticks(5) };
    expect(g.step(at(5, 10), w).gained.reduce((n, x) => n + x.xp, 0)).toBe(25);
    g.save = { ...g.save, tasks: [{ id: "g-new", title: "New", at: "2026-12-05T08:00:00.000Z" }], ticked: { "_personal.g-new/done": true } };
    const r = g.step(at(5, 11), w);
    expect(r.gained).toEqual([{ uid: "_personal.g-new", xp: 0 }]);
    expect(r.view("_personal.g-new")?.status).toBe("done");
  });
});

describe("the owner's task file, read only", () => {
  it("parses checkboxes, skips code blocks, gives stable ids that survive ticking", () => {
    const tasks = parseTasks([
      "# Tasks", "- [ ] Call the bank", "* [x] Book the dentist", "  + [X] Nested one", "1. [ ] Numbered", "- plain line",
      "```", "- [ ] in code", "```", "- [ ] Call   the bank", "- [ ]", "-[ ] no space",
    ].join("\n"));
    expect(tasks.map((x: FileTask) => [x.title, x.done])).toEqual([
      ["Call the bank", false], ["Book the dentist", true], ["Nested one", true], ["Numbered", false], ["Call the bank", false],
    ]);
    expect(tasks[0].id).toMatch(/^f-[0-9a-f]{10}$/);
    expect(tasks[4].id).toBe(`${tasks[0].id}-2`);
    expect(parseTasks("- [x] call THE bank")[0].id).toBe(tasks[0].id);
  });

  it("only a Markdown file under the home folder, symbolic links included; never written", async () => {
    const home = mkdtempSync(join(tmpdir(), "q2-home-"));
    const outside = mkdtempSync(join(tmpdir(), "q2-out-"));
    mkdirSync(join(home, "notes"));
    writeFileSync(join(home, "notes", "todo.md"), "- [ ] One\n- [x] Two\n");
    writeFileSync(join(outside, "secret.md"), "- [ ] Not yours\n");
    symlinkSync(join(outside, "secret.md"), join(home, "link.md"));
    expect(taskFile({ demo: false, home, file: null })).toEqual({ path: null, why: "none chosen" });
    expect(taskFile({ demo: false, home, file: "~/notes/todo.txt.json" }).path).toBeNull();
    expect(taskFile({ demo: false, home, file: join(outside, "secret.md") }).why).toBe("outside the home folder");
    expect(taskFile({ demo: false, home, file: "~/../x.md" }).why).toBe("outside the home folder");
    expect(taskFile({ demo: false, home, file: "~/link.md" }).why).toBe("outside the home folder");
    const r = await readTasks({ demo: false, home, file: "~/notes/todo.md" });
    expect(r.source).toBe("~/notes/todo.md");
    expect(r.tasks.map((x: FileTask) => [x.title, x.done])).toEqual([["One", false], ["Two", true]]);
    expect((await readTasks({ demo: false, home, file: "~/missing.md" })).problem).toBe("not found");
    // The check says pass or fail, never the task's text.
    const env = { tasks: { demo: false, home, file: "~/notes/todo.md" } };
    const pass = await task({ type: "task", id: r.tasks[1].id }, env);
    const fail = await task({ type: "task", id: r.tasks[0].id }, env);
    expect([pass.status, fail.status]).toEqual(["pass", "fail"]);
    expect(pass.detail + fail.detail).not.toMatch(/One|Two/);
    expect((await task({ type: "task", id: "f-nope" }, env)).detail).toContain("not in the task file");
    expect((await task({ type: "task", id: "x" }, { tasks: { demo: false, home, file: null } })).status).toBe("unverifiable");
  });

  it("the demo reads its own fixtures: tasks and probes, with the results of their checks", async () => {
    resetSources();
    const s = await sources({ demo: true });
    expect(s.data.probes).toEqual([{ id: "openclaw", ok: true }, { id: "gateway", ok: false }, { id: "map", ok: true }]);
    expect(s.data.tasks.source).toBe("content/demo/tasks.demo.md");
    expect(s.data.tasks.tasks.map((x: FileTask) => [x.title, x.done])).toEqual([["Call the bank about the card", false], ["Book the dentist", false], ["Send the invoice to Léa", true]]);
    expect(s.checks[checkKey({ type: "probe", id: "gateway" })].status).toBe("fail");
    expect(s.checks[checkKey({ type: "task", id: s.data.tasks.tasks[2].id })].status).toBe("pass");
    resetSources();
  });
});

describe("the server: /api/tasks and /api/game sources (demo)", () => {
  let s: Running;
  afterAll(() => s?.stop());
  const H2 = (r: Running) => ({ "X-World-Token": "test-token", Origin: r.base });

  it("GET /api/tasks lists the demo tasks read only; there is no way to write them", async () => {
    s = await startServer();
    const r = await fetch(`${s.base}/api/tasks`, { headers: H2(s) });
    expect(r.status).toBe(200);
    const body = await r.json();
    expect(body.source).toBe("content/demo/tasks.demo.md");
    expect(body.tasks).toHaveLength(3);
    const post = await fetch(`${s.base}/api/tasks`, { method: "POST", headers: { ...H2(s), "Content-Type": "application/json" }, body: "{}" });
    expect(post.status).toBeGreaterThanOrEqual(400);
    // /api/game carries the sources and the results of their checks; the demo then gives one quest of each kind.
    const g = await (await fetch(`${s.base}/api/game`, { headers: H2(s) })).json();
    expect(g.sources.probes.find((p: Probe) => p.id === "gateway").ok).toBe(false);
    expect(g.checks[checkKey({ type: "probe", id: "gateway" })].status).toBe("fail");
    const branches = generatedBranches({ world: demo(), save: {}, now: Date.now(), server: g.sources }, say);
    expect(branches.map((b: Branch) => [b.id, b.quests.length])).toEqual([["_repair", 1], ["_system", 1], ["_personal", 2]]);
  });
});
