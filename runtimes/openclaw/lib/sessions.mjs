// Sessions on OpenClaw (alta-runtime §3.5): the seven session verbs, called by the server only. OpenClaw speaks ACP
// (Agent Client Protocol) through its own bridge, `openclaw acp`: JSON-RPC on standard input and output, forwarded to
// the Gateway (OpenClaw docs/cli/acp.md, src/acp/translator.ts). The argv is the constant `["acp"]`, never a shell;
// what the owner writes goes on standard input inside `session/prompt`, never in argv.
//
//   verb             ACP                                  process
//   session.list     initialize, session/list             one `openclaw acp`, ended when it answered
//   session.new      initialize, session/new              one `openclaw acp` held for the session
//   session.load     initialize, session/load             one `openclaw acp` held for the session
//   session.prompt   session/prompt                       the held one; resolves when the turn ends
//   session.mode     session/set_mode                     the held one
//   session.cancel   session/cancel (a notification)      the held one
//   session.close    session/close, then the program ends the held one
//
// What is read in OpenClaw's docs and source (2026.12), and what follows from it here:
//
// - A session of the Gateway is named by its key, `agent:<agent id>:<rest>`: the bridge lists every session with
//   `sessionId` = that key, and `session/load` takes the key as `sessionId`. The id of a session here is that key, and
//   its agent is the key's second part.
// - ACP picks no agent: a new session reaches an agent only through its key. `session/new` is sent with
//   `_meta.sessionKey: "agent:<agent>:alta-<uuid>"`; the bridge answers a `sessionId` of its own for the life of the
//   process, kept here beside the key.
// - With a key given, the Gateway does not keep the folder (`cwd`) of the session: the bridge lists such a session
//   with its own working directory. The bridge is started in the home folder, and a listed `cwd` equal to it is left
//   out: the runtime does not know that session's folder.
// - `session/load` replays the owner's and the agent's texts and thoughts, not past tool calls. Session modes are the
//   Gateway's thought levels. A permission request comes only while a turn of this bridge runs. A second
//   `session/prompt` on a session cancels the turn that runs: the server sends one turn at a time.
// - The bridge refuses per-session MCP servers (`mcpServers: []` is sent) and calls no file or terminal method of
//   its client; the client here offers none.

import { randomUUID } from "node:crypto";
import { isAbsolute } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { ACP_VERSION, connect, initializeParams } from "../../lib/acp.mjs";
import { manifest } from "./manifest.mjs";
import { childEnv, program } from "./oc.mjs";

export const ACP_ARGS = Object.freeze(["acp"]);
const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
const KEY = /^agent:([a-z][a-z0-9-]{0,63}):(.+)$/;
const MAX_ID = 300;
const MAX_TEXT = 16000;
const MAX_CONTEXT = 16000;
const CONTEXT_OPEN = "<session-context>", CONTEXT_CLOSE = "</session-context>";
/** The context of a turn, framed as core/sessions/session.ts `framedContext` frames it (the server takes it out of a replayed text). */
export const framedContext = context => `${CONTEXT_OPEN}\n${String(context).split(CONTEXT_CLOSE).join("")}\n${CONTEXT_CLOSE}`;
/** How long a whole turn may last (the same ceiling as the verb `send`). */
const TURN_MS = 48 * 60 * 60 * 1000;

/** The agent of a Gateway session key (pure), or undefined for a key that names none. */
export const agentOfKey = key => KEY.exec(String(key ?? ""))?.[1];
/** The key of a new session of an agent (pure but for the random part). */
export const newKey = agent => `agent:${agent}:alta-${randomUUID()}`;

/** A row of `session/list` as the verb gives it (pure): RuntimeSession of alta-runtime §3.5, or null. */
export function rowOf(s, spawnCwd = HOME) {
  if (!s || typeof s !== "object" || typeof s.sessionId !== "string" || !s.sessionId || s.sessionId.length > MAX_ID) return null;
  const agent = agentOfKey(s.sessionId);
  const title = typeof s.title === "string" && s.title.trim() && s.title !== s.sessionId ? s.title.trim().slice(0, 200) : undefined;
  const at = typeof s.updatedAt === "string" && Number.isFinite(Date.parse(s.updatedAt)) ? new Date(s.updatedAt).toISOString() : undefined;
  const cwd = typeof s.cwd === "string" && isAbsolute(s.cwd) && s.cwd !== spawnCwd ? s.cwd : undefined;
  return { id: s.sessionId, ...(agent ? { agent } : {}), ...(title ? { title } : {}), ...(at ? { at } : {}), ...(cwd ? { cwd } : {}) };
}

const fail = (error, code) => ({ error: String(error ?? "").slice(0, 300) || "the runtime did not answer", code });
const failed = e => fail(e?.message, e?.code === "AcpClosed" ? "SessionClosed" : e?.code === "AcpTimeout" ? "RuntimeSilent" : "RuntimeRefused");
const badId = id => typeof id !== "string" || !id || id.length > MAX_ID;

/** The sessions held open, by id: { conn, acp (the bridge's own session id), turn (a prompt runs) }. */
const held = new Map();

/**
 * Starts the bridge and says hello. The program is the fake one under the sandbox (lib/oc.mjs `program`).
 * @param {{ onUpdate?: (p: any) => void, onAsk?: (p: any) => Promise<unknown>, onExit?: (why: string) => void }} [o]
 */
async function open({ onUpdate, onAsk, onExit } = {}) {
  const conn = connect({
    program: program(), args: [...ACP_ARGS], cwd: HOME,
    env: childEnv({ NO_COLOR: "1", OPENCLAW_HIDE_BANNER: "1", OPENCLAW_SUPPRESS_NOTES: "1" }),
    onUpdate, onAsk, onExit,
  });
  try {
    const hello = await conn.request("initialize", initializeParams("alta", String(manifest.adapter ?? "0.0.0")), { timeoutMs: 30000 });
    if (hello?.protocolVersion !== ACP_VERSION) throw Object.assign(new Error(`the runtime speaks ACP ${String(hello?.protocolVersion)}, not ${ACP_VERSION}`), { code: "AcpError" });
    return { conn, caps: hello.agentCapabilities ?? {} };
  } catch (e) { conn.close(); throw e; }
}

/** A session with no title yet is announced with its key as title: that is no title (pure). */
export const untitled = (u, key) => (u && typeof u === "object" && u.sessionUpdate === "session_info_update" && u.title === key ? { ...u, title: null } : u);

// What OpenClaw adds to a text it replays, and how it replays an automation's run.
const WORKDIR_NOTE = /^\[Working directory: [^\]\n]{0,400}\]\n\n/;
const AUTOMATION_KEY = /^agent:[^:]+:cron:/;
const AUTOMATION_RUN = "This is an unattended scheduled run.";

/**
 * An update of a session's replayed history, as a page should read it (pure). OpenClaw's bridge replays one whole
 * message per update. Two things in it are OpenClaw's own and not the conversation's:
 * - an owner's text comes back behind the note `[Working directory: …]` the Gateway put before it: the note is removed;
 * - in the session of an automation (`agent:<agent>:cron:<job>`), the instruction of a run and the frame the Gateway
 *   wrote around it come back as the agent's words: they are what was asked, so they are given as the asking side's.
 */
export function replayed(u, key) {
  if (!u || typeof u !== "object" || !u.content || typeof u.content !== "object" || typeof u.content.text !== "string") return u;
  const text = u.content.text;
  if (u.sessionUpdate === "user_message_chunk" && WORKDIR_NOTE.test(text)) return { ...u, content: { ...u.content, text: text.replace(WORKDIR_NOTE, "") } };
  if (u.sessionUpdate === "agent_message_chunk" && typeof key === "string" && AUTOMATION_KEY.test(key) && text.includes(AUTOMATION_RUN)) return { ...u, sessionUpdate: "user_message_chunk" };
  return u;
}

/** The connection of a session being opened: its updates and asks go to what the server lent (`ctx.update`, `ctx.ask`). */
function openFor(ctx, ids) {
  return open({
    // The bridge names a session by its own id; an update of another session is not this one's.
    onUpdate: p => { if (ids.acp === undefined || p?.sessionId === ids.acp) try { ctx.update?.(untitled(ids.replay ? replayed(p?.update, ids.id) : p?.update, ids.id)); } catch { /* the server's reader failed: the session goes on */ } },
    onAsk: async p => (typeof ctx.ask === "function" && (ids.acp === undefined || p?.sessionId === ids.acp)
      ? ctx.ask({ toolCall: p?.toolCall, options: p?.options }) : { outcome: "cancelled" }),
    onExit: () => { if (ids.id && held.get(ids.id)?.conn === ids.conn) held.delete(ids.id); },
  });
}

function drop(id) {
  const h = held.get(id);
  if (!h) return;
  held.delete(id);
  h.conn.close();
}

/** `session.list { cursor? }`: one page of the Gateway's sessions, newest first as the Gateway gives them. */
export async function list(i) {
  if (i?.cursor !== undefined && (typeof i.cursor !== "string" || i.cursor.length > 2000)) return fail("cursor: the one a page gave", "BadInput");
  let o;
  try {
    o = await open();
    const r = await o.conn.request("session/list", { ...(i?.cursor ? { cursor: i.cursor } : {}) }, { timeoutMs: 60000 });
    const sessions = (Array.isArray(r?.sessions) ? r.sessions : []).map(s => rowOf(s)).filter(Boolean);
    return { sessions, ...(typeof r?.nextCursor === "string" && r.nextCursor ? { next: r.nextCursor } : {}) };
  } catch (e) { return failed(e); } finally { o?.conn.close(); }
}

/** `session.new { agent, cwd }`: a new session of an agent, held open. → { session, modes? } */
export async function create(i, ctx = {}) {
  if (typeof i?.agent !== "string" || !AGENT.test(i.agent)) return fail("agent: the agent's runtime name", "BadInput");
  if (typeof i?.cwd !== "string" || !isAbsolute(i.cwd)) return fail("cwd: an absolute folder", "BadInput");
  const ids = { id: newKey(i.agent), acp: undefined, conn: undefined };
  try {
    const o = await openFor(ctx, ids);
    ids.conn = o.conn;
    // The bridge says its session id in the answer; updates it sends before that are this session's (one per process).
    const r = await o.conn.request("session/new", { cwd: i.cwd, mcpServers: [], _meta: { sessionKey: ids.id } }, { timeoutMs: 60000 });
    if (typeof r?.sessionId !== "string" || !r.sessionId) throw Object.assign(new Error("the runtime gave no session"), { code: "AcpError" });
    ids.acp = r.sessionId;
    held.set(ids.id, { conn: o.conn, acp: r.sessionId, caps: o.caps, turn: false });
    return { session: ids.id, ...(r.modes ? { modes: r.modes } : {}) };
  } catch (e) { ids.conn?.close(); return failed(e); }
}

/** `session.load { session, cwd }`: a session of the runtime opened and held; its history comes as updates. → { modes? } */
export async function load(i, ctx = {}) {
  if (badId(i?.session)) return fail("session: a session's id", "BadInput");
  if (typeof i?.cwd !== "string" || !isAbsolute(i.cwd)) return fail("cwd: an absolute folder", "BadInput");
  drop(i.session);
  const ids = { id: i.session, acp: i.session, conn: undefined, replay: true };
  try {
    const o = await openFor(ctx, ids);
    ids.conn = o.conn;
    // The history comes as updates before the answer: until then an update is a replayed one.
    const r = await o.conn.request("session/load", { sessionId: i.session, cwd: i.cwd, mcpServers: [] }, { timeoutMs: 120000 });
    ids.replay = false;
    held.set(i.session, { conn: o.conn, acp: i.session, caps: o.caps, turn: false });
    return { ...(r?.modes ? { modes: r.modes } : {}) };
  } catch (e) { ids.conn?.close(); return failed(e); }
}

const heldOf = i => (badId(i?.session) ? null : held.get(i.session) ?? null);
const notOpen = () => fail("the session is not open", "SessionClosed");

/**
 * `session.prompt { session, text, context? }`: one turn; resolves when it ends. → { stop }
 * A context (alta-runtime §3.5) goes before the owner's words in the same text block, framed: the bridge takes one
 * text per turn and keeps no other place for it.
 */
export async function prompt(i) {
  const h = heldOf(i);
  if (!h) return notOpen();
  if (typeof i.text !== "string" || !i.text.trim() || i.text.length > MAX_TEXT) return fail(`text: 1 to ${MAX_TEXT} characters`, "BadInput");
  if (i.context !== undefined && (typeof i.context !== "string" || !i.context.trim() || i.context.length > MAX_CONTEXT)) return fail(`context: 1 to ${MAX_CONTEXT} characters`, "BadInput");
  if (h.turn) return fail("a turn runs in this session", "TurnRuns");
  h.turn = true;
  try {
    const text = i.context === undefined ? i.text : `${framedContext(i.context)}\n\n${i.text}`;
    const r = await h.conn.request("session/prompt", { sessionId: h.acp, prompt: [{ type: "text", text }] }, { timeoutMs: TURN_MS });
    return { stop: typeof r?.stopReason === "string" ? r.stopReason.slice(0, 40) : "end_turn" };
  } catch (e) { return failed(e); } finally { h.turn = false; }
}

/** `session.mode { session, mode }`: the session's mode. → {} */
export async function mode(i) {
  const h = heldOf(i);
  if (!h) return notOpen();
  if (typeof i.mode !== "string" || !i.mode || i.mode.length > 64) return fail("mode: one of the session's modes", "BadInput");
  try { await h.conn.request("session/set_mode", { sessionId: h.acp, modeId: i.mode }, { timeoutMs: 30000 }); return {}; } catch (e) { return failed(e); }
}

/** `session.cancel { session }`: the turn that runs is asked to stop; it ends with `stop: "cancelled"`. → {} */
export async function cancel(i) {
  const h = heldOf(i);
  if (!h) return notOpen();
  h.conn.notify("session/cancel", { sessionId: h.acp });
  return {};
}

/** `session.close { session }`: the session is no longer held; its program ends. The session stays in the runtime. → {} */
export async function close(i) {
  const h = heldOf(i);
  if (!h) return {};
  held.delete(i.session);
  if (h.caps?.sessionCapabilities?.close && h.conn.alive()) {
    try { await h.conn.request("session/close", { sessionId: h.acp }, { timeoutMs: 5000 }); } catch { /* it ends below anyway */ }
  }
  h.conn.close();
  return {};
}

/** How many sessions are held (tests, and the server's shutdown). */
export const heldCount = () => held.size;
/** Ends every held program: when the server stops. */
export function closeAll() { for (const id of [...held.keys()]) drop(id); }
process.once("exit", closeAll);
