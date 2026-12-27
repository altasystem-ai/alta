// The sessions of the machine's agents (runs-routes-checks, "Sessions"; alta-runtime §3.5): the owner starts a session
// with an agent, follows it live, answers what it asks, and finds every session of the runtime in one list. Behind
// the server's token and exact Host and Origin checks like every route (http.mjs). A page never talks to the runtime:
// the runtime side is the adapter's session verbs (ACP), held by server/sessions/store.mjs.
//
//   GET  /api/sessions?space=<id>[&agent=<chart>/<agent>][&project=<id>][&n=1..200][&cursor=<opaque>]
//                                              { sessions, next?, support: "full" | "none" }, newest first
//   POST /api/sessions { space, agent: { chart, agent }, project?, text }      cap ask   201 { session }
//   GET  /api/sessions/<id>                    { session, items, plan?, ask?, modes? }; 404 when the runtime has none
//   POST /api/sessions/<id>/send { text }                 cap ask   202 {}   a text sent while a turn runs waits for its end
//   POST /api/sessions/<id>/answer { ask, option }        cap ask   200 {}   409 when that ask is gone
//   POST /api/sessions/<id>/mode { mode }                 cap ask   200 { modes }
//   POST /api/sessions/<id>/stop {}                                 200 {}   cancels the turn that runs; sends no word
//   GET  /api/sessions/<id>/events             text/event-stream: item, delta, plan, ask, modes, state, error
//   GET  /api/sessions/<id>/changes[?file=<path>]   { branch, files, patch? }: git, read only, in the session's folder
//
// A text is 16000 characters at most and is never logged. In demo (`--demo`) the reads answer from
// content/demo/sessions.demo.json (the example space `bakery`) and every write answers 403.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS, turnedOff } from "../lib/caps.mjs";
import { ROOT } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { fileOk } from "../sessions/git.mjs";

const S = await core("sessions/session.ts");
const { isSpaceId } = await core("spaces/space-id.ts");

export const DEMO_SESSIONS = join(ROOT, "content/demo/sessions.demo.json");
const AGENT = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z][a-z0-9-]{0,63}$/;
const PROJECT = /^[a-z][a-z0-9-]{1,31}$/;
const ID = /^\/api\/sessions\/([A-Za-z0-9_.-]{1,600})(?:\/(send|answer|mode|stop|title|close|events|changes))?$/;
/** A body holds one text of 16000 characters, each up to four bytes, and its JSON. */
const BODY = 4 * S.MAX_SESSION_TEXT + 4096;
const HEARTBEAT_MS = 20000;

// The store starts no program and reads nothing until a route asks; a demo never loads it.
let store;
const sessions = async () => (store ??= (await import("../sessions/index.mjs")).sessions);

/** The demo's sessions, read once: [{ session, items, plan?, ask?, modes?, changes? }]. A file with a problem gives none. */
export function demoSessions(file = DEMO_SESSIONS) {
  let d;
  try { d = JSON.parse(readFileSync(file, "utf8")); } catch { return []; }
  return S.checkSessionsDemo(d).length ? [] : d.sessions;
}
let demoRead;
const demo = () => (demoRead ??= demoSessions());

const refused = (res, e) => send(res, e?.status ?? 500, e?.body ?? { error: "server error" });
const demoOff = res => send(res, 403, { error: "turned off", demo: true });

/** One event of a stream: its name, and one JSON object on one `data:` line. */
const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
export function startStream(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "Connection": "keep-alive", "X-Accel-Buffering": "no",
    "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'",
  });
  res.write(": open\n\n");
  const beat = setInterval(() => { try { res.write(": beat\n\n"); } catch { /* the reader is gone: `close` ends the stream */ } }, HEARTBEAT_MS);
  beat.unref?.();
  return { write: (event, data) => { if (!res.writableEnded) res.write(frame(event, data)); }, onClose: fn => {
    const end = () => { clearInterval(beat); fn(); };
    // The reader may have left while the session opened: its `close` is past, and would never be said again.
    if (res.destroyed || req.destroyed && req.socket?.destroyed) end(); else req.on("close", end);
  } };
}

function listQuery(url) {
  const q = url.searchParams;
  const space = q.get("space") ?? "";
  if (!isSpaceId(space)) return { problem: "space: a space id" };
  const agent = q.get("agent") || undefined;
  if (agent !== undefined && !AGENT.test(agent)) return { problem: "agent: <chart>/<agent>" };
  const project = q.get("project") || undefined;
  if (project !== undefined && !PROJECT.test(project)) return { problem: "project: a project id" };
  const n = q.get("n") === null ? 50 : Number(q.get("n"));
  if (!Number.isInteger(n) || n < 1 || n > 200) return { problem: "n: 1 to 200" };
  const cursor = q.get("cursor") || undefined;
  if (cursor !== undefined && !/^[A-Za-z0-9_-]{1,400}$/.test(cursor)) return { problem: "cursor: the one a page gave" };
  return { space, agent, project, n, cursor };
}

/** @param {{ space?: string, agent?: string, project?: string, n?: number, cursor?: string }} q */
function demoList({ space, agent, project, n = 50, cursor }) {
  const from = cursor === undefined ? 0 : Number(Buffer.from(cursor, "base64url").toString("utf8"));
  if (!Number.isSafeInteger(from) || from < 0) return null;
  const rows = demo().map(e => e.session).filter(r => r.space === space && (!agent || `${r.agent.chart}/${r.agent.agent}` === agent) && (!project || r.project?.id === project))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return { sessions: rows.slice(from, from + n), ...(rows.length > from + n ? { next: Buffer.from(String(from + n), "utf8").toString("base64url") } : {}), support: "full" };
}

/** GET of one session, or of one of its parts. */
async function read(req, res, url, id, part) {
  if (part === "changes") {
    const file = url.searchParams.get("file") ?? undefined;
    if (file !== undefined && !fileOk(file)) return send(res, 400, { error: "file: a path of the session's folder" });
    if (DEMO) {
      const e = demo().find(x => x.session.id === id);
      if (!e) return send(res, 404, { error: "no such session" });
      const c = e.changes;
      if (!c) return send(res, 200, { branch: null, files: [] });
      return send(res, 200, { branch: c.branch, files: c.files, ...(file !== undefined ? { patch: String(c.patches?.[file] ?? "").slice(0, S.MAX_PATCH_BYTES) } : {}) });
    }
    return send(res, 200, await (await sessions()).changes(id, file));
  }
  if (part === "events") {
    if (DEMO) {
      const e = demo().find(x => x.session.id === id);
      if (!e) return send(res, 404, { error: "no such session" });
      const s = startStream(req, res);
      for (const item of e.items) s.write("item", { item });
      if (e.plan) s.write("plan", { plan: e.plan });
      if (e.modes) s.write("modes", { modes: e.modes });
      s.write("ask", { ask: e.ask ?? null });
      s.write("state", { state: e.session.state ?? null });
      s.onClose(() => {});
      return undefined;
    }
    // The session is opened before the stream starts, so a session the runtime no longer has answers 404, not a stream.
    const st = await sessions();
    let s = null;
    const early = [];
    const off = await st.subscribe(id, (event, data) => { if (s) s.write(event, data); else early.push([event, data]); });
    s = startStream(req, res);
    for (const [event, data] of early) s.write(event, data);
    s.onClose(off);
    return undefined;
  }
  if (part !== undefined) return send(res, 404, { error: "not found" });
  if (DEMO) {
    const e = demo().find(x => x.session.id === id);
    if (!e) return send(res, 404, { error: "no such session" });
    return send(res, 200, { session: e.session, items: e.items, ...(e.plan ? { plan: e.plan } : {}), ...(e.ask ? { ask: e.ask } : {}), ...(e.modes ? { modes: e.modes } : {}) });
  }
  return send(res, 200, await (await sessions()).get(id));
}

/** POST on one session. `stop`, `title` and `close` send no word and need no capability; the three others send words to an agent. */
async function write(req, res, id, part) {
  if (part !== "send" && part !== "answer" && part !== "mode" && part !== "stop" && part !== "title" && part !== "close") return send(res, 404, { error: "not found" });
  // `stop`, `title` and `close` send no word to an agent: no capability.
  const quiet = part === "stop" || part === "title" || part === "close";
  if (!quiet && !CAPS.ask) return send(res, 403, turnedOff("ask"));
  if (DEMO) return demoOff(res);
  const b = await readBody(req, BODY);
  const st = await sessions();
  if (part === "send") {
    if (typeof b.text !== "string" || !b.text.trim() || b.text.length > S.MAX_SESSION_TEXT) return send(res, 400, { error: `text: 1 to ${S.MAX_SESSION_TEXT} characters` });
    return send(res, 202, await st.send(id, b.text));
  }
  if (part === "answer") return send(res, 200, await st.answer(id, b.ask, b.option));
  if (part === "mode") return send(res, 200, await st.mode(id, b.mode));
  if (part === "title") return send(res, 200, await st.rename(id, b.title));
  if (part === "close") return send(res, 200, await st.close(id));
  return send(res, 200, await st.stop(id));
}

const guarded = fn => async (req, res, url, params) => {
  try { return await fn(req, res, url, params); } catch (e) {
    if (res.headersSent) { res.end(); return undefined; }
    return refused(res, e?.status ? { status: e.status, body: e.body ?? { error: String(e.message ?? "bad request") } } : { status: 500 });
  }
};

export default [
  { method: "GET", path: "/api/sessions", handler: guarded(async (req, res, url) => {
    const q = listQuery(url);
    if (q.problem !== undefined) return send(res, 400, { error: q.problem });
    if (DEMO) { const r = demoList(q); return r ? send(res, 200, r) : send(res, 400, { error: "cursor: the one a page gave" }); }
    return send(res, 200, await (await sessions()).list(q));
  }) },
  { method: "POST", path: "/api/sessions", cap: "ask", handler: guarded(async (req, res) => {
    if (DEMO) return demoOff(res);
    const b = await readBody(req, BODY);
    if (typeof b.text !== "string" || !b.text.trim() || b.text.length > S.MAX_SESSION_TEXT) return send(res, 400, { error: `text: 1 to ${S.MAX_SESSION_TEXT} characters` });
    if (!isSpaceId(b.space)) return send(res, 400, { error: "space: a space id" });
    if (b.project !== undefined && (typeof b.project !== "string" || !PROJECT.test(b.project))) return send(res, 400, { error: "project: a project id" });
    return send(res, 201, await (await sessions()).create({ space: b.space, agent: b.agent, project: b.project, text: b.text }));
  }) },
  { method: "GET", path: "/api/sessions/", prefix: true, handler: guarded(async (req, res, url) => {
    const m = ID.exec(url.pathname);
    if (!m) return send(res, 404, { error: "not found" });
    return read(req, res, url, m[1], m[2]);
  }) },
  { method: "POST", path: "/api/sessions/", prefix: true, handler: guarded(async (req, res, url) => {
    const m = ID.exec(url.pathname);
    if (!m || m[2] === undefined) return send(res, 404, { error: "not found" });
    return write(req, res, m[1], m[2]);
  }) },
];
