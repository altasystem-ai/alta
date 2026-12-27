// What the engine makes of the facts a runtime tells it (core/runtimes/listen.ts, docs/standards/alta-runtime-0.1.md
// §3.7, RFC 0048):
//
//   toEvent(runtime, e, who)   the event of the machine a fact is (alta-event-0.1 §2), or null when it is not one
//   limitsFor(...)             what the verb `limits.set` gives: the owner's caps, today's count, whose space an agent is in
//
// Pure: no disk, no clock, no network.

import type { RuntimeEvent, RuntimeLimits } from "../runtimes/listen";
import { DEFAULT_SPACE } from "../spaces/spaces";
import { capSettings, dayOf, messagesOn, type ActivityEvent, type CapSettings } from "./activity";

/** Whose a runtime's agent is: its space, its chart and its id there; null for an agent of a space that is gone. */
export type Who = (agent: string) => { space: string; chart: string; agent: string } | null;
export interface SaidEvent { id: string; name: string; at: string; space?: string; data: Record<string, string | number | boolean> }

/** The machine's event of a runtime's fact: its id made of the runtime and the fact's number, so it is said once. */
export function toEvent(runtime: string, e: RuntimeEvent, who: Who): SaidEvent | null {
  const w = e.agent === undefined ? null : who(e.agent);
  if (e.agent !== undefined && !w) return null;
  const by: Record<string, string> = w ? { agent: w.agent, chart: w.chart } : {};
  const say = (name: string, data: Record<string, string | number | boolean>): SaidEvent => ({ id: `${runtime}.${e.seq}`, name, at: e.at, ...(w ? { space: w.space } : {}), data: { ...by, ...data } });
  const ms: Record<string, number> = "ms" in e && e.ms !== undefined ? { ms: e.ms } : {};
  switch (e.name) {
    case "turn.failed": return say("agent.turn.failed", { reason: e.reason, ...ms });
    case "approval.asked": case "approval.closed": return say(e.name, { approval: e.approval });
    case "automation.ended": return e.status === "skipped" ? null : say(`automation.${e.status}`, { automation: e.automation, ...ms });
    case "skill.changed": return null;   // kept in the store first, which says `skill.learned` (server/skills/learned.mjs)
    case "agent.messaged": return say("agent.messaged", { via: "agent", from: e.from });
    case "agent.capped": return say("agent.capped", { via: "agent", from: e.from, over: e.over, cap: e.cap, used: e.used });
  }
}

/** The caps and the day's count, by the runtime's own names of the agents. */
export function limitsFor(events: readonly ActivityEvent[], agents: readonly { name: string; space: string; chart: string; agent: string }[],
  { runtime, now, tz, settings, seq }: { runtime: string; now: string; tz: string; settings?: CapSettings; seq: number }): RuntimeLimits {
  const s = capSettings(settings), day = dayOf(now, tz);
  const out: RuntimeLimits = { day, tz, perAgent: s.perAgent, perSpace: s.perSpace, spaces: {}, rest: DEFAULT_SPACE, used: { agents: {}, spaces: {} }, seq };
  for (const space of new Set([DEFAULT_SPACE, ...agents.map(a => a.space)])) {
    const { perAgent, total } = messagesOn(events, { space, day, tz });
    if (total) out.used.spaces[space] = total;
    // The owner's own agents, which no chart made: the journal names them under the runtime's chart.
    const own = `runtime-${runtime}/`;
    if (space === DEFAULT_SPACE) for (const [k, n] of Object.entries(perAgent)) if (k.startsWith(own)) out.used.agents[k.slice(own.length)] = n;
    for (const a of agents) if (a.space === space) {
      out.spaces[a.name] = space;
      const n = perAgent[`${a.chart}/${a.agent}`];
      if (n) out.used.agents[a.name] = n;
    }
  }
  return out;
}
