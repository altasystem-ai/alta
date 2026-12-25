// An OpenClaw that stopped answering after a new version goes back to the one that worked (alta-chart §13 runtime.rollback,
// alta-runtime §3.9, RFC 0050): the copy made while it works, the return, and the guard's round that does both alone. In a
// temporary home with the fakes and ALTA_SANDBOX=1.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { decideRepair, nextIncident } from "../core/charts/repairs";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "npm")].join(":") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const OC = join(HOME, ".openclaw"), KEPT = join(HOME, ".local/state/alta/runtime/openclaw");
const AGENT = "agents/main/agent/openclaw-agent.sqlite", STATE = "state/openclaw.sqlite";
const OLD = "2026.12.10", NEW = "2026.12.17", T = Date.parse("2026-12-22T03:00:00Z"), HOUR = 3600_000;
const put = (f: string, text: string) => { mkdirSync(dirname(join(OC, f)), { recursive: true }); writeFileSync(join(OC, f), text); };
const read = (f: string) => readFileSync(join(OC, f), "utf8");
const at = (v: string) => writeFileSync(join(HOME, ".fake-openclaw-version"), v);
const version = () => readFileSync(join(HOME, ".fake-openclaw-version"), "utf8");
const index = () => JSON.parse(readFileSync(join(KEPT, "points.json"), "utf8"));
const calls = () => { try { return readFileSync(join(HOME, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(c => c.argv[0] !== "--version").map(c => [c.program ?? c.name ?? "openclaw", ...c.argv].join(" ")); } catch { return []; } };

let P: any, repair: any;
beforeAll(async () => {
  P = await import("../runtimes/openclaw/lib/restore-point.mjs" as any);
  const m = await import("../runtimes/openclaw/exec/rollback.mjs" as any);
  Object.assign(m.WAIT, { startMs: 50, everyMs: 10 });
  repair = m.default;
});
beforeEach(() => {
  for (const f of [".openclaw", ".local/state/alta/runtime", ".local/state/alta/guard", ".local/share/lifecycle", "calls.jsonl"]) rmSync(join(HOME, f), { recursive: true, force: true });
  for (const k of ["NOSTART", "DEAD", "UPDATE_FAIL", "UPDATE_RUNNING", "FAIL"]) delete process.env[`FAKE_OPENCLAW_${k}`];
  at(OLD);
  put("openclaw.json", '{"v":"old"}'); put(AGENT, "schema 47 old"); put(STATE, "state old"); put("workspace/NOTES.md", "mine");
});
/** The new version ran once: it migrated the data, then stopped answering. */
function broken({ schema = 48 } = {}) {
  at(NEW); process.env.FAKE_OPENCLAW_NOSTART = NEW;
  put("openclaw.json", '{"v":"new"}'); put(AGENT, `schema ${schema} new`); put(`${AGENT}-wal`, "wal new"); put("agents/second/agent/openclaw-agent.sqlite", "schema 48 second"); put("workspace/NOTES.md", "mine, later");
}

describe("runtime.keep: a copy while it works", () => {
  it("copies the data once a day and at a new version, for its owner only; the last two versions are kept", async () => {
    expect(await P.keep({}, {}, T)).toEqual({ ok: true, kept: true, version: OLD });
    expect(await P.keep({}, {}, T + HOUR)).toMatchObject({ kept: false });
    const [p] = index().points;
    expect(p).toMatchObject({ version: OLD, firstGoodAt: T, at: T, home: OC });
    expect(readFileSync(join(p.dir, AGENT), "utf8")).toBe("schema 47 old");
    expect(existsSync(join(p.dir, "workspace"))).toBe(false);
    expect(statSync(KEPT).mode & 0o777).toBe(0o700);
    expect(readdirSync(join(KEPT, "points", String(T)))).toEqual(["data"]);   // the archive is gone

    expect(await P.keep({}, {}, T + 25 * HOUR)).toMatchObject({ kept: true });
    expect(index().points).toEqual([expect.objectContaining({ version: OLD, firstGoodAt: T, at: T + 25 * HOUR })]);
    at(NEW);
    expect(await P.keep({}, {}, T + 26 * HOUR)).toMatchObject({ kept: true, version: NEW });
    at("2026.12.18");
    expect(await P.keep({}, {}, T + 27 * HOUR)).toMatchObject({ kept: true });
    expect(index().points.map((x: any) => x.version)).toEqual(["2026.12.18", NEW]);
    expect(readdirSync(join(KEPT, "points"))).toHaveLength(2);
  });

  it("copies nothing of a runtime that does not answer; a copy that fails keeps the one before and is tried again an hour later", async () => {
    await P.keep({}, {}, T);
    at(NEW); process.env.FAKE_OPENCLAW_NOSTART = NEW;
    expect(await P.keep({}, {}, T + HOUR)).toMatchObject({ ok: true, kept: false });
    delete process.env.FAKE_OPENCLAW_NOSTART; process.env.FAKE_OPENCLAW_FAIL = "backup";
    expect(await P.keep({}, {}, T + HOUR)).toMatchObject({ ok: false });
    expect(index().points.map((x: any) => x.version)).toEqual([OLD]);
    delete process.env.FAKE_OPENCLAW_FAIL;
    expect(await P.keep({}, {}, T + HOUR + 60_000)).toMatchObject({ kept: false });
    expect(await P.keep({}, {}, T + 2 * HOUR + 1)).toMatchObject({ kept: true, version: NEW });
  });
});

describe("runtime.rollback: back to the version that worked", () => {
  it("data the old version cannot read: the copy takes its place, the current data is kept aside, the workspace stays", async () => {
    await P.keep({}, {});
    broken();
    const plan = repair.plan({}, await repair.probe());
    expect(plan.blocked).toBeUndefined();
    expect(plan.body.en).toContain(`goes back to ${OLD}`);
    const r = await repair.run({}, {});
    expect(r).toMatchObject({ ok: true, changed: true, version: OLD, from: NEW });
    expect(version()).toBe(OLD);
    expect([read("openclaw.json"), read(AGENT), read(STATE), read("workspace/NOTES.md")]).toEqual(['{"v":"old"}', "schema 47 old", "state old", "mine, later"]);
    // Nothing of the newer moment stays beside the older databases, and nothing is lost.
    expect(existsSync(join(OC, `${AGENT}-wal`))).toBe(false);
    expect(existsSync(join(OC, "agents/second/agent/openclaw-agent.sqlite"))).toBe(false);
    expect([AGENT, `${AGENT}-wal`, "agents/second/agent/openclaw-agent.sqlite", "openclaw.json"].map(f => readFileSync(join(r.aside, f), "utf8"))).toEqual(["schema 48 new", "wal new", "schema 48 second", '{"v":"new"}']);
    expect(P.unfinished()).toBe(false);
    expect(calls().some(c => c.includes(`update --tag ${OLD} --yes --no-restart --json`))).toBe(true);
  });

  it("data the old version reads: only the version changes, nothing said since is lost", async () => {
    await P.keep({}, {});
    broken({ schema: 47 });
    const r = await repair.run({}, {});
    expect(r).toMatchObject({ ok: true, version: OLD });
    expect(r.aside).toBeUndefined();
    expect(read(AGENT)).toBe("schema 47 new");
  });

  it("the version cannot be fetched: the data goes back as it was, and the Gateway is started again", async () => {
    await P.keep({}, {});
    broken();
    process.env.FAKE_OPENCLAW_UPDATE_FAIL = "1";
    expect(await repair.run({}, {})).toMatchObject({ ok: false, error: expect.stringContaining("nothing changed") });
    expect([version(), read("openclaw.json"), read(AGENT), read(`${AGENT}-wal`), read(STATE)]).toEqual([NEW, '{"v":"new"}', "schema 48 new", "wal new", "state old"]);
    expect(calls().at(-1)).toContain("gateway start");
    expect(P.unfinished()).toBe(false);
  });

  it("a return that died half way is undone first, whatever it had reached", async () => {
    await P.keep({}, {});
    broken();
    P.swap(index().points[0]);
    put(`${AGENT}-shm`, "written by nobody we keep");
    expect(P.unfinished()).toBe(true);
    P.putBack();
    expect([read(AGENT), read(`${AGENT}-wal`), existsSync(join(OC, `${AGENT}-shm`))]).toEqual(["schema 48 new", "wal new", false]);
    // Died while it was still moving: a file it had not reached stays.
    const aside = join(KEPT, "aside/1"); mkdirSync(join(aside, "state"), { recursive: true });
    writeFileSync(join(aside, STATE), "state moved"); rmSync(join(OC, STATE));
    writeFileSync(join(KEPT, "moving.json"), JSON.stringify({ home: OC, aside, files: [STATE, AGENT], phase: "move" }));
    expect(await repair.run({}, {})).toMatchObject({ ok: true, version: OLD });
    const last = readdirSync(join(KEPT, "aside")).sort().at(-1)!;
    expect([readFileSync(join(KEPT, "aside", last, STATE), "utf8"), readFileSync(join(KEPT, "aside", last, AGENT), "utf8")]).toEqual(["state moved", "schema 48 new"]);
  });

  it("an openclaw command that no longer runs: npm puts the version back where it was", async () => {
    await P.keep({}, {});
    const i = index(); i.points[0].prefix = "/opt/homebrew"; writeFileSync(join(KEPT, "points.json"), JSON.stringify(i));
    broken(); process.env.FAKE_OPENCLAW_DEAD = NEW;
    expect(await repair.run({}, {})).toMatchObject({ ok: true, version: OLD });
    expect(calls().some(c => c.includes(`install --global --prefix /opt/homebrew openclaw@${OLD}`))).toBe(true);
    expect(read(AGENT)).toBe("schema 47 old");
  });

  it("changes nothing when the version is not the cause, when none is known, when it answers, or during an update", async () => {
    broken();
    expect(repair.plan({}, await repair.probe()).blocked.en).toContain("no copy");
    expect(await repair.run({}, {})).toMatchObject({ ok: false });
    // It worked for more than a day: another cause.
    delete process.env.FAKE_OPENCLAW_NOSTART;
    at(OLD); await P.keep({}, {}, Date.now() - 50 * HOUR); at(NEW); await P.keep({}, {}, Date.now() - 25 * HOUR);
    process.env.FAKE_OPENCLAW_NOSTART = NEW;
    expect(repair.plan({}, await repair.probe()).blocked.en).toContain("not the cause");
    // Never to a newer version.
    at(OLD); process.env.FAKE_OPENCLAW_NOSTART = OLD;
    expect(P.target(OLD, undefined, Date.now()).point).toBeUndefined();
    // It answers.
    delete process.env.FAKE_OPENCLAW_NOSTART;
    expect(await repair.run({}, {})).toEqual({ ok: true, changed: false });
    // An update under way.
    rmSync(KEPT, { recursive: true }); await P.keep({}, {}); broken(); process.env.FAKE_OPENCLAW_UPDATE_RUNNING = "1";
    expect(await repair.run({}, {})).toMatchObject({ ok: false, error: "an update of OpenClaw is under way" });
    expect([version(), read(AGENT)]).toEqual([NEW, "schema 48 new"]);
    expect(calls().some(c => c.includes("gateway stop"))).toBe(false);
  });
});

describe("the guard does it alone", () => {
  let guard: any;
  const openclaw = { status: "pass" };
  const rounds = async (from: number, n: number, ran: string[]) => {
    const { default: ex } = await import("../server/exec/runtime-rollback.mjs" as any);
    const run = async (r: any) => { ran.push(r.id); if (r.kind !== "runtime.rollback") return { ok: true }; const out = await ex.run({}, {}); if (out.ok) openclaw.status = "pass"; return out; };
    const check = async (k: any) => (k.type === "service" && k.id === "openclaw" ? openclaw : { status: "unverifiable" });
    const rows: any[] = [];
    for (let i = 0; i < n; i++) rows.push((await guard.guardOnce({ caps: { repair: true }, now: from + i * 300_000, run, check })).find((r: any) => r.proof === "openclaw-up"));
    return rows;
  };
  beforeAll(async () => {
    const d = join(HOME, ".local/state/alta/charts/alta-os");
    mkdirSync(d, { recursive: true });
    const c = chartAt(join(ROOT, "engine/chart.json"));
    writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {}, bindings: { mind: "claude", channel: "telegram", embeddings: "ollama" } }));
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), 'target = "m-test01"\n');
    guard = await import("../server/charts/guard.mjs" as any);
  });
  beforeEach(() => { openclaw.status = "pass"; });

  it("copies while it works, restarts three times, then goes back, and says so", async () => {
    const ran: string[] = [];
    await rounds(T, 1, ran);
    expect(index().points[0].version).toBe(OLD);
    broken(); openclaw.status = "fail";
    const rows = await rounds(T + HOUR, 6, ran);
    expect(ran).toEqual(["restart-openclaw", "restart-openclaw", "restart-openclaw", "rollback-openclaw"]);
    expect(rows.at(-1).status).toBe("pass");
    expect(version()).toBe(OLD);
    const lines = guard.ledgerLines(50).filter((l: any) => l.proof === "openclaw-up");
    expect(lines.at(-1)).toMatchObject({ repair: "rollback-openclaw", kind: "runtime.rollback", result: "fixed", class: "safe" });
    const { lineText } = await import("../server/charts/tell.mjs" as any);
    expect(lineText(lines.at(-1)).fr).toMatch(/OpenClaw : revenu à la dernière version qui marchait .*fonctionne à nouveau/);
  });

  it("an outage with no version to go back to: the restarts, then a person, as before", async () => {
    const ran: string[] = [];
    process.env.FAKE_OPENCLAW_NOSTART = OLD; openclaw.status = "fail";
    const rows = await rounds(T, 6, ran);
    expect(ran).toEqual(["restart-openclaw", "restart-openclaw", "restart-openclaw"]);
    expect(rows.at(-1).decision).toBe("give-up");
  });

  it("an idle repair is passed over, never counted", () => {
    const chart: any = { id: "x", repairs: [{ id: "back", kind: "runtime.rollback" }], proofs: { alive: [{ id: "up", repair: ["back"] }] } };
    const inc = nextIncident(nextIncident(null, "x", "up", false, T), "x", "up", false, T)!;
    const state = { capOn: true, paused: false, busy: null, digests: {}, policy: "auto" as const };
    expect(decideRepair(inc, chart, { grants: [] }, { runs: [], incidents: [] }, state, T)).toMatchObject({ do: "run", repair: { id: "back" } });
    expect(decideRepair(inc, chart, { grants: [] }, { runs: [], incidents: [] }, { ...state, idle: ["back"] }, T)).toMatchObject({ do: "ask", reason: "nothing-declared" });
  });
});
