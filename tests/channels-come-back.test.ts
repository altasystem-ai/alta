// A channel that gave up after an outage of the network (RFC 0076): the check says it does not run, the repair starts it
// again once its service can be reached, and a proof that could not be read is read again at the next round. In a
// temporary home with the fakes; the statuses are those OpenClaw 2026.12.20 gives.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { withHeldChannels } from "../core/charts/bindings";
import { calls, sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, ".."), FAKES = join(ROOT, "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "npm")].join(":"), FAKE_OPENCLAW_CHANNELS: "whatsapp,telegram,slack,discord" });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const M = 60_000, OLD = Date.now() - 60 * M;
const put = (f: string, o: unknown) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(o)); };
const json = (f: string) => JSON.parse(readFileSync(join(HOME, f), "utf8"));
const stop = (s: object) => put(join(HOME, ".fake-openclaw-stopped.json"), s);
/** WhatsApp after 12 tries ("auto-restart skipped, terminal disconnect"): still linked. */
const GAVE_UP = { running: false, connected: false, linked: true, terminalDisconnect: true, healthState: "stopped", reconnectAttempts: 12, lastStopAt: OLD, lastError: "closed", lastDisconnect: { at: OLD, status: 408, loggedOut: false } };
const starts = () => calls(HOME).filter(c => c.argv?.includes("channels.start"));
const readings = (o: object) => put(join(HOME, ".local/state/alta/signins.json"), { readings: Object.fromEntries(Object.entries(o).map(([k, status]) => [k, { status, readAt: new Date().toISOString() }])) });

let guard: any, stopOf: any, comingBack: any, ex: any, runCheck: any, forget: any, signins: any, charts: any, lock: any;
beforeAll(async () => {
  guard = await import("../server/charts/guard.mjs" as any);
  ({ stopOf, comingBack } = await import("../runtimes/openclaw/lib/running.mjs" as any));
  const m = await import("../runtimes/openclaw/exec/channel-reconnect.mjs" as any);
  Object.assign(m.WAIT, { startMs: 50, everyMs: 10 });
  ex = (await import("../server/exec/channel-reconnect.mjs" as any)).default;
  ({ runCheck } = await import("../server/checks/index.mjs" as any));
  ({ forget } = await import("../runtimes/openclaw/checks/channel.mjs" as any));
  signins = await import("../server/system/signins.mjs" as any);
  charts = await import("../server/lib/charts.mjs" as any);
  const c = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
  put(join(HOME, ".local/state/alta/charts/alta-os/release.json"), { chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {}, bindings: { mind: "claude", channel: "telegram" } });
});
beforeEach(() => {
  for (const f of [".local/state/alta/guard", ".local/share/lifecycle", ".local/state/alta/signins.json", ".fake-openclaw-stopped.json", "calls.jsonl"]) rmSync(join(HOME, f), { recursive: true, force: true });
  delete process.env.FAKE_OFFLINE; delete process.env.FAKE_OPENCLAW_TOKEN_BAD;
  forget();
});

describe("why a channel does not run", () => {
  const now = OLD + 60 * M;
  it.each([
    ["it runs", { running: true, linked: true }, null],
    ["it gave up after an outage", GAVE_UP, "stopped"],
    ["a bot whose tries are over: OpenClaw's health monitor starts it again", { running: false, reconnectAttempts: 10, lastStopAt: OLD, lastError: "fetch failed" }, "paused"],
    ["stopped by hand while it was trying (read on a real OpenClaw)", { running: false, linked: true, restartPending: false, reconnectAttempts: 2, healthState: "not-running", lifecycle: "stopped", lastStopAt: OLD, lastError: "WebSocket Error" }, "paused"],
    ["it tries again by itself", { running: false, restartPending: true, reconnectAttempts: 3, lastStopAt: OLD }, null],
    ["somebody stopped it", { running: false, linked: true, reconnectAttempts: 0, lastStopAt: OLD }, "paused"],
    ["it is started again right now", { running: false, linked: true, lastStopAt: now - 5000 }, null],
    ["never started yet", { running: false, configured: true }, null],
    ["turned off in the settings", { running: false, enabled: false, terminalDisconnect: true }, null],
    ["signed out from the phone", { ...GAVE_UP, healthState: "logged-out", lastDisconnect: { loggedOut: true } }, "signed-out"],
    ["another session took its place", { ...GAVE_UP, healthState: "conflict" }, "conflict"],
  ])("%s", (_t, account, why) => { expect(stopOf(account, now)).toBe(why); });
  it("WhatsApp that lost its connection and tries again", () => {
    const st = (a: object) => ({ channelAccounts: { whatsapp: [{ running: true, connected: false, ...a }] } });
    expect(comingBack(st({ reconnectAttempts: 4 }), "whatsapp")).toBe(true);
    expect(comingBack(st({ reconnectAttempts: 0 }), "whatsapp"), "just linked, not connected yet").toBe(false);
  });
});

describe("the check channel", () => {
  const read = (id: string) => { forget(); return runCheck({ type: "channel", id }, { home: HOME }); };
  it.each(["telegram", "slack", "discord"])("%s: its token is good, and it does not run", async id => {
    expect((await read(id)).status).toBe("pass");
    stop({ [id]: { running: false, reconnectAttempts: 10, lastStopAt: OLD, lastError: "fetch failed" } });
    expect(await read(id)).toMatchObject({ status: "fail", reason: "stopped" });
    process.env.FAKE_OPENCLAW_TOKEN_BAD = "net";
    expect((await read(id)).status, "during the outage nothing is judged").toBe("unverifiable");
  });
  it("a channel signed out says so, never that it only stopped", async () => {
    stop({ discord: { running: false, healthState: "logged-out", lastStopAt: OLD } });
    const r = await read("discord");
    expect(r.status).toBe("fail");
    expect(r.reason).toBeUndefined();
  });
});

describe("channel.reconnect", () => {
  it.each(["whatsapp", "telegram", "slack", "discord"])("%s that gave up is started again, with its own account", async channel => {
    stop({ [channel]: GAVE_UP });
    expect((await ex.plan({ channel }, await ex.probe({ channel }))).blocked).toBeUndefined();
    expect(await ex.run({ channel }, {})).toMatchObject({ ok: true });
    expect(starts().map(c => c.argv)).toEqual([["gateway", "call", "channels.start", "--params", JSON.stringify({ channel, accountId: "default" }), "--json"]]);
    expect(await ex.verify({ channel })).toEqual({ ok: true });
  });
  it.each([
    ["it runs", {}],
    ["stopped by hand", { running: false, lastStopAt: OLD, reconnectAttempts: 2, lastError: "WebSocket Error" }],
    ["it is signed out", { ...GAVE_UP, healthState: "logged-out" }],
    ["another session took its place", { ...GAVE_UP, healthState: "conflict" }],
  ])("nothing is started: %s", async (why, fields) => {
    stop({ whatsapp: fields });
    expect((await ex.plan({ channel: "whatsapp" }, await ex.probe({ channel: "whatsapp" }))).blocked.en).toContain(why);
    expect(await ex.run({ channel: "whatsapp" }, {})).toMatchObject({ ok: false });
    expect(starts()).toEqual([]);
  });
  it("waits for the Internet: no attempt is spent during the outage", async () => {
    stop({ whatsapp: GAVE_UP }); process.env.FAKE_OFFLINE = "1";
    expect((await ex.plan({ channel: "whatsapp" }, await ex.probe({ channel: "whatsapp" }))).blocked.en).toContain("cannot be reached");
  });
  it("one that stops again is not said repaired", async () => {
    stop({ whatsapp: { ...GAVE_UP, stays: true } });
    expect(await ex.run({ channel: "whatsapp" }, {})).toMatchObject({ ok: false, error: expect.stringContaining("not connected yet") });
  });
});

describe("the guard", () => {
  const WA = "provider/whatsapp#signin-need-whatsapp", T = Date.now();
  const round = (n: number, status: (k: any) => object, run = async () => ({ ok: true }), hasWork = async () => true) =>
    guard.guardOnce({ caps: { repair: true }, now: T + n * 5 * M, check: status, run, hasWork, observe: () => ({}), send: () => ({ ok: true }), keep: () => ({}) });
  const row = (rows: any[], proof: string) => rows.find(r => r.proof === proof);
  const isWa = (k: any) => k.type === "channel" && k.id === "whatsapp";

  it("reads a channel the machine holds, though no chart is bound to it; one signed out is no longer read", async () => {
    readings({ [WA]: "pass" });
    expect(charts.installedChart("alta-os").chart.proofs.alive.find((a: any) => a.id === "need-whatsapp")).toEqual({ id: "need-whatsapp", check: { type: "channel", id: "whatsapp" }, every: "15m", repair: ["need-whatsapp-reconnect"] });
    readings({ [WA]: "fail" });
    expect(charts.installedChart("alta-os").chart.proofs.alive.some((a: any) => a.id === "need-whatsapp")).toBe(false);
  });
  it("a channel a chart is bound to keeps its one proof", () => {
    const c: any = { id: "x", proofs: { alive: [{ id: "need-telegram", check: {} }] } };
    expect(withHeldChannels(c, ["telegram"]).proofs!.alive).toHaveLength(1);
  });
  it("an outage of 20 minutes: nothing is tried during it, the channel is started once it is over", async () => {
    readings({ [WA]: "pass" });
    const runs: string[] = [], run: any = async (r: any) => { runs.push(r.id); return { ok: true }; };
    const net = (up: boolean, wa: object) => (k: any) => (isWa(k) ? (up ? wa : { status: "unverifiable" }) : { status: "pass" });
    for (let n = 0; n < 4; n++) expect(row(await round(n, net(false, {}), run), "need-whatsapp").status, `round ${n}`).toBe("unverifiable");
    expect(runs).toEqual([]);
    const down = { status: "fail", reason: "stopped" };
    await round(4, net(true, down), run);
    await round(5, net(true, down), run);
    expect(runs).toEqual(["need-whatsapp-reconnect"]);
    expect(row(await round(6, net(true, { status: "pass" }), run), "need-whatsapp").status).toBe("pass");
    expect(json(".local/state/alta/guard/state.json").proofs["alta-os/need-whatsapp"].incident).toBeNull();
  });
  it("a channel somebody stopped: asked, never started", async () => {
    readings({ [WA]: "pass" });
    const runs: string[] = [], run: any = async (r: any) => { runs.push(r.id); return { ok: true }; };
    const paused = (k: any) => (isWa(k) ? { status: "fail", reason: "stopped" } : { status: "pass" });
    let last: any[] = [];
    for (let n = 0; n < 6; n++) last = await round(n, paused, run, async () => false);
    expect(runs).toEqual([]);
    expect(row(last, "need-whatsapp").decision).toBe("ask");
  });
  it("a proof that could not be read is read at the next round, and at its own period again after a day", async () => {
    const no = (k: any) => ({ status: k.type === "channel" ? "unverifiable" : "pass" }), yes = () => ({ status: "pass" });
    await round(0, no);
    expect(row(await round(1, yes), "need-telegram").status).toBe("pass");
    expect(row(await round(2, yes), "need-telegram").status).toBe("not-due");
    await round(10, no);
    await round(10 + 288, no);
    expect(row(await round(11 + 288, no), "need-telegram").status).toBe("not-due");
  });
});

describe("what the app says of it", () => {
  it("a channel that stopped is still signed in: nobody scans the code again", async () => {
    const all = (r: object) => signins.readSignins([], { force: true, check: () => r });
    expect((await all({ status: "fail", reason: "stopped" }))["provider/whatsapp#signin-need-whatsapp"].status).toBe("pass");
    expect((await all({ status: "fail" }))["provider/whatsapp#signin-need-whatsapp"].status).toBe("fail");
  });
  it("its connection is degraded, not only connected", async () => {
    const { connectionRows } = await import("../core/system/connections");
    const wa = (held?: any) => connectionRows({ releases: [], catalog: [], spaces: [], signedIn: id => id === "whatsapp", ...(held ? { held } : {}) }).find(r => r.provider === "whatsapp");
    expect(wa(() => ({ health: "degraded", reason: "ProofFails" }))).toMatchObject({ status: "connected", health: "degraded", reason: "ProofFails" });
    expect(wa()).not.toHaveProperty("health");
  });
});
