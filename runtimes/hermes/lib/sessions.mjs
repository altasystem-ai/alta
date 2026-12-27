// Sessions on Hermes (alta-runtime §3.5): the seven session verbs, called by the server only. Hermes speaks ACP (Agent
// Client Protocol) through its own program, `hermes acp`, a viewer of the profile's gateway: JSON-RPC on standard input
// and output. The argv is the constant `[-p <agent>] acp`, never a shell; what the owner writes goes on standard input
// inside `session/prompt`, never in argv. The sessions held open: ../../lib/sessions.mjs.
//
// Seen on Hermes Agent v1.0.8 (runtimes/hermes/README.md, "Conversations"), and what follows from it here:
//
// - One program serves one profile (`-p <agent>`; none for `main`, the default profile), and a session's id
//   (`local-<hash>`) does not say whose it is. The id of a session here is `hermes:<agent>:<that id>`.
// - `session/list` gives the profile's conversations held through ACP: not those of a channel (Telegram), nor a turn of the
//   verb `send`. It reads the profile's own store, and asks nothing to the gateway.
// - The program takes about three seconds to start, so the one that lists stays for a minute after its last answer.
// - With no gateway running, the first turn starts one, which ends by itself.
// - Hermes names a conversation by its first line at once, then by a few words of its model: a name that is only the
//   frame of a context is left out.
// - Modes are what the agent may edit without asking (`default`, `accept_edits`, `dont_ask`).

import { HOME } from "../../../server/lib/paths.mjs";
import { acpSessions, fail, failed, frameTitle, sessionRow } from "../../lib/sessions.mjs";
import { hermesEnv, pflag, program } from "./hm.mjs";
import { linkedAgents } from "./link.mjs";
import { ADAPTER } from "./manifest.mjs";

const ID = /^hermes:([a-z][a-z0-9-]{0,63}):([A-Za-z0-9._-]{1,200})$/;
const LIST_IDLE_MS = 60_000;
/** The pages of a list read for one agent: 50 sessions a page. */
const PAGES = 4;

const idOf = (agent, acp) => `hermes:${agent}:${acp}`;
/** { agent, acp } of a session's id (pure), or null. */
export function partsOf(id) {
  const m = ID.exec(String(id ?? ""));
  return m ? { agent: m[1], acp: m[2] } : null;
}

const S = acpSessions({
  client: { name: "alta", version: ADAPTER },
  start: (agent = "main") => ({ program: program(), args: [...pflag(agent), "acp"], cwd: HOME, env: hermesEnv() }),
  fresh: agent => ({ id: acp => idOf(agent, acp) }),
  stored: partsOf,
  update: u => (u && typeof u === "object" && u.sessionUpdate === "session_info_update" && frameTitle(u.title) ? { ...u, title: null } : u),
});
export const { create, load, prompt, mode, cancel, close, heldCount } = S;

/** The programs that list, by agent: { conn: Promise, timer }. */
const readers = new Map();
function drop(agent) {
  const r = readers.get(agent);
  if (!r) return;
  readers.delete(agent);
  clearTimeout(r.timer);
  r.conn.then(o => o.conn.close(), () => {});
}
function reader(agent) {
  let r = readers.get(agent);
  if (!r) {
    r = { conn: S.open(agent, { onExit: () => { if (readers.get(agent) === r) drop(agent); } }), timer: undefined };
    readers.set(agent, r);
    r.conn.catch(() => drop(agent));
  }
  clearTimeout(r.timer);
  r.timer = setTimeout(() => drop(agent), LIST_IDLE_MS);
  r.timer.unref();
  return r.conn;
}

async function listOf(agent) {
  const { conn } = await reader(agent);
  const rows = [];
  let cursor;
  for (let n = 0; n < PAGES; n++) {
    const r = await conn.request("session/list", cursor ? { cursor } : {}, { timeoutMs: 60000 });
    for (const s of Array.isArray(r?.sessions) ? r.sessions : []) if (typeof s?.sessionId === "string" && partsOf(idOf(agent, s.sessionId))) rows.push(sessionRow({ id: idOf(agent, s.sessionId), agent, title: s.title, updatedAt: s.updatedAt, cwd: s.cwd }));
    if (typeof r?.nextCursor !== "string" || !r.nextCursor) break;
    cursor = r.nextCursor;
  }
  return rows;
}

/** `session.list`: the conversations of main and of every agent Alta made, newest first, in one page. */
export async function list(i) {
  if (i?.cursor !== undefined) return fail("cursor: this runtime gives one page", "BadInput");
  try {
    // A program that did not answer is not asked again: the next list starts another one.
    const rows = (await Promise.all(linkedAgents().map(a => listOf(a).catch(e => { drop(a); throw e; })))).flat();
    return { sessions: rows.sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? ""))) };
  } catch (e) { return failed(e); }
}

/** Ends every program: when the server stops. */
export function closeAll() { S.closeAll(); for (const a of [...readers.keys()]) drop(a); }
process.once("exit", closeAll);
