// The session verbs of an adapter whose runtime has an ACP program (alta-runtime §3.5): the sessions held open, one
// program each, and what an adapter answers when one is not. What a runtime does its own way is given once:
//
//   acpSessions({ client, start, fresh, stored, stopped?, update? }) → { open, create, load, prompt, mode, cancel, close, heldCount, closeAll }
//
//   client          { name, version }: what `initialize` says of this side
//   start(agent)    how the program is started for an agent: { program, args, env, cwd }
//   fresh(agent)    a new session: { params, id }: what `session/new` is sent beside its folder, and the session's id: a
//                   string known before, or `id(acp)` from the program's own
//   stored(id)      { agent, acp }: the agent of a session of the runtime and the program's own id of it; null: not one
//   stopped(u)      the runtime's own words when an update says that the turn failed, and not something of the agent: it is
//                   never handed on, and the turn then answers this error (pure)
//   update(u, o)    an update as a page should read it (pure); o: { id, replay } (replay: a history being replayed)
//
//   verb             ACP                                  process
//   session.new      initialize, session/new              one program held for the session
//   session.load     initialize, session/load             one program held for the session
//   session.prompt   session/prompt                       the held one; resolves when the turn ends
//   session.mode     session/set_mode                     the held one
//   session.cancel   session/cancel (a notification)      the held one
//   session.close    session/close, then the program ends the held one
//
// The argv is a constant, never a shell; what the owner writes goes on standard input inside `session/prompt`.

import { isAbsolute } from "node:path";
import { accountLimit } from "../../server/lib/limit.mjs";
import { ACP_VERSION, connect, initializeParams } from "./acp.mjs";

const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
const MAX_ID = 300;
const MAX_TEXT = 16000;
const MAX_CONTEXT = 16000;
const CONTEXT_OPEN = "<session-context>", CONTEXT_CLOSE = "</session-context>";
/** The context of a turn, framed as core/sessions/session.ts `framedContext` frames it (the server takes it out of a replayed text). */
export const framedContext = context => `${CONTEXT_OPEN}\n${String(context).split(CONTEXT_CLOSE).join("")}\n${CONTEXT_CLOSE}`;
/** Is this title only the frame of a context, a program naming a session by the first line it was sent. */
export const frameTitle = title => typeof title === "string" && title.includes(CONTEXT_OPEN);
/** How long a whole turn may last (the same ceiling as the verb `send`). */
const TURN_MS = 48 * 60 * 60 * 1000;

export const fail = (error, code) => ({ error: String(error ?? "").slice(0, 300) || "the runtime did not answer", code });
export const failed = e => fail(e?.message, e?.code === "AcpClosed" ? "SessionClosed" : e?.code === "AcpTimeout" ? "RuntimeSilent" : "RuntimeRefused");
/** The runtime gave up a turn: its words and, when the account it thinks with is at its limit, until when, or when to try again. */
const refused = why => { const limit = accountLimit(why); return { ...fail(why, limit ? "LimitReached" : "RuntimeRefused"), ...limit }; };
const badId = id => typeof id !== "string" || !id || id.length > MAX_ID;
const notOpen = () => fail("the session is not open", "SessionClosed");

/** A row of `session/list` as the verb gives it (pure): RuntimeSession of alta-runtime §3.5. `cwd`: left out when it is `none`. */
export function sessionRow({ id, agent, title, updatedAt, cwd, work = false }, none) {
  const name = typeof title === "string" && title.trim() && title !== id && !frameTitle(title) ? title.trim().slice(0, 200) : undefined;
  const at = typeof updatedAt === "string" && Number.isFinite(Date.parse(updatedAt)) ? new Date(updatedAt).toISOString() : undefined;
  const folder = typeof cwd === "string" && isAbsolute(cwd) && cwd !== none ? cwd : undefined;
  return { id, ...(agent ? { agent } : {}), ...(name ? { title: name } : {}), ...(at ? { at } : {}), ...(folder ? { cwd: folder } : {}), ...(work ? { work: true } : {}) };
}

/**
 * @param {{ client: { name: string, version: string }, start: (agent?: string) => { program: string, args: string[], env?: NodeJS.ProcessEnv, cwd?: string },
 *   fresh: (agent: string) => { params?: object, id: string | ((acp: string) => string) }, stored: (id: string) => { agent?: string, acp: string } | null,
 *   stopped?: (u: any) => string | undefined, update?: (u: any, o: { id?: string, replay: boolean }) => any }} o
 */
export function acpSessions({ client, start, fresh, stored, stopped = () => undefined, update = u => u }) {
  /** The sessions held open, by id: { conn, acp (the program's own session id), turn (a prompt runs) }. */
  const held = new Map();

  /**
   * Starts the program and says hello.
   * @param {string} [agent]
   * @param {{ onUpdate?: (p: any) => void, onAsk?: (p: any) => Promise<unknown>, onExit?: (why: string) => void }} [on]
   */
  async function open(agent, on = {}) {
    const conn = connect({ ...start(agent), ...on });
    try {
      const hello = await conn.request("initialize", initializeParams(client.name, client.version), { timeoutMs: 60000 });
      if (hello?.protocolVersion !== ACP_VERSION) throw Object.assign(new Error(`the runtime speaks ACP ${String(hello?.protocolVersion)}, not ${ACP_VERSION}`), { code: "AcpError" });
      return { conn, caps: hello.agentCapabilities ?? {} };
    } catch (e) { conn.close(); throw e; }
  }

  /** The connection of a session being opened: its updates and asks go to what the server lent (`ctx.update`, `ctx.ask`). */
  function openFor(agent, ctx, ids) {
    return open(agent, {
      // The program names a session by its own id; an update of another session is not this one's.
      onUpdate: p => {
        if (ids.acp !== undefined && p?.sessionId !== ids.acp) return;
        const why = stopped(p?.update);
        if (why !== undefined) { ids.stopped = why; return; }
        try { ctx.update?.(update(p?.update, { id: ids.id, replay: ids.replay === true })); } catch { /* the server's reader failed: the session goes on */ }
      },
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
  const heldOf = i => (badId(i?.session) ? null : held.get(i.session) ?? null);

  /** `session.new { agent, cwd }`: a new session of an agent, held open. → { session, modes? } */
  async function create(i, ctx = {}) {
    if (typeof i?.agent !== "string" || !AGENT.test(i.agent)) return fail("agent: the agent's runtime name", "BadInput");
    if (typeof i?.cwd !== "string" || !isAbsolute(i.cwd)) return fail("cwd: an absolute folder", "BadInput");
    const f = fresh(i.agent);
    /** @type {any} */
    const ids = { id: typeof f.id === "string" ? f.id : undefined };
    try {
      const o = await openFor(i.agent, ctx, ids);
      ids.conn = o.conn;
      // The program says its session id in the answer; updates it sends before that are this session's (one per process).
      const r = await o.conn.request("session/new", { cwd: i.cwd, mcpServers: [], ...f.params }, { timeoutMs: 60000 });
      if (typeof r?.sessionId !== "string" || !r.sessionId) throw Object.assign(new Error("the runtime gave no session"), { code: "AcpError" });
      ids.acp = r.sessionId;
      ids.id ??= /** @type {(acp: string) => string} */ (f.id)(r.sessionId);
      held.set(ids.id, { conn: o.conn, acp: r.sessionId, caps: o.caps, turn: false, ids });
      return { session: ids.id, ...(r.modes ? { modes: r.modes } : {}) };
    } catch (e) { ids.conn?.close(); return failed(e); }
  }

  /** `session.load { session, cwd }`: a session of the runtime opened and held; its history comes as updates. → { modes? } */
  async function load(i, ctx = {}) {
    const was = badId(i?.session) ? null : stored(i.session);
    if (!was) return fail("session: a session's id", "BadInput");
    if (typeof i?.cwd !== "string" || !isAbsolute(i.cwd)) return fail("cwd: an absolute folder", "BadInput");
    drop(i.session);
    /** @type {any} */
    const ids = { id: i.session, acp: was.acp, replay: true };
    try {
      const o = await openFor(was.agent, ctx, ids);
      ids.conn = o.conn;
      // The history comes as updates before the answer: until then an update is a replayed one.
      const r = await o.conn.request("session/load", { sessionId: was.acp, cwd: i.cwd, mcpServers: [] }, { timeoutMs: 120000 });
      ids.replay = false;
      held.set(i.session, { conn: o.conn, acp: was.acp, caps: o.caps, turn: false, ids });
      return { ...(r?.modes ? { modes: r.modes } : {}) };
    } catch (e) { ids.conn?.close(); return failed(e); }
  }

  /**
   * `session.prompt { session, text, context? }`: one turn; resolves when it ends. → { stop }
   * A context (alta-runtime §3.5) goes before the owner's words in the same text block, framed: the program takes one
   * text per turn and keeps no other place for it.
   */
  async function prompt(i) {
    const h = heldOf(i);
    if (!h) return notOpen();
    if (typeof i.text !== "string" || !i.text.trim() || i.text.length > MAX_TEXT) return fail(`text: 1 to ${MAX_TEXT} characters`, "BadInput");
    if (i.context !== undefined && (typeof i.context !== "string" || !i.context.trim() || i.context.length > MAX_CONTEXT)) return fail(`context: 1 to ${MAX_CONTEXT} characters`, "BadInput");
    if (h.turn) return fail("a turn runs in this session", "TurnRuns");
    h.turn = true;
    h.ids.stopped = undefined;
    try {
      const text = i.context === undefined ? i.text : `${framedContext(i.context)}\n\n${i.text}`;
      const r = await h.conn.request("session/prompt", { sessionId: h.acp, prompt: [{ type: "text", text }] }, { timeoutMs: TURN_MS });
      if (h.ids.stopped !== undefined) return refused(h.ids.stopped);
      return { stop: typeof r?.stopReason === "string" ? r.stopReason.slice(0, 40) : "end_turn" };
    } catch (e) { return ["AcpClosed", "AcpTimeout"].includes(e?.code) ? failed(e) : refused(e?.message); } finally { h.turn = false; }
  }

  /** `session.mode { session, mode }`: the session's mode. → {} */
  async function mode(i) {
    const h = heldOf(i);
    if (!h) return notOpen();
    if (typeof i.mode !== "string" || !i.mode || i.mode.length > 64) return fail("mode: one of the session's modes", "BadInput");
    try { await h.conn.request("session/set_mode", { sessionId: h.acp, modeId: i.mode }, { timeoutMs: 30000 }); return {}; } catch (e) { return failed(e); }
  }

  /** `session.cancel { session }`: the turn that runs is asked to stop; it ends with `stop: "cancelled"`. → {} */
  async function cancel(i) {
    const h = heldOf(i);
    if (!h) return notOpen();
    h.conn.notify("session/cancel", { sessionId: h.acp });
    return {};
  }

  /** `session.close { session }`: the session is no longer held; its program ends. The session stays in the runtime. → {} */
  async function close(i) {
    const h = heldOf(i);
    if (!h) return {};
    held.delete(i.session);
    if (h.caps?.sessionCapabilities?.close && h.conn.alive()) {
      try { await h.conn.request("session/close", { sessionId: h.acp }, { timeoutMs: 5000 }); } catch { /* it ends below anyway */ }
    }
    h.conn.close();
    return {};
  }

  /** Ends every held program: when the server stops. */
  const closeAll = () => { for (const id of [...held.keys()]) drop(id); };
  process.once("exit", closeAll);
  // heldCount: how many sessions are held (tests, and the server's shutdown).
  return { open, create, load, prompt, mode, cancel, close, heldCount: () => held.size, closeAll };
}
