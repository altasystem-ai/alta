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
import { HOME } from "../../../server/lib/paths.mjs";
import { acpSessions, fail, failed, sessionRow } from "../../lib/sessions.mjs";
import { manifest } from "./manifest.mjs";
import { childEnv, program } from "./oc.mjs";

export const ACP_ARGS = Object.freeze(["acp"]);
const KEY = /^agent:([a-z][a-z0-9-]{0,63}):(.+)$/;

/** A session the engine opened through `send`: a flow's step (`flow:<run>:…`, core/flows/run.ts sessionOf) or a turn of a thread. */
const WORK_KEY = /^agent:[^:]+:(?:flow:|alta-thread-)/;

/** The agent of a Gateway session key (pure), or undefined for a key that names none. */
export const agentOfKey = key => KEY.exec(String(key ?? ""))?.[1];
/** The key of a new session of an agent (pure but for the random part). */
export const newKey = agent => `agent:${agent}:alta-${randomUUID()}`;

/** A row of `session/list` as the verb gives it (pure): RuntimeSession of alta-runtime §3.5, or null. */
export function rowOf(s, spawnCwd = HOME) {
  if (!s || typeof s !== "object" || typeof s.sessionId !== "string" || !s.sessionId || s.sessionId.length > 300) return null;
  return sessionRow({ id: s.sessionId, agent: agentOfKey(s.sessionId), title: s.title, updatedAt: s.updatedAt, cwd: s.cwd, work: WORK_KEY.test(s.sessionId) }, spawnCwd);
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

// What the bridge puts before the reason of a turn that failed, in an agent's text of its own (src/acp/translator.ts,
// `emitInterruption`), also when it replays one: the turn itself ends with `end_turn`.
const INTERRUPTION = "[OpenClaw interruption] ";
/** The reason of a turn that failed, when this update says one (pure). */
export function interruption(u) {
  const text = u?.sessionUpdate === "agent_message_chunk" ? u.content?.text : undefined;
  return typeof text === "string" && text.startsWith(INTERRUPTION) ? text.slice(INTERRUPTION.length).trim() : undefined;
}

const S = acpSessions({
  client: { name: "alta", version: String(manifest.adapter ?? "0.0.0") },
  // The program is the fake one under the sandbox (lib/oc.mjs `program`).
  start: () => ({ program: program(), args: [...ACP_ARGS], cwd: HOME, env: childEnv({ NO_COLOR: "1", OPENCLAW_HIDE_BANNER: "1", OPENCLAW_SUPPRESS_NOTES: "1" }) }),
  fresh: agent => { const id = newKey(agent); return { params: { _meta: { sessionKey: id } }, id }; },
  stored: key => ({ agent: agentOfKey(key), acp: key }),
  stopped: interruption,
  update: (u, { id, replay }) => untitled(replay ? replayed(u, id) : u, id),
});
export const { create, load, prompt, mode, cancel, close, heldCount, closeAll } = S;

/** `session.list { cursor? }`: one page of the Gateway's sessions, newest first as the Gateway gives them. */
export async function list(i) {
  if (i?.cursor !== undefined && (typeof i.cursor !== "string" || i.cursor.length > 2000)) return fail("cursor: the one a page gave", "BadInput");
  let o;
  try {
    o = await S.open();
    const r = await o.conn.request("session/list", { ...(i?.cursor ? { cursor: i.cursor } : {}) }, { timeoutMs: 60000 });
    const sessions = (Array.isArray(r?.sessions) ? r.sessions : []).map(s => rowOf(s)).filter(Boolean);
    return { sessions, ...(typeof r?.nextCursor === "string" && r.nextCursor ? { next: r.nextCursor } : {}) };
  } catch (e) { return failed(e); } finally { o?.conn.close(); }
}
