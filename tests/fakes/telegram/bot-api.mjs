#!/usr/bin/env node
// A Telegram of its own for the tests: the Bot API (core.telegram.org/bots/api) of one bot, and what a person does in
// the Telegram app (create a group, add the bot, turn Topics on, make the bot an admin, write). It behaves as Telegram
// does where Alta depends on it: one reader of the updates at a time (409 Conflict), a basic group that becomes a
// supergroup with a new id when Topics are turned on, an update confirmed by its offset, a topic id made at each call.
//
//   createTelegram({ token, username?, port? }) → { url, state, close(), person }
//     person: newGroup(title, { admin?, stranger? }) → chat id (`stranger`: the owner is not in it); topics(chat, on) → chat id; admin(chat, rights|null); remove(chat);
//             write(chat, text, { thread?, from? }); dm(text, from?);
//             tap(chat, label, from?): the last button of that name the bot sent in the chat, tapped;
//             video(file, { mime?, caption?, size?, from? }): a video sent to the bot, from a file of this machine
//   node bot-api.mjs --port N --token T     the same, played over HTTP: POST /person/<verb> with its arguments as a JSON
//                                            array; GET /state (what the bot sent, the topics made, the calls)
//
// It listens on the loopback only and knows one made-up token.

import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

export const OWNER = { id: 8734062810, is_bot: false, first_name: "Camille" };

/** @param {{ token: string, username?: string, port?: number }} o */
export async function createTelegram({ token, username = "alta_test_bot", port = 0 }) {
  const me = { id: Number(token.split(":")[0]), is_bot: true, first_name: "Alta", username, can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false, has_topics_enabled: false };
  const state = {
    /** @type {any[]} */ updates: [], /** @type {Record<string, any>} */ chats: {}, /** @type {any[]} */ sent: [], /** the messages with buttons, as they are now */ /** @type {any[]} */ buttons: [],
    /** @type {{ method: string, params: any }[]} */ calls: [], conflicts: 0, /** the methods that answer 502, as Telegram out of order */ down: /** @type {string[]} */ ([]), /** topics made before Telegram says to wait (0: never) */ limit: 0, made: 0,
  };
  // Telegram's update ids only grow: a bot read again by another run is never given ids OpenClaw has already read.
  /** @type {Record<string, string>} */ const files = {};
  let seq = Math.floor(Date.now() / 1000), msg = 1, topic = 10, group = 4100005000;
  /** @type {{ end(j: any): void } | null} */
  let reader = null;
  const wake = () => { if (reader) { const r = reader; reader = null; r.end({ ok: true, result: state.updates }); } };
  const push = u => { state.updates.push({ update_id: ++seq, ...u }); wake(); };
  const chatOf = id => { const c = state.chats[String(id)]; return c && { id: Number(id), type: c.type, title: c.title, ...(c.is_forum ? { is_forum: true } : {}) }; };
  const now = () => Math.floor(Date.now() / 1000);
  const message = (id, more, from = OWNER) => push({ message: { message_id: ++msg, date: now(), chat: chatOf(id), from, ...more } });
  const memberOf = c => ({ user: me, ...(c.bot ?? { status: "left" }) });
  const rights = r => ({ status: "administrator", can_be_edited: false, can_manage_chat: true, can_manage_topics: false, ...r });
  const member = (id, was) => { const c = state.chats[id]; push({ my_chat_member: { chat: chatOf(id), from: OWNER, date: now(), old_chat_member: was, new_chat_member: memberOf(c) } }); };

  const person = {
    /** A basic group the owner created with the bot in it; `admin`: added by the link that asks for the rights. */
    newGroup(title, { admin, stranger } = {}) {
      const id = `-${++group}`;
      state.chats[id] = { type: "group", title, is_forum: false, bot: admin ? rights(admin) : { status: "member" }, ...(stranger ? { stranger } : {}) };
      member(id, { user: me, status: "left" });
      message(id, { new_chat_members: [me], new_chat_participant: me });
      return id;
    },
    /** Topics on: a basic group becomes a supergroup, with a new id; the old one answers with it. */
    topics(id, on = true) {
      const c = state.chats[id];
      if (on && c.type === "group") {
        const to = `-100${String(id).slice(1).padStart(10, "0")}`;
        state.chats[to] = { ...c, type: "supergroup", is_forum: true };
        state.chats[id] = { ...c, moved: to };
        push({ message: { message_id: ++msg, date: now(), chat: chatOf(id), from: OWNER, migrate_to_chat_id: Number(to) } });
        return to;
      }
      c.is_forum = on;
      return id;
    },
    /** The bot made an admin with these rights, or an admin no more (null). */
    admin(id, r = { can_manage_topics: true }) { const c = state.chats[id], was = memberOf(c); c.bot = r ? rights(r) : { status: "member" }; member(id, was); },
    remove(id) { const c = state.chats[id], was = memberOf(c); c.bot = { status: "left" }; member(id, was); },
    /** A message in a group. As Telegram's privacy mode does, one the bot may not read does not reach it. */
    write(id, text, { thread, from = OWNER } = {}) {
      const c = state.chats[id], command = text.startsWith("/");
      if (!["administrator", "creator"].includes(c.bot?.status) && !command) return;
      message(id, { text, ...(command ? { entities: [{ type: "bot_command", offset: 0, length: text.split(" ")[0].length }] } : {}), ...(thread ? { message_thread_id: Number(thread), is_topic_message: true } : {}) }, from);
    },
    dm(text, from = OWNER) { push({ message: { message_id: ++msg, date: now(), chat: { id: from.id, type: "private", first_name: from.first_name }, from, text } }); },
    /** False when the chat has no such button. */
    tap(chat, label, from = OWNER) {
      const m = [...state.buttons].reverse().find(x => x.chat === String(chat) && x.keyboard.flat().some(b => b.text === label));
      if (!m) return false;
      push({ callback_query: { id: String(++msg), from, chat_instance: "1", data: m.keyboard.flat().find(b => b.text === label).callback_data, message: { message_id: m.id, date: now(), chat: chatOf(m.chat), from: me, text: m.text, reply_markup: { inline_keyboard: m.keyboard } } } });
      return true;
    },
    video(file, { mime = "video/mp4", caption, size, from = OWNER } = {}) {
      const id = `video${++msg}`;
      files[`videos/${id}.mp4`] = file;
      push({ message: { message_id: msg, date: now(), chat: { id: from.id, type: "private", first_name: from.first_name }, from, ...(caption ? { caption } : {}),
        video: { file_id: id, file_unique_id: `u${id}`, width: 360, height: 640, duration: 12, mime_type: mime, file_size: size ?? statSync(file).size } } });
    },
  };

  /** The buttons of a message, as sent or edited; an edit without any takes them away. */
  const keep = (id, p) => {
    const m = typeof p.reply_markup === "string" ? JSON.parse(p.reply_markup) : p.reply_markup;
    state.buttons = state.buttons.filter(x => x.id !== id);
    if (m?.inline_keyboard?.length) state.buttons.push({ id, chat: String(p.chat_id), text: p.text, keyboard: m.inline_keyboard });
  };
  /** @param {string} method @param {any} p @param {(j: any) => void} end */
  function bot(method, p, end) {
    const no = (code, description, parameters) => end({ ok: false, error_code: code, description, ...(parameters ? { parameters } : {}) });
    const yes = result => end({ ok: true, result });
    if (method !== "getUpdates") state.calls.push({ method, params: p });
    if (state.down.includes(method)) return no(502, "Bad Gateway");
    const c = p.chat_id === undefined ? undefined : state.chats[String(p.chat_id)];
    switch (method) {
      case "getMe": return yes(me);
      case "getUpdates": {
        // A second reader ends the first one's wait, as Telegram does.
        if (reader) { state.conflicts++; const r = reader; reader = null; r.end({ ok: false, error_code: 409, description: "Conflict: terminated by other getUpdates request; make sure that only one bot instance is running" }); }
        const off = Number(p.offset ?? 0);
        if (off) state.updates = state.updates.filter(u => u.update_id >= off);
        const wait = Math.min(50, Number(p.timeout ?? 0));
        if (state.updates.length || !wait) return yes(state.updates);
        const mine = { end }; reader = mine;
        setTimeout(() => { if (reader === mine) { reader = null; yes([]); } }, wait * 1000).unref?.();
        return;
      }
      case "getChat":
        if (!c) return no(400, "Bad Request: chat not found");
        return yes({ ...chatOf(c.moved ?? p.chat_id), accent_color_id: 1, max_reaction_count: 11 });
      case "getChatMember":
        if (!c) return no(400, "Bad Request: chat not found");
        if (c.moved) return no(400, "Bad Request: group chat was upgraded to a supergroup chat", { migrate_to_chat_id: Number(c.moved) });
        return Number(p.user_id) === me.id ? yes(memberOf(c)) : yes({ user: { ...OWNER, id: Number(p.user_id) }, status: Number(p.user_id) !== OWNER.id ? "member" : c.stranger ? "left" : "creator" });
      case "createForumTopic":
        if (!c) return no(400, "Bad Request: chat not found");
        if (!c.is_forum) return no(400, "Bad Request: the chat is not a forum");
        if (!c.bot?.can_manage_topics) return no(400, "Bad Request: not enough rights to create a topic");
        // Telegram's limit in one group, when a test sets it: so many topics, then a wait.
        if (state.limit && ++state.made > state.limit) { state.made = 0; return no(429, "Too Many Requests: retry after 1", { retry_after: 1 }); }
        c.topics = { ...(c.topics ?? {}), [++topic]: p.name };
        return yes({ message_thread_id: topic, name: p.name, icon_color: 7322096 });
      case "sendMessage": {
        if (!c && Number(p.chat_id) < 0) return no(400, "Bad Request: chat not found");
        state.sent.push({ chat: String(p.chat_id), ...(p.message_thread_id ? { thread: String(p.message_thread_id) } : {}), text: p.text });
        keep(++msg, p);
        return yes({ message_id: msg, date: now(), chat: c ? chatOf(p.chat_id) : { id: Number(p.chat_id), type: "private" }, from: me, text: p.text });
      }
      case "sendVoice": case "sendAudio":
        state.sent.push({ chat: String(p.chat_id), kind: method.slice(4).toLowerCase(), text: p.caption ?? "", file: p.voice ?? p.audio });
        return yes({ message_id: ++msg, date: now(), chat: { id: Number(p.chat_id), type: "private" }, from: me, voice: { file_id: `v${msg}`, file_unique_id: `uv${msg}`, duration: 1 } });
      case "getFile": {
        const path = `videos/${p.file_id}.mp4`;
        if (!files[path]) return no(400, "Bad Request: invalid file_id");
        if (statSync(files[path]).size > 20 * 1024 * 1024) return no(400, "Bad Request: file is too big");
        return yes({ file_id: p.file_id, file_unique_id: `u${p.file_id}`, file_size: statSync(files[path]).size, file_path: path });
      }
      case "editMessageText": case "editMessageReplyMarkup":
        keep(Number(p.message_id), p);
        return yes({ message_id: Number(p.message_id), date: now(), chat: c ? chatOf(p.chat_id) : { id: Number(p.chat_id), type: "private" }, from: me, text: p.text });
      case "getWebhookInfo": return yes({ url: "", pending_update_count: 0 });
      case "getMyCommands": return yes([]);
      default: return yes(true);
    }
  }

  const server = createServer((req, res) => {
    /** @type {Buffer[]} */ const got = [];
    req.on("data", d => got.push(d));
    req.on("end", async () => {
      const body = Buffer.concat(got), form = /^multipart\/form-data/.test(req.headers["content-type"] ?? ""), raw = form ? "" : body.toString("utf8");
      const end = (j, status = j?.ok === false ? j.error_code : 200) => { if (!res.writableEnded) { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(j)); } };
      const url = new URL(req.url ?? "/", "http://x");
      const m = /^\/bot([^/]+)\/(\w+)$/.exec(url.pathname);
      let p = Object.fromEntries(url.searchParams);
      try { p = { ...p, ...(/json/.test(req.headers["content-type"] ?? "") ? JSON.parse(raw || "{}") : Object.fromEntries(new URLSearchParams(raw))) }; } catch { /* no body */ }
      // A file sent (a voice note) comes as a form: the fields, and the bytes of the file. The field may name its part (attach://<part>).
      if (form) {
        const parts = await new Response(body, { headers: { "content-type": String(req.headers["content-type"]) } }).formData();
        for (const [k, v] of parts) p[k] = typeof v === "string" ? v : Buffer.from(await v.arrayBuffer());
        for (const [k, v] of Object.entries(p)) if (typeof v === "string" && v.startsWith("attach://")) p[k] = p[v.slice(9)];
      }
      const file = url.pathname.startsWith(`/file/bot${token}/`) && files[url.pathname.slice(`/file/bot${token}/`.length)];
      if (file) { res.writeHead(200, { "content-type": "application/octet-stream" }); return res.end(readFileSync(file)); }
      if (m) return m[1] === token ? bot(m[2], p, end) : end({ ok: false, error_code: 401, description: "Unauthorized" });
      if (url.pathname === "/state") return end({ chats: state.chats, sent: state.sent, calls: state.calls, conflicts: state.conflicts });
      const v = /^\/person\/(\w+)$/.exec(url.pathname)?.[1];
      if (v && Object.hasOwn(person, v)) return end({ result: person[v](...JSON.parse(raw || "[]")) ?? null });
      end({ ok: false, error_code: 404, description: "Not Found" });
    });
    res.on("close", () => { if (reader && !res.writableEnded) reader = null; });
  });
  await new Promise(ok => server.listen(port, "127.0.0.1", () => ok(undefined)));
  return { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`, state, person, close: () => { server.closeAllConnections(); server.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = k => process.argv[process.argv.indexOf(`--${k}`) + 1];
  const t = await createTelegram({ token: arg("token"), port: Number(arg("port") ?? 0) });
  process.stdout.write(`${t.url}\n`);
}
