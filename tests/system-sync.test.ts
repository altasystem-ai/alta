// The sync axis of alta.system/1 (RFC 0004 §2, lot 4d): what a release wants against what its runtime's `observe`
// answers (core/system/sync.ts), then the server's document built from the fake OpenClaw and the fake Hermes
// (tests/fakes, a temporary home, ALTA_SANDBOX=1): synced; an agent removed by hand is missing; an automation turned
// off by hand is modified; a release a revision ahead of its labels has an `observedRevision`; an agent made by hand
// is `outside`; a runtime that cannot tell gives `unknown`; the parts' `check` read by the guard. No repair runs: the
// guard's `run` is a fake that throws, and the machine switch stays off.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { compareObject, extraObjects, observedRevision, outsideObjects } from "../core/system/sync";
import type { Observe } from "../core/runtimes/observe";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests", "fakes");
const home = mkdtempSync(join(tmpdir(), "world-system-sync-"));
Object.assign(process.env, sandboxEnv(home, { ALTA_HERMES: join(FAKES, "hermes", "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "hermes", "install") }));

const owner = { chart: "clock", revision: 2 };
const U = "unknown" as const;

describe("the comparison, pure (core/system/sync.ts)", () => {
  const seen = (over: Partial<Observe> = {}): Observe => ({
    agents: [{ agent: "clock", owner, present: true }, { agent: "main", present: true }, { agent: "mine", present: true }, { agent: "old", owner, present: true }],
    automations: [{ key: "clock-daily", agent: "clock", owner, state: "on", lastRun: { at: "2026-12-07T09:00:00.000Z", ok: true } }, { key: "by-hand", agent: "mine", state: "off" }],
    skills: [{ id: "news", agent: "main", owner, present: true, version: "1.2.0" }, { id: "news", agent: "mine", present: true }, { id: "weather", present: true }],
    ...over,
  });

  it("synced: present, labelled for this chart and revision; an automation on as wanted, with its last run", () => {
    expect(compareObject({ kind: "agent", local: "clock" }, seen(), owner)).toEqual({ sync: { status: "synced" }, read: true });
    expect(compareObject({ kind: "automation", local: "clock-daily", on: true }, seen(), owner))
      .toEqual({ sync: { status: "synced" }, wanted: "on", seen: "on", lastRun: { at: "2026-12-07T09:00:00.000Z", ok: true }, read: true });
    expect(compareObject({ kind: "skill", local: "news", version: "1.2.0" }, seen(), owner)).toEqual({ sync: { status: "synced" }, read: true });
    // An object with no label that a release wants by name (the runtime's main agent): it is that release's.
    expect(compareObject({ kind: "agent", local: "main" }, seen(), owner).sync.status).toBe("synced");
  });

  it("missing: not listed, or listed not present; an automation OpenClaw omits once its job is gone", () => {
    const missing = { sync: { status: "out-of-sync", reason: "ObjectMissing" }, missing: true, wanted: true, seen: false, read: true };
    expect(compareObject({ kind: "agent", local: "gone" }, seen(), owner)).toEqual(missing);
    expect(compareObject({ kind: "agent", local: "clock" }, seen({ agents: [{ agent: "clock", owner, present: false }] }), owner)).toEqual(missing);
    expect(compareObject({ kind: "automation", local: "clock-daily", on: true }, seen({ automations: [] }), owner)).toEqual(missing);
  });

  it("a skill given to the main agent is found among the runtime's entries that name no agent, a missing one still is", () => {
    // `openclaw skills list --agent main` gives the main agent's skills with no agent; the release of a lead on the main agent wants them there (RFC 0032).
    expect(compareObject({ kind: "skill", local: "weather", agents: ["main"] }, seen(), owner)).toEqual({ sync: { status: "synced" }, read: true });
    expect(compareObject({ kind: "skill", local: "gone", agents: ["main"] }, seen(), owner)).toMatchObject({ sync: { status: "out-of-sync", reason: "ObjectMissing" }, missing: true });
    // Another agent's skill never stands for the main agent's, nor the reverse.
    expect(compareObject({ kind: "skill", local: "weather", agents: ["mine"] }, seen(), owner)).toMatchObject({ missing: true });
  });

  it("modified: an automation off by hand, another version of a skill, an agent labelled for another chart or revision", () => {
    expect(compareObject({ kind: "automation", local: "clock-daily", on: false }, seen(), owner)).toMatchObject({ sync: { status: "out-of-sync", reason: "ObjectModified" }, wanted: "off", seen: "on" });
    expect(compareObject({ kind: "skill", local: "news", version: "2.0.0" }, seen(), owner)).toMatchObject({ sync: { status: "out-of-sync", reason: "ObjectModified" }, wanted: "2.0.0", seen: "1.2.0" });
    expect(compareObject({ kind: "agent", local: "clock" }, seen(), { chart: "other", revision: 2 }).sync).toMatchObject({ status: "out-of-sync", reason: "ObjectModified", message: "labelled for the chart clock" });
    expect(compareObject({ kind: "agent", local: "clock" }, seen(), { chart: "clock", revision: 3 }).sync).toMatchObject({ status: "out-of-sync", reason: "ObjectModified", message: "written for revision 2, not 3" });
    // A skill's label is not compared (OpenClaw installs a skill once for every chart that wants it).
    expect(compareObject({ kind: "skill", local: "weather" }, seen(), owner).sync.status).toBe("synced");
  });

  it("unknown: a list the runtime cannot tell (a duplicate in OpenClaw's list), a field it cannot tell", () => {
    expect(compareObject({ kind: "agent", local: "clock" }, seen({ agents: U }), owner)).toEqual({ sync: { status: "unknown", reason: "NotObserved" }, read: false });
    expect(compareObject({ kind: "agent", local: "clock" }, undefined, owner).sync).toEqual({ status: "unknown", reason: "NotObserved" });
    expect(compareObject({ kind: "automation", local: "clock-daily", on: true }, seen({ automations: [{ key: "clock-daily", owner, state: "unknown" }] }), owner))
      .toMatchObject({ sync: { status: "unknown", reason: "NotObserved" }, wanted: "on", read: true });
    expect(compareObject({ kind: "skill", local: "weather", version: "1.0.0" }, seen(), owner).sync).toMatchObject({ status: "unknown", reason: "NotObserved" });
  });

  it("extra, the observed revision, outside", () => {
    expect(extraObjects("clock", [{ kind: "agent", local: "clock" }, { kind: "automation", local: "clock-daily" }, { kind: "skill", local: "news" }], seen())).toEqual([{ kind: "agent", local: "old" }]);
    expect(observedRevision(owner, seen())).toBeUndefined();
    expect(observedRevision({ chart: "clock", revision: 3 }, seen())).toBe(2);
    expect(observedRevision({ chart: "clock", revision: 3 }, { agents: U, automations: U, skills: U })).toBeUndefined();
    const claimed = new Set(["agent\0\0main"]);
    expect(outsideObjects(seen(), claimed)).toEqual([{ kind: "agent", id: "mine" }, { kind: "skill", id: "news" }, { kind: "skill", id: "weather" }, { kind: "automation", id: "by-hand" }]);
    expect(outsideObjects({ agents: U, automations: U, skills: U })).toEqual([]);
    // A name of any length, as its owner wrote it: cut to what the document takes; a blank one is left out.
    expect(outsideObjects({ agents: [], skills: [], automations: [{ key: "n".repeat(200), state: "on" }, { key: " ", state: "on" }] } as any)).toEqual([{ kind: "automation", id: "n".repeat(128) }]);
  });
});

describe("the server's document against the fake runtimes", () => {
  const state = join(home, ".local/state/alta");
  const docPath = join(state, "system.json");
  const T = Date.parse("2026-12-07T13:00:00Z");
  const TARGET = "m-test01";
  const run = async () => { throw new Error("no repair runs in this test"); };
  const pass = async () => ({ status: "pass" });
  let R: any, guard: any, D: any, renderInput: any;
  let now = T;
  const doc = () => JSON.parse(readFileSync(docPath, "utf8"));
  const release = (chart: string) => doc().releases.find((r: any) => r.chart === chart);
  const obj = (chart: string, local: string) => release(chart).objects.find((o: any) => o.id === `${TARGET}/${release(chart).space}/${chart}/${local}`);
  const round = async (check = pass) => { now += 3600_000; await guard.guardOnce({ caps: {}, now, check, run }); expect(checkSystem(doc())).toEqual([]); return doc(); };
  // Installed: each part's step ran and its proof passed (its condition `Ready`): the guard reads only those.
  const ready = (c: string) => Object.fromEntries([...chartAt(join(ROOT, "runtimes/conformance", c, "chart.json")).parts.map((p: any) => p.id), "bind-need-mind"]
    .map(id => [`part-${id}`, { state: "Ready", since: "2026-12-07T00:00:00Z" }]));
  const install = (c: string, revision: number, runtime: string) => {
    mkdirSync(join(state, "charts", c), { recursive: true });
    writeFileSync(join(state, "charts", c, "release.json"), JSON.stringify({ chart: c, version: "0.1.0", revision, digest: "0".repeat(64), values: {}, render: { timezone: "UTC" },
      installedAt: "2026-12-07T00:00:00Z", conditions: ready(c), bindings: { mind: "claude" }, folder: join(ROOT, "runtimes/conformance", c), runtime: { id: runtime, adapter: "0.1.0", target: "local" } }));
  };
  /** The fake OpenClaw's job clock-daily turned on or off, as a person would in OpenClaw. */
  const cron = (on: boolean) => {
    const f = join(home, ".fake-openclaw-cron.json"), jobs = JSON.parse(readFileSync(f, "utf8"));
    jobs.find((j: any) => j.declarationKey === "clock-daily").enabled = on;
    writeFileSync(f, JSON.stringify(jobs));
  };
  const render = async (runtime: string, c: string, agent: string) => expect((await R.call(runtime, "agent.render", renderInput({ chart: c, agent }), "apply", { log: () => {} })).ok).toBe(true);

  beforeAll(async () => {
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/system.toml"), `target = "${TARGET}"\n`);
    R = await import("../server/runtimes/index.mjs" as any);
    ({ renderInput } = await import("../server/runtimes/render-input.mjs" as any));
    guard = await import("../server/charts/guard.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
    // On OpenClaw: the chart clock, its agent rendered with its label, its automation turned on by its part.
    install("clock", 2, "openclaw");
    await render("openclaw", "clock", "clock");
    expect((await R.call("openclaw", "automation.set", { chart: "clock", agent: "clock", key: "clock-daily", state: "on", owner }, "apply", { log: () => {} })).ok).toBe(true);
  });

  it("synced: the agent and its automation as the release wants them; the parts' check read by the guard", async () => {
    const d = await round();
    // readAt: when the runtime was observed (the real clock), not the round's.
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "synced", health: "healthy", readAt: expect.stringMatching(/^\d{4}-/) });
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "synced", health: "healthy", wanted: "on", seen: "on" });
    expect(obj("clock", "proof/part/agent-clock")).toMatchObject({ sync: "synced", health: "healthy", readAt: d.at });
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy" });
    expect(release("clock")).toMatchObject({ sync: "synced" });
    expect(release("clock").observedRevision).toBeUndefined();
    expect(d.todo).toEqual([]);
  });

  it("an agent made by hand (no owner label) is outside any chart; the chart's own are not", async () => {
    const d = await round();
    expect(d.outside).toEqual(expect.arrayContaining([{ kind: "agent", id: "operator" }, { kind: "automation", id: "sunrise.daily" }]));
    expect(d.outside.some((x: any) => x.id === "clock" || x.id === "clock-daily")).toBe(false);
  });

  it("a part's check fails: PartDrift, out of sync, with what the check said, and its step is a todo", async () => {
    await round(async (c: any) => (c.type === "automation" ? { status: "fail", detail: "automation clock-daily is off" } : { status: "pass" }));
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "out-of-sync", health: "degraded", reason: "PartDrift", message: "automation clock-daily is off" });
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ health: "degraded", reason: "ProofFails" });
    expect(doc().todo).toContainEqual(expect.objectContaining({ chart: "clock", step: "part-auto-daily", why: "PartDrift" }));
    await round();
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy" });
  });

  it("an automation turned off by hand: ObjectModified, wanted on, seen off; its part is a todo that costs money", async () => {
    cron(false);
    await round();
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "out-of-sync", reason: "ObjectModified", wanted: "on", seen: "off" });
    // A changed object is always asked (RFC 0004 §5b): a person puts it back.
    expect(doc().todo).toContainEqual({ chart: "clock", space: "default", step: "part-auto-daily", title: { en: "Turn on: Daily time check", fr: "Activer : L'heure, chaque jour" }, why: "ObjectModified", needs: "person",
      objects: ["m-test01/default/clock/automation/clock-daily"] });
    cron(true);
  });

  it("an automation whose last run failed is degraded (LastRunFailed), though its part's check passes", async () => {
    const f = join(home, ".fake-openclaw-cron.json"), kept = readFileSync(f, "utf8"), jobs = JSON.parse(kept);
    const job = jobs.find((j: any) => j.declarationKey === "clock-daily");
    const ran = async (lastRunStatus: string) => { job.state = { ...job.state, lastRunAtMs: 1796994052534, lastRunStatus }; writeFileSync(f, JSON.stringify(jobs)); await round(); };
    await ran("error");
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "synced", health: "degraded", reason: "LastRunFailed", lastRun: { ok: false } });
    expect(release("clock")).toMatchObject({ sync: "synced", health: "degraded" });
    await ran("ok");
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "synced", health: "healthy" });
    writeFileSync(f, kept);
    await round();
  });

  it("a release a revision ahead of its labels: observedRevision, progressing; the agent's label is a difference", async () => {
    install("clock", 3, "openclaw");
    await round();
    expect(release("clock")).toMatchObject({ revision: 3, observedRevision: 2, sync: "out-of-sync", health: "progressing" });
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "out-of-sync", reason: "ObjectModified", message: "written for revision 2, not 3" });
    install("clock", 2, "openclaw");
    await round();
    expect(release("clock").observedRevision).toBeUndefined();
  });

  it("a Ready part whose proof cannot be read keeps its last reading for an hour, then is unknown", async () => {
    const before = (await round()).at;
    const busy = async (c: any) => ({ status: c.type === "automation" ? "unverifiable" : "pass" });
    now -= 1800_000;   // half an hour later
    await round(busy);
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy", readAt: before });
    await round(busy);
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "unknown", health: "unknown" });
    await round();
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy" });
  });

  it("the guard job waits longer for a program than the app does", async () => {
    const { patience } = await import("../server/checks/run.mjs" as any);
    expect(patience(["node", "server/server.mjs"])).toBe(1);
    expect(patience(["node", "server/server.mjs", "--guard-once", "--allow-repair"])).toBe(6);
  });

  it("a part already there at the install (no condition, its step never ran): the guard reads it, Ready, and the chart is read", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    const { "part-auto-daily": _, ...rest } = rec.conditions;
    writeFileSync(f, JSON.stringify({ ...rec, conditions: rest }));
    const d = await round();
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toEqual({ state: "Ready", since: d.at });
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy", readAt: d.at });
    expect(release("clock")).toMatchObject({ sync: "synced", health: "healthy" });
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("a part whose check fails is read again at every round, not after 15 minutes: its todo closes at the first that finds it right", async () => {
    let read = 0;
    const next = async (status: string) => {
      now += 5 * 60_000;
      await guard.guardOnce({ caps: {}, now, run, check: async (c: any) => { if (c.type === "automation") read++; return { status: c.type === "automation" ? status : "pass" }; } });
      return doc().todo.some((t: any) => t.chart === "clock" && t.step === "part-auto-daily");
    };
    now += 3600_000;
    expect(await next("fail")).toBe(true);
    expect(await next("fail")).toBe(true);
    expect(await next("pass")).toBe(false);
    // Right again: the reading is kept for 15 minutes.
    read = 0;
    expect(await next("fail")).toBe(false);
    expect(read).toBe(0);
    await round();
  });

  it("a part no run of the engine applied (an installer did) whose check fails: a drift with its todo, never 'not observed'", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    const { "part-auto-daily": _, ...rest } = rec.conditions;
    writeFileSync(f, JSON.stringify({ ...rec, conditions: rest }));
    await round(async (c: any) => ({ status: c.type === "automation" ? "fail" : "pass" }));
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toBeUndefined();
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "out-of-sync", health: "degraded", reason: "PartDrift" });
    expect(doc().todo).toContainEqual(expect.objectContaining({ chart: "clock", step: "part-auto-daily" }));
    // Applied since (by the todo, or by hand): it passes, Ready, no todo.
    await round();
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toMatchObject({ state: "Ready" });
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy" });
    expect(doc().todo.some((t: any) => t.step === "part-auto-daily")).toBe(false);
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("while the machine installs something, a part with no condition whose check fails is not judged: no drift, no todo, read again after", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    const { "part-auto-daily": _, ...rest } = rec.conditions;
    const guardFile = join(state, "guard", "state.json"), st = JSON.parse(readFileSync(guardFile, "utf8"));
    for (const k of Object.keys(st.parts)) if (k.endsWith("clock/auto-daily")) delete st.parts[k];
    writeFileSync(guardFile, JSON.stringify(st));
    writeFileSync(f, JSON.stringify({ ...rec, conditions: rest }));
    const job = join(state, "jobs", "install-1.json");
    mkdirSync(join(state, "jobs"), { recursive: true });
    writeFileSync(job, JSON.stringify({ state: "running", startedAt: doc().at, server: `${process.pid}-t` }));
    const failing = async (c: any) => ({ status: c.type === "automation" ? "fail" : "pass" });
    await round(failing);
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "unknown", health: "unknown", reason: "NotObserved" });
    expect(doc().todo.some((t: any) => t.step === "part-auto-daily")).toBe(false);
    // The install is over and its check still fails: a drift, with its todo.
    writeFileSync(job, JSON.stringify({ state: "done", startedAt: doc().at }));
    await round(failing);
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "out-of-sync", reason: "PartDrift" });
    expect(doc().todo).toContainEqual(expect.objectContaining({ chart: "clock", step: "part-auto-daily" }));
    rmSync(job);
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("a part whose proof failed when its run ended (ProofFails) is read again: once it passes, it is Ready, no todo", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    writeFileSync(f, JSON.stringify({ ...rec, conditions: { ...rec.conditions, "part-auto-daily": { state: "Failed", reason: "ProofFails", since: "2026-12-07T00:00:00Z" } } }));
    await round(async (c: any) => ({ status: c.type === "automation" ? "fail" : "pass" }));
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"].state).toBe("Failed");
    await round();
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toMatchObject({ state: "Ready" });
    expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy" });
    expect(doc().todo.some((t: any) => t.step === "part-auto-daily")).toBe(false);
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("a part whose apply failed, then applied again by another route: the guard reads its proof, Ready, read at each round", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    for (const [state0, reason] of [["Failed", "ApplyFailed"], ["Failed", "JobFailed"], ["Unknown", "JobLost"], ["Unknown", undefined]] as const) {
      writeFileSync(f, JSON.stringify({ ...rec, conditions: { ...rec.conditions, "part-auto-daily": { state: state0, ...(reason ? { reason } : {}), since: "2026-12-07T00:00:00Z" } } }));
      // Still failing: the condition stays Failed (its reason kept), but the part was read: its readAt is this round's.
      let d = await round(async (c: any) => ({ status: c.type === "automation" ? "fail" : "pass" }));
      expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toMatchObject(state0 === "Failed" ? { state: "Failed", reason } : { state: "Failed", reason: "ProofFails" });
      expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ health: "degraded", readAt: d.at });
      // Unverifiable: nothing changes but when it was read.
      d = await round(async (c: any) => ({ status: c.type === "automation" ? "unverifiable" : "pass" }));
      expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"].state).toBe("Failed");
      expect(obj("clock", "proof/part/auto-daily").readAt).toBe(d.at);
      // Applied again outside this server (the engine's own command): its proof passes, the next round makes it Ready.
      d = await round();
      expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"]).toEqual({ state: "Ready", since: d.at });
      expect(obj("clock", "proof/part/auto-daily")).toMatchObject({ sync: "synced", health: "healthy", readAt: d.at });
      expect(release("clock").health).not.toBe("degraded");
      expect(doc().todo.some((t: any) => t.step === "part-auto-daily")).toBe(false);
    }
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("a part being applied (Running) is not read and keeps its condition", async () => {
    const f = join(state, "charts", "clock", "release.json"), rec = JSON.parse(readFileSync(f, "utf8"));
    writeFileSync(f, JSON.stringify({ ...rec, conditions: { ...rec.conditions, "part-auto-daily": { state: "Running", since: "2026-12-07T00:00:00Z" } } }));
    await round();
    expect(JSON.parse(readFileSync(f, "utf8")).conditions["part-auto-daily"].state).toBe("Running");
    writeFileSync(f, JSON.stringify(rec));
    await round();
  });

  it("an agent removed by hand in the runtime: out of sync and missing; its part is a todo", async () => {
    const f = join(home, ".fake-openclaw-agents.json"), saved = readFileSync(f, "utf8"), n = JSON.parse(saved);
    delete n.__added.clock; writeFileSync(f, JSON.stringify(n));
    // The agent proof of its part fails as well: the check reads the runtime (the guard reads it through `check`).
    await round(async (c: any) => ({ status: c.type === "agent" ? "fail" : "pass" }));
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing", wanted: true, seen: false });
    // The part's check fails too: degraded comes before missing in the release's roll-up.
    expect(release("clock")).toMatchObject({ sync: "out-of-sync", health: "degraded" });
    expect(doc().todo).toContainEqual(expect.objectContaining({ chart: "clock", step: "part-agent-clock", why: "ObjectMissing", needs: "person" }));
    writeFileSync(f, saved);
  });

  it("the runtime cannot tell (a command fails): unknown, NotObserved, never synced", async () => {
    process.env.FAKE_OPENCLAW_FAIL = "agents";
    try { await round(); } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "unknown", reason: "NotObserved" });
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "synced" });
    expect(doc().outside.some((x: any) => x.kind === "agent")).toBe(false);
  });

  it("the refresh after a write reads the runtime now, not at the next round", async () => {
    cron(false);
    const { refreshSystem } = await import("../server/system/refresh.mjs" as any);
    expect(await refreshSystem(now + 1000)).toMatchObject({ written: true });
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ sync: "out-of-sync", seen: "off" });
    cron(true);
  });

  it("a cached write never waits for a fresh one; requests of one kind share one more; an older write never replaces a newer one", async () => {
    const { refreshSystem } = await import("../server/system/refresh.mjs" as any);
    const order: string[] = [];
    cron(false);
    const a = refreshSystem(now + 2000).then((w: any) => { order.push("fresh"); return w; });
    const quick = refreshSystem(now + 3000, { cached: true }).then((w: any) => { order.push("cached"); return w; });
    const b = refreshSystem(now + 3500), c = refreshSystem(now + 4000);
    expect(b).toBe(c);
    expect(await quick).toMatchObject({ written: true });
    expect(await a).toMatchObject({ written: true });
    expect(order).toEqual(["cached", "fresh"]);
    // The fresh one ended after it: what it read is said all the same.
    expect(obj("clock", "automation/clock-daily")).toMatchObject({ seen: "off" });
    expect(await c).toMatchObject({ written: true });
    cron(true);
    // The queued write took the latest time.
    expect(doc().at).toBe(new Date(now + 4000).toISOString());
    // A slow observation started first, a fast one after: the first does not write over the second.
    let release: () => void = () => {};
    const slow = D.writeSystem({ guard: { proofs: {} }, now: now + 5000, observe: () => new Promise(res => { release = () => res({ agents: U, automations: U, skills: U }); }) });
    const fast = await D.writeSystem({ guard: { proofs: {} }, now: now + 6000, cached: true });
    expect(fast).toMatchObject({ written: true });
    release();
    expect(await slow).toMatchObject({ written: false, stale: true });
    expect(doc().at).toBe(new Date(now + 6000).toISOString());
  });
  it("a write that was reading while the machine was renamed never lands", async () => {
    const toml = join(home, ".config/alta/system.toml"), was = readFileSync(toml, "utf8"), before = readFileSync(docPath, "utf8");
    const w = await D.writeSystem({ guard: { proofs: {} }, now: now + 6500, observe: async () => { writeFileSync(toml, 'target = "renamed"\n'); return { agents: U, automations: U, skills: U }; } });
    writeFileSync(toml, was);
    expect(w).toMatchObject({ written: false, stale: true });
    expect(readFileSync(docPath, "utf8")).toBe(before);
  });

  it("cached: the last observation the server holds, with no call to the runtime; readAt is when it was read", async () => {
    const before = calls(home).length;
    const w = await D.writeSystem({ guard: { proofs: {} }, now: now + 7000, cached: true });
    expect(w.written).toBe(true);
    expect(calls(home).length).toBe(before);
    expect(obj("clock", "agent/clock").readAt).not.toBe(w.doc.at);
  });

  it("cached reads the last observation any process kept on disk: an app just started says what the guard last saw", async () => {
    await D.writeSystem({ guard: { proofs: {} }, now: now + 7500 });
    const f = D.observedPath(), kept = readFileSync(f, "utf8");
    expect(statSync(f).mode & 0o777).toBe(0o600);
    expect(Object.keys(JSON.parse(kept))).toContain("openclaw");
    // What the file holds is what a cached write goes by, whichever process observed (the guard's job, this server).
    await D.writeSystem({ guard: { proofs: {} }, now: now + 8000, cached: true });
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "synced" });
    expect(obj("clock", "agent/clock").reason).not.toBe("NotObserved");
    // Nothing kept yet (no observation ever): not observed, never synced.
    writeFileSync(f, "{}");
    await D.writeSystem({ guard: { proofs: {} }, now: now + 9000, cached: true });
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "unknown", reason: "NotObserved" });
    writeFileSync(f, kept);
  });

  it("another process observed while this one was still reading: the newest observation is written, not the one before an agent was there", async () => {
    await D.writeSystem({ guard: { proofs: {} }, now: now + 9500 });
    const f = D.observedPath(), kept = JSON.parse(readFileSync(f, "utf8"));
    // The guard observed before the agent was made; the app, after, while the guard still read the sign-ins (a minute).
    const w = await D.writeSystem({ guard: { proofs: {} }, now: now + 9600, observe: async () => {
      setImmediate(() => writeFileSync(f, JSON.stringify({ ...kept, openclaw: { ...kept.openclaw, at: new Date(Date.now() + 1000).toISOString() } })));
      return { agents: [], automations: [], skills: [] };
    } });
    expect(w.written).toBe(true);
    expect(obj("clock", "agent/clock")).toMatchObject({ sync: "synced" });
    // Nobody observed since: its own reading stands, and an agent that is gone is missing.
    writeFileSync(f, JSON.stringify(kept));
    await D.writeSystem({ guard: { proofs: {} }, now: now + 9700, observe: async () => ({ agents: [], automations: [], skills: [] }) });
    expect(obj("clock", "agent/clock")).toMatchObject({ reason: "ObjectMissing" });
    writeFileSync(f, JSON.stringify(kept));
  });

  it("on Hermes: the same comparison, files only; an unlabelled profile is outside", async () => {
    const HH = join(home, ".hermes");
    mkdirSync(join(HH, "hermes-agent"), { recursive: true });
    writeFileSync(join(HH, "hermes-agent", "install-stamp.json"), JSON.stringify({ displayVersion: "1.0.8" }));
    writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { default: "x", provider: "auto" } }));
    mkdirSync(join(HH, "profiles", "mine"), { recursive: true });
    writeFileSync(join(HH, "profiles", "mine", "config.yaml"), JSON.stringify({ model: { default: "x" } }));
    install("hello", 1, "hermes");
    await render("hermes", "hello", "hello");
    await round();
    expect(obj("hello", "agent/hello")).toMatchObject({ sync: "synced", health: "healthy" });
    expect(doc().outside).toEqual(expect.arrayContaining([{ kind: "agent", id: "mine" }]));
    rmSync(join(HH, "profiles", "hello"), { recursive: true, force: true });
    await round(async (c: any) => ({ status: c.type === "agent" ? "fail" : "pass" }));
    expect(obj("hello", "agent/hello")).toMatchObject({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing" });
  });
});

describe("a core agent's job, named by the engine", () => {
  it("alta:agent-<agent>:<slug> is the chart's <agent>-<slug>; its on or off is the engine's, not compared", () => {
    const seen = { agents: [], skills: [], automations: [{ key: "alta:agent-guardian:night-plan", agent: "guardian", state: "on" as const }] };
    const owner = { chart: "core-agents", revision: 1 };
    expect(compareObject({ kind: "automation", local: "guardian-night-plan", on: false }, seen as any, owner)).toEqual({ sync: { status: "synced" }, read: true });
    // No `seen` without its `wanted`: the document's check refuses a synced object whose two differ (system.diff).
    expect(compareObject({ kind: "automation", local: "reviewer-daily", on: false }, seen as any, owner)).toMatchObject({ missing: true });
  });
});
