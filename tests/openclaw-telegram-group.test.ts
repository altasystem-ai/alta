// A space's Telegram group, found and wired by the OpenClaw adapter (runtimes/openclaw/exec/channel-group.mjs,
// lib/telegram.mjs): the run waits for the group the owner makes, found by OpenClaw itself (no chat id to copy, nothing to
// send, its poller never paused), says what is left to do when it is not there in time, makes a topic once per agent and
// routes it, and lets the owner paired on the bot write there. On the shared fake Telegram (tests/fakes/telegram) and a
// fake `security` (ALTA_SANDBOX=1): nothing reaches Telegram, nothing reads the real keychain or ~/.openclaw.
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkProblems } from "../core/steps/checks";

const TOKEN = "7412345678:AAFakeTokenForTestsOnly_abcdefghijklmnop", OWNER = "8734062810";
const home = mkdtempSync(join(tmpdir(), "world-telegram-group-"));
const security = join(home, "fake-security");
writeFileSync(security, `#!/bin/sh\n[ "$1" = find-generic-password ] && [ -f "${home}/kept" ] && cat "${home}/kept" && exit 0\nexit 44\n`);
chmodSync(security, 0o755);
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: security, ALTA_TG_LOOK_MS: "50", ALTA_TG_FIND_WAIT_MS: "1200" });

const { createTelegram } = await import("./fakes/telegram/bot-api.mjs" as any);
let T: any;
beforeAll(async () => { T = await createTelegram({ token: TOKEN }); process.env.ALTA_TELEGRAM_API = T.url; });
afterAll(() => T?.close());

const R = await import("../server/runtimes/index.mjs" as any);
const call = (verb: string, input: any, mode: string, ctx: any = {}) => R.call("openclaw", verb, input, mode, { log: () => {}, ...ctx });
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const groups = () => JSON.parse(readFileSync(join(home, ".openclaw", "alta-groups.json"), "utf8"));
const bind = (args: any) => ({ kind: "channel", provider: "telegram", args: { owner: OWNER, ...args } });
const keep = () => writeFileSync(join(home, "kept"), TOKEN + "\n");
const G = "-1001112223334";
/** A group ready for topics, as the owner leaves it. */
const ready = (title: string) => { const id = T.person.topics(T.person.newGroup(title)); T.person.admin(id); return id as string; };

describe("the group of a space", () => {
  it("without the token kept by Alta, or with nobody paired, the card says so first", async () => {
    const a = { group: "lune--main", agent: "lune--lead", topic: "new", name: "Ada" };
    const card = await call("bind", bind(a), "plan");
    expect(card.blocked.en).toMatch(/does not keep the bot's token/);
    expect(card.blocked.fr).toMatch(/ne garde pas le jeton du bot/);
    keep();
    expect((await call("bind", { kind: "channel", provider: "telegram", args: a }, "plan")).blocked.en).toMatch(/Nobody is paired on the bot yet/);
  });
  it("is waited for holding nothing, found by itself, a topic made for the agent and routed, the owner allowed", async () => {
    const a = bind({ group: "lune--main", agent: "lune--lead", topic: "new", name: "Ada" });
    const card = await call("bind", a, "plan");
    expect(card.blocked).toBeUndefined();
    expect(card.body.en).toMatch(/The group is found by itself: no number to copy/);
    expect(card.body.en).toMatch(/the bot goes on answering meanwhile/);
    let waited = 0, chat = "";
    setTimeout(() => { chat = ready("Lune"); }, 300); // the owner makes the group while the run waits
    const r = await call("bind", a, "apply", { person: async (fn: any) => { waited++; return fn(); } });
    expect(waited).toBe(1);
    expect(r).toMatchObject({ ok: true, chat });
    const cfg = config();
    expect(cfg["channels.telegram.enabled"]).toBeUndefined(); // never paused
    expect(T.state.calls.some((c: any) => c.method === "getUpdates")).toBe(false);
    expect(cfg[`channels.telegram.groups.${chat}`]).toEqual({ requireMention: false });
    expect(cfg[`channels.telegram.groups.${chat}.allowFrom`]).toEqual([OWNER]);
    expect(cfg[`channels.telegram.groups.${chat}.topics.${r.topic}.agentId`]).toBe("lune--lead");
    expect(groups()["lune--main"]).toEqual({ chat, title: "Lune", senders: [OWNER], topics: { "lune--lead": r.topic } });
    expect((await call("bind", a, "check")).ok).toBe(true);
    // a second agent of the space: same group, its own topic; a second run makes no second topic
    const b = bind({ group: "lune--main", agent: "lune--writer", topic: "new", name: "Iris" });
    const r2 = await call("bind", b, "apply");
    expect(r2).toMatchObject({ ok: true, chat });
    expect((await call("bind", b, "apply")).topic).toBe(r2.topic);
    expect(T.state.calls.filter((c: any) => c.method === "createForumTopic").map((c: any) => c.params.name)).toEqual(["Ada", "Iris"]);
    expect(groups()["lune--main"].topics).toEqual({ "lune--lead": r.topic, "lune--writer": r2.topic });
    // the token is only in the request path to the Bot API, never in a result
    expect(JSON.stringify([r, r2, card])).not.toContain(TOKEN.split(":")[1]);
    // undo: the topic's route and the map as they were; the group stays allowed for the other agent
    expect((await call("bind", { ...b, result: r2 }, "undo")).ok).toBe(true);
    expect(config()[`channels.telegram.groups.${chat}.topics.${r2.topic}.agentId`] ?? null).toBeNull();
    expect(config()[`channels.telegram.groups.${chat}.topics.${r.topic}.agentId`]).toBe("lune--lead");
  });
  it("not there in time: what is left to do, one thing; another group's chat is not this one's", async () => {
    const a = bind({ group: "lune--maxime", agent: "lune--lead", topic: "new", name: "Ada" });
    expect((await call("bind", a, "apply")).fix.fr).toMatch(/^Créer un groupe dans Telegram/);
    const chat = T.person.topics(T.person.newGroup("Maxime"));
    expect((await call("bind", a, "apply")).error).toMatch(/Let the bot manage the topics/);
    T.person.admin(chat, { can_manage_topics: false });
    expect((await call("bind", a, "apply")).error).toMatch(/without the right “Manage topics”/);
    T.person.admin(chat);
    expect((await call("bind", a, "apply")).chat).toBe(chat);
  });
  it("the whole group for one agent: the bot must read the group (an admin, or privacy mode off)", async () => {
    keep();
    const chat = "-1004445556667";
    T.state.chats[chat] = { type: "supergroup", title: "Lead", is_forum: false, bot: { status: "member" } };
    const a = bind({ group: "lune--lead-only", agent: "lune--lead", chat });
    expect((await call("bind", a, "apply")).error).toMatch(/Make the bot an admin/);
    T.state.chats[chat].bot = { status: "administrator" };
    expect((await call("bind", a, "apply")).ok).toBe(true);
    expect(config().bindings.some((b: any) => b.agentId === "lune--lead" && b.match.peer.id === chat)).toBe(true);
  });
  it("another chat given for the group: the topics of the former one are not reused", async () => {
    keep();
    const [old, now] = [ready("Before"), ready("After")];
    const step = (chat: string) => bind({ group: "lune--moved", agent: "lune--lead", topic: "new", name: "Ada", chat });
    expect((await call("bind", step(old), "apply")).ok).toBe(true);
    expect((await call("bind", step(now), "check")).ok).toBe(false);
    const made = () => T.state.calls.filter((c: any) => c.method === "createForumTopic").length, before = made();
    const r = await call("bind", step(now), "apply");
    expect(r).toMatchObject({ ok: true, chat: now });
    expect(made()).toBe(before + 1);
    expect(groups()["lune--moved"]).toMatchObject({ chat: now, topics: { "lune--lead": r.topic } });
    expect(config()[`channels.telegram.groups.${now}.topics.${r.topic}.agentId`]).toBe("lune--lead");
  });
  it("an undo takes back only its own route: the ones other agents got since stay", async () => {
    keep();
    writeFileSync(join(home, ".fake-openclaw-config.json"), "{}");
    const [shared, one, two] = ["-1007770001111", "-1007770002222", "-1007770003333"];
    for (const c of [shared, one, two]) T.state.chats[c] = { type: "supergroup", title: "T", is_forum: true, bot: { status: "administrator", can_manage_topics: true } };
    // two agents in one group: the first one's undo keeps the group and the second one's topic
    const a = bind({ group: "lune--shared", agent: "lune--lead", topic: "new", name: "Ada", chat: shared });
    const b = bind({ group: "lune--shared", agent: "lune--writer", topic: "new", name: "Iris", chat: shared });
    const [ra, rb] = [await call("bind", a, "apply"), await call("bind", b, "apply")];
    expect((await call("bind", { ...a, result: ra }, "undo")).ok).toBe(true);
    expect(config()[`channels.telegram.groups.${shared}`]).toEqual({ requireMention: false });
    expect(config()[`channels.telegram.groups.${shared}.topics.${rb.topic}.agentId`]).toBe("lune--writer");
    expect(groups()["lune--shared"].topics).toEqual({ "lune--writer": rb.topic });
    // two groups, one agent each: the first one's undo keeps the second one's route
    const c = bind({ group: "lune--one", agent: "lune--lead", chat: one });
    const rc = await call("bind", c, "apply");
    expect((await call("bind", bind({ group: "lune--two", agent: "lune--writer", chat: two }), "apply")).ok).toBe(true);
    expect((await call("bind", { ...c, result: rc }, "undo")).ok).toBe(true);
    expect(config().bindings.map((x: any) => x.match.peer.id)).toEqual([two]);
    expect(groups()["lune--one"]).toBeUndefined();
  });
});

describe("the check of an agent's route in a group", () => {
  it("names a group and an agent's runtime name; the adapter's map holds that agent's topic or the whole group", async () => {
    const { routedInMap } = await import("../runtimes/openclaw/exec/channel-group.mjs" as any);
    expect(routedInMap({ chat: G, senders: [], topics: { "lune--lead": "41" } }, "lune--lead")).toBe(true);
    expect(routedInMap({ chat: G, senders: [], agent: "lune--lead" }, "lune--lead")).toBe(true);
    expect(routedInMap({ chat: G, senders: [], topics: { "lune--lead": "41" } }, "lune--writer")).toBe(false);
    expect(checkProblems("p", { type: "channel", id: "telegram", group: "lune--main", agent: "lune--lead" })).toEqual([]);
    expect(checkProblems("p", { type: "channel", id: "telegram", agent: "x" })).toEqual([]);   // its own place on the channel (RFC 0087)
    expect(checkProblems("p", { type: "channel", id: "telegram", agent: "Not a name" })).toHaveLength(1);
  });
});
