// The places of the agents in a chat service, on a machine with many agents (76 were on a real one): Discord's 50 channels
// per category, and the limits Telegram, Slack and WhatsApp put on how fast a group or a channel is made. The adapter's own
// executors (runtimes/openclaw/exec), the fakes of each service, the fake openclaw.
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-many-agents-"));
const TG = "7412345678:AAFakeTokenForTestsOnly_abcdefghijklmnop", DC = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");
const { startSlack, TOKENS, IDS } = await import("./fakes/slack/slack.mjs" as any);
const security = join(home, "security");
writeFileSync(security, `#!/bin/sh\ncase "$*" in *discord-bot*) echo '${DC}' ;; *slack-bot*) echo '${TOKENS.bot}' ;; *telegram-bot*) echo '${TG}' ;; *) exit 44 ;; esac\n`);
chmodSync(security, 0o755);
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: security, FAKE_OPENCLAW_PLUGINS: "discord,slack" });

const { fakeDiscord, GUILDS, OWNER } = await import("./fakes/discord/server.mjs" as any);
const { createTelegram } = await import("./fakes/telegram/bot-api.mjs" as any);
const { default: discord, sees } = await import("../runtimes/openclaw/exec/channel-rooms.mjs" as any);
const { inviteUrl } = await import("../runtimes/openclaw/lib/discord.mjs" as any);
const { default: slackRooms } = await import("../runtimes/openclaw/exec/slack-rooms.mjs" as any);
const { default: topics } = await import("../runtimes/openclaw/exec/channel-topics.mjs" as any);
const { default: groups } = await import("../runtimes/openclaw/exec/whatsapp-groups.mjs" as any);
const { community } = await import("../runtimes/openclaw/plugin/community.mjs" as any);

const MANY = 76, config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
// Five come with the fake; the others are added.
beforeAll(() => writeFileSync(join(home, ".fake-openclaw-agents.json"), JSON.stringify({ __added: Object.fromEntries(Array.from({ length: MANY - 5 }, (_, i) => [`agent-${i + 1}`, { workspace: home }])) })));
afterAll(() => { for (const k of ["ALTA_DISCORD_API", "ALTA_SLACK_API", "ALTA_TELEGRAM_API", "ALTA_PLATFORM_SECURITY", "FAKE_OPENCLAW_PLUGINS"]) delete process.env[k]; rmSync(home, { recursive: true, force: true }); });

describe("76 agents", () => {
  it("Discord: a second category once the first is full, and none more for an agent added later", async () => {
    const d = await fakeDiscord({ token: DC });
    process.env.ALTA_DISCORD_API = d.base;
    d.join(inviteUrl(d.state.app.id));
    const a = { channel: "discord", who: OWNER }, of = (type: number) => d.state.channels.filter((c: any) => c.type === type && c.name !== "general");
    expect(await discord.run(a)).toMatchObject({ ok: true, count: MANY });
    expect(of(4).map((c: any) => c.name)).toEqual(["Alta", "Alta 2"]);
    expect(of(0)).toHaveLength(MANY);
    expect((await discord.verify(a)).ok).toBe(true);
    d.state.channels.splice(d.state.channels.indexOf(of(0).at(-1)), 1);
    expect(await discord.run({ ...a, kept: true })).toMatchObject({ ok: true, count: MANY });
    expect(of(4)).toHaveLength(2);
    await d.close();
  });
  it("Discord: the channels of a bot connected before, that this one does not see, are made again", async () => {
    const d = await fakeDiscord({ token: DC });
    process.env.ALTA_DISCORD_API = d.base;
    rmSync(join(home, ".openclaw", "alta-discord.json"), { force: true });
    d.join(inviteUrl(d.state.app.id));
    const a = { channel: "discord", who: OWNER };
    await discord.run(a);
    for (const c of d.state.channels) for (const o of c.permission_overwrites ?? []) if (o.id === d.state.app.id) o.id = "100000000000000099";
    expect((await discord.verify(a)).ok).toBe(false);
    expect((await discord.run(a)).ok).toBe(true);
    expect((await discord.verify(a)).ok).toBe(true);
    expect(sees({}, GUILDS[0].id, "1")).toBe(true);
    await d.close();
  });
  it("Slack: waits when Slack says so, and invites again only who is not in yet", async () => {
    const s = await startSlack({});
    process.env.ALTA_SLACK_API = s.base;
    s.limits.create = 40;
    const a = { channel: "slack", who: IDS.user };
    expect(await slackRooms.run(a)).toMatchObject({ ok: true, count: MANY });
    expect(s.rooms).toHaveLength(MANY);
    s.rooms.pop();
    const invited = () => s.calls.filter((c: any) => c.method === "conversations.invite").length, n = invited();
    expect(await slackRooms.run({ ...a, kept: true })).toMatchObject({ ok: true, made: 1 });
    expect(invited()).toBe(n + 1);
    await s.stop();
  }, 20000);
  it("Telegram: waits when Telegram says so, and makes each topic once", async () => {
    const t = await createTelegram({ token: TG });
    process.env.ALTA_TELEGRAM_API = t.url;
    let chat = t.person.newGroup("Maison");
    chat = t.person.topics(chat); t.person.admin(chat);
    t.state.limit = 40;
    expect(await topics.run({ channel: "telegram", topics: true, owner: "8734062810" })).toMatchObject({ ok: true, made: MANY - 1 });
    expect(Object.keys(t.state.chats[chat].topics)).toHaveLength(MANY - 1);
    await t.close();
  }, 20000);
  it("WhatsApp: a group is made without asking about each of the others", async () => {
    let asked = 0;
    const linked = Array.from({ length: MANY }, (_, i) => ({ id: `${i + 10}@g.us`, subject: `g${i}` }));
    const sock = { communityFetchLinkedGroups: async () => ({ linkedGroups: linked }), groupMetadata: async (id: string) => { asked++; if (id === "9@g.us") throw Object.assign(new Error("item-not-found"), { data: 404 }); return { id }; },
      communityCreateGroup: async (subject: string) => { linked.push({ id: "999@g.us", subject }); return null; }, groupFetchAllParticipating: async () => Object.fromEntries(linked.map(g => [g.id, g])) };
    expect(await community(sock, { op: "group", name: "New", parent: "1@g.us" })).toEqual({ id: "999@g.us" });
    expect(asked).toBe(0);
    const ids = Array.from({ length: 120 }, (_, i) => `${i + 10}@g.us`);
    // Those the first answer lacks are asked about, never dropped.
    expect((await community(sock, { op: "here", ids: [...ids, "9@g.us"] })).ids).toEqual(ids);
    expect(asked).toBe(120 - MANY + 1);
  });
});

it("the undo of the WhatsApp groups leaves the routes another channel got since", async () => {
  const other = { agentId: "operator", match: { channel: "discord", peer: { kind: "channel", id: "4" } } }, ours = { agentId: "main", match: { channel: "whatsapp", peer: { kind: "group", id: "12@g.us" } } };
  const c = config();
  writeFileSync(join(home, ".fake-openclaw-config.json"), JSON.stringify({ ...c, bindings: [ours, other] }));
  writeFileSync(join(home, ".openclaw", "alta-whatsapp-groups.json"), JSON.stringify({ owner: "+15550100001", community: "11@g.us", groups: { main: "12@g.us" } }));
  expect(await groups.undo({}, { result: { ok: true, before: { whatsapp: {}, bindings: [] } } })).toEqual({ ok: true });
  expect(config().bindings).toEqual([other]);
});
