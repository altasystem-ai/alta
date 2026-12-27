// A fake Discord on 127.0.0.1, for the tests of Alta's Discord steps and for a real OpenClaw played off the owner's Mac
// (scripts/ci/live-discord.mjs). It answers as Discord's docs say (docs.discord.com/developers): one application and its
// bot, the flags an application may change by itself, the authorize page a person adds the bot with, a server's
// channels with the permission each act needs, direct messages, and the Gateway (with `ws`, when given: identify, the
// refusal 4014 of an intent that is not on, MESSAGE_CREATE). Never the real Discord.
//
//   const d = await fakeDiscord({ token, team?, dmClosed?, port?, WebSocketServer? })
//   d.base            http://127.0.0.1:<port>         (ALTA_DISCORD_API; OpenClaw's DISCORD_API_URL is `${base}/api/v10`)
//   d.join(url, i)    a person adds the bot with an invitation address, on the i-th server
//   d.say(channel, author, text)   a message written on a server's channel or in the bot's direct messages
//   d.state           { app, guilds, channels, messages, calls, sessions }
import { createServer } from "node:http";

const MANAGE = 1n << 4n, VIEW = 1n << 10n;
const LIMITED = (1 << 13) | (1 << 15) | (1 << 19), CONTENT = (1 << 18) | (1 << 19);
const INTENT_CONTENT = 1 << 15;
export const OWNER = "200000000000000002", STRANGER = "200000000000000009", BOT = "100000000000000001";
export const GUILDS = [{ id: "300000000000000003", name: "Maison" }, { id: "300000000000000004", name: "Atelier" }];

/** @param {{ token: string, team?: boolean, dmClosed?: boolean, stuck?: boolean, port?: number, WebSocketServer?: any }} o */
export async function fakeDiscord({ token, team = false, dmClosed = false, stuck = false, port = 0, WebSocketServer }) {
  let next = 400000000000000000n;
  const id = () => String(++next);
  const user = uid => ({ id: uid, username: uid === OWNER ? "cedric" : uid === BOT ? "Alta" : "stranger", global_name: uid === OWNER ? "Cédric" : null, discriminator: "0", avatar: null, bot: uid === BOT });
  const state = {
    app: { id: BOT, name: "Alta", description: "", flags: 0, bot_public: true, owner: team ? { id: "900000000000000001", username: "team900000000000000001" } : user(OWNER), team: team ? { id: "900000000000000001", owner_user_id: OWNER, members: [] } : null, install_params: null },
    guilds: [], channels: [], messages: [], calls: [], sessions: new Set(), dmClosed, stuck,
  };
  const guild = gid => state.guilds.find(g => g.id === gid);
  const channel = cid => state.channels.find(c => c.id === cid);
  let seq = 0;
  const dispatch = (t, d, only) => { for (const s of only ? [only] : state.sessions) s.ws.send(JSON.stringify({ op: 0, t, s: ++seq, d })); };
  const guildCreate = g => ({ ...g, owner_id: OWNER, joined_at: new Date().toISOString(), large: false, unavailable: false, member_count: 2, features: [], emojis: [], stickers: [],
    roles: [{ id: g.id, name: "@everyone", permissions: String(VIEW), position: 0, color: 0, hoist: false, managed: false, mentionable: false }],
    members: [{ user: user(OWNER), roles: [], joined_at: new Date().toISOString(), deaf: false, mute: false, flags: 0 }, { user: user(BOT), roles: [], joined_at: new Date().toISOString(), deaf: false, mute: false, flags: 0 }],
    channels: state.channels.filter(c => c.guild_id === g.id), threads: [], presences: [], voice_states: [], stage_instances: [], guild_scheduled_events: [], soundboard_sounds: [] });

  const route = (method, path, body) => {
    const m = p => new RegExp(`^${p}$`).exec(path);
    let x;
    if (path === "/users/@me") return [200, user(BOT)];
    if (path === "/applications/@me" || path === "/oauth2/applications/@me") {
      if (method === "PATCH") {
        // "Only limited intent flags can be updated via the API."
        if (body.flags !== undefined && (body.flags & ~LIMITED)) return [400, { code: 50035, message: "Invalid Form Body" }];
        if (body.flags !== undefined && !state.stuck) state.app.flags = (state.app.flags & ~LIMITED) | body.flags;
        if (body.install_params) state.app.install_params = body.install_params;
      }
      return [200, state.app];
    }
    if (path === "/users/@me/guilds") return [200, state.guilds.map(g => ({ id: g.id, name: g.name, owner: false, permissions: g.permissions, features: [] }))];
    if (path === "/users/@me/channels" && method === "POST") {
      let c = state.channels.find(k => k.type === 1 && k.recipient === body.recipient_id);
      if (!c) { c = { id: id(), type: 1, recipient: body.recipient_id, recipients: [user(body.recipient_id)] }; state.channels.push(c); }
      return [200, c];
    }
    if ((x = m("/guilds/(\\d+)/channels"))) {
      const g = guild(x[1]);
      if (!g) return [403, { code: 50001, message: "Missing Access" }];
      if (method === "GET") return [200, state.channels.filter(c => c.guild_id === g.id)];
      const has = BigInt(g.permissions);
      if (!(has & MANAGE)) return [403, { code: 50013, message: "Missing Permissions" }];
      // "Only permissions your bot has in the guild can be allowed or denied."
      if ((body.permission_overwrites ?? []).some(o => (BigInt(o.allow ?? 0) | BigInt(o.deny ?? 0)) & ~has)) return [403, { code: 50013, message: "Missing Permissions" }];
      if (body.parent_id && state.channels.filter(k => k.parent_id === body.parent_id).length >= 50) return [400, { code: 50035, message: "Maximum number of channels in category reached (50)" }];
      const c = { id: id(), guild_id: g.id, position: state.channels.length, nsfw: false, ...body, name: body.type === 4 ? body.name : String(body.name).toLowerCase() };
      state.channels.push(c);
      dispatch("CHANNEL_CREATE", c);
      return [201, c];
    }
    if ((x = m("/guilds/(\\d+)"))) return guild(x[1]) ? [200, guildCreate(guild(x[1]))] : [404, { code: 10004 }];
    if ((x = m("/guilds/(\\d+)/members/(\\d+)"))) return [200, { user: user(x[2]), roles: [], joined_at: new Date().toISOString() }];
    if ((x = m("/channels/(\\d+)/messages"))) {
      const c = channel(x[1]);
      if (!c) return [404, { code: 10003, message: "Unknown Channel" }];
      if (method === "GET") return [200, state.messages.filter(k => k.channel_id === c.id).reverse()];
      if (c.type === 1 && state.dmClosed) return [403, { code: 50007, message: "Cannot send messages to this user" }];
      const msg = { id: id(), channel_id: c.id, author: user(BOT), content: body.content ?? "", timestamp: new Date().toISOString(), edited_timestamp: null, tts: false, mention_everyone: false, mentions: [], mention_roles: [], attachments: [], embeds: body.embeds ?? [], pinned: false, type: 0, components: body.components ?? [] };
      state.messages.push(msg);
      return [200, msg];
    }
    if ((x = m("/channels/(\\d+)/messages/(\\d+)"))) {
      const msg = state.messages.find(k => k.id === x[2]);
      if (method === "PATCH" && msg) Object.assign(msg, body);
      if (method === "DELETE") { state.messages = state.messages.filter(k => k.id !== x[2]); return [204]; }
      return msg ? [200, msg] : [404, { code: 10008 }];
    }
    if ((x = m("/channels/(\\d+)"))) return channel(x[1]) ? [200, channel(x[1])] : [404, { code: 10003, message: "Unknown Channel" }];
    if (/\/(commands|reactions|typing|callback)/.test(path)) return method === "GET" || method === "PUT" ? [200, []] : [204];
    if (path === "/gateway/bot") return [200, { url: `ws://127.0.0.1:${at}`, shards: 1, session_start_limit: { total: 1000, remaining: 1000, reset_after: 0, max_concurrency: 1 } }];
    return [404, { code: 0, message: `fake Discord: ${method} ${path}` }];
  };

  const server = createServer((req, res) => {
    const parts = [];
    req.on("data", c => parts.push(c));
    req.on("end", () => {
      const url = new URL(req.url, "http://x"), raw = Buffer.concat(parts).toString("utf8");
      let body = {};
      if (/json/.test(req.headers["content-type"] ?? "")) { try { body = JSON.parse(raw); } catch { /* not JSON */ } }
      else { const j = /name="payload_json"[^{]*(\{.*\})\r?\n--/s.exec(raw); if (j) { try { body = JSON.parse(j[1]); } catch { /* not JSON */ } } }
      const path = decodeURIComponent(url.pathname).replace(/^\/api(\/v10)?/, "");
      const [code, out] = req.headers.authorization === `Bot ${token}` ? route(req.method, path, body) : [401, { code: 0, message: "401: Unauthorized" }];
      state.calls.push({ method: req.method, path, code, body });
      res.writeHead(code, { "content-type": "application/json" });
      res.end(out === undefined ? undefined : JSON.stringify(out));
    });
  });
  await new Promise(ok => server.listen(port, "127.0.0.1", () => ok(undefined)));
  const at = /** @type {any} */ (server.address()).port;

  if (WebSocketServer) new WebSocketServer({ server }).on("connection", ws => {
    const s = { ws, intents: 0 };
    ws.send(JSON.stringify({ op: 10, d: { heartbeat_interval: 41250 } }));
    ws.on("close", () => state.sessions.delete(s));
    ws.on("message", data => {
      const p = JSON.parse(String(data));
      if (p.op === 1) ws.send(JSON.stringify({ op: 11 }));
      if (p.op !== 2) return;
      if (String(p.d.token).replace(/^Bot /, "") !== token) { ws.close(4004, "Authentication failed."); return; }
      if ((p.d.intents & INTENT_CONTENT) && !(state.app.flags & CONTENT)) { ws.close(4014, "Disallowed intent(s)."); return; }
      s.intents = p.d.intents;
      state.sessions.add(s);
      dispatch("READY", { v: 10, user: user(BOT), guilds: state.guilds.map(g => ({ id: g.id, unavailable: true })), session_id: id(), resume_gateway_url: `ws://127.0.0.1:${at}`, application: { id: BOT, flags: state.app.flags } }, s);
      for (const g of state.guilds) dispatch("GUILD_CREATE", guildCreate(g), s);
    });
  });

  return {
    state, base: `http://127.0.0.1:${at}`,
    join(address, i = 0) {
      const q = new URL(address).searchParams;
      if (q.get("client_id") !== BOT || !q.get("scope").split(" ").includes("bot")) throw new Error("fake Discord: not an invitation of this bot");
      const g = { ...GUILDS[i], permissions: q.get("permissions") };
      state.guilds.push(g);
      state.channels.push({ id: id(), guild_id: g.id, type: 0, name: "general", position: 0 });
      dispatch("GUILD_CREATE", guildCreate(g));
      return g;
    },
    say(cid, author, content) {
      const c = channel(cid);
      const msg = { id: id(), channel_id: cid, ...(c.guild_id ? { guild_id: c.guild_id, member: { roles: [], joined_at: new Date().toISOString(), deaf: false, mute: false, flags: 0 } } : {}), channel_type: c.type, author: user(author), content,
        timestamp: new Date().toISOString(), edited_timestamp: null, tts: false, mention_everyone: false, mentions: content.includes(`<@${BOT}>`) ? [user(BOT)] : [], mention_roles: [], attachments: [], embeds: [], pinned: false, type: 0 };
      state.messages.push(msg);
      dispatch("MESSAGE_CREATE", msg);
      return msg;
    },
    close: () => new Promise(ok => { for (const s of state.sessions) s.ws.terminate(); server.closeAllConnections(); server.close(() => ok(undefined)); }),
  };
}
