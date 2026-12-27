// The owner's Telegram group, one topic per agent (executor channel.topics: runtimes/openclaw/exec/channel-topics.mjs,
// lib/telegram.mjs), played as a person plays it, on the shared fake Telegram (tests/fakes/telegram) and the fake OpenClaw:
// each step is seen done by itself, nobody's group is taken for the owner's, the topics are made once, General goes to the
// main agent, the bot's updates are never read (its poller goes on), and an agent added later gets its topic.
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const TOKEN = "7412345678:AAFakeTokenForTestsOnly_abcdefghijklmnop", OWNER = "8734062810";
const home = mkdtempSync(join(tmpdir(), "alta-telegram-topics-"));
const security = join(home, "fake-security");
writeFileSync(security, `#!/bin/sh\n[ "$1" = find-generic-password ] && [ -f "${home}/kept" ] && cat "${home}/kept" && exit 0\nexit 44\n`);
chmodSync(security, 0o755);
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: security });

const { createTelegram } = await import("./fakes/telegram/bot-api.mjs" as any);
let T: any;
beforeAll(async () => { T = await createTelegram({ token: TOKEN }); process.env.ALTA_TELEGRAM_API = T.url; });
afterAll(() => T?.close());

const R = await import("../server/runtimes/index.mjs" as any);
const { default: topics, topicsAfter } = await import("../server/exec/channel-topics.mjs" as any);
const { keepPaired, groupOn } = await import("../server/lib/paired.mjs" as any);
const { telegramChat } = await import("../server/exec/alert-connect.mjs" as any);
const { default: agents } = await import("../server/exec/agent-chart.mjs" as any);
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const plan = async () => topics.plan({ channel: "telegram" }, await topics.probe({ channel: "telegram" }));
const left = (card: any) => card.todo.filter((t: any) => !t.done).map((t: any) => t.id);
const { oc } = await import("../runtimes/openclaw/lib/oc.mjs" as any);
// OpenClaw holds five agents already (tests/fakes/openclaw/commands/agents.mjs): main and four more.
const CORE = ["architect", "guardian", "operator", "reviewer"];
const agent = (id: string) => { mkdirSync(join(home, id)); return oc(["agents", "add", id, "--workspace", join(home, id), "--non-interactive", "--json"]); };

describe("one topic per agent in the owner's group", () => {
  let chat = "";
  it("says what is missing first: the token, then the pairing", async () => {
    expect((await plan()).blocked.en).toMatch(/connect the bot again with its token/);
    writeFileSync(join(home, "kept"), TOKEN + "\n");
    const card = await plan();
    expect(card.blocked.fr).toMatch(/Personne n'est encore appairé/);
    expect(card.todo).toBeUndefined();
    keepPaired("telegram", OWNER);
    expect(telegramChat(home)).toBe(OWNER); // the owner's alerts already have where to go
  });
  it("gives one thing to do at a time, with its link, and sees each one done", async () => {
    let card = await plan();
    expect(left(card)).toEqual(["group", "bot", "topics", "admin"]);
    expect(card.todo[0].link.url).toBe("tg://new/group");
    expect(card.todo[1].link.url).toBe("https://t.me/alta_test_bot?startgroup=alta&admin=manage_topics");
    expect(card.blocked.en).toMatch(/^Create a group in Telegram/);
    // A group somebody else added the bot to is not the owner's.
    T.person.newGroup("Somebody else", { stranger: true });
    expect(left(await plan())).toEqual(["group", "bot", "topics", "admin"]);
    chat = T.person.newGroup("Maison");
    expect(left(await plan())).toEqual(["topics", "admin"]);
    chat = T.person.topics(chat); // a new id: followed
    card = await plan();
    expect(left(card)).toEqual(["admin"]);
    T.person.admin(chat, { can_manage_topics: false });
    card = await plan();
    expect(left(card)).toEqual(["admin"]);
    expect(card.todo.at(-1).text.en).toMatch(/without the right “Manage topics”/);
    // Not ready: the run says it at once, and makes nothing.
    const r = await topics.run({ channel: "telegram" }, {});
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Let the bot manage the topics/);
    T.person.admin(chat);
    card = await plan();
    expect(left(card)).toEqual([]);
    expect(card.blocked).toBeUndefined();
  });
  it("makes the topics once, General to the main agent, the owner alone allowed, no mention needed", async () => {
    let kept: any;
    const r = await topics.run({ channel: "telegram" }, { keep: (x: any) => { kept = x; } });
    expect(r).toEqual({ ok: true, made: 4, topics: 4 }); // no chat id in what the page reads
    const g = `channels.telegram.groups.${chat}`, c = config(), made = T.state.chats[chat].topics;
    expect(c[`${g}.requireMention`]).toBe(false);
    expect(c[`${g}.allowFrom`]).toEqual([OWNER]);
    expect(c[`${g}.topics.1.agentId`]).toBe("main");
    expect(Object.keys(made).map(t => c[`${g}.topics.${t}.agentId`]).sort()).toEqual(CORE);
    expect((await plan()).already).toBe(true);
    expect((await topics.verify({ channel: "telegram" })).ok).toBe(true);
    expect((await topics.run({ channel: "telegram" }, {})).made).toBe(0);
    expect(Object.keys(T.state.chats[chat].topics)).toHaveLength(4);
    expect(groupOn("telegram", home)).toBe(chat);
    expect(telegramChat(home)).toBe(chat);
    // The bot's updates are OpenClaw's to read: never read, never paused.
    expect(T.state.calls.some((x: any) => x.method === "getUpdates") || T.state.conflicts).toBeFalsy();
    expect(c["channels.telegram.enabled"]).toBeUndefined();
    expect(JSON.stringify([r, kept, await plan()])).not.toContain(TOKEN.split(":")[1]);
  });
  it("an agent added later gets its topic by itself, and a problem never fails what added it", async () => {
    await agent("scout");
    const log: string[] = [];
    await topicsAfter({ log: (m: string) => log.push(m) });
    expect(Object.values(T.state.chats[chat].topics)).toHaveLength(5);
    expect(log.join()).not.toMatch(/not made/);
    await agent("later");
    T.person.admin(chat, null);
    await topicsAfter({ log: (m: string) => log.push(m) });
    expect(log.at(-1)).toMatch(/the topic of the new agent is not made/);
    T.person.admin(chat);
    const card = await plan();
    expect(card.already).toBeUndefined();
    expect(card.items.find((i: any) => i.name === "later").done).toBeUndefined();
    expect(agents.byId["agent.create"].run).toBeTypeOf("function");
  });
  it("Telegram that does not answer is not a bot out of the group: it is said, and no other group is looked for", async () => {
    for (const method of ["getChatMember", "getChat"]) {
      T.state.down = [method];
      const card = await plan();
      expect(card.blocked.en, method).toMatch(/^Telegram did not answer/);
      expect(card.todo, method).toBeUndefined();
    }
    T.state.down = [];
    expect((await plan()).blocked).toBeUndefined();
  });
  it("undo: the group leaves OpenClaw, the topics are used again by the next run", async () => {
    const before = Object.keys(T.state.chats[chat].topics).length;
    let kept: any;
    await topics.run({ channel: "telegram" }, { keep: (x: any) => { kept = x; } });
    expect((await topics.undo({ channel: "telegram" }, { state: { ...kept, before: null } })).ok).toBe(true);
    expect(groupOn("telegram", home)).toBeUndefined();
    expect((await plan()).already).toBeUndefined();
    await topics.run({ channel: "telegram" }, {});
    expect(Object.keys(T.state.chats[chat].topics)).toHaveLength(before + 1);
  });
  it("undo of a run played again on a group already set up: the group stays the owner's, in OpenClaw and in Alta", async () => {
    let kept: any;
    expect((await topics.run({ channel: "telegram" }, { keep: (x: any) => { kept = x; } })).ok).toBe(true);
    expect(kept.before).toBeTruthy();
    expect((await topics.undo({ channel: "telegram" }, { state: kept })).ok).toBe(true);
    expect(Object.keys(config()).some(k => k.includes(chat))).toBe(true);
    expect(groupOn("telegram", home)).toBe(chat);
    expect(telegramChat(home)).toBe(chat);
  });
});
