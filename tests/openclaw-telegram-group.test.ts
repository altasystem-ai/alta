// A space's Telegram group, found and wired by the OpenClaw adapter (runtimes/openclaw/exec/channel-group.mjs,
// lib/telegram.mjs): the group found from the /start sent in it (no chat id to copy), OpenClaw's own Telegram poller
// paused meanwhile and turned back on, the fix said when the bot cannot use the group (Topics off, not an admin, no
// "Manage topics"), a topic made once per agent and routed to it, the sender allowed in that group only, and the
// install plan that places the step (the link the first real trial lacked). A fake Bot API on the loopback and a fake
// `security` (ALTA_SANDBOX=1): nothing reaches Telegram, nothing reads the real keychain or ~/.openclaw.
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkProblems } from "../core/steps/checks";

const TOKEN = "7412345678:AAFakeTokenForTestsOnly_abcdefghijklmnop";
const home = mkdtempSync(join(tmpdir(), "world-telegram-group-"));
const security = join(home, "fake-security");
writeFileSync(security, `#!/bin/sh\n[ "$1" = find-generic-password ] && [ -f "${home}/kept" ] && cat "${home}/kept" && exit 0\nexit 44\n`);
chmodSync(security, 0o755);
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: security, ALTA_TG_RELOAD_MS: "0", ALTA_TG_FIND_WAIT_MS: "4000" });

// ---- a fake Bot API
interface Chat { title: string; is_forum: boolean; bot: { status: string; can_manage_topics?: boolean } }
const bot = { id: 999, is_bot: true, username: "alta_test_bot", can_read_all_group_messages: false };
let state: { updates: any[]; chats: Record<string, Chat>; topics: number; calls: { method: string; params: Record<string, string>; path: string }[]; conflicts: number };
const reset = () => { state = { updates: [], chats: {}, topics: 40, calls: [], conflicts: 0 }; };
reset();
let server: Server;
beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", d => (body += d));
    req.on("end", () => {
      const m = /^\/bot([^/]+)\/(\w+)$/.exec(req.url ?? "");
      const params = Object.fromEntries(new URLSearchParams(body));
      const send = (j: any) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(j)); };
      if (!m || m[1] !== TOKEN) return send({ ok: false, error_code: 401, description: "Unauthorized" });
      const method = m[2];
      state.calls.push({ method, params, path: req.url ?? "" });
      if (method === "getMe") return send({ ok: true, result: bot });
      if (method === "getUpdates") {
        if (state.conflicts > 0) { state.conflicts--; return send({ ok: false, error_code: 409, description: "Conflict: terminated by other getUpdates request" }); }
        const off = Number(params.offset ?? 0);
        state.updates = state.updates.filter(u => u.update_id >= off);
        return send({ ok: true, result: state.updates });
      }
      const c = state.chats[params.chat_id];
      if (method === "getChat") return c ? send({ ok: true, result: { id: Number(params.chat_id), type: "supergroup", title: c.title, is_forum: c.is_forum } }) : send({ ok: false, error_code: 400, description: "Bad Request: chat not found" });
      if (method === "getChatMember") return c ? send({ ok: true, result: { user: bot, ...c.bot } }) : send({ ok: false, error_code: 400, description: "Bad Request: chat not found" });
      if (method === "createForumTopic") return send({ ok: true, result: { message_thread_id: ++state.topics, name: params.name } });
      send({ ok: false, error_code: 404, description: "Not Found" });
    });
  });
  await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
  process.env.ALTA_TELEGRAM_API = `http://127.0.0.1:${(server.address() as any).port}`;
});
afterAll(() => server?.close());

const R = await import("../server/runtimes/index.mjs" as any);
const call = (verb: string, input: any, mode: string) => R.call("openclaw", verb, input, mode, { log: () => {} });
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const groups = () => JSON.parse(readFileSync(join(home, ".openclaw", "alta-groups.json"), "utf8"));
const bind = (args: any) => ({ kind: "channel", provider: "telegram", args });
const keep = () => writeFileSync(join(home, "kept"), TOKEN + "\n");
const start = (chat: number, from: number, text = "/start", type = "supergroup") => state.updates.push({ update_id: 100 + state.updates.length, message: { message_id: 1, chat: { id: chat, type, title: "Cedric · Alta" }, from: { id: from, is_bot: false, first_name: "C" }, text } });
const G = "-1001112223334";

describe("a group the owner sends /start in", () => {
  beforeEach(() => reset());
  it("without the token kept by Alta, the card says to connect the bot in the card first", async () => {
    const card = await call("bind", bind({ group: "lune--main", agent: "lune--lead", topic: "new", name: "Ada" }), "plan");
    expect(card.blocked.en).toMatch(/does not keep the bot's token/);
    expect(card.blocked.fr).toMatch(/ne garde pas le jeton du bot/);
  });
  it("is found from its /start, OpenClaw's poller paused and back on, a topic made for the agent and routed, the sender allowed", async () => {
    keep();
    writeFileSync(join(home, ".fake-openclaw-config.json"), JSON.stringify({ "channels.telegram.enabled": true }));
    state.chats[G] = { title: "Cedric · Alta", is_forum: true, bot: { status: "administrator", can_manage_topics: true } };
    state.conflicts = 1; // OpenClaw's poller still running for a moment
    start(-555, 8, "hello");                                // not a /start: ignored
    start(Number(G), 8734062810, "/start@alta_test_bot");
    const a = bind({ group: "lune--main", agent: "lune--lead", topic: "new", name: "Ada" });
    const card = await call("bind", a, "plan");
    expect(card.blocked).toBeUndefined();
    expect(card.body.en).toMatch(/send \/start in the group\. Alta finds the group from that \/start: no number to copy/);
    expect(card.body.en).toMatch(/OpenClaw's Telegram channel is paused/);
    expect(card.body.fr).toMatch(/aucun numéro à recopier/);
    const r = await call("bind", a, "apply");
    expect(r).toMatchObject({ ok: true, chat: G, topic: "41" });
    const cfg = config();
    expect(cfg["channels.telegram.enabled"]).toBe(true);
    expect(cfg[`channels.telegram.groups.${G}`]).toEqual({ requireMention: false });
    expect(cfg[`channels.telegram.groups.${G}.allowFrom`]).toEqual(["8734062810"]);
    expect(cfg[`channels.telegram.groups.${G}.topics.41.agentId`]).toBe("lune--lead");
    expect(groups()["lune--main"]).toEqual({ chat: G, title: "Cedric · Alta", senders: ["8734062810"], topics: { "lune--lead": "41" } });
    // the /start read is confirmed, so OpenClaw does not answer it again
    expect(state.calls.filter(c => c.method === "getUpdates").at(-1)!.params.offset).toBe("102");
    expect((await call("bind", a, "check")).ok).toBe(true);
    // a second agent of the space: same group (no new /start), its own topic; a second run makes no second topic
    const b = bind({ group: "lune--main", agent: "lune--writer", topic: "new", name: "Iris" });
    const r2 = await call("bind", b, "apply");
    expect(r2).toMatchObject({ ok: true, chat: G, topic: "42" });
    expect((await call("bind", b, "apply")).topic).toBe("42");
    expect(state.calls.filter(c => c.method === "createForumTopic").map(c => c.params.name)).toEqual(["Ada", "Iris"]);
    expect(groups()["lune--main"].topics).toEqual({ "lune--lead": "41", "lune--writer": "42" });
    expect((await call("bind", b, "check")).ok).toBe(true);
    // the token is only in the request path to the Bot API, never in a result
    expect(JSON.stringify([r, r2, card])).not.toContain(TOKEN.split(":")[1]);
    // undo: the topic's route and the map as they were; the group stays allowed for the other agent
    expect((await call("bind", { ...b, result: r2 }, "undo")).ok).toBe(true);
    expect(config()[`channels.telegram.groups.${G}.topics.42.agentId`] ?? null).toBeNull();
    expect(config()[`channels.telegram.groups.${G}.topics.41.agentId`]).toBe("lune--lead");
  });
  it("says the fix when the bot cannot use the group, keeps the group found, and needs no new /start after the fix", async () => {
    keep();
    writeFileSync(join(home, ".fake-openclaw-config.json"), "{}");
    const chat = "-1009998887776";
    state.chats[chat] = { title: "Maxime · Alta", is_forum: false, bot: { status: "member" } };
    start(Number(chat), 42);
    const a = bind({ group: "lune--maxime", agent: "lune--lead", topic: "new", name: "Ada" });
    const r1 = await call("bind", a, "apply");
    expect(r1.ok).toBe(false);
    expect(r1.error).toMatch(/Topics are off in “Maxime · Alta”/);
    expect(groups()["lune--maxime"].chat).toBe(chat);
    state.chats[chat].is_forum = true;
    expect((await call("bind", a, "apply")).error).toMatch(/not an admin/);
    state.chats[chat].bot = { status: "administrator", can_manage_topics: false };
    expect((await call("bind", a, "apply")).error).toMatch(/without “Manage topics”/);
    state.chats[chat].bot = { status: "administrator", can_manage_topics: true };
    expect((await call("bind", a, "apply")).ok).toBe(true);
    expect(state.calls.filter(c => c.method === "getUpdates")).toHaveLength(2); // one wait, one confirm: no new /start
  });
  it("a /start in a group another group name holds is not this group's; with none in time, the steps", async () => {
    keep();
    start(Number(G), 1);
    const r = await call("bind", bind({ group: "lune--other", agent: "lune--lead", topic: "new", name: "Ada" }), "apply");
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/no \/start came from a new group in time/);
    expect(r.fix.fr).toMatch(/envoyer \/start dans le groupe/);
  });
  it("the whole group for one agent: the bot must read the group (an admin, or privacy mode off)", async () => {
    keep();
    const chat = "-1004445556667";
    state.chats[chat] = { title: "Lead", is_forum: false, bot: { status: "member" } };
    const a = bind({ group: "lune--lead-only", agent: "lune--lead", chat });
    expect((await call("bind", a, "apply")).error).toMatch(/does not read “Lead”: make it an admin/);
    state.chats[chat].bot = { status: "administrator" };
    expect((await call("bind", a, "apply")).ok).toBe(true);
    expect(config().bindings.some((b: any) => b.agentId === "lune--lead" && b.match.peer.id === chat)).toBe(true);
  });
  it("an undo takes back only its own route: the ones other agents got since stay", async () => {
    keep();
    writeFileSync(join(home, ".fake-openclaw-config.json"), "{}");
    const [shared, one, two] = ["-1007770001111", "-1007770002222", "-1007770003333"];
    for (const c of [shared, one, two]) state.chats[c] = { title: "T", is_forum: true, bot: { status: "administrator", can_manage_topics: true } };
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
    expect(checkProblems("p", { type: "channel", id: "telegram", agent: "x" })).toHaveLength(1);
  });
});
