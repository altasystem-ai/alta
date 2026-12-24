// A simulated Slack, for the tests: the Web API methods Alta and OpenClaw's Slack plugin call, and Socket Mode (a
// WebSocket that hands events over and waits for their acknowledgement), on 127.0.0.1. One workspace, one
// person or two (`colleague`), one app. In the shapes of docs.slack.dev (auth.test, bots.info, apps.connections.open, chat.postMessage, "Using Socket
// Mode"). It proves that messages go round between a real OpenClaw and something that speaks Slack's protocol, never
// that Slack itself accepts the app: that takes a real workspace.
//
//   const slack = await startSlack({ bot, app });   the two tokens it accepts
//   slack.base                                       http://127.0.0.1:<port> (ALTA_SLACK_API; SLACK_API_URL is `${base}/api/`)
//   slack.say("hello")                               the person writes to the app, as a direct message
//   slack.say("hello", { who: "colleague", channel })  the other person of the workspace, or a private channel
//   slack.rooms                                      the private channels the app made, with their members
//   slack.answers(n, ms)                             the app's first n messages to that person, once they are there
//   slack.calls                                      [{ method, token: "bot" | "app" | "other" }], never a token
import { createHash } from "node:crypto";
import { createServer } from "node:http";

export const IDS = { app: "A0ALTATEST1", team: "T0ALTATEST1", bot: "B0ALTATEST1", botUser: "U0ALTABOT01", user: "U0PERSON001", dm: "D0ALTATEST1", colleague: "U0PERSON002", colleagueDm: "D0ALTATEST2" };
/** Tokens of the right shape that belong to nobody; the app-level one names its app, as Slack's do. */
export const TOKENS = { bot: ["xoxb", "000000000000", "f".repeat(24)].join("-"), app: ["xapp", "1", IDS.app, "0000000000", "e".repeat(40)].join("-") };

/** One text frame, unmasked (a server's). */
function frame(text, op = 1) {
  const b = Buffer.from(text), n = b.length;
  const head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null;
  if (!head) throw new Error("fake slack: a frame too long");
  return Buffer.concat([head, b]);
}
/** The whole frames at the start of a buffer: [{ op, text }], and what is left. */
function frames(buf) {
  const out = [];
  for (;;) {
    if (buf.length < 2) break;
    let n = buf[1] & 127, at = 2;
    if (n === 126) { if (buf.length < 4) break; n = buf.readUInt16BE(2); at = 4; }
    else if (n === 127) { if (buf.length < 10) break; n = Number(buf.readBigUInt64BE(2)); at = 10; }
    const masked = (buf[1] & 128) !== 0, start = at + (masked ? 4 : 0);
    if (buf.length < start + n) break;
    const data = Buffer.from(buf.subarray(start, start + n));
    if (masked) for (let i = 0; i < n; i++) data[i] ^= buf[at + (i % 4)];
    out.push({ op: buf[0] & 15, text: data.toString("utf8") });
    buf = buf.subarray(start + n);
  }
  return { out, rest: buf };
}

export async function startSlack({ bot = TOKENS.bot, app = TOKENS.app, noScope = "", otherBot = "", colleague = false } = {}) {
  const calls = [], posted = [], sockets = new Set(), acked = new Set();
  let base = "", seq = 0;
  const ts = () => `${Math.floor(Date.now() / 1000)}.${String(++seq).padStart(6, "0")}`;
  const NAMES = { [IDS.user]: "Maya", [IDS.botUser]: "Alta", ...(colleague ? { [IDS.colleague]: "Sam" } : {}) };
  const user = id => ({ id, team_id: IDS.team, name: NAMES[id].toLowerCase(), real_name: NAMES[id], is_bot: id === IDS.botUser, profile: { display_name: NAMES[id] } });
  const im = (id, who) => ({ id, is_im: true, user: who, is_open: true });
  /** The private channels the app made: { id, name, members }. */
  const rooms = [];
  const room = id => rooms.find(x => x.id === id);
  const asRoom = x => ({ id: x.id, name: x.name, is_channel: true, is_group: false, is_private: true, is_member: true, is_archived: false, num_members: x.members.length });
  const about = a => (a.channel === IDS.colleagueDm ? im(IDS.colleagueDm, IDS.colleague) : room(a.channel) ? asRoom(room(a.channel)) : im(IDS.dm, IDS.user));
  const post = a => { const m = { channel: a.channel, ts: ts(), text: String(a.text ?? ""), blocks: a.blocks, thread_ts: a.thread_ts }; posted.push(m); return { ok: true, channel: m.channel, ts: m.ts, message: { text: m.text, ts: m.ts, bot_id: IDS.bot, user: IDS.botUser } }; };
  /** The methods, for a call made with the bot's token (`other`: the accepted token of a second app). */
  const METHODS = {
    "auth.test": (_, other) => ({ ok: true, url: "https://alta-test.slack.com/", team: "Atelier", team_id: IDS.team, user: "alta", user_id: IDS.botUser, bot_id: other ? "B0OTHERAPP1" : IDS.bot }),
    "bots.info": (_, other) => ({ ok: true, bot: { id: other ? "B0OTHERAPP1" : IDS.bot, name: "Alta", app_id: other ? "A0OTHERAPP1" : IDS.app, user_id: IDS.botUser } }),
    "users.info": a => (NAMES[a.user] ? { ok: true, user: user(a.user) } : { ok: false, error: "user_not_found" }),
    "users.list": () => ({ ok: true, members: Object.keys(NAMES).map(user), response_metadata: { next_cursor: "" } }),
    "conversations.info": a => ({ ok: true, channel: about(a) }),
    "conversations.open": a => ({ ok: true, channel: a.users === IDS.colleague ? im(IDS.colleagueDm, IDS.colleague) : im(IDS.dm, IDS.user) }),
    "conversations.create": a => {
      if (rooms.some(x => x.name === a.name)) return { ok: false, error: "name_taken" };
      if (!/^[\p{Ll}\p{Lo}\p{N}_-]{1,80}$/u.test(String(a.name))) return { ok: false, error: "invalid_name_specials" };
      const x = { id: `C0ALTAROOM${rooms.length + 1}`, name: a.name, members: [IDS.botUser] };
      rooms.push(x);
      return { ok: true, channel: asRoom(x) };
    },
    "conversations.invite": a => {
      const x = room(a.channel);
      if (!x) return { ok: false, error: "channel_not_found" };
      if (x.members.includes(a.users)) return { ok: false, error: "already_in_channel" };
      x.members.push(a.users);
      return { ok: true, channel: asRoom(x) };
    },
    "conversations.list": a => ({ ok: true, channels: /private_channel/.test(String(a.types)) ? rooms.map(asRoom) : [], response_metadata: { next_cursor: "" } }),
    "conversations.history": () => ({ ok: true, messages: [], has_more: false }),
    "conversations.replies": () => ({ ok: true, messages: [], has_more: false }),
    "conversations.members": a => ({ ok: true, members: room(a.channel)?.members ?? [about(a).user, IDS.botUser] }),
    "chat.postMessage": post,
    "chat.update": a => { const m = posted.find(x => x.ts === a.ts); if (m) { m.text = String(a.text ?? m.text); if (a.blocks) m.blocks = a.blocks; } return { ok: true, channel: a.channel, ts: a.ts, text: a.text }; },
    "chat.delete": a => { const i = posted.findIndex(x => x.ts === a.ts); if (i >= 0) posted.splice(i, 1); return { ok: true, channel: a.channel, ts: a.ts }; },
  };
  const limits = { create: 0, made: 0 };
  const server = createServer(async (req, res) => {
    const method = /^\/api\/([A-Za-z.]+)/.exec(req.url ?? "")?.[1];
    let body = "";
    for await (const c of req) body += c;
    let args = {};
    try { args = /json/.test(String(req.headers["content-type"])) ? JSON.parse(body || "{}") : Object.fromEntries(new URLSearchParams(body)); } catch { /* no arguments */ }
    const said = String(req.headers.authorization ?? "").replace(/^Bearer /, "") || String(args.token ?? "");
    const token = said === bot ? "bot" : said === app ? "app" : said && said === noScope ? "no-scope" : said && said === otherBot ? "other-bot" : "other";
    calls.push({ method, token });
    const answer = () => {
      if (method === "apps.connections.open") return token === "app" ? { ok: true, url: `${base.replace("http", "ws")}/link` } : { ok: false, error: token === "no-scope" ? "missing_scope" : "invalid_auth" };
      if (token !== "bot" && token !== "other-bot") return { ok: false, error: "invalid_auth" };
      return METHODS[method]?.(args, token === "other-bot") ?? { ok: true };
    };
    // Slack's limit, when a test sets it (`limits.create`): so many new channels, then a wait.
    if (method === "conversations.create" && limits.create && ++limits.made > limits.create) {
      limits.made = 0;
      res.writeHead(429, { "retry-after": "1", "content-type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "ratelimited" }));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(answer()));
  });
  server.on("upgrade", (req, socket) => {
    const accept = createHash("sha1").update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    socket.write(frame(JSON.stringify({ type: "hello", num_connections: 1, connection_info: { app_id: IDS.app }, debug_info: { host: "fake", approximate_connection_time: 3600 } })));
    sockets.add(socket);
    let left = Buffer.alloc(0);
    socket.on("data", c => {
      const r = frames(Buffer.concat([left, c]));
      left = r.rest;
      for (const f of r.out) {
        if (f.op === 8) socket.end();
        else if (f.op === 9) socket.write(frame(f.text, 10));
        else if (f.op === 1) { try { const j = JSON.parse(f.text); if (j.envelope_id) acked.add(j.envelope_id); } catch { /* not an acknowledgement */ } }
      }
    });
    for (const ev of ["close", "error"]) socket.on(ev, () => sockets.delete(socket));
  });
  await new Promise(ok => server.listen(0, "127.0.0.1", () => ok(undefined)));
  base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`;
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (!test()) { if (Date.now() > end) throw new Error(`fake slack: ${what} not seen in ${ms} ms`); await new Promise(r => setTimeout(r, 50)); }
  };
  return {
    base, calls, posted, rooms, limits, connected: () => sockets.size, until,
    /** A person's message (`who`: "user" or "colleague"), direct to the app or in a channel (`channel`); resolves once the app acknowledged it. */
    async say(text, { who = "user", channel, ms = 30000 } = {}) {
      await until(() => sockets.size > 0, ms, "a Socket Mode connection");
      const id = `env-${++seq}`, at = ts();
      const socket = [...sockets].pop();
      socket.write(frame(JSON.stringify({ envelope_id: id, type: "events_api", accepts_response_payload: false, retry_attempt: 0, payload: {
        type: "event_callback", token: "fake", team_id: IDS.team, api_app_id: IDS.app, event_id: `Ev${seq}`, event_time: Math.floor(Date.now() / 1000),
        authorizations: [{ team_id: IDS.team, user_id: IDS.botUser, is_bot: true }],
        event: { type: "message", channel: channel ?? (who === "colleague" ? IDS.colleagueDm : IDS.dm), channel_type: channel ? "group" : "im", user: IDS[who], team: IDS.team, text, ts: at, event_ts: at, client_msg_id: `c-${seq}` },
      } })));
      await until(() => acked.has(id), ms, "the acknowledgement of a message");
    },
    async answers(n, ms = 30000) { await until(() => posted.filter(m => m.text).length >= n, ms, `${n} message(s) from the app`); return posted.filter(m => m.text).map(m => m.text); },
    async stop() { for (const s of sockets) s.destroy(); server.closeAllConnections(); await new Promise(ok => server.close(() => ok(undefined))); },
  };
}
