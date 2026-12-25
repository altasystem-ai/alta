// channel.connect for Slack, Discord and WhatsApp through OpenClaw (runtimes/openclaw/exec/channel-connect.mjs), in a
// temporary home with the fake openclaw of tests/fakes: the plan only reads, the plugin is added once when missing, each
// token goes on standard input into OpenClaw's secret store and the config holds a reference, the proof passes after.
// The providers of the closed table and the steps a chart gets for them (core/charts/needs.ts, core/charts/plan.ts).
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { CHANNEL_HOSTS, NET_BY_ARG } from "../core/charts/external";
import { bind, ownerAnswer, provider, providersOf } from "../core/charts/needs";
import { CHANNELS, EXECUTORS } from "../core/runs/executors";

const home = mkdtempSync(join(tmpdir(), "alta-exec-channels-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const channelCheck = await import("../server/checks/channel.mjs" as any);
const oc = await import("../runtimes/openclaw/exec/channel-connect.mjs" as any);
const wa = await import("../runtimes/openclaw/lib/whatsapp.mjs" as any);
const { default: connect } = await import("../server/exec/channel-connect.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
const engine = () => createEngine({ caps, host: mac });
const check = async (c: any) => { channelCheck.forget(); return (await runCheck(c, { home, openclaw: process.env.ALTA_OPENCLAW })).status; };
const since = (n: number) => calls(home).slice(n).filter(c => c.bin === "openclaw");
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

// Fake tokens of the right shapes, made here so that no file holds one whole (a secret scanner would stop the push).
const SLACK_BOT = ["xoxb", "fake", "x".repeat(24)].join("-");
const SLACK_APP = ["xapp", "fake", "y".repeat(40)].join("-");
const OWNER = "U0PERSON001";
const DISCORD = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");

/** A run context whose secrets are given once each, as the engine gives them; `bufs` to see they are zeroed. */
const ctx = (secrets: Record<string, string>) => {
  const given = new Set<string>(), bufs: Buffer[] = [], logs: unknown[] = [];
  return { env: { host: mac }, bufs, logs, log: (m: string, d?: unknown) => logs.push({ m, d }),
    secret: (id: string) => { if (given.has(id) || secrets[id] === undefined) return null; given.add(id); const b = Buffer.from(secrets[id] + "\n"); bufs.push(b); return b; } };
};

const STATE = [".fake-openclaw-config.json", ".fake-openclaw-channels.json", ".fake-openclaw-secrets.json", ".fake-openclaw-plugins.json", ".fake-openclaw-pairing.json"];
beforeEach(() => { for (const f of STATE) rmSync(join(home, f), { force: true }); });
afterEach(() => { for (const k of ["FAKE_OPENCLAW_PLUGINS", "FAKE_OPENCLAW_PLUGIN_FAIL"]) delete process.env[k]; });

describe("the providers WhatsApp, Slack and Discord", () => {
  it("are channels of the closed table, each with its sign-ins and its hosts", () => {
    expect(providersOf("channel").map(p => p.id)).toEqual(["telegram", "whatsapp", "slack", "discord", "inbox"]);
    for (const id of ["whatsapp", "slack", "discord"]) {
      const p = provider(id)!;
      expect(p.signins[0]).toMatchObject({ use: "channel.connect", args: { channel: id } });
      expect(CHANNELS).toContain(id);
      expect(CHANNEL_HOSTS[id].length).toBeGreaterThan(0);
      // The runtime carries them: never the engine's answer `channel`, which knows telegram and none only.
      expect(ownerAnswer("channel", id)).toBeUndefined();
    }
    expect(ownerAnswer("channel", "telegram")).toEqual({ channel: "telegram" });
    expect(ownerAnswer("channel", "inbox")).toEqual({ channel: "none" });
    // Slack admits the person chosen when it is connected, with no code; WhatsApp is the owner's own number (their own chat).
    expect(provider("slack")!.signins.map(s => s.use)).toEqual(["channel.connect"]);
    expect(provider("discord")!.signins.map(s => s.use)).toEqual(["channel.connect", "channel.pair-approve"]);
    expect(provider("whatsapp")!.signins.map(s => s.use)).toEqual(["channel.connect"]);
    // The first connect also reaches OpenClaw's plugin catalog.
    const slackNet = NET_BY_ARG["channel.connect"][0].values.slack;
    expect(slackNet.hosts).toEqual(expect.arrayContaining(["slack.com", "clawhub.ai"]));
    expect(EXECUTORS.find(e => e.id === "channel.connect")!.args!.app_token).toMatchObject({ kind: "secret" });
  });
  it("the owner's choice of one of them is not a connection: its sign-ins stay to do; Telegram's is", () => {
    const chart = { needs: { channel: { kind: "channel" } } };
    for (const id of ["slack", "discord"]) expect(bind(chart, { owner: { channel: id } }).channel).toMatchObject({ provider: id, status: "connect" });
    expect(bind(chart, { owner: { channel: "telegram" } }).channel).toMatchObject({ provider: "telegram", status: "bound" });
    expect(bind(chart, { owner: { channel: "slack" }, connected: ["slack"] }).channel).toMatchObject({ provider: "slack", status: "bound" });
  });
});

describe("channel.connect for Slack and Discord", () => {
  it("the plan reads only, asks for the tokens in the card and says the plugin comes first", async () => {
    const n = calls(home).length;
    const p = await engine().plan("channel.connect", { channel: "slack" });
    expect(since(n).every(c => ["channels list"].includes(c.argv.slice(0, 2).join(" ")))).toBe(true);
    expect(p.card.ways).toEqual(["page"]);
    expect(p.card.command).toContain("openclaw plugins install @openclaw/slack");
    expect(p.card.command).toContain("openclaw secrets store set SLACK_APP_TOKEN --kind secret --value-file -");
    expect(p.card.undo.command).toContain("openclaw secrets store rm SLACK_BOT_TOKEN --yes");
    process.env.FAKE_OPENCLAW_PLUGINS = "discord";
    const d = await engine().plan("channel.connect", { channel: "discord" });
    expect(d.card.command).not.toContain("plugins install @openclaw/whatsapp");
    expect(d.card.command).toContain("openclaw config set --batch-json");
    expect(d.card.command).toContain("channels.discord.token");
  });

  it("Slack: the plugin added once, both tokens on stdin only, references in the config; the proof passes", async () => {
    expect(await check({ type: "channel", id: "slack" })).toBe("fail");
    const n = calls(home).length;
    const c = ctx({ token: SLACK_BOT, app_token: SLACK_APP });
    const r = await connect.run({ channel: "slack", owner: OWNER }, c);
    expect(r).toEqual({ ok: true, set: true, way: "page" });
    const ran = since(n);
    expect(ran.map(x => x.argv).filter(a => a[0] !== "channels")).toEqual([
      ["plugins", "install", "@openclaw/slack"],
      ["secrets", "store", "set", "SLACK_BOT_TOKEN", "--kind", "secret", "--value-file", "-"],
      ["secrets", "store", "set", "SLACK_APP_TOKEN", "--kind", "secret", "--value-file", "-"],
      ["config", "set", "--batch-json", JSON.stringify([
        { path: "channels.slack.botToken", ref: { source: "store", provider: "default", id: "SLACK_BOT_TOKEN" } },
        { path: "channels.slack.appToken", ref: { source: "store", provider: "default", id: "SLACK_APP_TOKEN" } },
        { path: "channels.slack.mode", value: "socket" }, { path: "channels.slack.dmPolicy", value: "allowlist" }, { path: "channels.slack.groupPolicy", value: "allowlist" },
        { path: "channels.slack.joinIntro", value: false }, { path: "channels.slack.enabled", value: true },
        { path: "channels.slack.allowFrom", value: [OWNER] },
      ])],
    ]);
    expect(ran.find(x => x.argv[3] === "SLACK_BOT_TOKEN")!.stdinBytes).toBe(SLACK_BOT.length);
    expect(c.bufs.every(b => b.every(x => x === 0))).toBe(true);
    expect(await check({ type: "channel", id: "slack" })).toBe("pass");
    for (const tok of [SLACK_BOT, SLACK_APP]) {
      expect(JSON.stringify([calls(home), r, c.logs])).not.toContain(tok);
      for (const f of files(home)) expect(readFileSync(f, "utf8"), f).not.toContain(tok);
    }
    // Connected: its card says the new tokens replace the old ones ("Connect again"), not that it only checks.
    expect((await engine().plan("channel.connect", { channel: "slack" })).card.already).toEqual({
      en: "Slack is already connected: the new tokens replace the old ones.", fr: "Slack est déjà connecté\u00a0: les nouveaux jetons remplacent les anciens." });
    // Again: the plugin is there, it is not added twice.
    const n2 = calls(home).length;
    expect((await connect.run({ channel: "slack", owner: OWNER }, ctx({ token: SLACK_BOT, app_token: SLACK_APP }))).ok).toBe(true);
    expect(since(n2).some(x => x.argv[0] === "plugins")).toBe(false);
  });

  it("Discord: its token as `channels.discord.token`; the proof passes", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "discord";
    const n = calls(home).length;
    const r = await connect.run({ channel: "discord" }, ctx({ token: DISCORD }));
    expect(r.ok).toBe(true);
    expect(since(n).map(x => x.argv).filter(a => a[0] !== "channels")).toEqual([
      ["secrets", "store", "set", "DISCORD_BOT_TOKEN", "--kind", "secret", "--value-file", "-"],
      ["config", "set", "--batch-json", JSON.stringify([{ path: "channels.discord.token", ref: { source: "store", provider: "default", id: "DISCORD_BOT_TOKEN" } }, { path: "channels.discord.enabled", value: true }])],
    ]);
    expect(await check({ type: "channel", id: "discord" })).toBe("pass");
  });

  it("a value of the wrong shape, or a missing token, runs nothing and repeats nothing", async () => {
    const n = calls(home).length;
    const bad = await connect.run({ channel: "slack", owner: OWNER }, ctx({ token: "hunter2 my password", app_token: SLACK_APP }));
    expect(bad.ok).toBe(false);
    expect(bad.error).not.toContain("hunter2");
    expect((await connect.run({ channel: "slack", owner: OWNER }, ctx({ token: SLACK_BOT }))).error).toMatch(/app-level token/);
    expect((await connect.run({ channel: "slack", owner: OWNER }, ctx({ token: SLACK_APP, app_token: SLACK_BOT }))).ok).toBe(false);
    expect((await connect.run({ channel: "discord" }, ctx({ token: "abc.def" }))).ok).toBe(false);
    expect(since(n).filter(c => c.argv[0] !== "channels")).toEqual([]);
    expect(oc.slackToken(Buffer.from(`  ${SLACK_BOT}\r\n`), "xoxb-")?.toString()).toBe(SLACK_BOT);
    expect(oc.discordToken(Buffer.from(DISCORD))?.toString()).toBe(DISCORD);
  });

  it("a plugin that does not come stops before any token is stored", async () => {
    process.env.FAKE_OPENCLAW_PLUGIN_FAIL = "1";
    const n = calls(home).length;
    const r = await connect.run({ channel: "discord" }, ctx({ token: DISCORD }));
    expect(r).toMatchObject({ ok: false });
    expect(r.error).toMatch(/plugin/);
    expect(since(n).some(c => c.argv[0] === "secrets")).toBe(false);
  });

  it("the tokens are never arguments", () => {
    expect(oc.default.validate({ channel: "slack", app_token: "x" })).toEqual(["app_token is a secret: it is never given in args"]);
    expect(oc.default.validate({ channel: "discord" })).toEqual([]);
    expect(oc.default.validate({ channel: "signal" })).not.toEqual([]);
  });
});

describe("channel.connect for WhatsApp", () => {
  const STATE_WA = join(home, ".fake-openclaw-walogin.json");
  /** A run context that keeps every `live` state the run gave the page. */
  const liveCtx = () => { const c: any = ctx({}); c.lives = []; c.live = (v: unknown) => c.lives.push(v); return c; };
  beforeEach(() => { rmSync(STATE_WA, { force: true }); rmSync(join(home, ".fake-openclaw-walinked"), { force: true }); });
  afterEach(() => { for (const k of ["FAKE_OPENCLAW_CHANNELS", "FAKE_OPENCLAW_WA_UNLINKED", "FAKE_OPENCLAW_WA_SCAN", "FAKE_OPENCLAW_WA_EXPIRE", "FAKE_OPENCLAW_WA_NOQR"]) delete process.env[k]; });

  it("the card: a QR code shown in the page, nothing typed, no Terminal; the plugin first when missing", async () => {
    const p = await engine().plan("channel.connect", { channel: "whatsapp" });
    expect(p.card.ways).toEqual(["page"]);
    expect(p.card.secret).toBeUndefined();
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.command.split("\n")).toEqual([
      "openclaw plugins install @openclaw/whatsapp",
      'openclaw config set --batch-json [{"path":"channels.whatsapp.dmPolicy","value":"allowlist"},{"path":"channels.whatsapp.allowFrom","value":[]},{"path":"channels.whatsapp.groupPolicy","value":"disabled"},{"path":"channels.whatsapp.selfChatMode","value":true}]',
      "openclaw plugins install <Alta OS>/runtimes/openclaw/plugin --force --accept-capabilities",
      'openclaw gateway call web.login.start --admin --json --timeout 45000 --params {"channel":"whatsapp"}',
      'openclaw gateway call web.login.wait --admin --json --timeout 35000 --params {"channel":"whatsapp"}',
      "openclaw gateway restart   (only when OpenClaw stays busy and gives no QR code)",
    ]);
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    expect((await engine().plan("channel.connect", { channel: "whatsapp" })).card.command).not.toContain("plugins install @openclaw/whatsapp");
    const hosted = createEngine({ caps, host: { ...mac, mode: "hosted", has: [] } });
    expect((await hosted.plan("channel.connect", { channel: "whatsapp" })).card.blocked).toBeUndefined();
  });

  it("adds the plugin, shows each QR code as a PNG image (renewed), links, and the proof passes", async () => {
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("fail");
    const n = calls(home).length;
    const c = liveCtx();
    const r = await connect.run({ channel: "whatsapp" }, c);
    expect(r).toMatchObject({ ok: true, way: "page" });
    const argv = since(n).map(x => x.argv);
    expect(argv).toContainEqual(["plugins", "install", "@openclaw/whatsapp"]);
    expect(argv.filter(a => a[2] === "web.login.start")).toHaveLength(1);
    expect(argv.filter(a => a[2] === "web.login.wait")).toHaveLength(2);
    expect(argv.some(a => a[0] === "channels" && a[1] === "login")).toBe(false);
    expect(calls(home).slice(n).some(x => x.bin === "open")).toBe(false);
    const qrs = c.lives.filter((v: any) => v?.phase === "qr").map((v: any) => v.qr);
    expect(qrs).toHaveLength(2);
    expect(new Set(qrs).size).toBe(2);
    for (const q of qrs) expect(wa.qrImage(q)).toBe(q);
    expect(c.lives.at(-1)).toMatchObject({ phase: "checking" });
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("pass");
  });

  it("an expired login starts again with a new QR code", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    process.env.FAKE_OPENCLAW_WA_EXPIRE = "1";
    process.env.FAKE_OPENCLAW_WA_SCAN = "2";
    const n = calls(home).length;
    const c = liveCtx();
    expect(await connect.run({ channel: "whatsapp" }, c)).toMatchObject({ ok: true });
    expect(since(n).filter(x => x.argv[2] === "web.login.start")).toHaveLength(2);
    expect(new Set(c.lives.filter((v: any) => v?.phase === "qr").map((v: any) => v.qr)).size).toBeGreaterThanOrEqual(2);
  });

  it("a Gateway busy applying a config change is waited for; one that stays busy is restarted once, then the QR comes", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    const busy = wa.QR.busyMs;
    wa.QR.busyMs = 400;
    try {
      process.env.FAKE_OPENCLAW_WA_BUSY = "2";
      let n = calls(home).length;
      expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: true });
      expect(since(n).map(x => x.argv.slice(0, 2))).not.toContainEqual(["gateway", "restart"]);
      process.env.FAKE_OPENCLAW_WA_BUSY = "stuck";
      process.env.FAKE_OPENCLAW_WA_UNLINKED = "1";
      n = calls(home).length;
      const c = liveCtx();
      expect(await connect.run({ channel: "whatsapp" }, c)).toMatchObject({ ok: true });
      expect(since(n).filter(x => x.argv[0] === "gateway" && x.argv[1] === "restart")).toHaveLength(1);
      expect(c.lives.some((v: any) => v?.phase === "qr")).toBe(true);
      // The wait is said as it happens: a run that prints nothing reads as one that does nothing.
      const said = JSON.stringify(c.logs);
      expect(said.indexOf("asking OpenClaw for the QR code")).toBeGreaterThan(-1);
      expect(said.indexOf("OpenClaw is busy: waiting for it")).toBeGreaterThan(said.indexOf("asking OpenClaw for the QR code"));
      expect(said.indexOf("OpenClaw restarted: asking for the QR code again")).toBeGreaterThan(said.indexOf("OpenClaw stayed busy: restarting it"));
    } finally { wa.QR.busyMs = busy; delete process.env.FAKE_OPENCLAW_WA_BUSY; }
  });

  it("no QR code from the Gateway: a failure in words, after a few tries", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    process.env.FAKE_OPENCLAW_WA_NOQR = "1";
    const tries = wa.QR.tries;
    wa.QR.tries = 2;
    try {
      const c = liveCtx();
      const r = await connect.run({ channel: "whatsapp" }, c);
      expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/^WhatsApp could not be reached from this machine/) });
      // What OpenClaw said stays in the run's log.
      expect(JSON.stringify(c.logs)).toMatch(/Timed out waiting/);
    } finally { wa.QR.tries = tries; }
  });

  it("an account left without a WhatsApp session is not connected: the card is not already, the proof fails until linked", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    process.env.FAKE_OPENCLAW_CHANNELS = "whatsapp";
    process.env.FAKE_OPENCLAW_WA_UNLINKED = "1";
    expect((await engine().plan("channel.connect", { channel: "whatsapp" })).card.already).toBeUndefined();
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("fail");
    expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: true });
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("pass");
    expect((await engine().plan("channel.connect", { channel: "whatsapp" })).card.already).toBe(true);
  });

  // The number is the owner's own: whoever writes to it is one of their contacts. OpenClaw's default answers each of
  // them with a pairing code (seen on a real machine; scripts/ci/live-whatsapp.mjs plays it on the real program).
  const config = (over: Record<string, unknown>) => writeFileSync(join(home, ".fake-openclaw-config.json"), JSON.stringify(over));
  const policy = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
  const CLOSED = { "channels.whatsapp.dmPolicy": "allowlist", "channels.whatsapp.allowFrom": [], "channels.whatsapp.groupPolicy": "disabled", "channels.whatsapp.selfChatMode": true };

  it("closes the account to everyone but its owner before any QR code is asked", async () => {
    const n = calls(home).length;
    expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: true });
    const argv = since(n).map(x => x.argv);
    const closed = argv.findIndex(a => a[0] === "config" && a[1] === "set"), asked = argv.findIndex(a => a[2] === "web.login.start");
    expect(closed).toBeGreaterThan(-1);
    expect(closed).toBeLessThan(asked);
    expect(policy()).toMatchObject(CLOSED);
  });

  // OpenClaw lets a message an agent starts leave to any group: Alta's plugin holds it, so it is there before the phone is.
  it("no phone is linked without the plugin that holds the agents' messages to other people; the proof asks for it too", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    rmSync(join(home, ".openclaw", "extensions"), { recursive: true, force: true });
    process.env.FAKE_OPENCLAW_PLUGIN_FAIL = "1";
    let n = calls(home).length;
    expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: false, error: expect.stringContaining("the phone was not linked") });
    expect(since(n).some(x => x.argv[2] === "web.login.start")).toBe(false);
    delete process.env.FAKE_OPENCLAW_PLUGIN_FAIL;
    n = calls(home).length;
    expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: true });
    const argv = since(n).map(x => x.argv), put = argv.findIndex(a => a[1] === "install" && a.includes("--accept-capabilities"));
    expect(put).toBeGreaterThan(-1);
    expect(put).toBeLessThan(argv.findIndex(a => a[2] === "web.login.start"));
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("pass");
    // After a new version of Alta the plugin is an older one, which still holds the messages: the channel works.
    const plugin = join(home, ".openclaw", "extensions", "alta-link"), loaded = join(home, ".openclaw", "alta", "link.json");
    const at = (file: string, version: string) => writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), version }));
    at(join(plugin, "package.json"), "1.4.0"); at(loaded, "1.4.0");
    channelCheck.forget();
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("pass");
    // No running Gateway has it loaded: not known, never "not connected".
    at(loaded, "1.3.0");
    channelCheck.forget();
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("unverifiable");
    rmSync(join(home, ".openclaw", "extensions"), { recursive: true, force: true });
    channelCheck.forget();
    expect(await runCheck({ type: "channel", id: "whatsapp" }, { home, openclaw: process.env.ALTA_OPENCLAW })).toMatchObject({ status: "fail", detail: expect.stringContaining("keeps the agents from writing to other people") });
  });

  it("settings that do not hold: no QR code is asked, nothing is linked", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    process.env.FAKE_OPENCLAW_CONFIG_LOST = "1";
    try {
      const n = calls(home).length;
      expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: false, error: expect.stringContaining("the phone was not linked") });
      expect(since(n).some(x => x.argv[2] === "web.login.start")).toBe(false);
    } finally { delete process.env.FAKE_OPENCLAW_CONFIG_LOST; }
  });

  it("a named account is closed too, and who was let in by a closed config stays; an open one lets nobody stay", () => {
    const at = (c: unknown) => Object.fromEntries(wa.closedWrites(c).map((w: any) => [w.path, w.value]));
    expect(at(null)).toEqual(CLOSED);
    expect(at({ dmPolicy: "allowlist", allowFrom: ["15550001111"] })["channels.whatsapp.allowFrom"]).toEqual(["15550001111"]);
    expect(at({ dmPolicy: "allowlist", allowFrom: ["*"] })["channels.whatsapp.allowFrom"]).toEqual([]);
    expect(at({ dmPolicy: "pairing", allowFrom: ["15550001111"] })["channels.whatsapp.allowFrom"]).toEqual([]);
    expect(at({ accounts: { work: { dmPolicy: "open" } } })).toMatchObject({ ...CLOSED, "channels.whatsapp.accounts.work.dmPolicy": "allowlist", "channels.whatsapp.accounts.work.groupPolicy": "disabled" });
  });

  it("says to whom a config is open; what is not set is OpenClaw's default, which is open", () => {
    const shut = { dmPolicy: "allowlist", allowFrom: [], groupPolicy: "disabled" };
    expect(wa.openTo(shut)).toBeNull();
    expect(wa.openTo({ ...shut, groupPolicy: "allowlist", groupAllowFrom: ["15550001111"] })).toBeNull();
    for (const c of [null, {}, { ...shut, dmPolicy: "pairing" }, { ...shut, dmPolicy: "open", allowFrom: ["*"] }, { ...shut, allowFrom: ["*"] }, { ...shut, accounts: { a: { dmPolicy: "pairing" } } }]) expect(wa.openTo(c), JSON.stringify(c)).toBe("contacts");
    for (const c of [{ ...shut, groupPolicy: undefined }, { ...shut, groupPolicy: "open" }]) expect(wa.openTo(c), JSON.stringify(c)).toBe("groups");
  });

  it("a linked account open to others is not in place: the check fails and says so, connecting again closes it", async () => {
    process.env.FAKE_OPENCLAW_PLUGINS = "whatsapp";
    process.env.FAKE_OPENCLAW_CHANNELS = "whatsapp";
    config({ "channels.whatsapp.dmPolicy": "pairing" });
    channelCheck.forget();
    expect(await runCheck({ type: "channel", id: "whatsapp" }, { home, openclaw: process.env.ALTA_OPENCLAW })).toMatchObject({ status: "fail", detail: expect.stringContaining("open to whoever writes to the number") });
    expect((await engine().plan("channel.connect", { channel: "whatsapp" })).card.already).toBeUndefined();
    expect(await connect.run({ channel: "whatsapp" }, liveCtx())).toMatchObject({ ok: true });
    expect(await check({ type: "channel", id: "whatsapp" })).toBe("pass");
  });

  it("its card shows the parts of the run; a channel that connects in seconds has none", async () => {
    const phases = async (channel: string) => ((await engine().plan("channel.connect", { channel })).card.phases ?? []).map((p: any) => p.id);
    expect(await phases("whatsapp")).toEqual(["plugin", "close", "code", "scan"]);
    expect(await phases("telegram")).toEqual([]);
    const c = liveCtx(), gone: string[] = [];
    c.progress = (p: string) => gone.push(p);
    await connect.run({ channel: "whatsapp" }, c);
    expect(gone).toEqual(["plugin", "close", "code", "scan"]);
  });

  it("reads the JSON a command printed after other lines, and takes only PNG data URLs", () => {
    expect(wa.jsonOut('Plugin runtime compatibility: noise\n{\n  "connected": true\n}\n')).toEqual({ connected: true });
    expect(wa.jsonOut("nothing")).toBeNull();
    expect(wa.qrImage("data:image/png;base64,iVBORw0KGgo=")).toBeTruthy();
    for (const bad of ["javascript:alert(1)", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/png;base64,<script>", 42]) expect(wa.qrImage(bad)).toBeNull();
  });
});
