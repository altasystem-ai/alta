// What the guard repairs by itself beyond a restart (alta-chart §13, RFC 0074): a service launchd dropped, the
// settings of OpenClaw broken, a disk almost full, Alta's own Postgres, a repair cut in the middle. In a temporary home
// with the fakes and ALTA_SANDBOX=1, as on a Mac (launchctl).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { checkFix, checkProblems } from "../core/steps/checks";
import { calls, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

vi.mock("node:os", async original => { const os = await original<typeof import("node:os")>(); return { ...os, platform: () => "darwin" }; });

const ROOT = join(import.meta.dirname, ".."), FAKES = join(ROOT, "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "npm")].join(":") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const T = Date.parse("2026-12-22T03:00:00Z"), M = 60_000;
const OC = join(HOME, ".openclaw"), CONFIG = join(OC, "openclaw.json");
const GOOD = JSON.stringify({ gateway: { mode: "local" }, note: "good" });
const put = (f: string, text: string, mode = 0o600) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text, { mode }); };
const launchd = (s: object) => put(join(HOME, ".fake-launchd.json"), JSON.stringify({ strict: true, loaded: [], ...s }));
const loaded = () => JSON.parse(readFileSync(join(HOME, ".fake-launchd.json"), "utf8")).loaded;
const register = (id: string, label: string) => put(join(HOME, ".local/state/alta/services", `${id}.json`), JSON.stringify({ id, owner: "alta-os", label, port: 1, since: "2026-12-05T09:00:00Z" }));
const plist = (label: string) => put(join(HOME, "Library/LaunchAgents", `${label}.plist`), "<plist/>");

let guard: any, settings: any, exec: (f: string) => Promise<any>;
beforeAll(async () => {
  exec = async f => (await import(`../server/exec/${f}.mjs`)).default;
  guard = await import("../server/charts/guard.mjs" as any);
  const m = await import("../runtimes/openclaw/exec/settings.mjs" as any);
  Object.assign(m.WAIT, { startMs: 50, everyMs: 10 });
  settings = m.default;
  const c = chartAt(join(ROOT, "engine/chart.json"));
  put(join(HOME, ".local/state/alta/charts/alta-os/release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {}, bindings: { mind: "claude", channel: "telegram", embeddings: "ollama", database: "postgres-own" } }));
  put(join(HOME, ".config/alta/system.toml"), 'target = "m-test01"\n');
});
beforeEach(() => { for (const f of [".openclaw", ".local/state/alta/guard", ".local/state/alta/jobs", ".local/state/alta/runtime", ".local/share/lifecycle", "calls.jsonl"]) rmSync(join(HOME, f), { recursive: true, force: true }); });

describe("service.restart: a service launchd no longer holds", () => {
  const L = "ai.altasystem.gbrain-mcp";
  beforeEach(() => { register("memory", L); rmSync(join(HOME, "Library"), { recursive: true, force: true }); });
  const run = async () => (await exec("service-restart")).run({ id: "memory" }, {});
  it("is loaded again from its own file, and started", async () => {
    launchd({}); plist(L);
    expect(await run()).toEqual({ ok: true });
    expect(loaded()).toEqual([L]);
    expect(calls(HOME).map(c => c.argv[0])).toEqual(["print", "kickstart", "print", "print-disabled", "bootstrap", "kickstart"]);
  });
  it("held by launchd: only restarted", async () => {
    launchd({ loaded: [L] });
    expect(await run()).toEqual({ ok: true });
    expect(calls(HOME).map(c => c.argv[0])).toEqual(["print", "kickstart"]);
  });
  it("frozen, restarted by launchd after the command was given up: done, never loaded a second time", async () => {
    const { WAIT } = await import("../server/exec/service-restart.mjs" as any), was = { ...WAIT };
    Object.assign(WAIT, { commandMs: 700, processMs: 8000, everyMs: 50 });
    try {
      launchd({ loaded: [L], slowMs: 3000 }); plist(L);
      expect(await run()).toEqual({ ok: true });
      expect(calls(HOME).map(c => c.argv[0])).not.toContain("bootstrap");
      Object.assign(WAIT, { processMs: 300 });
      launchd({ loaded: [L], slowMs: 3000, stuck: true });
      expect(await run()).toEqual({ ok: false, error: `${L} did not start again in time` });
    } finally { Object.assign(WAIT, was); }
  });
  it("paused by its owner: left as it is", async () => {
    launchd({ disabled: [L] }); plist(L);
    expect(await run()).toMatchObject({ ok: false, error: expect.stringContaining("paused") });
    expect(loaded()).toEqual([]);
  });
  it("its file gone: says so", async () => {
    launchd({});
    expect(await run()).toMatchObject({ ok: false, error: expect.stringContaining("its file is gone") });
  });
});

describe("runtime.settings: OpenClaw's settings cannot be read", () => {
  it("the last ones it started with take their place, the broken file is kept aside", async () => {
    put(CONFIG, GOOD.slice(0, 12)); put(`${CONFIG}.last-good`, GOOD);
    expect(settings.plan({}, await settings.probe()).blocked).toBeUndefined();
    const r = await settings.run({}, {});
    expect(r).toMatchObject({ ok: true, changed: true });
    expect(readFileSync(CONFIG, "utf8")).toBe(GOOD);
    expect(readFileSync(join(r.aside, "openclaw.json"), "utf8")).toBe(GOOD.slice(0, 12));
    expect(calls(HOME).map(c => c.argv.join(" "))).toContain("gateway restart");
  });
  it("a copy that is broken too, or an empty shell, is passed over", async () => {
    put(CONFIG, ""); put(`${CONFIG}.last-good`, "{}"); put(`${CONFIG}.bak`, GOOD);
    expect(await settings.run({}, {})).toMatchObject({ ok: true });
    expect(readFileSync(CONFIG, "utf8")).toBe(GOOD);
  });
  it("settings that are read, or no copy that works: nothing is done", async () => {
    put(CONFIG, GOOD); put(`${CONFIG}.last-good`, GOOD);
    expect(settings.plan({}, await settings.probe()).blocked.en).toContain("not the cause");
    put(CONFIG, "{"); put(`${CONFIG}.last-good`, "{");
    expect(await settings.run({}, {})).toMatchObject({ ok: false, error: expect.stringContaining("no earlier settings") });
    expect(readFileSync(CONFIG, "utf8")).toBe("{");
  });
});

describe("disk: the check and the cleanup", () => {
  it("the check compares what is free with what is asked, and says it", async () => {
    const { runCheck } = await import("../server/checks/index.mjs" as any);
    const check = (minFreeGb: number, home = HOME) => runCheck({ type: "disk", minFreeGb }, { home, map: null, bridges: null, skills: async () => null });
    expect(await check(0.001)).toMatchObject({ status: "pass", detail: expect.stringMatching(/GB free/) });
    expect(await check(1e9)).toMatchObject({ status: "fail", detail: expect.stringMatching(/GB free, under/) });
    expect(await check(1, join(HOME, "nowhere"))).toMatchObject({ status: "unverifiable" });
    for (const n of [0, -1, 1001, "5", undefined]) expect(checkProblems("x", { type: "disk", minFreeGb: n } as never)).toHaveLength(1);
    expect(checkFix({ type: "disk", minFreeGb: 5 }, { status: "fail" })?.fr).toMatch(/disque est presque plein/);
  });
  it("the engine's own cleanup runs, with constant arguments; without it, nothing to do", async () => {
    const clean = await exec("disk-clean");
    expect(clean.plan({}, await clean.probe()).blocked).toBeDefined();
    expect(await clean.run({}, {})).toMatchObject({ ok: false });
    const { BIN_PATH } = await import("../server/lib/bins.mjs" as any);
    BIN_PATH.push(join(FAKES, "cleanup"));   // the agents' part is installed
    expect(clean.plan({}, await clean.probe()).blocked).toBeUndefined();
    expect(await clean.run({}, {})).toEqual({ ok: true });
    expect(calls(HOME).filter(c => c.bin === "operator-act").map(c => c.argv)).toEqual([["disk-clean", "--json"]]);
    process.env.FAKE_OPERATOR_ACT_FAIL = "disk-clean";
    expect(await clean.run({}, {})).toEqual({ ok: false, error: "operator-act ended with 3" });
    delete process.env.FAKE_OPERATOR_ACT_FAIL;
  });
});

describe("the guard's round", () => {
  /** Rounds five minutes apart, every proof passing but `down`; what ran. */
  const rounds = async (n: number, down: (c: any) => boolean, opts: object = {}) => {
    const ran: string[] = [], rows: any[][] = [];
    for (const f of [".local/state/alta/guard", ".local/share/lifecycle"]) rmSync(join(HOME, f), { recursive: true, force: true });
    for (let i = 0; i < n; i++) rows.push(await guard.guardOnce({ caps: { repair: true }, now: T + i * 5 * M, keep: async () => {}, run: async (r: any) => { ran.push(r.id); return { ok: true }; }, check: async (c: any) => ({ status: down(c) ? "fail" : "pass" }), ...opts }));
    return { ran, rows };
  };
  const openclaw = (c: any) => c.type === "service" && c.id === "openclaw";

  it("the memory's server, Alta's Postgres and a full disk are repaired without asking", async () => {
    expect((await rounds(2, c => c.type === "service" && c.id === "memory")).ran).toEqual(["restart-memory"]);
    expect((await rounds(2, c => c.type === "database")).ran).toEqual(["need-postgres-own-restart"]);
    expect((await rounds(2, c => c.type === "disk", { hasWork: async () => true })).ran).toEqual(["clean-disk"]);
  });
  it("a stopped Postgres of Alta's is seen in the next rounds, not an hour later", async () => {
    const n: number[] = [];
    await rounds(3, () => false, { check: async (c: any) => { if (c.type === "database") n.push(1); return { status: "pass" }; } });
    expect(n).toHaveLength(3);
  });
  it("a Postgres that was on the machine before Alta and stops answering: nothing runs, the owner is told, never asked for a password", async () => {
    const f = join(HOME, ".local/state/alta/charts/alta-os/release.json"), text = readFileSync(f, "utf8"), rec = JSON.parse(text);
    writeFileSync(f, JSON.stringify({ ...rec, bindings: { ...rec.bindings, database: "postgres-existing" } }));
    try {
      // As the machine answers: the check that asks for more than an answer cannot be told.
      const check = async (c: any) => ({ status: c.type !== "database" && !(c.type === "signin" && c.tool === "postgres") ? "pass" : c.answers ? "fail" : "unverifiable" });
      const { ran, rows } = await rounds(2, () => false, { check });
      expect(ran).toEqual([]);
      expect(rows[1].filter(r => r.status === "fail").map(r => [r.proof, r.decision])).toEqual([["postgres-up", "ask"]]);
      const { tellRound, tellPath } = await import("../server/charts/tell.mjs" as any);
      rmSync(tellPath(), { force: true });
      const sent: string[] = [];
      await tellRound({ now: T + 6 * M, guard: JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8")), lang: "fr", zone: "UTC", send: async (t: string) => { sent.push(t); return { ok: true, where: "ntfy" }; } });
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatch(/Le Postgres déjà présent sur cette machine échoue .*à faire à la main/);
      const todo = JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8")).todo;
      expect(todo.filter((t: any) => /postgres|database/.test(t.step))).toEqual([]);
    } finally { writeFileSync(f, text); }
  });
  it("OpenClaw down with broken settings: the settings first; settings that are read: the restart", async () => {
    put(CONFIG, "{"); put(`${CONFIG}.last-good`, GOOD);
    expect((await rounds(2, openclaw)).ran).toEqual(["settings-openclaw"]);
    put(CONFIG, GOOD);
    expect((await rounds(2, openclaw)).ran).toEqual(["restart-openclaw"]);
  });
  it("a repair with nothing to do is passed over: nothing runs, a person is asked", async () => {
    const { ran, rows } = await rounds(2, c => c.type === "disk", { hasWork: async () => false });
    expect(ran).toEqual([]);
    expect(rows[1].find(r => r.proof === "disk-free")).toMatchObject({ status: "fail", decision: "ask" });
  });
  it("a job whose server is gone does not hold the repairs back; one that runs does", async () => {
    const job = (server: string) => put(join(HOME, ".local/state/alta/jobs/abcdefghijkl.json"), JSON.stringify({ id: "abcdefghijkl", state: "running", startedAt: new Date(T).toISOString(), server }));
    job(`${process.pid}-aaaa`);
    expect((await rounds(2, openclaw)).ran).toEqual([]);
    job("4194311-aaaa");   // above the highest process id
    expect((await rounds(2, openclaw)).ran).toEqual(["restart-openclaw"]);
  });
  it("a round waits for the job it started", async () => {
    const J = await import("../server/lib/jobs.mjs" as any), j = J.startJob();
    let over = false;
    const all = J.allJobsEnded().then(() => { over = true; });
    await new Promise(r => setTimeout(r, 20));
    expect(over).toBe(false);
    j.end(true);
    await all;
    expect(existsSync(join(HOME, ".local/state/alta/jobs", `${j.id}.json`))).toBe(true);
  });
});
