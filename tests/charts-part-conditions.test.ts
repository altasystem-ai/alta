// The parts' conditions (docs/standards/alta-chart-extensions-0.2.md §14, `conditions["part-<id>"]`), written by the run engine as
// a part's install step runs (server/charts/conditions.mjs, server/runs/engine.mjs `onStart`/`onEnd` with the plan's
// tag): Running at the start, Ready when the step's proof passes, Failed with its reason otherwise; a run again after
// Failed starts over; nothing for a need, a value or a sign-in step; the machine's document reads them. In a temporary
// home with the fakes, ALTA_SANDBOX=1; the proofs are fakes, no repair runs.
import { releaseFile } from "./helpers/releases";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { nextCondition, PART_CONDITION_KEY } from "../core/charts/conditions";
import { writeShape } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const CHART = {
  schema: "alta.chart/engine", id: "night-desk", version: "1.0.0", kind: "agent",
  title: { en: "Night desk", fr: "Bureau de nuit" }, summary: { en: "A desk.", fr: "Un bureau." },
  needs: { mind: {} },
  agents: [{ id: "keeper", name: { en: "Keeper", fr: "Gardien" }, files: [], model: "need:mind", permissions: { tools: { allow: [], deny: [] } } }],
  automations: [{ key: "nightly", title: { en: "Every night", fr: "Chaque nuit" }, agent: "keeper", schedule: { daily: "22:00" }, message: "m.md", spends: "model" }],
  parts: [
    { id: "agent", title: { en: "Add the keeper", fr: "Ajouter le gardien" }, do: "agent.create", args: { agent: "keeper" }, proof: [{ type: "agent", id: "keeper" }] },
    { id: "schedule", title: { en: "Turn on the night round", fr: "Allumer la ronde de nuit" }, do: "automation.enable", args: { key: "nightly" }, proof: [{ type: "automation", key: "nightly", enabled: true }] },
  ],
  proofs: { ready: [], alive: [{ id: "kept", check: { type: "agent", id: "keeper" } }] },
};
const relFile = join(HOME, ".local/state/alta/charts/night-desk/release.json");
const rel = () => JSON.parse(readFileSync(relFile, "utf8"));

function install(extra: Record<string, unknown> = {}) {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeShape(folder, CHART);
  mkdirSync(join(relFile, ".."), { recursive: true });
  writeFileSync(relFile, JSON.stringify({ chart: "night-desk", version: "1.0.0", revision: 1, digest: "x", values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: {}, folder, render: {}, bindings: { mind: "claude" }, reason: "install", ...extra }));
}

const QUEST = { uid: "core.night-desk.install" };
const step = (id: string) => ({ id, kind: "action", run: { do: "agent.create", args: {} }, check: { type: "agent", id: "keeper" } });
const pass = async () => ({ status: "pass" });
const fail = async () => ({ status: "fail" });

describe("the parts' conditions, written by the run engine", () => {
  let C: any, D: any, J: any, R: any;
  beforeAll(async () => {
    install();
    C = await import("../server/charts/conditions.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
    J = await import("../server/lib/jobs.mjs" as any);
    R = await import("../server/lib/releases.mjs" as any);
  });

  it("a reading made before the chart was removed and added again says nothing of the new install", () => {
    const at = "2026-12-07T13:00:00.000Z", key = "night-desk/agent";
    const part = (installedAt: string, replaced?: unknown) => {
      const d = D.buildDocument({ target: "m-test01", at, guard: { proofs: {}, parts: { [key]: { status: "ok", lastAt: Date.parse("2026-12-07T12:00:00Z"), checks: ["pass"] } } },
        releases: [{ record: { ...rel(), installedAt, ...(replaced ? { replaced } : {}) }, chart: CHART, raw: CHART, chosen: {} }] });
      return d.releases[0].objects.find((o: any) => o.id.endsWith("part/agent"));
    };
    expect(part("2026-12-07T11:00:00Z")).toMatchObject({ sync: "synced" });
    expect(part("2026-12-07T12:30:00Z")).toMatchObject({ sync: "unknown", reason: "NotObserved" });
    // A new revision of the same install (a value changed): its last reading stands until the next one.
    expect(part("2026-12-07T12:30:00Z", { revision: 1, version: "1.0.0" })).toMatchObject({ sync: "synced" });
  });

  it("the keys: a part step only, of an installed chart's install, rollback or `from` quest", () => {
    expect(C.partTag(QUEST, step("part-agent"))).toEqual({ chart: "night-desk", step: "part-agent", revision: 1, check: { type: "agent", id: "keeper" } });
    expect(C.partTag({ uid: "core.night-desk.rollback" }, step("part-schedule"))).toMatchObject({ step: "part-schedule" });
    expect(C.partTag({ uid: "core.wake", from: { chart: "night-desk" } }, step("part-agent"))).toMatchObject({ chart: "night-desk" });
    // The bind of a need into the runtime is a part step: `part-bind-need-<need>`.
    expect(C.partTag(QUEST, step("part-bind-need-mind"))).toMatchObject({ step: "part-bind-need-mind" });
    // No key for a need, a value or a sign-in step, a part the chart does not have, a quest of no chart.
    for (const id of ["need-mind", "value-rushes", "signin-claude", "ready-1", "consent", "part-nope"]) expect(C.partTag(QUEST, step(id))).toBeNull();
    expect(C.partTag({ uid: "core.other.install" }, step("part-agent"))).toBeNull();
    expect(C.partTag({ uid: "core.wake" }, step("part-agent"))).toBeNull();
    expect(PART_CONDITION_KEY.test("need-mind")).toBe(false);
  });

  it("a skill proof is read when the part ends: the runtime's own list answers (never left Unknown)", async () => {
    const tag = { ...C.partTag(QUEST, step("part-agent")), check: { type: "skill", name: "no-such-skill" } };
    await C.partEnded(tag, { state: "ok" });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Failed", reason: "ProofFails" });
    install();
  });

  it("a part runs: Running; its proof passes: Ready", async () => {
    const tag = C.partTag(QUEST, step("part-agent"));
    C.partStarted(tag);
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Running" });
    expect(statSync(relFile).mode & 0o777).toBe(0o600);
    await C.partEnded(tag, { state: "ok" }, { check: pass });
    const c = rel().conditions["part-agent"];
    expect(c.state).toBe("Ready");
    expect(c.reason).toBeUndefined();
    expect(Number.isNaN(Date.parse(c.since))).toBe(false);
    // The rest of the record is kept.
    expect(rel()).toMatchObject({ chart: "night-desk", revision: 1, bindings: { mind: "claude" } });
  });

  it("the server's own proof reads the system map: a module proof passes once the map shows it running", async () => {
    const tag = { ...C.partTag(QUEST, step("part-agent")), check: { type: "module", id: "local-transcription" } };
    const map = join(HOME, ".local/share/galaxy/system-map.json");
    mkdirSync(join(map, ".."), { recursive: true });
    writeFileSync(map, JSON.stringify({ schema: "alta.map/1", installs: [] }));
    await C.partEnded(tag, { state: "ok" });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Failed", reason: "ProofFails" });
    writeFileSync(map, JSON.stringify({ schema: "alta.map/1", installs: [{ module: "local-transcription", state: "running" }] }));
    await C.partEnded(tag, { state: "ok" });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Ready" });
  });

  it("the apply fails: Failed / ApplyFailed; a run again: Running then Ready", async () => {
    const tag = C.partTag(QUEST, step("part-schedule"));
    C.partStarted(tag);
    // Why it stopped is kept with the part, until it runs again.
    await C.partEnded(tag, { state: "failed", error: "O8: no answer from the runtime" });
    expect(rel().conditions["part-schedule"]).toMatchObject({ state: "Failed", reason: "ApplyFailed", detail: "O8: no answer from the runtime" });
    await C.partEnded(tag, { state: "cancelled" });
    expect(rel().conditions["part-schedule"]).toMatchObject({ state: "Failed", reason: "ApplyFailed" });
    C.partStarted(tag);
    expect(rel().conditions["part-schedule"]).toEqual({ state: "Running", since: expect.any(String) });
    await C.partEnded(tag, { state: "ok" }, { check: pass });
    expect(rel().conditions["part-schedule"]).toEqual({ state: "Ready", since: expect.any(String) });
  });

  it("through the Setup route (a quest whose `from` renders the chart): a failed run, then an ok one, is Ready by its proof", async () => {
    const setup = { uid: "core.wake", from: { chart: "night-desk" } };
    const tag = C.partTag(setup, step("part-agent"));
    C.partStarted(tag);
    await C.partEnded(tag, { state: "failed" });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Failed", reason: "ApplyFailed" });
    let read = 0;
    C.partStarted(tag);
    await C.partEnded(tag, { state: "ok" }, { check: async () => { read++; return { status: "pass" }; } });
    expect(read).toBe(1);
    expect(rel().conditions["part-agent"]).toEqual({ state: "Ready", since: expect.any(String) });
  });

  it("the run opened a Terminal window: Running while its program runs, the proof is read only once it ended", async () => {
    const tag = C.partTag(QUEST, step("part-agent"));
    let looks = 0, read = 0;
    // The window's program runs for three looks; the proof would fail before its end, and passes after.
    const open = () => ++looks <= 3;
    const check = async () => { read++; return { status: looks > 3 ? "pass" : "fail" }; };
    const ended = C.partEnded(tag, { state: "ok", result: { window: "w1" } }, { check, open, pollMs: 5 });
    expect(rel().conditions["part-agent"].state).toBe("Running");
    await ended;
    expect(read).toBe(1);
    expect(rel().conditions["part-agent"]).toEqual({ state: "Ready", since: expect.any(String) });
    // A window left open: not a failure, Unknown, and no proof read.
    read = 0;
    await C.partEnded(tag, { state: "ok", result: { window: "w2" } }, { check: async () => { read++; return { status: "fail" }; }, open: () => true, pollMs: 5, waitMs: 30 });
    expect(read).toBe(0);
    expect(rel().conditions["part-agent"].state).toBe("Unknown");
    // A window already closed, or one this server does not know: the proof is read at once, as before.
    await C.partEnded(tag, { state: "ok", result: { window: "w3" } }, { check: fail, open: () => false });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Failed", reason: "ProofFails" });
    await C.partEnded(tag, { state: "ok", result: { window: "w4" } }, { check: pass, open: () => undefined });
    expect(rel().conditions["part-agent"].state).toBe("Ready");
  });

  it("the apply ends well but the proof fails: Failed / ProofFails; unverifiable: Unknown", async () => {
    const tag = C.partTag(QUEST, step("part-agent"));
    await C.partEnded(tag, { state: "ok" }, { check: fail });
    expect(rel().conditions["part-agent"]).toMatchObject({ state: "Failed", reason: "ProofFails" });
    await C.partEnded(tag, { state: "ok" }, { check: async () => ({ status: "unverifiable" }) });
    expect(rel().conditions["part-agent"]).toEqual({ state: "Unknown", since: expect.any(String) });
    await C.partEnded({ ...tag, check: undefined }, { state: "ok" }, { check: pass });
    expect(rel().conditions["part-agent"].state).toBe("Unknown");
    await C.partEnded(tag, { state: "ok" }, { check: pass });
  });

  it("a job left going: Running until it ends; a late failure: Failed / JobFailed", async () => {
    const tag = C.partTag(QUEST, step("part-schedule"));
    const j = J.startJob();
    const done = C.partEnded(tag, { state: "ok", job: j.id }, { check: pass });
    await new Promise(r => setTimeout(r, 20));
    expect(rel().conditions["part-schedule"].state).toBe("Running");
    j.end(false, "the download stopped");
    await done;
    expect(rel().conditions["part-schedule"]).toMatchObject({ state: "Failed", reason: "JobFailed" });
    expect(rel().conditions["part-schedule"].detail).toContain("the download stopped");
    const k = J.startJob();
    const ok = C.partEnded(tag, { state: "ok", job: k.id }, { check: pass });
    k.end(true);
    await ok;
    expect(rel().conditions["part-schedule"].state).toBe("Ready");
  });

  it("`since` stays while the state is the same; another revision, a release being removed: nothing written", async () => {
    expect(nextCondition({ state: "Running", since: "2026-12-01T00:00:00Z" }, "Running", undefined, "2026-12-07T00:00:00Z").since).toBe("2026-12-01T00:00:00Z");
    expect(nextCondition({ state: "Running", since: "2026-12-01T00:00:00Z" }, "Ready", undefined, "2026-12-07T00:00:00Z").since).toBe("2026-12-07T00:00:00Z");
    const before = rel().conditions;
    expect(R.setPartCondition("night-desk", "part-agent", { state: "Failed", reason: "ApplyFailed" }, { revision: 2 })).toBeNull();
    expect(R.setPartCondition("night-desk", "need-mind", { state: "Ready" }, { revision: 1 })).toBeNull();
    expect(R.setPartCondition("night-desk", "part-agent", { state: "Done" }, { revision: 1 })).toBeNull();
    expect(rel().conditions).toEqual(before);
  });

  it("the document reads them: a part Running is progressing, Failed is degraded, and what it creates follows", async () => {
    const tag = C.partTag(QUEST, step("part-agent"));
    const at = "2026-12-07T13:00:00.000Z";
    const doc = () => {
      const record = rel();
      const d = D.buildDocument({ target: "m-test01", at, guard: { proofs: { "night-desk/kept": { failures: 0, incident: null, lastAt: Date.parse(at) } } },
        releases: [{ record, chart: CHART, raw: CHART, chosen: {} }] });
      expect(checkSystem(d)).toEqual([]);
      const r = d.releases[0];
      return { r, by: Object.fromEntries(r.objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o])) };
    };
    C.partStarted(tag);
    let { r, by } = doc();
    expect(r.health).toBe("progressing");
    expect(by["proof/part/agent"]).toMatchObject({ health: "progressing" });
    expect(by["agent/keeper"]).toMatchObject({ health: "progressing" });
    await C.partEnded(tag, { state: "failed", error: "O8: no answer from the runtime" });
    ({ r, by } = doc());
    expect(r.health).toBe("degraded");
    expect(by["proof/part/agent"]).toMatchObject({ health: "degraded", reason: "ApplyFailed", message: "O8: no answer from the runtime" });
    expect(by["agent/keeper"]).toMatchObject({ health: "degraded", reason: "ApplyFailed" });
    C.partStarted(tag);
    await C.partEnded(tag, { state: "ok" }, { check: pass });
    ({ r, by } = doc());
    // Done: its check passed with its step (RFC 0004 4d): listed, synced, until the guard reads it again.
    expect(by["proof/part/agent"]).toMatchObject({ sync: "synced", health: "healthy" });
    expect(by["agent/keeper"]).toMatchObject({ health: "healthy" });
  });
});

// Each test has its own server and home: a chart is added once in each.
describe("the run engine tags a part step's run: through the server, with the fakes", () => {
  let senv: ReturnType<typeof sandboxEnv>;
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const conds = () => JSON.parse(readFileSync(releaseFile(senv.ALTA_USER_HOME, "teaser-editor"), "utf8")).conditions;
  const settle = async (want: (c: any) => boolean) => {
    for (let i = 0; i < 100; i++) { const c = conds(); if (want(c)) return c; await new Promise(r => setTimeout(r, 100)); }
    return conds();
  };

  beforeEach(async () => {
    senv = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
    srv = await launchServer(["--allow-install", "--allow-setup"], { env: senv });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterEach(() => srv?.stop());

  it("a part planned just before the consent is saved, agreed to just after: its condition is written all the same", async () => {
    const add = async () => {
      expect((await post("/api/charts/consent", { id: "teaser-editor" })).status).toBe(200);
      expect((await post("/api/charts/answer", { id: "teaser-editor", value: "rushes", answer: "~/Movies/Alta/inbox" })).status).toBe(200);
      expect((await post("/api/charts/answer", { id: "teaser-editor", need: "mind", provider: "claude" })).status).toBe(200);
    };
    const p = await post("/api/runs/plan", { quest: "core.teaser-editor.install", step: "part-agent-editor", values: {} });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    expect(existsSync(releaseFile(senv.ALTA_USER_HOME, "teaser-editor"))).toBe(false);
    await add();
    expect((await post("/api/runs/run", { planId: p.body.planId, agree: true })).status).toBe(200);
    const c = await settle(x => x["part-agent-editor"] && x["part-agent-editor"].state !== "Running");
    expect(c["part-agent-editor"]).toEqual({ state: "Ready", since: expect.any(String) });
  }, 30_000);
  it("the consent writes no condition; the part's run writes Running, then its proof says Ready", async () => {
    expect((await post("/api/charts/consent", { id: "teaser-editor" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "teaser-editor", value: "rushes", answer: "~/Movies/Alta/inbox" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "teaser-editor", need: "mind", provider: "claude" })).status).toBe(200);
    expect(conds()).toEqual({});
    const p = await post("/api/runs/plan", { quest: "core.teaser-editor.install", step: "part-agent-editor", values: {} });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    // A plan alone writes nothing.
    expect(conds()).toEqual({});
    const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const c = await settle(x => x["part-agent-editor"] && x["part-agent-editor"].state !== "Running");
    expect(c["part-agent-editor"]).toEqual({ state: "Ready", since: expect.any(String) });
    expect(Object.keys(c)).toEqual(["part-agent-editor"]);
  }, 30_000);
});
