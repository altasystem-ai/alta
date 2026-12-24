// Slack connected with no pairing code (runtimes/openclaw/exec/channel-connect.mjs), then a private channel per agent
// (exec/slack-rooms.mjs): only the person chosen is let in, a colleague is nowhere in OpenClaw's config. The simulated
// Slack of tests/fakes/slack, with two persons; the fake openclaw.
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-slack-rooms-"));
Object.assign(process.env, sandboxEnv(home), { FAKE_OPENCLAW_PLUGINS: "slack", ALTA_PLATFORM_SECURITY: join(FAKES, "platform", "security") });
const { startSlack, TOKENS, IDS } = await import("./fakes/slack/slack.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { roomsAfter } = await import("../server/exec/channel-rooms.mjs" as any);
const { whoOn } = await import("../server/lib/paired.mjs" as any);
const { slackRoom } = await import("../runtimes/openclaw/exec/slack-rooms.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const engine = () => createEngine({ caps: { ask: true, install: true, setup: true, forge: false, pay: false }, host: mac });
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
/** Fresh each time: the engine empties what it takes. */
const secrets = () => ({ token: TOKENS.bot, app_token: TOKENS.app });

let slack: any;
const connect = async (args: object = { owner: IDS.user }) => { const e = engine(); return e.run((await e.plan("channel.connect", { channel: "slack", ...args })).planId, { agree: true, wait: true, secrets: secrets() }); };
const plan = async () => (await engine().plan("channel.rooms", { channel: "slack", lang: "fr" })).card;
const make = async () => { const e = engine(); return { e, r: await e.run((await e.plan("channel.rooms", { channel: "slack", lang: "fr" })).planId, { agree: true, wait: true }) }; };

beforeEach(async () => {
  for (const f of readdirSync(home)) if (f.startsWith(".fake-openclaw")) rmSync(join(home, f), { force: true });
  for (const f of [".local/state/alta/paired.json", ".openclaw/alta-slack.json"]) rmSync(join(home, f), { force: true });
  slack = await startSlack({ colleague: true });
  process.env.ALTA_SLACK_API = slack.base;
});
afterEach(async () => { await slack?.stop(); });
afterAll(() => { for (const k of ["ALTA_SLACK_API", "ALTA_PLATFORM_SECURITY", "FAKE_OPENCLAW_PLUGINS"]) delete process.env[k]; rmSync(home, { recursive: true, force: true }); });

describe("who talks with the agents", () => {
  it("only the person chosen is let in, kept, and said nowhere; nobody is ever sent a code", async () => {
    const r = await connect();
    expect(r).toMatchObject({ state: "ok" });
    expect(config()).toMatchObject({ "channels.slack.dmPolicy": "allowlist", "channels.slack.groupPolicy": "allowlist", "channels.slack.allowFrom": [IDS.user], "channels.slack.joinIntro": false });
    expect(JSON.stringify(config())).not.toContain(IDS.colleague);
    expect(whoOn("slack")).toBe(IDS.user);
    expect(JSON.stringify(r.result)).not.toContain(IDS.user);
    expect(JSON.stringify([r, calls(home)])).not.toContain(TOKENS.bot);
  });
  it("nobody chosen, or somebody not in the workspace: nothing is stored", async () => {
    expect((await connect({})).result.error).toMatch(/nobody is chosen/);
    expect((await connect({ owner: "U0NOBODY001" })).result.error).toMatch(/not in this Slack workspace/);
    expect(files(home).some(f => f.endsWith(".fake-openclaw-config.json"))).toBe(false);
    await expect(engine().plan("channel.connect", { channel: "slack", owner: "maya" })).rejects.toMatchObject({ status: 400 });
  });
});

describe("one private channel per agent", () => {
  it("made with the person in it, open to that person alone, routed to its agent; a second run makes only what is missing", async () => {
    await connect();
    const agents = (await plan()).items.length;
    expect(agents).toBeGreaterThan(1);
    expect((await make()).r.state).toBe("ok");
    expect(slack.rooms).toHaveLength(agents);
    for (const x of slack.rooms) {
      expect(x.name).toMatch(/^alta-/);
      expect(x.members).toEqual([IDS.botUser, IDS.user]);
      expect(config()["channels.slack.channels"][x.id]).toEqual({ enabled: true, requireMention: false, users: [IDS.user] });
    }
    const main = slack.rooms.find((x: any) => x.name === "alta-main");
    expect(config().bindings).toContainEqual({ agentId: "main", match: { channel: "slack", accountId: "default", peer: { kind: "channel", id: main.id } } });
    expect((await plan()).already).toBe(true);
    // Archived in Slack: that one alone comes back, its old route gone.
    slack.rooms.splice(slack.rooms.indexOf(main), 1);
    main.id = "C0GONE00001";
    expect((await make()).r.state).toBe("ok");
    expect(slack.rooms).toHaveLength(agents);
    expect(config().bindings).toHaveLength(agents);
  });
  it("a name taken in the workspace gets a number", async () => {
    await connect();
    slack.rooms.push({ id: "C0TAKEN0001", name: "alta-main", members: [] });
    expect((await make()).r.state).toBe("ok");
    expect(slack.rooms.map((x: any) => x.name)).toContain("alta-main-2");
    expect(["Équipe Produit", "Alta", "alta-notes"].map(slackRoom)).toEqual([expect.stringMatching(/^alta-/), "alta", "alta-notes"]);
  });
  it("the undo puts OpenClaw back and leaves the channels in Slack", async () => {
    await connect();
    const { e, r } = await make(), n = slack.rooms.length;
    expect((await e.undo(r.id, { wait: true })).state).toBe("ok");
    expect(config().bindings).toEqual([]);
    expect(config()["channels.slack.channels"]).toEqual({});
    expect(slack.rooms).toHaveLength(n);
  });
  it("an agent added later gets its channel by itself, only where channels were made", async () => {
    await connect();
    await roomsAfter();
    expect(slack.rooms).toHaveLength(0);
    await make();
    const gone = slack.rooms.pop();
    await roomsAfter();
    expect(slack.rooms.map((x: any) => x.name)).toContain(gone.name);
  });
  it("Slack not connected: blocked; who is never taken from the step", async () => {
    expect((await plan()).blocked).toBeTruthy();
    await expect(engine().plan("channel.rooms", { channel: "slack", who: IDS.colleague })).rejects.toMatchObject({ status: 400 });
  });
});
