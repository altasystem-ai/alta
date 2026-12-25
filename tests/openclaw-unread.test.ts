// What OpenClaw holds is written over only once it was read (runtimes/openclaw/lib/oc.mjs `held`): never set is an answer
// of its own, a state that stays locked or a command cut short is none. Each writer that starts from what is there is played with
// the fake openclaw giving no answer to one read (FAKE_OPENCLAW_UNREAD).
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-unread-"));
const TG = "7412345678:AAFakeTokenForTestsOnly_abcdefghijklmnop", DC = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");
const G = "-1001112223334";
const security = join(home, "security");
writeFileSync(security, `#!/bin/sh\ncase "$*" in *discord-bot*) echo '${DC}';; *telegram*) echo '${TG}';; *) exit 44;; esac\n`);
chmodSync(security, 0o755);
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: security, FAKE_OPENCLAW_PLUGINS: "discord whatsapp", FAKE_OPENCLAW_WA_UNLINKED: "1" });

const { fakeDiscord, GUILDS, OWNER } = await import("./fakes/discord/server.mjs" as any);
const { createTelegram } = await import("./fakes/telegram/bot-api.mjs" as any);
const { startSlack, TOKENS, IDS } = await import("./fakes/slack/slack.mjs" as any);
const { PERMISSIONS } = await import("../runtimes/openclaw/lib/discord.mjs" as any);
const oc = await import("../runtimes/openclaw/lib/oc.mjs" as any);
const exec = async (name: string) => await import(`../runtimes/openclaw/exec/${name}.mjs`) as any;

const file = join(home, ".fake-openclaw-config.json");
const config = () => JSON.parse(readFileSync(file, "utf8"));
/** The read of this path (or this MCP server) is no answer: nothing printed, or the lock's words (`as`). */
const unread = (what: string, as = "silent") => { process.env.FAKE_OPENCLAW_UNREAD = what; process.env.FAKE_OPENCLAW_UNREAD_AS = as; };
const answers = () => { delete process.env.FAKE_OPENCLAW_UNREAD; delete process.env.FAKE_OPENCLAW_UNREAD_AS; };
const ctx = (secrets: Record<string, string> = {}): any => ({ log: () => {}, live: () => {}, secret: (id: string) => (secrets[id] ? Buffer.from(secrets[id]) : null) });
// The owner's own: routes, another Discord server, people let in on WhatsApp and Discord, a setting, an MCP server.
const OWN = {
  bindings: [{ agentId: "family", match: { channel: "whatsapp", accountId: "default", peer: { kind: "direct", id: "+15550001" } } }],
  "channels.discord.guilds": { "999999999999999999": { requireMention: true, users: ["1"], channels: {} } },
  "channels.discord.allowFrom": ["222222222222222222"],
  "channels.slack.channels": { C0OWNER: { enabled: true } },
  "channels.whatsapp.dmPolicy": "allowlist", "channels.whatsapp.allowFrom": ["+15550001111", "+15550002222"],
  "talk.provider": "mlx", "tools.media.models": [{ type: "provider", capabilities: ["audio"] }],
  "mcp.servers": { notes: { command: "/opt/mine", args: ["--mine"] } },
};
let d: any, T: any, slack: any;
beforeAll(async () => {
  d = await fakeDiscord({ token: DC }); process.env.ALTA_DISCORD_API = d.base;
  d.join(`https://discord.com/oauth2/authorize?${new URLSearchParams({ client_id: d.state.app.id, scope: "bot applications.commands", permissions: PERMISSIONS, integration_type: "0" })}`);
  T = await createTelegram({ token: TG }); process.env.ALTA_TELEGRAM_API = T.url;
  slack = await startSlack({ colleague: true }); process.env.ALTA_SLACK_API = slack.base;
});
afterAll(async () => { answers(); await d.close(); await T.close(); await slack.stop(); rmSync(home, { recursive: true, force: true }); });
beforeEach(() => { answers(); rmSync(join(home, ".openclaw/alta-discord.json"), { force: true }); writeFileSync(file, JSON.stringify(OWN)); });

describe("what OpenClaw holds", () => {
  it("is a value, never set, or not said: a command cut short or a lock says nothing, in words or in JSON", async () => {
    expect(await oc.setting("talk.provider")).toEqual({ set: true, value: "mlx" });
    expect(await oc.setting("talk.speechLocale")).toEqual({ set: false });
    for (const as of ["silent", "lock", "json"]) { unread("talk.provider", as); expect(await oc.setting("talk.provider"), as).toBeNull(); }
  }, 60000);
});

describe("a writer whose read is no answer changes nothing and says so", () => {
  const rooms = { channel: "discord", server: GUILDS[0].id, who: OWNER };
  const mcp = { chart: "demo", server: "notes", name: "notes", stdio: { command: "npx", args: ["-y", "notes-mcp"] } };
  const model = join(home, ".local/share/alta/models/whisper/x.bin");
  it.each([
    ["the channels of Discord, their routes", "bindings", "channel-rooms", rooms],
    ["the channels of Discord, the owner's other server", "channels.discord.guilds", "channel-rooms", rooms],
    ["Discord connected, who is let in", "channels.discord.allowFrom", "channel-connect", { channel: "discord" }],
    ["a Telegram group", "bindings", "channel-group", { channel: "telegram", group: "lune--main", agent: "lune--lead", chat: G }],
    ["WhatsApp linked again", "channels.whatsapp", "channel-connect", { channel: "whatsapp" }],
    ["a setting", "talk.provider", "config-set", { path: "talk.provider", value: "system" }],
    ["the voice", "tools.media.models", "transcription-connect", { provider: "local", program: "/bin/sh", model }],
    ["an MCP server", "notes", "mcp-set", mcp],
  ])("%s", async (_what, path, name, args) => {
    mkdirSync(join(model, ".."), { recursive: true }); writeFileSync(model, "");
    unread(path);
    const n = calls(home).length;
    expect(await (await exec(name)).default.run(args, ctx({ token: DC }))).toMatchObject({ ok: false, error: expect.stringMatching(/did not (answer|say)/) });
    expect(config()).toEqual(OWN);
    expect(calls(home).slice(n).filter(c => c.bin === "openclaw" && ["set", "unset", "store"].includes(c.argv[1]))).toEqual([]);
  }, 60000);

  it("the channels of Slack", async () => {
    // This one's bot token is Slack's, kept in the same keychain.
    const own = readFileSync(security, "utf8");
    writeFileSync(security, `#!/bin/sh\necho '${TOKENS.bot}'\n`);
    try {
      for (const path of ["bindings", "channels.slack.channels"]) {
        unread(path);
        expect(await (await exec("slack-rooms")).default.run({ channel: "slack", who: IDS.user }, ctx())).toMatchObject({ ok: false, error: expect.stringContaining("did not answer") });
      }
      expect(config()).toEqual(OWN);
    } finally { writeFileSync(security, own); }
  }, 60000);

  it("an MCP server not read is not said to be taken away", async () => {
    const { default: add, remove } = await exec("mcp-set");
    const a = { ...mcp, server: "mine", name: "mine" };
    expect(await add.run(a, ctx())).toMatchObject({ ok: true });
    unread("mine");
    expect(await remove.run(a, ctx())).toMatchObject({ ok: false });
    answers();
    expect(config()["mcp.servers"].mine).toBeTruthy();
    expect(await remove.run(a, ctx())).toMatchObject({ ok: true });
    expect(config()["mcp.servers"].mine).toBeUndefined();
  }, 60000);
});

describe("a check whose read gave nothing", () => {
  it("is unverifiable: neither the tools of an agent nor the default destination are said", async () => {
    const check = async (type: string, k: object) => (await (await import(`../runtimes/openclaw/checks/${type}.mjs`)).default(k, { openclaw: process.env.ALTA_OPENCLAW })).status;
    unread("agents.entries.main.tools");
    expect(await check("agent", { id: "main", server: "alta" })).toBe("unverifiable");
    unread("cron.delivery");
    expect(await check("channel", { id: "telegram", state: "default" })).toBe("unverifiable");
  });
});
