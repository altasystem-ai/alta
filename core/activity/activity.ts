// The activity of a space, alta.activity/0.1 (docs/standards/alta-activity-0.1.md, RFC 0034): what each agent of the
// space did on one day of the owner, and how many messages the engine gave it against a cap the engine holds. Built
// from the machine's events (alta-event-0.1), the one journal every engine writes: the work flows and missions gave an
// agent, its threads with other agents, the runs and decisions of each chart, every event of the space. A page and the
// command line show it; they never count events themselves.
// Pure: the events, the day, the time zone, the settings and the team are parameters. No disk, no clock, no network.

import { localTime } from "../decisions/notify";
import { isSpaceId } from "../spaces/space-id";

export const ACTIVITY_SCHEMA = "alta.activity/0.1";

// ---------------------------------------------------------------- the cap

/** `[activity]` of `~/.config/alta/system.toml`, each key optional: messages a day, per agent and per space. */
export interface CapSettings { perAgent?: number; perSpace?: number }
/** What applies when `[activity]` says nothing. */
export const CAP_DEFAULTS: Required<CapSettings> = { perAgent: 200, perSpace: 1000 };
/** The highest cap the owner may write. */
export const MAX_CAP = 10000;
/** The events kept in `recent`, newest first. */
export const MAX_RECENT = 50;
/** How a message reached an agent (closed): a step of a flow, a mission, a turn of a thread, another agent. */
export const MESSAGE_VIAS = ["flow", "mission", "thread", "agent"] as const;
export type MessageVia = (typeof MESSAGE_VIAS)[number];
/** Which cap a message met (closed). */
export const CAP_KINDS = ["agent", "space"] as const;
export type CapKind = (typeof CAP_KINDS)[number];

/** Why these settings cannot be written (empty: they can). */
export function capProblems(s: unknown): string[] {
  if (!s || typeof s !== "object" || Array.isArray(s)) return ["activity: an object { perAgent?, perSpace? }"];
  const p: string[] = [];
  const o = s as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!["perAgent", "perSpace"].includes(k)) p.push(`${k}: unknown key`);
  for (const k of ["perAgent", "perSpace"]) {
    const v = o[k];
    if (v !== undefined && (!Number.isInteger(v) || (v as number) < 0 || (v as number) > MAX_CAP)) p.push(`${k}: a whole number, 0 to ${MAX_CAP}`);
  }
  return p;
}

/** The settings with their defaults. */
export const capSettings = (s: CapSettings = {}): Required<CapSettings> => ({ ...CAP_DEFAULTS, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) });

// ---------------------------------------------------------------- what counts as a message

/** The part of an event the activity reads. */
export interface ActivityEvent { name: string; at: string; space?: string; data: Record<string, string | number | boolean> }

const str = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

/**
 * The agent a message went to, as `<chart>/<agent>` (or the agent alone when no chart is said: a mission), and how; null
 * when the event is not a message to an agent. A message is work the engine gives an agent: `agent.asked` (a step of a
 * flow, a mission), and each turn of a thread after the first, which answers what the other side sent (`thread.answered`
 * with `turn` 2 or more), and what an agent gives another through the runtime's own tools (`agent.messaged`). The first turn of a thread is written by its opener in its own work: not a message to it.
 */
export function messageTo(e: ActivityEvent): { agent: string; via: MessageVia } | null {
  if (e.name === "agent.asked" || e.name === "agent.messaged") {
    const agent = str(e.data.agent);
    if (!agent) return null;
    const chart = str(e.data.chart);
    return { agent: chart ? `${chart}/${agent}` : agent, via: e.name === "agent.messaged" ? "agent" : e.data.via === "mission" ? "mission" : "flow" };
  }
  if (e.name === "thread.answered" && typeof e.data.turn === "number" && e.data.turn >= 2) {
    const by = str(e.data.by);
    return by ? { agent: by, via: "thread" } : null;
  }
  return null;
}

/** The owner's day (YYYY-MM-DD) of a time, in a time zone. */
export const dayOf = (iso: string, tz?: string): string => localTime(iso, tz).day;

/** When the owner's next day begins (ISO, to the second): the messages held back by the day's cap may go then. */
export function nextDay(iso: string, tz?: string): string {
  const day = dayOf(iso, tz);
  // Searched, not computed: a day has 23 or 25 hours when the clocks change.
  let before = Math.floor(Date.parse(iso) / 1000), after = before + 26 * 3600;
  while (after - before > 1) {
    const mid = Math.floor((before + after) / 2);
    if (dayOf(new Date(mid * 1000).toISOString(), tz) === day) before = mid; else after = mid;
  }
  return new Date(after * 1000).toISOString();
}

/** Is this event of this scope (a space id, or undefined: the machine scope) and of this day of the owner? */
const inScope = (e: ActivityEvent, space: string | undefined) => (space === undefined ? e.space === undefined : e.space === space);
const onDay = (e: ActivityEvent, day: string, tz?: string) => typeof e.at === "string" && Number.isFinite(Date.parse(e.at)) && localTime(e.at, tz).day === day;

/** The step of a run a flow's event is about, one try of it: what `agent.asked` and the `agent.capped` that held it share. */
const tryOf = (e: ActivityEvent) => (str(e.data.run) ? JSON.stringify([e.data.run, e.data.step, e.data.item, e.data.attempt]) : undefined);
/** The events without the `agent.asked` of a step whose message was held back: it is said when the step begins, and no agent got it. */
function given(events: readonly ActivityEvent[]): readonly ActivityEvent[] {
  const held = new Set(events.filter(e => e.name === "agent.capped").map(tryOf).filter((k): k is string => k !== undefined));
  return held.size ? events.filter(e => { const t = tryOf(e); return e.name !== "agent.asked" || t === undefined || !held.has(t); }) : events;
}

/** The messages of a scope on a day: per agent, and the whole scope. */
export function messagesOn(events: readonly ActivityEvent[], { space, day, tz }: { space?: string; day: string; tz?: string }): { perAgent: Record<string, number>; total: number } {
  const perAgent: Record<string, number> = {};
  let total = 0;
  for (const e of given(events)) {
    if (!inScope(e, space) || !onDay(e, day, tz)) continue;
    const m = messageTo(e);
    if (!m) continue;
    perAgent[m.agent] = (perAgent[m.agent] ?? 0) + 1;
    total++;
  }
  return { perAgent, total };
}

export type CapCheck = { ok: true; used: number } | { ok: false; over: CapKind; cap: number; used: number };

/**
 * May the engine give `agent` one more message now? `counted`: is the message being checked already in `events` (a
 * step's `agent.asked` is journaled when the step begins, before the agent is reached), so it is left out of the count.
 * Refused when the messages of the owner's day, this one left out, have reached the agent's cap or the space's.
 */
export function capCheck(events: readonly ActivityEvent[], { space, agent, now, tz, settings, counted = false }:
  { space?: string; agent: string; now: string; tz?: string; settings?: CapSettings; counted?: boolean }): CapCheck {
  const s = capSettings(settings);
  const { perAgent, total } = messagesOn(events, { space, day: localTime(now, tz).day, tz });
  const used = Math.max(0, (perAgent[agent] ?? 0) - (counted ? 1 : 0));
  const spaceUsed = Math.max(0, total - (counted ? 1 : 0));
  if (used >= s.perAgent) return { ok: false, over: "agent", cap: s.perAgent, used };
  if (spaceUsed >= s.perSpace) return { ok: false, over: "space", cap: s.perSpace, used: spaceUsed };
  return { ok: true, used };
}

/** What the engine says when it holds a message back (the error of a step, the reason a thread stopped). */
export function cappedText(agent: string, c: Extract<CapCheck, { ok: false }>, space?: string): { en: string; fr: string } {
  const where = space ? { en: `the space ${space}`, fr: `l'espace de travail ${space}` } : { en: "the machine", fr: "la machine" };
  return c.over === "agent"
    ? { en: `${agent} reached its cap of ${c.cap} messages today in ${where.en}; the cap is [activity] per_agent of system.toml`,
        fr: `${agent} a atteint son plafond de ${c.cap} messages aujourd'hui dans ${where.fr} ; le plafond est [activity] per_agent de system.toml` }
    : { en: `${where.en} reached its cap of ${c.cap} messages today; the cap is [activity] per_space of system.toml`,
        fr: `${where.fr} a atteint son plafond de ${c.cap} messages aujourd'hui ; le plafond est [activity] per_space de system.toml` };
}

// ---------------------------------------------------------------- the document

export interface AgentActivity {
  agent: string;
  chart?: string;
  messages: number;
  capped: boolean;
  asked: number; answered: number; failed: number; refused: number;
  threads: { opened: number; turns: number };
  last?: string;
}
export interface ChartActivity {
  chart: string;
  runs: { started: number; done: number; failed: number; cancelled: number };
  decisions: { opened: number; closed: number };
}
export interface RecentEvent { at: string; name: string; agent?: string; chart?: string; run?: string; flow?: string; thread?: string; decision?: string; outcome?: string; by?: string }
export interface Activity {
  schema: typeof ACTIVITY_SCHEMA;
  space?: string;
  day: string;
  tz: string;
  at: string;
  cap: { perAgent: number; perSpace: number; used: number; reached: boolean };
  agents: AgentActivity[];
  charts: ChartActivity[];
  events: number;
  recent: RecentEvent[];
  words: { en: string; fr: string };
}

const chartOf = (agent: string) => (agent.includes("/") ? agent.slice(0, agent.indexOf("/")) : undefined);

/** The agent an event is about, other than a message to it (an answer, a failure, a refusal, a thread it opened). */
function agentOf(e: ActivityEvent): string | undefined {
  if (/^agent\./.test(e.name)) return messageTo({ ...e, name: "agent.asked" })?.agent;
  if (e.name === "thread.opened") return str(e.data.from);
  if (e.name === "thread.answered") return str(e.data.by);
  return undefined;
}

/**
 * The activity of a scope (a space id, or undefined: the machine scope) on the owner's `day` in `tz`. `team`: the
 * agents of the space now (`<chart>/<agent>`), shown with nothing done; an agent that did something and has left the
 * space is shown too. `flowCharts`: the chart of each flow id, for the runs (a run's events name its flow only).
 */
export function buildActivity(events: readonly ActivityEvent[], { space, day, tz = "UTC", at, settings, team = [], flowCharts = {} }:
  { space?: string; day: string; tz?: string; at: string; settings?: CapSettings; team?: readonly string[]; flowCharts?: Record<string, string> }): Activity {
  const s = capSettings(settings);
  const mine = given(events).filter(e => inScope(e, space) && onDay(e, day, tz));
  // A run's events name its flow only: its chart is the one the agents' and decisions' events of that flow name.
  const charted: Record<string, string> = { ...flowCharts };
  for (const e of mine) { const f = str(e.data.flow), c = str(e.data.chart); if (f && c && !charted[f]) charted[f] = c; }
  flowCharts = charted;
  const agents = new Map<string, AgentActivity>();
  const agentRow = (agent: string) => {
    let a = agents.get(agent);
    if (!a) {
      const chart = chartOf(agent);
      a = { agent, ...(chart ? { chart } : {}), messages: 0, capped: false, asked: 0, answered: 0, failed: 0, refused: 0, threads: { opened: 0, turns: 0 } };
      agents.set(agent, a);
    }
    return a;
  };
  for (const t of team) agentRow(t);
  const charts = new Map<string, ChartActivity>();
  const chartRow = (chart: string) => {
    let c = charts.get(chart);
    if (!c) { c = { chart, runs: { started: 0, done: 0, failed: 0, cancelled: 0 }, decisions: { opened: 0, closed: 0 } }; charts.set(chart, c); }
    return c;
  };
  let used = 0;
  for (const e of mine) {
    const m = messageTo(e);
    if (m) { agentRow(m.agent).messages++; used++; }
    const who = agentOf(e);
    if (who) {
      const a = agentRow(who);
      if (e.name === "agent.asked") a.asked++;
      else if (e.name === "agent.answered") a.answered++;
      else if (e.name === "agent.failed") a.failed++;
      else if (e.name === "agent.refused") a.refused++;
      else if (e.name === "thread.opened") a.threads.opened++;
      else if (e.name === "thread.answered") a.threads.turns++;
      if (!a.last || e.at > a.last) a.last = e.at;
    }
    const flowChart = flowCharts[String(e.data.flow ?? "")];
    if (e.name.startsWith("flow.run.") && flowChart) {
      const r = chartRow(flowChart).runs;
      const k = e.name.slice("flow.run.".length) as keyof ChartActivity["runs"];
      if (k in r) r[k]++;
    }
    const dChart = str(e.data.chart);
    if (e.name === "decision.opened" && dChart) chartRow(dChart).decisions.opened++;
    if (e.name === "decision.closed" && dChart) chartRow(dChart).decisions.closed++;
  }
  for (const a of agents.values()) a.capped = a.messages >= s.perAgent;
  // Newest first; events of the same time in the reverse of the journal's order.
  const recent = mine.slice().reverse().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, MAX_RECENT).map(e => {
    const r: RecentEvent = { at: e.at, name: e.name };
    const who = messageTo(e)?.agent ?? agentOf(e);
    if (who) r.agent = who;
    const chart = str(e.data.chart) ?? (who ? chartOf(who) : undefined) ?? flowCharts[String(e.data.flow ?? "")];
    if (chart) r.chart = chart;
    for (const k of ["run", "flow", "thread", "decision"] as const) { const v = str(e.data[k]); if (v) r[k] = v; }
    // A decision closed: how and by whom (facts of the queue, never words), so that a page says what was decided.
    if (e.name === "decision.closed") for (const k of ["outcome", "by"] as const) { const v = str(e.data[k]); if (v) r[k] = v; }
    return r;
  });
  const list = [...agents.values()].sort((a, b) => b.messages - a.messages || a.agent.localeCompare(b.agent));
  const doc: Activity = {
    schema: ACTIVITY_SCHEMA, ...(space !== undefined ? { space } : {}), day, tz, at,
    cap: { perAgent: s.perAgent, perSpace: s.perSpace, used, reached: used >= s.perSpace },
    agents: list, charts: [...charts.values()].sort((a, b) => a.chart.localeCompare(b.chart)),
    events: mine.length, recent, words: { en: "", fr: "" },
  };
  doc.words = activityWords(doc);
  return doc;
}

/** One line that says the day, addressing nobody (the day itself is the page's to show). */
export function activityWords(a: Pick<Activity, "agents" | "cap">): { en: string; fr: string } {
  const busy = a.agents.filter(x => x.messages > 0).length;
  const capped = a.agents.filter(x => x.capped).length;
  const n = a.cap.used;
  const en = [
    n === 0 ? "No message to an agent." : `${n} ${n === 1 ? "message" : "messages"} to ${busy} ${busy === 1 ? "agent" : "agents"}.`,
    a.cap.reached ? "The space reached its cap." : capped ? `${capped} ${capped === 1 ? "agent reached its" : "agents reached their"} cap.` : "",
  ].filter(Boolean).join(" ");
  const fr = [
    n === 0 ? "Aucun message à un agent." : `${n} ${n === 1 ? "message" : "messages"} à ${busy} ${busy === 1 ? "agent" : "agents"}.`,
    a.cap.reached ? "L'espace a atteint son plafond." : capped ? `${capped} ${capped === 1 ? "agent a atteint son" : "agents ont atteint leur"} plafond.` : "",
  ].filter(Boolean).join(" ");
  return { en, fr };
}

// ---------------------------------------------------------------- the check

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T/;
const AGENT_KEY = /^([a-z][a-z0-9-]{1,40}\/)?[a-z][a-z0-9-]{0,63}$/;
const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

/** Problems of an activity document (empty: it is one). The reference of the format. */
export function checkActivity(doc: unknown): string[] {
  const p: string[] = [];
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return ["an object"];
  const d = doc as Record<string, unknown>;
  const known = ["schema", "space", "day", "tz", "at", "cap", "agents", "charts", "events", "recent", "words"];
  for (const k of Object.keys(d)) if (!known.includes(k)) p.push(`${k}: unknown key`);
  if (d.schema !== ACTIVITY_SCHEMA) p.push(`schema: ${ACTIVITY_SCHEMA}`);
  if (d.space !== undefined && !isSpaceId(d.space)) p.push("space: a space id");
  if (typeof d.day !== "string" || !DAY.test(d.day)) p.push("day: YYYY-MM-DD");
  if (typeof d.tz !== "string" || !d.tz) p.push("tz: a time zone");
  if (typeof d.at !== "string" || !ISO.test(d.at)) p.push("at: an ISO date and time");
  const cap = d.cap as Record<string, unknown> | undefined;
  if (!cap || typeof cap !== "object" || !count(cap.perAgent) || !count(cap.perSpace) || !count(cap.used) || typeof cap.reached !== "boolean") p.push("cap: { perAgent, perSpace, used, reached }");
  if (!Array.isArray(d.agents)) p.push("agents: a list");
  else for (const [i, a] of (d.agents as Record<string, unknown>[]).entries()) {
    if (!a || typeof a.agent !== "string" || !AGENT_KEY.test(a.agent)) p.push(`agents[${i}].agent: <chart>/<agent> or an agent id`);
    for (const k of ["messages", "asked", "answered", "failed", "refused"]) if (!count(a?.[k])) p.push(`agents[${i}].${k}: a count`);
    if (typeof a?.capped !== "boolean") p.push(`agents[${i}].capped: true or false`);
  }
  if (!Array.isArray(d.charts)) p.push("charts: a list");
  if (!count(d.events)) p.push("events: a count");
  if (!Array.isArray(d.recent) || d.recent.length > MAX_RECENT) p.push(`recent: a list of ${MAX_RECENT} at most`);
  const w = d.words as Record<string, unknown> | undefined;
  if (!w || typeof w.en !== "string" || !w.en || typeof w.fr !== "string" || !w.fr) p.push("words: { en, fr }");
  return p;
}
