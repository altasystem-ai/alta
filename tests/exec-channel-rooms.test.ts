// Discord connected in three acts (runtimes/openclaw/lib/discord.mjs, exec/channel-connect.mjs, exec/channel-rooms.mjs):
// the token typed sets the application up and lets its owner in, no pairing code; the invitation comes from the plan;
// each agent gets its channel. A fake Discord that answers as its docs say (tests/fakes/discord), the fake openclaw.
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-rooms-"));
Object.assign(process.env, sandboxEnv(home), { FAKE_OPENCLAW_PLUGINS: "discord" });
const { fakeDiscord, GUILDS, OWNER, STRANGER } = await import("./fakes/discord/server.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { whoOn } = await import("../server/lib/paired.mjs" as any);
const lib = await import("../runtimes/openclaw/lib/discord.mjs" as any);

const TOKEN = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const engine = () => createEngine({ caps: { ask: true, install: true, setup: true, forge: false, pay: false }, host: mac });
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

// A login keychain of its own: `security -i` reads one add-generic-password line, find-generic-password -w answers it.
const keychain = join(home, "keychain.txt"), security = join(home, "security");
let d: any;
const start = async (o: object = {}) => { d = await fakeDiscord({ token: TOKEN, ...o }); process.env.ALTA_DISCORD_API = d.base; };
const connect = async (secrets = { token: TOKEN }) => { const e = engine(); return e.run((await e.plan("channel.connect", { channel: "discord" })).planId, { agree: true, wait: true, secrets }); };
const plan = async (args: object = {}) => (await engine().plan("channel.rooms", { channel: "discord", lang: "fr", ...args })).card;
const make = async (args: object = {}) => { const e = engine(); const r = await e.run((await e.plan("channel.rooms", { channel: "discord", lang: "fr", ...args })).planId, { agree: true, wait: true }); return { e, r }; };
const rooms = () => d.state.channels.filter((c: any) => c.type === 0 && c.name !== "general");

beforeAll(() => {
  writeFileSync(security, `#!/bin/sh\nif [ "$1" = "-i" ]; then sed -n 's/.*-w "\\(.*\\)"$/\\1/p' > "${keychain}"; else case "$*" in *discord-bot*) cat "${keychain}" 2>/dev/null ;; *) exit 44 ;; esac; fi\n`);
  chmodSync(security, 0o755);
  process.env.ALTA_PLATFORM_SECURITY = security;
});
beforeEach(() => { for (const f of [".fake-openclaw-config.json", ".fake-openclaw-channels.json", ".fake-openclaw-secrets.json", ".fake-openclaw-agents.json", ".local/state/alta/paired.json", ".openclaw/alta-discord.json", "keychain.txt"]) rmSync(join(home, f), { force: true }); });
afterEach(async () => { await d?.close(); d = undefined; });
afterAll(() => { for (const k of ["ALTA_DISCORD_API", "ALTA_PLATFORM_SECURITY", "FAKE_OPENCLAW_PLUGINS"]) delete process.env[k]; rmSync(home, { recursive: true, force: true }); });

describe("the token alone sets the bot up", () => {
  it("turns Message Content on, lets the owner in, keeps who, and says it nowhere", async () => {
    await start();
    const r = await connect();
    expect(r).toMatchObject({ state: "ok" });
    expect(d.state.app.flags & (1 << 19)).toBeTruthy();
    expect(d.state.app.install_params).toEqual({ scopes: ["bot", "applications.commands"], permissions: lib.PERMISSIONS });
    expect(config()).toMatchObject({ "channels.discord.enabled": true, "channels.discord.applicationId": d.state.app.id, "channels.discord.allowFrom": [OWNER], "channels.discord.dmPolicy": "allowlist" });
    expect(whoOn("discord")).toBe(OWNER);
    expect(JSON.stringify(r)).not.toContain(OWNER);
    expect(JSON.stringify([r, calls(home)])).not.toContain(TOKEN);
    for (const f of files(home).filter(f => f !== keychain)) expect(readFileSync(f, "utf8"), f).not.toContain(TOKEN);
  });
  it("an intent Discord leaves off stores nothing, and gives the page where it is turned on", async () => {
    await start({ stuck: true });
    const r = await connect();
    expect(r.state).toBe("failed");
    expect(r.result.error).toContain(`https://discord.com/developers/applications/${d.state.app.id}/bot`);
    expect(existsSync(keychain)).toBe(false);
    expect(existsSync(join(home, ".fake-openclaw-config.json"))).toBe(false);
  });
});

describe("one channel per agent", () => {
  it("the plan gives the invitation until the bot is on a server; nothing runs meanwhile", async () => {
    await start(); await connect();
    const c = await plan();
    expect(c.blocked).toBeTruthy();
    const u = new URL(c.waits.url);
    expect(u.origin + u.pathname).toBe("https://discord.com/oauth2/authorize");
    expect(Object.fromEntries(u.searchParams)).toEqual({ client_id: d.state.app.id, scope: "bot applications.commands", permissions: lib.PERMISSIONS, integration_type: "0" });
    d.join(c.waits.url);
    const then = await plan();
    expect(then.blocked).toBeUndefined();
    expect(then.on).toEqual({ name: GUILDS[0].name, url: `https://discord.com/channels/${GUILDS[0].id}` });
    expect(then.items.map((i: any) => i.name)).toEqual(["#main", "#operator", "#reviewer", "#guardian", "#architect"]);
  });
  it("makes them private, routes each to its agent, greets once; a second run makes only what is missing; undo routes back", async () => {
    await start(); await connect();
    d.join((await plan()).waits.url);
    const { e, r } = await make();
    expect(r).toMatchObject({ state: "ok", result: { dm: true } });
    expect(rooms()).toHaveLength(5);
    for (const c of rooms()) {
      expect(c.permission_overwrites.find((o: any) => o.id === GUILDS[0].id)).toMatchObject({ type: 0, deny: "1024" });
      expect(c.permission_overwrites.map((o: any) => o.id)).toEqual([GUILDS[0].id, OWNER, d.state.app.id]);
    }
    const cfg = config(), g = cfg["channels.discord.guilds"][GUILDS[0].id], main = rooms().find((c: any) => c.name === "main").id;
    expect(g).toMatchObject({ requireMention: true, users: [OWNER] });
    expect(g.users).not.toContain(STRANGER);
    expect(g.channels[main]).toEqual({ enabled: true, requireMention: false });
    expect(g.channels["*"]).toEqual({ enabled: true, requireMention: true });
    expect(cfg.bindings).toHaveLength(5);
    expect(cfg.bindings).toContainEqual({ agentId: "main", match: { channel: "discord", accountId: "default", peer: { kind: "channel", id: main } } });
    expect((await plan()).already).toBe(true);
    // A channel deleted in Discord comes back alone, its old route gone; nobody is greeted twice.
    d.state.channels = d.state.channels.filter((c: any) => c.id !== main);
    expect((await plan()).items.map((i: any) => i.name)).toEqual(["#main"]);
    const two = await make();
    expect(two.r.state).toBe("ok");
    expect(rooms()).toHaveLength(5);
    expect(config().bindings).toHaveLength(5);
    expect(JSON.stringify(config())).not.toContain(main);
    expect(d.state.messages).toHaveLength(1);
    void e;
  });
  it("an agent added later gets its channel by itself, only where the channels were made", async () => {
    const { roomsAfter } = await import("../server/exec/channel-rooms.mjs");
    await start(); await connect();
    d.join((await plan()).waits.url);
    await roomsAfter();
    expect(rooms()).toHaveLength(0);
    await make();
    // The machine as it is with one agent more: one agent has no channel yet.
    const last = rooms().at(-1);
    d.state.channels = d.state.channels.filter((c: any) => c !== last);
    await roomsAfter();
    expect(rooms()).toHaveLength(5);
    expect((await plan()).already).toBe(true);
    // Discord away: said in the log, nothing thrown.
    d.state.channels = d.state.channels.filter((c: any) => c.type !== 0);
    await d.close();
    const lines: string[] = [];
    await roomsAfter({ log: (m: string) => lines.push(m) });
    expect(lines.join()).toContain("the channel of the new agent is not made");
  });
  it("the undo puts OpenClaw back and leaves the channels in Discord", async () => {
    await start(); await connect();
    d.join((await plan()).waits.url);
    const { e, r } = await make();
    expect((await e.undo(r.id, { wait: true })).state).toBe("ok");
    expect(config().bindings).toEqual([]);
    expect(config()["channels.discord.guilds"]).toEqual({});
    expect(rooms()).toHaveLength(5);
  });
  it("direct messages closed: said, and the channels are made all the same", async () => {
    await start({ dmClosed: true }); await connect();
    d.join((await plan()).waits.url);
    const { r } = await make();
    expect(r).toMatchObject({ state: "ok", result: { dm: false } });
    expect((await plan()).notice.fr).toMatch(/messages directs/);
    expect(rooms()).toHaveLength(5);
  });
  it("several servers: asked which", async () => {
    await start(); await connect();
    const url = (await plan()).waits.url;
    d.join(url); d.join(url, 1);
    expect((await plan()).choices).toEqual({ arg: "server", options: GUILDS.map((g: any) => ({ value: g.id, label: g.name })) });
    expect((await make({ server: GUILDS[1].id })).r.state).toBe("ok");
    expect(rooms().every((c: any) => c.guild_id === GUILDS[1].id)).toBe(true);
  });
  it("an application of a team names nobody: a pairing code first", async () => {
    await start({ team: true });
    expect((await connect()).state).toBe("ok");
    expect(whoOn("discord")).toBeUndefined();
    expect(config()["channels.discord.allowFrom"]).toBeUndefined();
    d.join((await plan()).waits.url);
    expect(await plan()).toMatchObject({ pairs: true });
  });
  it("never takes who from the step", async () => {
    await start();
    await expect(engine().plan("channel.rooms", { channel: "discord", who: STRANGER })).rejects.toMatchObject({ status: 400 });
  });
});
