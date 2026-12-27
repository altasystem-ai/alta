// The cap of messages between agents (alta-activity-0.1 §3), as the plugin holds it inside OpenClaw. The owner's caps
// and what the engine already counted today come in limits.json (alta.limits/0.1, written by the adapter's verb
// `limits.set`); the plugin adds the messages it saw since. Pure: no disk, no clock.
//
//   Limits { schema, day, tz, perAgent, perSpace, spaces: { <agent>: <space> }, rest,
//            used: { agents, spaces }, seq }
//     rest   the space of an agent `spaces` does not name
//     used   the messages of `day`, up to the plugin's event `seq` included
//   seen     [{ seq, at, agent }]: the messages the plugin wrote down

export const LIMITS = "alta.limits/0.1";

/** The day (YYYY-MM-DD) of a time in a time zone. */
export function dayOf(ms, tz) {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms); }
  catch { return new Date(ms).toISOString().slice(0, 10); }
}

/** Why one more message to `agent` is held back now: { over, cap, used }, or null when it may go. */
export function heldBack(limits, seen, agent, now) {
  if (limits?.schema !== LIMITS) return null;   // nothing said by Alta yet: nothing is held
  const today = dayOf(now, limits.tz), counted = limits.day === today;
  const spaceOf = a => limits.spaces?.[a] ?? limits.rest;
  const mine = seen.filter(m => dayOf(m.at, limits.tz) === today && !(counted && m.seq <= limits.seq));
  const used = ((counted && limits.used?.agents?.[agent]) || 0) + mine.filter(m => m.agent === agent).length;
  if (used >= limits.perAgent) return { over: "agent", cap: limits.perAgent, used };
  const space = spaceOf(agent);
  const inSpace = ((counted && limits.used?.spaces?.[space]) || 0) + mine.filter(m => spaceOf(m.agent) === space).length;
  return inSpace >= limits.perSpace ? { over: "space", cap: limits.perSpace, used: inSpace } : null;
}

/** The agent of a session key of OpenClaw (`agent:<id>:…`), or null. */
export const agentOfKey = key => /^agent:([a-z0-9][a-z0-9_-]{0,63}):/i.exec(String(key ?? ""))?.[1]?.toLowerCase() ?? null;

/** OpenClaw's tools by which an agent gives another one (or a copy of itself) work. */
export const MESSAGE_TOOLS = ["sessions_send", "sessions_spawn", "sessions_create"];

/** Who a call of one of these tools gives work to: the agent it names, else the caller itself. */
export function recipient(params, caller) {
  const named = typeof params?.agentId === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(params.agentId) ? params.agentId.toLowerCase() : null;
  return agentOfKey(params?.sessionKey) ?? named ?? caller;
}
