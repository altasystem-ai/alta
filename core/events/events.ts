// alta.event/0.1: what happened on a machine, said once, for whoever listens (docs/standards/alta-event-0.1.md).
// An event is a name of a closed catalog and a few plain facts: who, which run, how long. Never the words of a message,
// the content of a file or a secret. The engine emits its own (a run started, an agent answered, a person is asked);
// a program of the owner emits the ones it knows of (a recording came in, it was transcribed) and its own, under
// `custom.`; a chart declares the ones its agents and programs say, under `chart.<chart id>.` (alta-chart-extensions-0.2 §9). A flow may start on an event (`on`, alta-flow-0.1 §3.1). Pure: no disk, no clock, no network.

import { isSpaceId } from "../spaces/space-id";

export const EVENT_SCHEMA = "alta.event/0.1";

export type EventValue = string | number | boolean;
export interface AltaEvent {
  schema: typeof EVENT_SCHEMA;
  /** Unique: the same id is the same event, sent twice at most by mistake (a listener keeps one). */
  id: string;
  name: string;
  /** When it happened, ISO 8601. */
  at: string;
  /** Who says so: `flows`, `missions`, or the short name a program gives itself. */
  source: string;
  /** The space it happened in (RFC 0020 §7), set by the emitter, never a fact of `data`; absent: the machine scope. */
  space?: string;
  data: Record<string, EventValue>;
}

export const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._#@:-]{5,159}$/;
export const EVENT_SOURCE = /^[a-z][a-z0-9-]{1,31}$/;
export const EVENT_KEY = /^[a-z][A-Za-z0-9]{0,31}$/;
/** A name an owner's program gives its own events: `custom.` then one to three words. */
export const CUSTOM_EVENT = /^custom(\.[a-z][a-z0-9-]{0,31}){1,3}$/;
/** The name of an event inside the chart that declares it: one to three words (`order.paid`). */
export const CHART_EVENT_NAME = /^[a-z][a-z0-9-]{0,31}(\.[a-z][a-z0-9-]{0,31}){0,2}$/;
/** The full name of an event a chart declares: `chart.<chart id>.<name>`. */
export const CHART_EVENT = /^chart\.([a-z][a-z0-9-]{1,40})\.([a-z][a-z0-9-]{0,31}(?:\.[a-z][a-z0-9-]{0,31}){0,2})$/;
export const chartEventName = (chart: string, name: string) => `chart.${chart}.${name}`;
/** The most events one chart declares. */
export const MAX_CHART_EVENTS = 32;
export const MAX_EVENT_KEYS = 24;
export const MAX_EVENT_TEXT = 500;
/** How many runs may follow one another, each started by an event of the one before (alta-flow-0.1 §3.1). */
export const MAX_EVENT_DEPTH = 5;
/** Where an event a run says comes from: the facts the engine adds to it, whatever its chart lists (loops end on them). */
export const RUN_FACTS = ["run", "flow", "step", "depth"] as const;

export interface EventKind {
  title: { en: string; fr: string };
  /** The facts every event of this name carries. */
  needs: readonly string[];
  /** The facts it may carry. */
  may: readonly string[];
}

// What an event born in a run says of where it comes from.
const RUN = ["run", "flow"] as const;
const RUN_MAY = ["version", "engine", "depth"] as const;
const STEP = ["run", "flow", "step", "by"] as const;
const STEP_MAY = ["item", "round", "attempt", "agent", "depth"] as const;
// An agent is asked by a step of a flow or by a mission.
const AGENT = ["agent", "via"] as const;
const AGENT_MAY = ["run", "flow", "step", "item", "round", "attempt", "mission", "chart", "depth"] as const;

// An item of the owner's queue of decisions (alta-decisions-0.1 §5): its id and kind, never its words.
const DECISION = ["decision", "kind", "ask"] as const;
const DECISION_MAY = ["chart", "run", "flow", "step", "count"] as const;

/** The catalog (closed): every name the engine or a program may emit, apart from `custom.` names. */
export const EVENTS: Record<string, EventKind> = {
  "flow.run.started": { title: { en: "A run started", fr: "Un run a démarré" }, needs: RUN, may: [...RUN_MAY, "cause"] },
  "flow.run.done": { title: { en: "A run is done", fr: "Un run est terminé" }, needs: RUN, may: [...RUN_MAY, "ms"] },
  "flow.run.failed": { title: { en: "A run failed", fr: "Un run a échoué" }, needs: RUN, may: [...RUN_MAY, "ms", "error"] },
  "flow.run.cancelled": { title: { en: "A run was cancelled", fr: "Un run a été annulé" }, needs: RUN, may: [...RUN_MAY, "ms"] },
  "flow.step.started": { title: { en: "A step started", fr: "Une étape a démarré" }, needs: STEP, may: STEP_MAY },
  "flow.step.done": { title: { en: "A step is done", fr: "Une étape est faite" }, needs: STEP, may: [...STEP_MAY, "ms", "verdict"] },
  "flow.step.failed": { title: { en: "A step failed", fr: "Une étape a échoué" }, needs: STEP, may: [...STEP_MAY, "ms", "error", "again"] },
  "agent.asked": { title: { en: "An agent was given work", fr: "Un agent a reçu un travail" }, needs: AGENT, may: AGENT_MAY },
  "agent.answered": { title: { en: "An agent did its work", fr: "Un agent a fait son travail" }, needs: AGENT, may: [...AGENT_MAY, "ms", "verdict"] },
  "agent.failed": { title: { en: "An agent did not do its work", fr: "Un agent n'a pas fait son travail" }, needs: AGENT, may: [...AGENT_MAY, "ms", "error", "again"] },
  "agent.refused": { title: { en: "An agent refused its work", fr: "Un agent a refusé son travail" }, needs: AGENT, may: [...AGENT_MAY, "ms", "reason"] },
  // The engine held a message back: the agent, or its space, reached its cap of messages for the day (alta-activity-0.1 §3).
  "agent.capped": { title: { en: "A message to an agent was held back by its cap", fr: "Un message à un agent a été retenu par son plafond" }, needs: ["agent", "via", "cap", "over"], may: ["run", "flow", "step", "item", "attempt", "mission", "thread", "chart", "from", "used"] },
  // What the agents' runtime tells of itself (alta-runtime-0.1 §3.7, RFC 0048), said by the listener (source `runtime`).
  "agent.messaged": { title: { en: "An agent gave another agent work", fr: "Un agent a confié un travail à un autre" }, needs: ["agent", "via", "from"], may: ["chart"] },
  "agent.turn.failed": { title: { en: "An agent could not answer", fr: "Un agent n'a pas pu répondre" }, needs: ["agent", "reason"], may: ["chart", "ms"] },
  "approval.asked": { title: { en: "An agent waits for an approval before a command", fr: "Un agent attend une autorisation avant une commande" }, needs: ["agent", "approval"], may: ["chart"] },
  "approval.closed": { title: { en: "An agent no longer waits for an approval", fr: "Un agent n'attend plus d'autorisation" }, needs: ["agent", "approval"], may: ["chart"] },
  "skill.learned": { title: { en: "An agent learned a skill", fr: "Un agent a appris une compétence" }, needs: ["skill", "revision", "agent"], may: ["chart"] },
  "automation.done": { title: { en: "An automation ran", fr: "Une automatisation a tourné" }, needs: ["automation"], may: ["agent", "chart", "ms"] },
  "automation.failed": { title: { en: "An automation failed", fr: "Une automatisation a échoué" }, needs: ["automation"], may: ["agent", "chart", "ms"] },
  "person.asked": { title: { en: "A person is asked", fr: "Une personne est sollicitée" }, needs: ["run", "flow", "step", "ask"], may: ["item", "round", "attempt", "depth"] },
  "person.answered": { title: { en: "A person answered", fr: "Une personne a répondu" }, needs: ["run", "flow", "step", "ask"], may: ["item", "round", "attempt", "ms", "verdict", "depth", "picked"] },
  "decision.opened": { title: { en: "A decision waits for the owner", fr: "Une décision attend le propriétaire" }, needs: DECISION, may: DECISION_MAY },
  "decision.closed": { title: { en: "A decision was made", fr: "Une décision a été prise" }, needs: ["decision", "kind", "outcome", "by"], may: [...DECISION_MAY, "agreement", "picked", "ms"] },
  // A thread between two agents of one space (RFC 0023), said by the relay (source `threads`): facts, never words.
  "thread.opened": { title: { en: "A thread opened between two agents", fr: "Un échange s'est ouvert entre deux agents" }, needs: ["thread", "from", "to", "kind"], may: ["task", "depth", "parent"] },
  "thread.answered": { title: { en: "An agent answered in a thread", fr: "Un agent a répondu dans un échange" }, needs: ["thread", "by", "turn"], may: ["ms", "files"] },
  "thread.closed": { title: { en: "A thread closed", fr: "Un échange s'est clos" }, needs: ["thread", "result", "turns"], may: ["task", "from", "to", "ms", "reason", "document"] },
  "audio.received": { title: { en: "A recording came in", fr: "Un enregistrement est arrivé" }, needs: ["audio"], may: ["from", "file", "seconds", "bytes", "kind"] },
  "audio.transcribed": { title: { en: "A recording was transcribed", fr: "Un enregistrement a été transcrit" }, needs: ["audio"], may: ["from", "file", "seconds", "chars", "lang", "by", "ms"] },
  // The knowledge of a space (alta-knowledge-0.1 §8): said by the engine, facts only, never a text.
  "knowledge.block.proposed": { title: { en: "A block of the profile was proposed", fr: "Un bloc du profil a été proposé" }, needs: ["block", "chart"], may: ["rev", "change"] },
  "knowledge.block.confirmed": { title: { en: "A block of the profile was confirmed", fr: "Un bloc du profil a été confirmé" }, needs: ["block"], may: ["rev", "written"] },
  "knowledge.block.declined": { title: { en: "A proposal of a block was declined", fr: "Une proposition de bloc a été refusée" }, needs: ["block", "chart"], may: ["rev"] },
  "knowledge.block.cleared": { title: { en: "A block of the profile was cleared", fr: "Un bloc du profil a été vidé" }, needs: ["block"], may: ["rev"] },
  "knowledge.document.added": { title: { en: "A document was added", fr: "Un document a été ajouté" }, needs: ["document", "kind", "by"], may: ["about", "disputes", "supersedes", "bytes"] },
  "knowledge.document.confirmed": { title: { en: "A document was confirmed", fr: "Un document a été confirmé" }, needs: ["document", "kind"], may: ["confirmed"] },
};
export const EVENT_NAMES = Object.keys(EVENTS);

export const isCustomEvent = (name: unknown): name is string => typeof name === "string" && name.length <= 80 && CUSTOM_EVENT.test(name);
/** Is this the name of an event a chart declares (`chart.<chart id>.<name>`)? */
export const isChartEvent = (name: unknown): name is string => typeof name === "string" && CHART_EVENT.test(name);
/** The chart that declares an event of this name, or null. */
export const chartOfEvent = (name: unknown): string | null => (typeof name === "string" ? CHART_EVENT.exec(name)?.[1] ?? null : null);
/** Is this a name an event may have: one of the catalog, a `custom.` name, or a chart's (`chart.<chart id>.<name>`)? */
export const isEventName = (name: unknown): name is string => typeof name === "string" && (Object.hasOwn(EVENTS, name) || isCustomEvent(name) || isChartEvent(name));
/** The facts an event of this name may carry, or null for a `custom.` or a chart's name (any key, here). */
/** Can a step of a flow say this event when it ends (`emits`)? A chart's or a `custom.` one: never one of the catalog. */
export const isSayable = (name: unknown): name is string => isChartEvent(name) || isCustomEvent(name);
/** The events the engine computes itself (a run's, an agent's, a person's, the knowledge of a space, a decision's, a thread's, an approval's, an automation's, a learned skill's): never said by a program from outside. */
export const saidByEngine = (name: unknown): boolean => typeof name === "string" && /^(flow|agent|person|knowledge|decision|thread|approval|automation|skill)\./.test(name);
export const eventKeys = (name: string): string[] | null => (Object.hasOwn(EVENTS, name) ? [...EVENTS[name].needs, ...EVENTS[name].may] : null);

/** What a chart says of one event it emits (alta-chart-extensions-0.2 §9, `events`). */
export interface ChartEventDecl { name: string; title: { en: string; fr: string }; needs?: string[]; may?: string[] }
/** The events the charts of a machine declare, by full name: what a `chart.` event is checked against. */
export type DeclaredEvents = Record<string, Pick<EventKind, "needs" | "may"> & { title?: { en: string; fr: string }; chart?: string }>;
/** The events a chart declares, by full name. */
export function declaredBy(chart: { id?: unknown; events?: unknown }): DeclaredEvents {
  const out: DeclaredEvents = {};
  if (typeof chart?.id !== "string" || !Array.isArray(chart.events)) return out;
  for (const e of chart.events as ChartEventDecl[]) {
    if (!e || typeof e.name !== "string" || !CHART_EVENT_NAME.test(e.name)) continue;
    const list = (x: unknown) => (Array.isArray(x) ? x.filter((k): k is string => typeof k === "string") : []);
    out[chartEventName(chart.id, e.name)] = { needs: list(e.needs), may: list(e.may), ...(e.title ? { title: e.title } : {}), chart: chart.id };
  }
  return out;
}

const isValue = (v: unknown): v is EventValue =>
  (typeof v === "string" && v.length <= MAX_EVENT_TEXT && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(v)) || (typeof v === "number" && Number.isFinite(v)) || typeof v === "boolean";

/**
 * Problems of the facts of an event of this name (empty = they can be emitted). `declared`: the events the charts of
 * the machine declare; when given, a `chart.` event must be one of them, with the facts its chart lists.
 */
export function checkEventData(name: unknown, data: unknown, declared?: DeclaredEvents): string[] {
  if (!isEventName(name)) return [`${String(name)}: not an event name (one of the catalog, custom.<name>, or chart.<chart id>.<name>)`];
  if (declared && isChartEvent(name) && !Object.hasOwn(declared, name)) return [`${name}: no chart installed on this machine declares this event (the chart ${chartOfEvent(name)} lists its events in \`events\`)`];
  if (!data || typeof data !== "object" || Array.isArray(data)) return ["data must be an object"];
  const p: string[] = [];
  const keys = Object.keys(data);
  if (Object.hasOwn(data, "space")) p.push("data.space: the space of an event is a field of the envelope (space), never a fact");
  if (keys.length > MAX_EVENT_KEYS) p.push(`data: at most ${MAX_EVENT_KEYS} keys`);
  const kind = Object.hasOwn(EVENTS, name) ? EVENTS[name] : declared && Object.hasOwn(declared, name) ? declared[name] : null;
  const known = kind ? new Set([...kind.needs, ...kind.may, ...(isChartEvent(name) ? RUN_FACTS : [])]) : null;
  for (const k of keys) {
    const v = (data as Record<string, unknown>)[k];
    if (k === "space") continue;
    if (!EVENT_KEY.test(k)) p.push(`data.${k}: a key is a short word (${EVENT_KEY.source})`);
    else if (known && !known.has(k)) p.push(`data.${k}: not a fact of ${name} (${[...known].join(", ")})`);
    else if (!isValue(v)) p.push(`data.${k}: a text of ${MAX_EVENT_TEXT} characters at most, a number, or true or false`);
  }
  for (const k of kind?.needs ?? []) if (!(k in (data as object))) p.push(`data.${k}: ${name} says it`);
  return p;
}

/**
 * What the machine holds of its spaces, for the space of an event: the spaces of the spaces file, and the instances
 * (`<space>/<chart>`). When given, an event of a space no longer there is refused, and a `chart.<chart id>.` event of a
 * space only when that chart has an instance in that space (RFC 0020 §7).
 */
export interface EventScope { spaces?: readonly string[]; instances?: readonly string[] }

/** Problems of an event (empty = valid). `declared`: as `checkEventData`; `scope`: as `EventScope`. */
export function checkEvent(e: unknown, declared?: DeclaredEvents, scope?: EventScope): string[] {
  const ev = e as AltaEvent;
  if (!ev || typeof ev !== "object" || Array.isArray(ev)) return ["the event must be an object"];
  const p: string[] = [];
  if (ev.schema !== EVENT_SCHEMA) p.push(`schema must be ${EVENT_SCHEMA}`);
  for (const k of Object.keys(ev)) if (!["schema", "id", "name", "at", "source", "space", "data"].includes(k)) p.push(`${k}: unknown key`);
  if (ev.space !== undefined) {
    if (!isSpaceId(ev.space)) p.push("space must be a space id (absent for the machine scope)");
    else if (scope?.spaces && !scope.spaces.includes(ev.space)) p.push(`space: ${ev.space} is not a space of this machine`);
    else if (scope?.instances && isChartEvent(ev.name) && !scope.instances.includes(`${ev.space}/${chartOfEvent(ev.name)}`)) p.push(`space: the chart ${chartOfEvent(ev.name)} has no instance in ${ev.space}`);
  }
  if (typeof ev.id !== "string" || !EVENT_ID.test(ev.id)) p.push(`id must match ${EVENT_ID.source}`);
  if (typeof ev.at !== "string" || Number.isNaN(Date.parse(ev.at))) p.push("at must be a date (ISO 8601)");
  if (typeof ev.source !== "string" || !EVENT_SOURCE.test(ev.source)) p.push(`source must match ${EVENT_SOURCE.source}`);
  return [...p, ...checkEventData(ev.name, ev.data, declared)];
}

/** Does an event hold these facts (a flow's `on.when`: every key equal)? */
export function eventMatches(data: Record<string, unknown>, when: Record<string, EventValue> | undefined): boolean {
  return Object.entries(when ?? {}).every(([k, v]) => data?.[k] === v);
}
