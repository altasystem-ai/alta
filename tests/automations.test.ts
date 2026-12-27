// Automations (RFC "Automations"; alta-runtime §3.6; runs-routes-checks, "Automations"): the pure rules
// (core/automations/automation.ts: a `when`, the times of a week, what a runtime says made safe, a project's text, the
// demo file), then the OpenClaw adapter's four automation verbs on the fake `openclaw cron` (tests/fakes,
// ALTA_SANDBOX=1). A temporary home: nothing touches the real ~/.openclaw. The routes are tested in
// automations-server.test.ts.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import * as A from "../core/automations/automation";

const ROOT = join(import.meta.dirname, "..");

describe("when an automation runs", () => {
  it("accepts a cron of five fields with its zone, an interval, one time; refuses the rest", () => {
    for (const w of [{ cron: "0 9 * * *" }, { cron: "*/15 6-18 * * 1-5", tz: "Europe/Paris" }, { cron: "0 8 1,15 * 0,7" }, { every: "30m" }, { every: "2h" }, { every: "1d" }, { at: "2027-01-15T09:00:00+01:00" }])
      expect(A.whenProblems(w), JSON.stringify(w)).toEqual([]);
    for (const w of [null, {}, { cron: "0 9 * *" }, { cron: "60 9 * * *" }, { cron: "0 9 * * mon" }, { cron: "0 9 * * *", tz: "Not/AZone" }, { cron: "0 9 * * *", every: "1h" }, { every: "0m" }, { every: "90s" }, { at: "tomorrow" }, { at: "2027-01-15T09:00:00" }])
      expect(A.whenProblems(w).length, JSON.stringify(w)).toBeGreaterThan(0);
  });

  it("says the times of a week in the automation's zone, summer and winter", () => {
    // Paris is UTC+1 in December and UTC+2 in July.
    const week = (from: string, to: string, when: A.When, o = {}) => A.times(when, new Date(from), new Date(to), o);
    expect(week("2026-12-21T00:00:00Z", "2026-12-23T00:00:00Z", { cron: "30 7 * * *", tz: "Europe/Paris" })).toEqual(["2026-12-21T06:30:00.000Z", "2026-12-22T06:30:00.000Z"]);
    expect(week("2026-07-06T00:00:00Z", "2026-07-07T00:00:00Z", { cron: "30 7 * * *", tz: "Europe/Paris" })).toEqual(["2026-07-06T05:30:00.000Z"]);
    // Monday only; a cron with no zone is read in the zone given.
    expect(week("2026-12-21T00:00:00Z", "2026-12-29T00:00:00Z", { cron: "0 6 * * 1" }, { zone: "Europe/Paris" })).toEqual(["2026-12-21T05:00:00.000Z", "2026-12-28T05:00:00.000Z"]);
    // Every hour from 6 to 18: thirteen a day.
    expect(week("2026-12-21T00:00:00Z", "2026-12-22T00:00:00Z", { cron: "0 6-18 * * *", tz: "UTC" })).toHaveLength(13);
    // A day of the month or a day of the week, when both are given.
    expect(week("2026-12-01T00:00:00Z", "2026-12-08T00:00:00Z", { cron: "0 0 1 * 5", tz: "UTC" })).toEqual(["2026-12-01T00:00:00.000Z", "2026-12-04T00:00:00.000Z"]);
    // A zone half an hour off.
    expect(week("2026-12-21T00:00:00Z", "2026-12-22T00:00:00Z", { cron: "0 9 * * *", tz: "Asia/Kolkata" })).toEqual(["2026-12-21T03:30:00.000Z"]);
  });

  it("runs once a day on the days the clock changes, as the runtimes do", () => {
    const paris = (day: string, cron: string) => A.times({ cron, tz: "Europe/Paris" }, new Date(`${day}T00:00:00Z`), new Date(`${day}T06:00:00Z`)).map(x => x.slice(11, 16));
    // 25 October: 02:30 comes twice, the first counts. An automation of every hour runs in both.
    expect(paris("2026-10-25", "30 2 * * *")).toEqual(["00:30"]);
    expect(paris("2026-10-25", "0 3 * * *")).toEqual(["02:00"]);
    expect(paris("2026-10-25", "0 * * * *")).toHaveLength(6);
    // 28 March: there is no 02:30, it runs when the clock jumps to 03:00.
    expect(paris("2027-03-28", "30 2 * * *")).toEqual(["01:00"]);
    expect(paris("2027-03-28", "30 2 * * 1")).toEqual([]);
    expect(paris("2027-03-28", "0 3 * * *")).toEqual(["01:00"]);
    expect(A.times({ cron: "30 2 * * *", tz: "Europe/Paris" }, new Date("2026-10-19T00:00:00Z"), new Date("2026-10-26T00:00:00Z"))).toHaveLength(7);
  });

  it("counts an interval from its next run, says one time once, and caps a list", () => {
    const from = new Date("2026-12-21T00:00:00Z"), to = new Date("2026-12-21T06:00:00Z");
    expect(A.times({ every: "2h" }, from, to, { anchor: "2026-12-21T01:00:00Z" })).toEqual(["2026-12-21T01:00:00.000Z", "2026-12-21T03:00:00.000Z", "2026-12-21T05:00:00.000Z"]);
    expect(A.times({ every: "2h" }, from, to)).toEqual([]);
    expect(A.times({ at: "2026-12-21T05:00:00Z" }, from, to)).toEqual(["2026-12-21T05:00:00.000Z"]);
    expect(A.times({ at: "2026-12-22T05:00:00Z" }, from, to)).toEqual([]);
    expect(A.times({ cron: "* * * * *", tz: "UTC" }, from, new Date("2026-12-23T00:00:00Z"))).toHaveLength(A.MAX_TIMES);
    // A week of an automation that runs every five minutes is whole.
    expect(A.times({ cron: "*/5 * * * *", tz: "UTC" }, from, new Date("2026-12-28T00:00:00Z"))).toHaveLength(2016);
    expect(A.times({ cron: "0 9 * * *" }, to, from)).toEqual([]);
    expect(A.timesBefore({ cron: "0 6 * * 1", tz: "UTC" }, new Date("2026-12-22T00:00:00Z"), 3)).toEqual(["2026-12-21T06:00:00.000Z", "2026-12-14T06:00:00.000Z", "2026-12-07T06:00:00.000Z"]);
  });
});

describe("what a runtime says, made safe", () => {
  it("keeps the fields it knows, one by one", () => {
    expect(A.runtimeAutomation({ key: "alta-1", agent: "main", title: "  Morning\n point ", when: { cron: "30 7 * * *" }, text: "Say hello", state: "on", next: "2026-12-22T06:30:00Z",
      lastRun: { at: "2026-12-21T06:30:00Z", status: "ok", ms: 1200.4 }, running: true, deliver: true, more: 1 }))
      .toEqual({ key: "alta-1", agent: "main", title: "Morning point", when: { cron: "30 7 * * *" }, text: "Say hello", state: "on", next: "2026-12-22T06:30:00.000Z", lastRun: { at: "2026-12-21T06:30:00.000Z", status: "ok", ms: 1200 }, running: true, deliver: true });
    expect(A.runtimeAutomation({ key: "k", state: "maybe", when: { cron: "bad" }, lastRun: { at: "x" }, owner: { chart: "brief", revision: 2, space: "bakery" } })).toEqual({ key: "k", owner: { chart: "brief", revision: 2, space: "bakery" }, state: "unknown" });
    expect(A.runtimeAutomation({ key: "bad key" })).toBeNull();
    expect(A.runtimeRun({ at: "2026-12-21T06:30:00Z", status: "weird", summary: "a\nb", session: "agent:main:cron:1" })).toEqual({ at: "2026-12-21T06:30:00.000Z", status: "unknown", summary: "a b", session: "agent:main:cron:1" });
    expect(A.runtimeRun({ status: "ok" })).toBeNull();
  });

  it("names an automation in a route by its key, and back", () => {
    for (const key of ["alta-1f2e3d", "briefing.morning", "bakery--weekly", "0b7e1c2a-brief"]) expect(A.keyOfId(A.automationId(key))).toBe(key);
    for (const bad of ["", "!!", A.automationId("bad key"), 3]) expect(A.keyOfId(bad)).toBeNull();
  });

  it("frames a project's context before the instruction, and gives the instruction back", () => {
    const text = A.withProject("Check the links.", "Project: Site\n\nInstructions…", "/Users/maya/code/site");
    expect(text.startsWith("<session-context>\nProject: Site")).toBe(true);
    expect(text).toContain("Folder of the project: /Users/maya/code/site. Work there.");
    expect(A.instructionOf(text)).toBe("Check the links.");
    expect(A.instructionOf("Check the links.")).toBe("Check the links.");
  });
});

describe("the demo's automations", () => {
  const doc = JSON.parse(readFileSync(join(ROOT, "content/demo/automations.demo.json"), "utf8"));
  it("is a well-formed file, and a file with a problem says where", () => {
    expect(A.checkAutomationsDemo(doc)).toEqual([]);
    const bad = structuredClone(doc);
    bad.automations[0].automation.next = "2026-12-21T00:00:00Z";
    bad.automations[1].runs[0].at = "2026-12-21T00:00:00Z";
    bad.automations[2].automation.space = "elsewhere";
    expect(A.checkAutomationsDemo(bad)).toEqual(["automations[0].automation: no next nor lastRun, the demo says them", "automations[1].runs: [{ status, ms?, summary? }]", "automations[2].automation.space: bakery"]);
  });
});

// ---------------------------------------------------------------- the adapter, on the fake OpenClaw

const home = mkdtempSync(join(tmpdir(), "alta-automations-"));
const JOBS = [
  { id: "0b7e1c2a-brief", declarationKey: "briefing.morning", name: "Morning brief", agentId: "main", enabled: true, schedule: { kind: "cron", expr: "45 6 * * *", tz: "Europe/Paris" },
    payload: { kind: "agentTurn", message: "Write the brief." }, delivery: { mode: "announce", channel: "last" }, state: { nextRunAtMs: Date.UTC(2026, 11, 22, 5, 45), lastRunAtMs: Date.UTC(2026, 11, 21, 5, 45), lastRunStatus: "ok", lastDurationMs: 95000 } },
  { id: "5d1f9e40-hand", name: "Made by hand", agentId: "helper", enabled: false, schedule: { kind: "every", everyMs: 7200000 }, payload: { kind: "agentTurn", message: "Look." }, delivery: { mode: "none" }, state: { lastRunAtMs: Date.UTC(2026, 11, 20, 8), lastRunStatus: "error", runningAtMs: 5 } },
  { id: "31-night", declarationKey: "alta:guardian:night-plan", name: "Night plan", agentId: "main", enabled: true, schedule: { kind: "cron", expr: "0 18 1 * *" } },
  { id: "77aa-stream", name: "A stream", agentId: "main", enabled: true, schedule: { kind: "stream", command: ["tail"] } },
];
const RUNS = { "0b7e1c2a-brief": [
  { ts: Date.UTC(2026, 11, 20, 5, 46), jobId: "0b7e1c2a-brief", action: "finished", status: "error", error: "the tablet\ndid not answer", runAtMs: Date.UTC(2026, 11, 20, 5, 45), durationMs: 4000 },
  { ts: Date.UTC(2026, 11, 21, 5, 47), jobId: "0b7e1c2a-brief", action: "finished", status: "ok", summary: "Sent.", runAtMs: Date.UTC(2026, 11, 21, 5, 45), durationMs: 95000, sessionKey: "agent:main:cron:0b7e1c2a-brief:run:2" },
  { ts: Date.UTC(2026, 11, 19, 5, 45), jobId: "0b7e1c2a-brief", action: "finished", status: "skipped" },
] };
Object.assign(process.env, sandboxEnv(home, { FAKE_OPENCLAW_CRON: JSON.stringify(JOBS), FAKE_OPENCLAW_CRON_RUNS: JSON.stringify(RUNS) }));
const R = await import("../server/runtimes/index.mjs" as any);
const call = (verb: string, input: any) => R.call("openclaw", verb, input, "apply");

describe("the automation verbs on OpenClaw", () => {
  it("answers the four verbs", () => {
    for (const v of A.AUTOMATION_VERBS) expect(R.answers("openclaw", v, "apply"), v).toBe(true);
  });

  it("automation.list: every job, its schedule as a `when`, its text, its state and its runs' ends", async () => {
    const r = await call("automation.list", {});
    expect(r.automations).toEqual([
      { key: "briefing.morning", agent: "main", fixed: true, title: "Morning brief", when: { cron: "45 6 * * *", tz: "Europe/Paris" }, text: "Write the brief.", state: "on", next: "2026-12-22T05:45:00.000Z",
        lastRun: { at: "2026-12-21T05:45:00.000Z", status: "ok", ms: 95000 }, deliver: true },
      { key: "5d1f9e40-hand", agent: "helper", title: "Made by hand", when: { every: "2h" }, text: "Look.", state: "off", lastRun: { at: "2026-12-20T08:00:00.000Z", status: "failed" }, running: true, deliver: false },
      { key: "alta:guardian:night-plan", agent: "main", fixed: true, title: "Night plan", when: { cron: "0 18 1 * *" }, state: "on" },
      { key: "77aa-stream", agent: "main", title: "A stream", state: "on" },
    ]);
    expect(r.automations.map(A.runtimeAutomation)).toEqual(r.automations);
  });

  it("automation.runs: the runs of one job, the newest first; an unknown key is said", async () => {
    const r = await call("automation.runs", { key: "briefing.morning", n: 2 });
    expect(r.runs).toEqual([
      { at: "2026-12-21T05:45:00.000Z", status: "ok", ms: 95000, summary: "Sent.", session: "agent:main:cron:0b7e1c2a-brief" },
      { at: "2026-12-20T05:45:00.000Z", status: "failed", ms: 4000, summary: "the tablet did not answer" },
    ]);
    expect((await call("automation.runs", { key: "briefing.morning" })).runs).toHaveLength(3);
    expect(await call("automation.runs", { key: "nope" })).toMatchObject({ code: "NoAutomation" });
    expect(await call("automation.runs", { key: "briefing.morning", n: 0 })).toMatchObject({ code: "BadInput" });
  });

  it("automation.write makes an automation on, under a key of its own, then changes it; automation.remove removes it", async () => {
    const made = await call("automation.write", { agent: "main", title: "Morning point", when: { cron: "30 7 * * *", tz: "Europe/Paris" }, text: "Say the orders of the day.", deliver: true });
    expect(made.key).toMatch(/^alta-[0-9a-f]{10}$/);
    const add = calls(home).filter(c => c.argv[0] === "cron" && c.argv[1] === "add").at(-1)!.argv;
    expect(add).toEqual(["cron", "add", "--declaration-key", made.key, "--name", "Morning point", "--agent", "main", "--cron", "30 7 * * *", "--tz", "Europe/Paris", "--message", "Say the orders of the day.", "--session", "isolated", "--announce", "--json"]);
    const one = async () => (await call("automation.list", {})).automations.find((a: any) => a.key === made.key);
    expect(await one()).toEqual({ key: made.key, agent: "main", title: "Morning point", when: { cron: "30 7 * * *", tz: "Europe/Paris" }, text: "Say the orders of the day.", state: "on", deliver: true });

    expect(await call("automation.write", { key: made.key, agent: "helper", title: "Point", when: { every: "1d" }, text: "Shorter.", deliver: false })).toEqual({ key: made.key });
    expect(await one()).toEqual({ key: made.key, agent: "helper", title: "Point", when: { every: "1d" }, text: "Shorter.", state: "on", deliver: false });
    expect(await call("automation.write", { agent: "main", title: "Once", when: { at: "2027-01-15T08:00:00Z" }, text: "Remind." })).toMatchObject({ key: expect.stringMatching(/^alta-/) });
    expect(calls(home).at(-1)!.argv).toEqual(expect.arrayContaining(["--at", "2027-01-15T08:00:00.000Z", "--keep-after-run", "--no-deliver"]));

    expect(await call("automation.remove", { key: made.key })).toEqual({});
    expect(await one()).toBeUndefined();
    expect(await call("automation.remove", { key: made.key })).toMatchObject({ code: "NoAutomation" });
  });

  it("refuses what it cannot keep, and never writes an automation a chart made", async () => {
    const ok = { agent: "main", title: "T", when: { cron: "0 9 * * *" }, text: "Do." };
    for (const bad of [{ ...ok, title: "" }, { ...ok, title: "--force" }, { ...ok, text: " " }, { ...ok, agent: "Bad Agent" }, { ...ok, when: { cron: "0 9 * *" } }, { ...ok, when: {} }])
      expect(await call("automation.write", bad), JSON.stringify(bad)).toMatchObject({ code: "BadInput" });
    mkdirSync(join(home, ".openclaw"), { recursive: true });
    writeFileSync(join(home, ".openclaw", "alta-owners.json"), JSON.stringify({ agents: {}, automations: { "briefing.morning": { chart: "brief", revision: 1 } }, skills: {} }));
    expect((await call("automation.list", {})).automations[0].owner).toEqual({ chart: "brief", revision: 1 });
    const before = calls(home).length;
    expect(await call("automation.write", { ...ok, key: "briefing.morning" })).toMatchObject({ code: "ChartOwned" });
    expect(await call("automation.remove", { key: "briefing.morning" })).toMatchObject({ code: "ChartOwned" });
    // A job of the engine's own install bears no label on a real machine: its key says whose it is.
    expect(await call("automation.write", { ...ok, key: "alta:guardian:night-plan" })).toMatchObject({ code: "ChartOwned" });
    expect(await call("automation.remove", { key: "alta:guardian:night-plan" })).toMatchObject({ code: "ChartOwned" });
    expect(calls(home).slice(before).map(c => c.argv[1])).toEqual(["list", "list", "list", "list"]);
  });

  it("writes and removes a project's automation for the chart whose label it bears, and for no other (RFC 0047)", async () => {
    const owner = { chart: "project-review", revision: 1, space: "atelier", project: "site" }, key = "atelier--site--weekly-review";
    const input = { key, owner, agent: "main", title: "Weekly review", when: { cron: "30 8 * * 1" }, text: "Review.", deliver: false };
    const one = async () => (await call("automation.list", {})).automations.find((a: any) => a.key === key);
    expect(await call("automation.write", input)).toEqual({ key });
    expect(await one()).toMatchObject({ title: "Weekly review", state: "on", owner });
    // The next revision of the same instance writes it again; another project, another chart or the owner's page never.
    expect(await call("automation.write", { ...input, owner: { ...owner, revision: 2 }, text: "Review again." })).toEqual({ key });
    expect(await one()).toMatchObject({ text: "Review again.", owner: { ...owner, revision: 2 } });
    for (const other of [{ ...owner, project: "app" }, { ...owner, chart: "other" }, undefined]) {
      expect(await call("automation.write", { ...input, owner: other }), JSON.stringify(other)).toMatchObject({ code: "ChartOwned" });
      expect(await call("automation.remove", { key, ...(other ? { owner: other } : {}) }), JSON.stringify(other)).toMatchObject({ code: "ChartOwned" });
    }
    expect(await call("automation.remove", { key, owner })).toEqual({});
    expect(await one()).toBeUndefined();
    expect(JSON.parse(readFileSync(join(home, ".openclaw", "alta-owners.json"), "utf8")).automations[key]).toBeUndefined();
    // Gone already: removing it again for its chart is done.
    expect(await call("automation.remove", { key, owner })).toEqual({});
  });
});

describe("what the server answers while a runtime changes (server/automations/store.mjs)", () => {
  const AT = "2027-01-15T08:00:00.000Z";
  async function store() {
    const { createAutomations } = await import("../server/automations/store.mjs" as any);
    const job = { key: "links", agent: "main", title: "Links", when: { every: "1d" }, state: "on", text: "Check." };
    const rt = { state: "on", runs: [] as object[], held: undefined as Promise<void> | undefined };
    const automations = createAutomations({
      home: mkdtempSync(join(tmpdir(), "alta-automations-")),
      spaces: { list: () => [], instancesOf: () => [], systemChart: () => null, projectsOf: () => [] },
      runtime: {
        machine: () => "openclaw", answers: () => true,
        call: async (_: string, verb: string, input: any) => {
          if (verb === "automation.set") { rt.state = input.state; return { ok: true }; }
          if (verb === "automation.runs") return { runs: rt.runs };
          const answer = { automations: [{ ...job, state: rt.state }] };
          await rt.held;
          return answer;
        },
      },
    });
    return { rt, automations, id: A.automationId("links") };
  }

  it("a run that ended after the list was read is the last run of the row", async () => {
    const { rt, automations, id } = await store();
    expect((await automations.get(id)).automation.lastRun).toBeUndefined();
    rt.runs = [{ at: AT, status: "ok", ms: 1200 }];
    expect((await automations.get(id)).automation.lastRun).toEqual({ at: AT, status: "ok", ms: 1200 });
  });

  it("one the engine paused for a slow AI of the machine says so, while it is off", async () => {
    const { createAutomations } = await import("../server/automations/store.mjs" as any);
    const home = mkdtempSync(join(tmpdir(), "alta-automations-")), dir = join(home, ".local/state/alta/bootstrap");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "paused-automations.json"), JSON.stringify({ reason: "slow-ai", keys: ["alta:agent-guardian:night-plan"] }));
    let state = "off";
    const automations = createAutomations({
      home, spaces: { list: () => [], instancesOf: () => [], systemChart: () => null, projectsOf: () => [] },
      runtime: { machine: () => "openclaw", answers: () => true, call: async (_: string, verb: string) => verb === "automation.runs" ? { runs: [] }
        : { automations: ["alta:agent-guardian:night-plan", "alta:improve:daily"].map(key => ({ key, agent: "main", state })) } },
    });
    const paused = async (key: string) => (await automations.get(A.automationId(key))).automation.paused;
    expect([await paused("alta:agent-guardian:night-plan"), await paused("alta:improve:daily")]).toEqual(["slow-ai", undefined]);
    state = "on";
    await new Promise(r => setTimeout(r, 3100));
    expect(await paused("alta:agent-guardian:night-plan")).toBeUndefined();
  });

  it("a list asked for before a change is never kept after it", async () => {
    const { rt, automations, id } = await store();
    let go = () => {};
    rt.held = new Promise<void>(r => { go = r; });
    const before = automations.list({ space: "default" });
    await new Promise(r => setTimeout(r, 10));
    rt.held = undefined;
    expect((await automations.turn(id, "off")).automation.state).toBe("off");
    go();
    await before;
    expect((await automations.list({ space: "default" })).automations[0].state).toBe("off");
  });
});
