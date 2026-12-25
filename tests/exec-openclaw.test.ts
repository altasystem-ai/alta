// The OpenClaw executors and checks (docs/DO-IT.md §3, lot "OpenClaw"): runtime.config-set, channel.connect,
// channel.pair-approve, skill.install, automation.enable/disable, automation.run, agent.render-main, runtime.read, and
// the channel and permission checks. Everything runs in a temporary home with the fake openclaw of tests/fakes: for each
// executor `plan` only reads (seen in calls.jsonl), `run` launches the exact argv, and the proof passes afterwards.
// A secret reaches an executor through the run context (`ctx.secret(id)`, a Buffer given once), as the engine gives it.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

// In-process modules read their environment when loaded: the sandbox comes first.
const home = mkdtempSync(join(tmpdir(), "world-exec-openclaw-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const channelCheck = await import("../server/checks/channel.mjs" as any);
const permissionCheck = await import("../server/checks/permission.mjs" as any);
const { default: connect } = await import("../server/exec/channel-connect.mjs" as any);
const { botToken } = await import("../runtimes/lib/telegram.mjs" as any);
const { ACCEPT, keepInKeychain } = await import("../runtimes/openclaw/exec/channel-connect.mjs" as any);
const { default: configSet } = await import("../server/exec/runtime-config-set.mjs" as any);
const { default: mainName } = await import("../server/exec/agent-render-main.mjs" as any);
const { default: toggle } = await import("../server/exec/automation-toggle.mjs" as any);
const { whoOn, pairedPath } = await import("../server/lib/paired.mjs" as any);
const lib = await import("../runtimes/openclaw/lib/identity-md.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const hosted = { os: "linux", arch: "x64", mode: "hosted", has: [] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
const engine = (host = mac) => createEngine({ caps, host });
const checkEnv = { home, openclaw: process.env.ALTA_OPENCLAW };
const check = async (c: any) => { channelCheck.forget(); permissionCheck.forget(); return (await runCheck(c, checkEnv)).status; };
const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };

// What a plan may run: reads only (and OpenClaw's own --dry-run).
const READS = ["channels list", "config get", "cron list", "pairing list", "agents list", "skills list", "nodes status", "update status", "memory search"];
const isRead = (argv: string[]) => argv.includes("--dry-run") || READS.includes(argv.slice(0, 2).join(" "));
const since = (n: number) => calls(home).slice(n).filter(c => c.bin === "openclaw");

/** Plan (reads only, checked), then run with the agreement; returns the plan, the run and the calls of the run. */
async function planAndRun(id: string, args: Record<string, unknown>, e = engine()) {
  const n0 = calls(home).length;
  const p = await e.plan(id, args);
  const planned = since(n0);
  expect(planned.filter(c => !isRead(c.argv)), `${id}: plan ran a write`).toEqual([]);
  const n1 = calls(home).length;
  const r = await e.run(p.planId, { agree: true, wait: true });
  return { p, r, ran: since(n1).map(c => c.argv) };
}

/** Every file under a folder, recursively. */
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

const FAKE_STATE = [".fake-openclaw-config.json", ".fake-openclaw-channels.json", ".fake-openclaw-secrets.json", ".fake-openclaw-cron.json",
  ".fake-openclaw-pairing.json", ".fake-openclaw-agents.json", ".fake-openclaw-skills.json"];
const { rmSync } = await import("node:fs");
beforeEach(() => { for (const f of FAKE_STATE) rmSync(join(home, f), { force: true }); });
afterEach(() => { for (const k of ["FAKE_OPENCLAW_SECRETS_ECHO", "FAKE_OPENCLAW_PAIRING", "FAKE_OPENCLAW_AGENT_NAME", "FAKE_OPENCLAW_PERMISSIONS", "FAKE_OPENCLAW_NODES", "FAKE_OPENCLAW_GUIDED", "FAKE_OPENCLAW_CHANNELS"]) delete process.env[k]; });

describe("the copy of the bot token for the later Telegram steps", () => {
  // A program that ends without reading its input breaks the pipe: unhandled, that error stops the whole server.
  it("is only not kept when the keychain program ends without reading it", async () => {
    const was = process.env.ALTA_PLATFORM_SECURITY, bin = join(home, "security-gone");
    writeFileSync(bin, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    process.env.ALTA_PLATFORM_SECURITY = bin;
    // Longer than a pipe holds, so the write is always still going when the program ends.
    try { expect(await keepInKeychain(Buffer.alloc(4 * 1024 * 1024, "a"))).toBe(false); }
    finally { if (was === undefined) delete process.env.ALTA_PLATFORM_SECURITY; else process.env.ALTA_PLATFORM_SECURITY = was; }
  });
});

describe("the executors of this file are present and validate", () => {
  it("the engine lists them as present", () => {
    const present = new Set(engine().list().filter((e: any) => e.present).map((e: any) => e.id));
    for (const id of ["runtime.config-set", "channel.connect", "channel.pair-approve", "skill.install", "automation.enable", "automation.disable", "automation.run", "agent.render-main", "runtime.read"])
      expect(present.has(id), id).toBe(true);
  });
  it("bad arguments are refused before any program runs", async () => {
    const n = calls(home).length;
    for (const [id, args] of [
      ["runtime.config-set", { path: "gateway.auth.token", value: "x" }],
      ["runtime.config-set", { path: "talk.provider", value: "Not A Provider!" }],
      ["runtime.config-set", { path: "update.checkOnStart", value: "yes" }],
      ["channel.connect", { channel: "telegram", token: "123456:abcdefghijklmnopqrstuvwxyzABCDEF" }],
      ["channel.connect", { channel: "signal" }],
      ["channel.pair-approve", { channel: "telegram", code: "--notify" }],
      ["skill.install", { ref: "git:https://example.invalid/x" }],
      ["skill.install", { ref: "./local-skill" }],
      ["automation.enable", { key: "Brief Now" }],
      ["agent.render-main", { name: "-x" }],
      ["agent.render-main", { name: "a\nb" }],
      ["runtime.read", { what: "sessions" }],
    ] as [string, any][]) expect(await status(engine().plan(id, args)), `${id} ${JSON.stringify(args)}`).toBe(400);
    expect(calls(home).length).toBe(n);
  });
});

describe("runtime.config-set", () => {
  it("plans with a dry run, sets the value, the config check passes, and undo puts the value before back", async () => {
    process.env.FAKE_OPENCLAW_CONFIG = JSON.stringify({ "talk.speechLocale": "fr-FR" });
    try {
      const { p, r, ran } = await planAndRun("runtime.config-set", { path: "talk.speechLocale", value: "en-US" });
      expect(p.card).toMatchObject({ command: 'openclaw config set talk.speechLocale "en-US" --strict-json', dryRun: { ok: true }, undo: { how: "auto" } });
      expect(p.card.body.en).toMatch(/now "fr-FR"/);
      expect(r.state).toBe("ok");
      expect(ran).toEqual([["config", "get", "talk.speechLocale", "--json"], ["config", "set", "talk.speechLocale", '"en-US"', "--strict-json"]]);
      expect(await check({ type: "config", path: "talk.speechLocale", equals: "en-US" })).toBe("pass");
      const n = calls(home).length;
      expect(await configSet.undo({ path: "talk.speechLocale", value: "en-US" }, { result: r.result })).toEqual({ ok: true });
      expect(since(n).map(c => c.argv)).toEqual([["config", "set", "talk.speechLocale", '"fr-FR"', "--strict-json"]]);
      expect(await check({ type: "config", path: "talk.speechLocale", equals: "fr-FR" })).toBe("pass");
    } finally { delete process.env.FAKE_OPENCLAW_CONFIG; }
  });
  it("a boolean is written as JSON; an unset path is unset again on undo", async () => {
    const { r, ran } = await planAndRun("runtime.config-set", { path: "update.checkOnStart", value: "false" });
    expect(ran.at(-1)).toEqual(["config", "set", "update.checkOnStart", "false", "--strict-json"]);
    expect(await check({ type: "config", path: "update.checkOnStart", equals: false })).toBe("pass");
    const n = calls(home).length;
    await configSet.undo({ path: "update.checkOnStart", value: "false" }, { result: r.result });
    expect(since(n).map(c => c.argv)).toEqual([["config", "unset", "update.checkOnStart"]]);
    expect(await check({ type: "config", path: "update.checkOnStart" })).toBe("fail");
  });
  it("refuses a path outside its list, and any path that names a credential", async () => {
    for (const path of ["gateway.port", "channels.telegram.botToken", "models.providers.openai.apiKey", "gateway.auth.password"])
      expect(configSet.validate({ path, value: "1" }), path).not.toEqual([]);
  });
});

describe("channel.connect", () => {
  const TOKEN = "123456789:AAH-fake_TOKEN_for_tests_only_0123456789";
  const ctx = (value: string | null, host = mac) => {
    let given = false, buf: Buffer | null = null;
    const log: any[] = [];
    return { log: (m: string, d?: unknown) => log.push({ m, d }), logs: log, env: { host }, get buf() { return buf; },
      secret: (id: string) => { if (id !== "token" || given || value === null) return null; given = true; buf = Buffer.from(value + "\n"); return buf; } };
  };

  it("the plan reads only and offers the page and, on a local Mac, the Terminal; never --token", async () => {
    const n = calls(home).length;
    const p = await engine().plan("channel.connect", { channel: "telegram" });
    expect(since(n).map(c => c.argv)).toEqual([["channels", "list", "--json"]]);
    expect(p.card.ways).toEqual(["page", "terminal"]);
    expect(p.card.command).toContain("openclaw secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file -");
    // The undo of a channel that holds a reference to the secret store: its config first, then the store entry.
    // `channels remove` cannot read the reference on a real OpenClaw (scripts/ci/live-channels.mjs plays both).
    expect(p.card.undo.command).toBe("openclaw config unset channels.telegram\nopenclaw secrets store rm TELEGRAM_BOT_TOKEN --yes");
    expect(JSON.stringify(p)).not.toMatch(/--token\b/);
    const h = await engine(hosted).plan("channel.connect", { channel: "telegram" });
    expect(h.card.ways).toEqual(["page"]);
  });

  it("way page: the token goes on stdin only, into OpenClaw's secret store; the config holds a reference; the proof passes", async () => {
    expect(await check({ type: "channel", id: "telegram" })).toBe("fail");
    const n = calls(home).length;
    const c = ctx(TOKEN);
    const r = await connect.run({ channel: "telegram" }, c);
    expect(r).toEqual({ ok: true, set: true, way: "page" });
    const ran = since(n);
    // Then the service is asked whether it accepts the token (channels list, channels status --probe): read only.
    expect(ran.map(x => x.argv).filter(a => a[0] !== "channels")).toEqual([
      ["secrets", "store", "set", "TELEGRAM_BOT_TOKEN", "--kind", "secret", "--value-file", "-"],
      // One write for the reference and the switch: two a second apart leave the Gateway stuck in its reload.
      ["config", "set", "--batch-json", JSON.stringify([{ path: "channels.telegram.botToken", ref: { source: "store", provider: "default", id: "TELEGRAM_BOT_TOKEN" } }, { path: "channels.telegram.enabled", value: true }])],
    ]);
    expect(ran[0].stdinBytes).toBe(TOKEN.length); // the trailing newline is trimmed, the token is whole
    expect(c.buf!.every(b => b === 0)).toBe(true); // the Buffer is zeroed after the run
    expect(await check({ type: "channel", id: "telegram" })).toBe("pass");
    // The token is in no argv, no log, no result, and no file of the home (journal, fake state, save).
    expect(JSON.stringify(calls(home))).not.toContain(TOKEN);
    expect(JSON.stringify([r, c.logs])).not.toContain(TOKEN);
    for (const f of files(home)) expect(readFileSync(f, "utf8"), f).not.toContain(TOKEN);
  });

  it("a write that ends badly though the config holds the values is a success (read back), with no word of jargon", async () => {
    process.env.FAKE_OPENCLAW_CONFIG_LATE = "1";
    try {
      const c = ctx(TOKEN);
      const n = calls(home).length;
      expect(await connect.run({ channel: "telegram" }, c)).toEqual({ ok: true, set: true, way: "page" });
      expect(since(n).map(x => x.argv.slice(0, 3))).toContainEqual(["config", "get", "channels.telegram.enabled"]);
      expect(await check({ type: "channel", id: "telegram" })).toBe("pass");
      const p = await engine().plan("channel.connect", { channel: "telegram" });
      expect(JSON.stringify([c.logs, p.card.items, p.card.title])).not.toMatch(/secret store|keychain|coffre|trousseau/i);
    } finally { delete process.env.FAKE_OPENCLAW_CONFIG_LATE; }
  });

  it("a token well formed and false is not a connection: the run fails in words, the card is not already, the proof fails", async () => {
    process.env.FAKE_OPENCLAW_TOKEN_BAD = "1";
    const ms = ACCEPT.ms;
    ACCEPT.ms = 300;
    try {
      const c = ctx(TOKEN);
      const n = calls(home).length;
      const r = await connect.run({ channel: "telegram" }, c);
      expect(r).toMatchObject({ ok: false, error: expect.stringContaining("Telegram does not accept this token") });
      expect(since(n).map(x => x.argv)).toContainEqual(["channels", "status", "--channel", "telegram", "--probe", "--json"]);
      expect(JSON.stringify([r, c.logs])).not.toContain(TOKEN);
      channelCheck.forget();
      expect((await engine().plan("channel.connect", { channel: "telegram" })).card.already).toBeUndefined();
      expect(await check({ type: "channel", id: "telegram" })).toBe("fail");
    } finally { delete process.env.FAKE_OPENCLAW_TOKEN_BAD; ACCEPT.ms = ms; channelCheck.forget(); }
    expect(await check({ type: "channel", id: "telegram" })).toBe("pass");
  });

  it("a machine that cannot reach Telegram is not told its token is false: the run names the network, the proof is unverifiable", async () => {
    process.env.FAKE_OPENCLAW_TOKEN_BAD = "net";
    const ms = ACCEPT.ms;
    ACCEPT.ms = 300;
    try {
      const c = ctx(TOKEN);
      const r = await connect.run({ channel: "telegram" }, c);
      expect(r).toMatchObject({ ok: false, error: expect.stringContaining("Telegram could not be reached from this Mac") });
      expect(r.error).not.toContain("does not accept");
      expect(JSON.stringify([r, c.logs])).not.toContain(TOKEN);
      channelCheck.forget();
      expect(await check({ type: "channel", id: "telegram" })).toBe("unverifiable");
    } finally { delete process.env.FAKE_OPENCLAW_TOKEN_BAD; ACCEPT.ms = ms; channelCheck.forget(); }
  });

  it("a program that prints the token back does not leak it into the result or the log", async () => {
    process.env.FAKE_OPENCLAW_SECRETS_ECHO = "1";
    const c = ctx(TOKEN);
    const r = await connect.run({ channel: "telegram" }, c);
    expect(r.ok).toBe(true);
    expect(JSON.stringify([r, c.logs])).not.toContain(TOKEN);
  });

  it("a value that is not a bot token is refused without running anything, and without repeating it", async () => {
    const n = calls(home).length;
    const r = await connect.run({ channel: "telegram" }, ctx("hunter2 is my password"));
    expect(r.ok).toBe(false);
    expect(r.error).not.toContain("hunter2");
    expect(since(n)).toEqual([]);
    expect(botToken(Buffer.from(`  ${TOKEN}\r\n`))?.toString()).toBe(TOKEN);
    expect(botToken(Buffer.from("123:short"))).toBeNull();
  });

  it("no argv of any test ever carried --token", () => {
    expect(calls(home).filter(c => c.argv.includes("--token"))).toEqual([]);
  });

  it("without a token on a local Mac, the Terminal way opens OpenClaw's guided setup; on a hosted machine it asks for the token", async () => {
    process.env.FAKE_OPENCLAW_GUIDED = "1";
    const n = calls(home).length;
    const r = await connect.run({ channel: "telegram" }, ctx(null));
    expect(r).toMatchObject({ ok: true, opened: true, way: "terminal" });
    expect(calls(home).slice(n).find(c => c.bin === "open")?.argv.slice(0, 2)).toEqual(["-a", "Terminal"]);
    for (let i = 0; i < 50 && (await check({ type: "channel", id: "telegram" })) !== "pass"; i++) await new Promise(res => setTimeout(res, 100));
    expect(since(n).map(c => c.argv)).toContainEqual(["channels", "add", "--channel", "telegram"]);
    expect(await check({ type: "channel", id: "telegram" })).toBe("pass");
    expect(await connect.run({ channel: "telegram" }, ctx(null, hosted))).toMatchObject({ ok: false, error: expect.stringMatching(/the bot token goes in the card/) });
  });

});

describe("channel.pair-approve and channel { state: paired }", () => {
  it("approves the waiting code; the channel is then paired", async () => {
    process.env.FAKE_OPENCLAW_CHANNELS = "telegram";
    process.env.FAKE_OPENCLAW_PAIRING = "telegram:ABCD2345";
    expect(await check({ type: "channel", id: "telegram" })).toBe("pass");
    expect(await check({ type: "channel", id: "telegram", state: "paired" })).toBe("fail");
    const { p, r, ran } = await planAndRun("channel.pair-approve", { channel: "telegram", code: "ABCD2345" });
    expect(p.card.command).toBe("openclaw pairing approve telegram ABCD2345");
    expect(JSON.stringify(p.card)).not.toMatch(/req-/); // no request id or sender in the card
    expect(r.state).toBe("ok");
    expect(ran).toEqual([["pairing", "list", "telegram", "--json"], ["pairing", "approve", "telegram", "ABCD2345"]]);
    expect(await check({ type: "channel", id: "telegram", state: "paired" })).toBe("pass");
    // RFC 0041: who was paired is Alta's, kept in the machine's state (mode 600), never in the run's result.
    expect(JSON.stringify(r.result)).not.toMatch(/req-/);
    expect(whoOn("telegram")).toBe("req-abcd2345");
    expect(statSync(pairedPath()).mode & 0o777).toBe(0o600);
  });
  it("RFC 0041: the default destination goes to who is paired; refused before a pairing; Slack and Discord as user:<id>", async () => {
    rmSync(pairedPath(), { force: true });
    process.env.FAKE_OPENCLAW_CHANNELS = "telegram";
    // Nobody paired yet: the step is refused with the step to do first, nothing written.
    expect((await status(engine().plan("runtime.bind", { kind: "channel", provider: "telegram", primary: true })))).toBe(400);
    expect(await check({ type: "channel", id: "telegram", state: "default" })).toBe("fail");
    process.env.FAKE_OPENCLAW_PAIRING = "telegram:ABCD2345";
    await planAndRun("channel.pair-approve", { channel: "telegram", code: "ABCD2345" });
    // A step cannot name the address: only the server's own record is given to the runtime.
    expect(await status(engine().plan("runtime.bind", { kind: "channel", provider: "telegram", primary: true, to: "999" }))).toBe(400);
    const { p, r, ran } = await planAndRun("runtime.bind", { kind: "channel", provider: "telegram", primary: true });
    // The address never reaches the page: neither the card nor the probe carries it.
    expect(p.card.command).toBe(`openclaw config set cron.delivery {"channel":"telegram","to":"<the person paired>"} --strict-json`);
    expect(JSON.stringify(p)).not.toMatch(/req-/);
    expect(r.state).toBe("ok");
    expect(JSON.stringify(r)).not.toMatch(/req-/);
    // The route fields only: OpenClaw refuses any other key (the fake as the real one).
    expect(ran).toEqual([["config", "set", "cron.delivery", JSON.stringify({ channel: "telegram", to: "req-abcd2345" }), "--strict-json"]]);
    expect(await check({ type: "channel", id: "telegram", state: "default" })).toBe("pass");
    expect(await check({ type: "channel", id: "slack", state: "default" })).toBe("fail");
    // Played again with the destination already set (a default changed, a step redone): planned through the adapter,
    // said to be already the case, the address still out of the answer.
    const again = await engine().plan("runtime.bind", { kind: "channel", provider: "telegram", primary: true });
    expect(JSON.stringify(again.card.body)).toMatch(/already the case/);
    expect(JSON.stringify(again)).not.toMatch(/req-/);
    // A channel is bound only as the default destination.
    expect(await status(engine().plan("runtime.bind", { kind: "channel", provider: "telegram" }))).toBe(400);
    const { target } = await import("../runtimes/openclaw/exec/channel-default.mjs" as any);
    expect([target("telegram", "123"), target("slack", "U01"), target("discord", "user:42")]).toEqual(["123", "user:U01", "user:42"]);
  });
  it("RFC 0041: on WhatsApp the default destination is the linked number, read from OpenClaw, never shown", async () => {
    process.env.FAKE_OPENCLAW_CHANNELS = "whatsapp";
    const step = { kind: "channel", provider: "whatsapp", primary: true };
    process.env.FAKE_OPENCLAW_WA_UNLINKED = "1";
    expect((await planAndRun("runtime.bind", step)).r).toMatchObject({ state: "failed", result: { error: expect.stringMatching(/scan the QR code first/) } });
    delete process.env.FAKE_OPENCLAW_WA_UNLINKED;
    const { p, r, ran } = await planAndRun("runtime.bind", step);
    expect(p.card.command).toBe(`openclaw config set cron.delivery {"channel":"whatsapp","to":"<the number linked>"} --strict-json`);
    expect(JSON.stringify([p, r])).not.toMatch(/15550100001/);
    expect(r.state).toBe("ok");
    expect(ran).toContainEqual(["config", "set", "cron.delivery", JSON.stringify({ channel: "whatsapp", to: "+15550100001" }), "--strict-json"]);
    expect(await check({ type: "channel", id: "whatsapp", state: "default" })).toBe("pass");
    // Another phone linked since: the old number is not the owner's chat any more.
    process.env.FAKE_OPENCLAW_WA_SELF = "+15550100009";
    try { expect(await check({ type: "channel", id: "whatsapp", state: "default" })).toBe("fail"); } finally { delete process.env.FAKE_OPENCLAW_WA_SELF; }
  });
  it("an unmatched code fails with OpenClaw's reason", async () => {
    process.env.FAKE_OPENCLAW_CHANNELS = "telegram";
    const { r } = await planAndRun("channel.pair-approve", { channel: "telegram", code: "ZZZZ9999" });
    expect(r).toMatchObject({ state: "failed", result: { ok: false, error: expect.stringMatching(/No pending pairing request/) } });
  });
});

describe("skill.install", () => {
  it("installs a ClawHub skill; the skill check passes", async () => {
    const { p, r, ran } = await planAndRun("skill.install", { ref: "@alta/weather" });
    expect(p.card).toMatchObject({ command: "openclaw skills install @alta/weather", undo: { how: "none" } });
    expect(r.state).toBe("ok");
    expect(ran).toEqual([["skills", "install", "@alta/weather"]]);
    const { skillLister } = await import("../server/checks/skill.mjs" as any);
    expect((await runCheck({ type: "skill", name: "weather" }, { ...checkEnv, skills: skillLister(checkEnv.openclaw) })).status).toBe("pass");
  });

  it("the skills read just before a run are not served after it: the proof sees what the run installed", async () => {
    const { skillLister } = await import("../server/checks/skill.mjs" as any);
    const { freshen } = await import("../server/game.mjs" as any);
    const env = { ...checkEnv, skills: skillLister(checkEnv.openclaw) }, check = () => runCheck({ type: "skill", name: "tides" }, env);
    expect((await check()).status).toBe("fail");
    const { r } = await planAndRun("skill.install", { ref: "@alta/tides" });
    expect(r.state).toBe("ok");
    expect((await check()).status, "kept for a minute, as nothing dropped it").toBe("fail");
    freshen(true);   // what the server does when a run that wrote ends (server/runs/index.mjs)
    expect((await check()).status).toBe("pass");
  });
});

describe("automation.enable, automation.disable, automation.run", () => {
  it("finds the job by its declaration key, turns it on, and undo turns it off again", async () => {
    const { p, r, ran } = await planAndRun("automation.enable", { key: "briefing.morning" });
    expect(p.card.command).toBe("openclaw cron enable 0b7e1c2a-brief");
    expect(r.state).toBe("ok");
    expect(ran).toEqual([["cron", "list", "--all", "--json"], ["cron", "enable", "0b7e1c2a-brief"]]);
    expect(await toggle.byId["automation.enable"].verify({ key: "briefing.morning" })).toEqual({ ok: true });
    const n = calls(home).length;
    await toggle.byId["automation.enable"].undo({ key: "briefing.morning" }, { result: r.result });
    expect(since(n).map(c => c.argv)).toEqual([["cron", "disable", "0b7e1c2a-brief"]]);
  });
  it("finds by a word of the name; a job already in that state changes nothing; undo then changes nothing", async () => {
    const { r, ran } = await planAndRun("automation.enable", { key: "sunrise" });
    expect(r.result).toMatchObject({ ok: true, changed: false });
    expect(ran).toEqual([["cron", "list", "--all", "--json"]]);
    const off = await planAndRun("automation.disable", { key: "sunrise" });
    expect(off.ran.at(-1)).toEqual(["cron", "disable", "5d1f9e40-sunrise"]);
  });
  it("no job, or several, is refused: the game never guesses", async () => {
    process.env.FAKE_OPENCLAW_CRON = JSON.stringify([{ id: "a1", name: "Brief one", enabled: true }, { id: "b2", name: "Brief two", enabled: true }]);
    try {
      const e = engine();
      const p = await e.plan("automation.disable", { key: "brief" });
      expect(p.card.blocked.en).toMatch(/2 automations match/);
      expect((await e.run(p.planId, { agree: true, wait: true })).result).toMatchObject({ ok: false, error: '2 automations match "brief"' });
      expect((await engine().plan("automation.run", { key: "nothing" })).card.blocked.en).toMatch(/no automation matches/);
    } finally { delete process.env.FAKE_OPENCLAW_CRON; }
  });
  it("automation.run runs the job now and waits for it", async () => {
    const { p, r, ran } = await planAndRun("automation.run", { key: "briefing.morning" });
    expect(p.card.command).toBe("openclaw cron run 0b7e1c2a-brief --wait --wait-timeout 10m");
    expect(r.state).toBe("ok");
    expect(ran.at(-1)).toEqual(["cron", "run", "0b7e1c2a-brief", "--wait", "--wait-timeout", "10m"]);
  });
});

describe("agent.render-main", () => {
  // OpenClaw's own template of ~/.openclaw/workspace/IDENTITY.md: the Name field holds a hint, not a name.
  const TEMPLATE = "# IDENTITY.md - Who Am I?\n\n_Fill this in during your first conversation. Make it yours._\n\n- **Name:**\n  _(pick something you like)_\n- **Creature:**\n  _(AI? robot? familiar? ghost in the machine? something weirder?)_\n- **Vibe:**\n  _(how do you come across?)_\n";
  const md = join(home, ".openclaw/workspace/IDENTITY.md");
  const archived = () => { const d = join(home, ".local/share/archive"); return existsSync(d) ? files(d).filter(f => f.includes("IDENTITY")) : []; };
  const ocNames = async () => { const { ocJson } = await import("../runtimes/openclaw/lib/oc.mjs" as any); return (await ocJson(["agents", "list", "--json"])).json.find((a: any) => a.id === "main").identityName; };

  it("sets the identity name of main; verify reads it back; undo gives the name before", async () => {
    process.env.FAKE_OPENCLAW_AGENT_NAME = "Claw";
    const { p, r, ran } = await planAndRun("agent.render-main", { name: "Altaïs" });
    expect(p.card.command).toBe("openclaw agents set-identity --agent main --name Altaïs --json");
    expect(p.card.body.en).toMatch(/now Claw/);
    expect(JSON.stringify(p.card)).not.toMatch(/Daemon/);
    expect(r).toMatchObject({ state: "ok", result: { ok: true, before: "Claw" } });
    expect(ran).toEqual([["agents", "list", "--json"], ["agents", "set-identity", "--agent", "main", "--name", "Altaïs", "--json"]]);
    expect(await mainName.verify({ name: "Altaïs" })).toEqual({ ok: true });
    // OpenClaw writes the name into its config only, and seeds a nameless IDENTITY.md at the first turn: the run made it.
    expect(p.card.writes.join(" ")).toMatch(/IDENTITY\.md: made, with the name/);
    expect(readFileSync(md, "utf8")).toBe("# IDENTITY.md - Who Am I?\n\n- **Name:** Altaïs\n");
    expect(statSync(md).mode & 0o777).toBe(0o600);
    expect((await runCheck({ type: "identity" }, checkEnv)).status).toBe("pass");
    await mainName.undo({ name: "Altaïs" }, { result: r.result });
    expect(existsSync(md)).toBe(false);
    expect(archived().length).toBe(1);
    expect((await ocNames())).toBe("Claw");
  });

  it("identity: a name in OpenClaw's config alone is not one the agent knows; the run gives it to both", async () => {
    try {
      expect(await runCheck({ type: "identity" }, checkEnv)).toMatchObject({ status: "fail" });
      await planAndRun("agent.render-main", { name: "Nova" });
      expect(await check({ type: "identity" })).toBe("pass");
      expect(await mainName.verify({ name: "Nova" })).toEqual({ ok: true });
      // The state of an install that named the config only: OpenClaw's template came at the first turn.
      writeFileSync(md, TEMPLATE);
      expect(await check({ type: "identity" })).toBe("fail");
      expect(await mainName.verify({ name: "Nova" })).toEqual({ ok: false });
      rmSync(md);
      expect(await mainName.verify({ name: "Nova" })).toEqual({ ok: false });
    } finally { rmSync(md, { force: true }); }
  });

  it("an IDENTITY.md that cannot be written fails the run, with its reason", async () => {
    rmSync(join(home, ".openclaw/workspace"), { recursive: true, force: true });
    mkdirSync(join(home, ".openclaw"), { recursive: true });
    writeFileSync(join(home, ".openclaw/workspace"), "");
    try { expect(await mainName.run({ name: "Nova" })).toMatchObject({ ok: false, error: expect.stringMatching(/IDENTITY\.md not written/) }); }
    finally { rmSync(join(home, ".openclaw/workspace")); }
  });

  it("identity: the template's hint is no name (check and the name shown in the game)", async () => {
    mkdirSync(join(home, ".openclaw/workspace"), { recursive: true });
    writeFileSync(md, TEMPLATE);
    try {
      const { identityName } = await import("../server/checks/index.mjs" as any);
      expect(await identityName(home)).toBeNull();
      expect((await runCheck({ type: "identity" }, checkEnv)).status).toBe("fail");
    } finally { rmSync(md, { force: true }); }
  });

  it("writes the name into IDENTITY.md's Name field only, after an archive copy; undo puts the field back", async () => {
    mkdirSync(join(home, ".openclaw/workspace"), { recursive: true });
    writeFileSync(md, TEMPLATE, { mode: 0o644 });
    const before = archived().length;
    try {
      const { p, r } = await planAndRun("agent.render-main", { name: "nova" });
      expect(p.card.writes.join(" ")).toMatch(/IDENTITY\.md: its Name line only/);
      expect(r.state).toBe("ok");
      const after = readFileSync(md, "utf8");
      expect(after).toBe(TEMPLATE.replace("- **Name:**\n  _(pick something you like)_\n", "- **Name:** nova\n"));
      expect(statSync(md).mode & 0o777).toBe(0o644);
      expect(archived().length).toBe(before + 1);
      expect(readFileSync(archived().sort().at(-1)!, "utf8")).toBe(TEMPLATE);
      const { identityName } = await import("../server/checks/index.mjs" as any);
      expect(await identityName(home)).toBe("nova");
      expect((await runCheck({ type: "identity" }, checkEnv)).detail).toMatch(/IDENTITY\.md/);
      await mainName.undo({ name: "nova" }, { result: r.result });
      expect(readFileSync(md, "utf8")).toBe(TEMPLATE);
      expect(await identityName(home)).toBeNull();
    } finally { rmSync(md, { force: true }); }
  });

  it("an IDENTITY.md the player changed after the run is left as it is by the undo", async () => {
    mkdirSync(join(home, ".openclaw/workspace"), { recursive: true });
    writeFileSync(md, TEMPLATE);
    try {
      const { r } = await planAndRun("agent.render-main", { name: "nova" });
      writeFileSync(md, readFileSync(md, "utf8").replace("- **Name:** nova", "- **Name:** Nova Prime"));
      await mainName.undo({ name: "nova" }, { result: r.result });
      expect(readFileSync(md, "utf8")).toContain("- **Name:** Nova Prime");
    } finally { rmSync(md, { force: true }); }
  });

  it("OpenClaw failing: its own error line is in the run's result and shown as why it stopped, not only \"name not set\"", async () => {
    const { failReasons } = await import("../core/runs/card");
    process.env.FAKE_OPENCLAW_FAIL = "agents";
    try {
      const log: string[] = [];
      const r = await mainName.run({ name: "Nova" }, { log: (m: string) => log.push(m) });
      expect(r).toEqual({ ok: false, error: "fake openclaw: agents fails (FAKE_OPENCLAW_FAIL)" });
      expect(failReasons({ log: log.map(msg => ({ msg })), result: r }).reasons).toEqual(["Fake openclaw: agents fails (FAKE_OPENCLAW_FAIL)"]);
    } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
  });

  it("the error line of a program is the one that says what went wrong, not Node's own noise", async () => {
    const { errorLine } = await import("../runtimes/openclaw/lib/oc.mjs" as any);
    // OpenClaw started by a Node too old for it (a world image with Ubuntu's Node 18).
    const node18 = [
      "(node:4242) ExperimentalWarning: Importing JSON modules is an experimental feature and might change at any time",
      "(Use `node --trace-warnings ...` to show where the warning was created)",
      "node:internal/modules/esm/resolve:853",
      "  throw new ERR_UNKNOWN_BUILTIN_MODULE(specifier);",
      "        ^",
      "",
      "Error: node:sqlite is unavailable",
      "    at file:///usr/lib/node_modules/openclaw/dist/index.js:12:9",
      "",
      "Node.js v18.19.1",
    ].join("\n");
    expect(errorLine(node18)).toBe("Error: node:sqlite is unavailable");
    expect(errorLine("gateway not reachable on 127.0.0.1:18789\n")).toBe("gateway not reachable on 127.0.0.1:18789");
    expect(errorLine("")).toBe("");
  });
});

describe("the Daemon's name in IDENTITY.md and OpenClaw's config (runtimes/openclaw/lib/identity-md.mjs)", () => {
  it("reads a name on the same line or under the label; a template hint reads as empty", () => {
    expect(lib.nameInText("- **Name:** Nova\n")).toBe("Nova");
    expect(lib.nameInText("- **Name:**\n  Nova\n- **Vibe:**\n")).toBe("Nova");
    expect(lib.nameInText("- **Name:**\n  _(pick something you like)_\n")).toBe("");
    expect(lib.nameInText("- **Name:** _(pick something you like)_\n")).toBe("");
    expect(lib.nameInText("- **Name:**\n- **Creature:** cat\n")).toBe("");
    expect(lib.nameInText("# nothing here\n")).toBeNull();
  });
  it("reads the config's name of main (agents.entries or agents.list), never a hint", async () => {
    const h = mkdtempSync(join(tmpdir(), "world-identity-"));
    mkdirSync(join(h, ".openclaw"), { recursive: true });
    expect(await lib.daemonName(h)).toBeNull();
    writeFileSync(join(h, ".openclaw/openclaw.json"), JSON.stringify({ agents: { entries: { main: { identity: { name: "nova" } } } } }));
    expect(await lib.daemonName(h)).toBe("nova");
    writeFileSync(join(h, ".openclaw/openclaw.json"), JSON.stringify({ agents: { list: [{ id: "main", identity: { name: "Iris" } }] } }));
    expect(await lib.configName(h)).toBe("Iris");
    // OpenClaw names a new agent after its id: "main" is no name the player gave (seen on a fresh VM).
    writeFileSync(join(h, ".openclaw/openclaw.json"), JSON.stringify({ agents: { entries: { main: { name: "main", identity: { name: "main" } } } } }));
    expect(await lib.daemonName(h)).toBeNull();
    expect(lib.isDefaultName("Main")).toBe(true);
    expect(lib.isDefaultName("Nova")).toBe(false);
    writeFileSync(join(h, ".openclaw/openclaw.json"), JSON.stringify({ agents: { list: [{ id: "main", identity: { name: "Iris" } }] } }));
    // IDENTITY.md comes first, unless it is still the template.
    mkdirSync(join(h, ".openclaw/workspace"), { recursive: true });
    writeFileSync(join(h, ".openclaw/workspace/IDENTITY.md"), "- **Name:**\n  _(pick something you like)_\n");
    expect(await lib.daemonName(h)).toBe("Iris");
    writeFileSync(join(h, ".openclaw/workspace/IDENTITY.md"), "- **Name:** Vega\n");
    expect(await lib.daemonName(h)).toBe("Vega");
  });
});

describe("runtime.read", () => {
  it("update: the channel and whether an update waits, read only", async () => {
    const { p, r, ran } = await planAndRun("runtime.read", { what: "update" });
    expect(p.card).toMatchObject({ command: "openclaw update status --json", writes: [] });
    expect(r.result).toEqual({ ok: true, what: "update", channel: "stable", available: false, latest: null });
    expect(ran).toEqual([["update", "status", "--json"]]);
  });
  it("memory: three notes of the main agent, file names only", async () => {
    const { r, ran } = await planAndRun("runtime.read", { what: "memory" });
    expect(ran).toEqual([["memory", "search", "--agent", "main", "--json", "--max-results", "3", "what matters to me"]]);
    expect(r.result.notes).toHaveLength(3);
    expect(r.result.notes[0]).toEqual({ file: "2026-12-01.md", snippet: "Prefers short morning briefs, in French." });
  });
});

describe("the permission check", () => {
  it("reads the Mac node's permissions: microphone on, speech off by default", async () => {
    expect(await check({ type: "permission", name: "microphone" })).toBe("pass");
    expect(await check({ type: "permission", name: "speech" })).toBe("fail");
    process.env.FAKE_OPENCLAW_PERMISSIONS = "microphone,speechRecognition,screenRecording";
    expect(await check({ type: "permission", name: "speech" })).toBe("pass");
    expect(await check({ type: "permission", name: "screen" })).toBe("pass");
    process.env.FAKE_OPENCLAW_NODES = JSON.stringify({ nodes: [{ nodeId: "x", clientId: "openclaw-ios", deviceFamily: "iPhone", permissions: { microphone: true } }] });
    permissionCheck.forget();
    const r = await runCheck({ type: "permission", name: "microphone" }, checkEnv);
    expect(r).toEqual({ status: "fail", detail: "the OpenClaw app is not connected on this Mac" });
  });
  it("never carries a node id or a device name", async () => {
    permissionCheck.forget();
    const r = await runCheck({ type: "permission", name: "microphone" }, checkEnv);
    expect(JSON.stringify(r)).not.toMatch(/fake-node|Fake Mac/);
  });
});
