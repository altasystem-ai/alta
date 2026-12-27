// `todo` of the state document alta.system/1 (RFC 0004 §6, docs/standards/alta-system-1.md §6): what is left to do,
// as steps of the chart's install plan (`installPlan`, core/charts/plan.ts), so doing a todo is doing that
// step again: the same plan card, the same inputs, the same proof. Nothing new can be run through a todo.
// Pure: from one release's chart, record, objects (as the document has them) and the guard's open incidents. No disk,
// no clock. The server calls it (server/system/document.mjs) each time it builds the document; a todo closes by itself
// when its cause is gone at the next build.
//
// Where a todo comes from, in this order (the first cause of a step gives its `why` and `needs`):
//   1. the guard stopped or asks (RFC 0004 §5e): a failing alive proof, degraded, whose incident has a stop
//      (`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`) or a repair the guard asks for (under `auto` one that is not
//      `safe`, under `ask` one not granted, the machine switch off, the daily cap, no repair declared). The step is the
//      proof's `part`; for a need's provider proof (`need-<provider>`), the provider's first sign-in step, or the step
//      of the need bound to a provider with no sign-in. A proof with neither has no step: no todo (rule
//      `chart.alive-part`). While the guard runs or waits for a repair, there is no todo.
//   2. a difference (sync): an object `out-of-sync` with `ObjectModified`, `PartDrift` or `ObjectMissing` gives the step
//      of the part that creates it; a connection with no provider gives its need step (`NeedUnmet`). A missing object
//      the guard puts back by itself (`decideReapply`, RFC 0004 lot 4e: class `safe`, policy `auto`, not tried yet) has
//      no todo: it becomes one only when the guard asks (it already tried once, the switch is off, the owner paused).
//   3. the install is not finished: a part whose condition in the release record (alta-chart §14, `part-<id>`, written
//      by the run engine) waits for the owner (`NeedsInput`, `Blocked` but not `Busy`, `Planned`) or failed (`Failed`,
//      `Drifted`), and a required value with no answer (`value-<id>`, `ValueMissing`). A need, a value or a sign-in
//      step has no stored condition: what it waits for is read from the release and the objects.
// A step the chart's install plan does not have is never a todo.

import { partOrder, type Chart, type ChartPart } from "../charts/chart";
import { CONDITION_REASONS, CONDITION_STATES, PART_CONDITION_KEY, type ConditionState } from "../charts/conditions";
import { needsOf, provider, PROVIDERS } from "../charts/needs";
import { needTitle, partTitle, readyTitle } from "../charts/plan";
import { decideReapply, reapplyClass, repairClass, type ReapplyState, type StopReason } from "../charts/repairs";
import { EXECUTORS } from "../runs/executors";
import { withMainPart } from "../charts/bindings";
import { resolveRefs, withDefaults, type Value } from "../charts/values";
import { isTodoStep, parseObjectId, releaseScope, SYSTEM_REASONS, TODO_OBJECTS_MAX, type Reason, type SystemObject, type Text, type Todo, type TodoNeed } from "./document";

/** The guard's open incident of one alive proof, as its state keeps it (server/charts/guard.mjs): only what a todo reads. */
export interface TodoIncident {
  /** Why automatic repair stopped for it (RFC 0004 §5e). */
  stop?: StopReason;
  /** The reason of the guard's last request (`decideRepair`'s `ask`); cleared when a repair runs. */
  asked?: string;
}

/** One installed release, as the document is built from it. */
export interface TodoRelease {
  /** The chart with its needs bound (`expandChart`): its parts, sign-ins, alive proofs and repairs. */
  chart: Chart;
  /** The chart file (its needs as written); the chart when absent. */
  raw?: { needs?: unknown } | null;
  /** The release record: what it was installed with, and its conditions per step of the install plan. */
  record: { values?: Record<string, unknown>; bindings?: Record<string, unknown>; conditions?: unknown; space?: unknown };
  /** The space of the instance, or `machine` (RFC 0020): `releaseScope` of the chart and record when absent. */
  space?: string;
  /** The project of a project instance (RFC 0029 §8), in its space. */
  project?: string;
  /** The chosen values with the bindings (what a reference `$<id>` reads); the record's values when absent. */
  chosen?: Record<string, unknown>;
  /** The names for people of the machine's agents, by their name in the runtime: a plugin installed alone goes to one of them. */
  agentNames?: Readonly<Record<string, { en: string; fr: string }>>;
  /** The release's objects in the document. */
  objects: readonly Pick<SystemObject, "kind" | "id" | "sync" | "health" | "reason">[];
  /** The guard's open incidents, per alive proof id. */
  incidents?: Readonly<Record<string, TodoIncident | null | undefined>>;
  /**
   * What the guard's sync repair goes by (RFC 0004 lot 4e): the machine's state and the object ids it already put back
   * once in the last 24 h. Absent: the guard puts nothing back by itself, every difference is a todo.
   */
  reapply?: { state: ReapplyState; tried: readonly string[] };
}

const STOPS: readonly string[] = ["RepairGaveUp", "RepairFlapping", "RepairsPaused"] satisfies StopReason[];
const SYNC_TODO: readonly string[] = ["ObjectModified", "PartDrift", "ObjectMissing"];
/** The conditions of a step that wait for the owner or failed: what is left to do. */
const OPEN_STATES: readonly ConditionState[] = ["NeedsInput", "Blocked", "Planned", "Failed", "Drifted"];

const t = (en: string, fr: string): Text => ({ en, fr });
const isText = (x: unknown): x is Text => !!x && typeof x === "object" && typeof (x as Text).en === "string" && typeof (x as Text).fr === "string";
const plain = (v: unknown): v is string => typeof v === "string" && !v.startsWith("$") && !v.startsWith("need:");

/**
 * What a part creates, as `<kind>/<local id>` of the document's objects. `chart`: the skills it gives, for a part
 * `agent.create` (the chart's own skills its agent's entry lists, RFC 0027) and for a part `workflow.install` (the
 * chart's own skills no agent lists: the engine's modules part installs them).
 */
export function createdBy(p: Pick<ChartPart, "id" | "do" | "args">, chart: Pick<Chart, "agents" | "skills"> = {}): string[] {
  const a = p.args ?? {};
  const own = (chart.skills ?? []).flatMap(s => (typeof (s as { slug?: unknown }).slug === "string" ? [(s as { slug: string }).slug] : []));
  if (p.do === "agent.create" && plain(a.agent)) {
    const listed = (chart.agents ?? []).find(x => x.id === a.agent)?.skills ?? [];
    return [`agent/${a.agent}`, ...listed.filter(k => own.includes(k)).map(k => `skill/${k}`)];
  }
  if (p.do === "workflow.install") {
    const listed = new Set((chart.agents ?? []).flatMap(x => x.skills ?? []));
    return own.filter(k => !listed.has(k)).map(k => `skill/${k}`);
  }
  if (p.do === "agent.render-main") return ["agent/main"];
  if (p.do === "automation.enable" && plain(a.key)) return [`automation/${a.key}`];
  if (p.do === "skill.install" && plain(a.ref)) return [`skill/${a.ref.split("/").pop()}`];
  if (p.do === "runtime.bind" && String(p.id).startsWith("bind-need-")) return [`connection/${String(p.id).slice("bind-need-".length)}`];
  return [];
}

/** The step of the install plan that a failing alive proof offers, or undefined (RFC 0004 §6). */
export function proofStep(r: Pick<TodoRelease, "chart" | "record">, proofId: string): string | undefined {
  const proof = (r.chart.proofs?.alive ?? []).find(p => p.id === proofId);
  if (!proof) return undefined;
  if (typeof proof.part === "string") return `part-${proof.part}`;
  if (!proofId.startsWith("need-")) return undefined;
  const p = provider(proofId.slice("need-".length));
  if (!p) return undefined;
  if (p.signins.length) return `signin-${p.signins[0].id}`;
  const need = Object.entries(r.record.bindings ?? {}).find(([, v]) => v === p.id)?.[0];
  return need === undefined ? undefined : `need-${need}`;
}

/** What a part's step needs when done again: `money` when it turns on an automation that spends model calls. */
function partNeeds(chart: Chart, p: ChartPart | undefined): TodoNeed {
  const key = p?.do === "automation.enable" ? p.args?.key : undefined;
  return (chart.automations ?? []).some(a => a.key === key && a.spends === "model") ? "money" : "person";
}

/** Does the guard put this missing object back by itself (`decideReapply` runs or waits)? Then it is no todo. */
function guardPutsBack(r: TodoRelease, p: ChartPart, objectId: string): boolean {
  if (!r.reapply) return false;
  const cls = reapplyClass("ObjectMissing", EXECUTORS.find(e => e.id === p.do), partNeeds(r.chart, p) === "money");
  return decideReapply({ reason: "ObjectMissing", class: cls, partAsks: p.repair === "ask", tried: r.reapply.tried.includes(objectId) }, r.reapply.state).do !== "ask";
}

/**
 * What a repair the guard asks for needs (`decideRepair`'s `needs`): the class of the first repair of the proof's list
 * that is not `safe`; `person` when all are (a person says yes) or there is none.
 */
function askedNeeds(chart: Chart, proofId: string): TodoNeed {
  const proof = (chart.proofs?.alive ?? []).find(p => p.id === proofId);
  for (const id of proof?.repair ?? []) {
    const c = repairClass((chart.repairs ?? []).find(r => r.id === id)?.kind);
    if (c && c !== "safe") return c;
  }
  return "person";
}

/** The words of a step, as the install plan titles it (core/charts/plan.ts). */
export function stepTitle(r: Pick<TodoRelease, "chart" | "raw" | "record" | "chosen" | "agentNames">, step: string): Text {
  const { chart } = r;
  const chosen = r.chosen ?? r.record.values ?? {};
  const [, kind, id] = /^([a-z]+)-(.*)$/.exec(step) ?? [];
  if (step === "project") return t("The project's folder", "Le dossier du projet");
  if (kind === "part") {
    const p = withMainPart(chart).find(x => x.id === id);
    if (p) return partTitle(p, resolveRefs(p.args as Record<string, unknown>, chosen), false, chart, r.agentNames);
  }
  if (kind === "need") {
    const n = needsOf(r.raw ?? chart)[id];
    if (n) return needTitle(needsOf(r.raw ?? chart), id);
  }
  if (kind === "value") {
    const v = (chart.values ?? {})[id];
    if (isText(v?.label)) return v.label;
  }
  if (kind === "signin") {
    const why = chart.signins?.[id]?.why ?? providerSignin(id)?.why;
    if (isText(why)) return why;
  }
  if (kind === "ready" && isText(chart.title)) return readyTitle(chart.title, Number(id) || 1, Math.max(1, (chart.proofs?.ready ?? []).length));
  return t(step, step);
}

/** A sign-in of the provider table (`signin-need-telegram`): a step of every chart bound to that provider. */
const providerSignin = (id: string) => PROVIDERS.flatMap(p => p.signins).find(s => s.id === id);

/** Can this step be a todo of the release (a step id its install plan generates for it)? */
export function hasStep(r: Pick<TodoRelease, "chart" | "raw" | "project"> & Partial<Pick<TodoRelease, "record" | "chosen">>, step: string): boolean {
  if (!isTodoStep(step)) return false;
  if (step === "project") return typeof r.project === "string";
  const [, kind, id] = /^([a-z]+)-(.*)$/.exec(step) ?? [];
  const { chart } = r;
  // A part whose `when` does not hold with the chosen values is not placed by the plan (partOrder): no step to do again.
  if (kind === "part") {
    const chosen = withDefaults(chart.values as Record<string, Value> | undefined, r.chosen ?? r.record?.values ?? {});
    return partOrder({ ...chart, parts: withMainPart(chart) }, chosen).some(p => p.id === id);
  }
  if (kind === "need") return Object.hasOwn(needsOf(r.raw ?? chart), id);
  if (kind === "value") return Object.hasOwn(chart.values ?? {}, id);
  if (kind === "signin") return Object.hasOwn(chart.signins ?? {}, id) || !!providerSignin(id);
  if (kind === "ready") return Number(id) <= Math.max(1, (chart.proofs?.ready ?? []).length);
  return false;
}

/** The todos of one release, one per step, in the order of the causes above. */
export function releaseTodos(r: TodoRelease): Todo[] {
  const { chart } = r;
  const space = r.space ?? releaseScope(r.raw as { kind?: unknown } | null ?? chart, r.record);
  const out = new Map<string, Todo>();
  // `object`: the id of the object that makes it a todo; a later cause of the same step adds its object to the list.
  const add = (step: string | undefined, why: unknown, needs: TodoNeed, object?: string, message?: string) => {
    if (step === undefined || !hasStep(r, step)) return;
    const had = out.get(step);
    if (had && message && !had.message) had.message = message;
    if (had) { if (object && !had.objects?.includes(object) && (had.objects?.length ?? 0) < TODO_OBJECTS_MAX) had.objects = [...(had.objects ?? []), object]; return; }
    const reason = (SYSTEM_REASONS as readonly unknown[]).includes(why) ? (why as Reason) : "ProofFails";
    out.set(step, { chart: chart.id, space, ...(r.project ? { project: r.project } : {}), step, title: stepTitle(r, step), why: reason, ...(message ? { message } : {}), needs, ...(object ? { objects: [object] } : {}) });
  };
  const parts = withMainPart(chart);
  const partOf = new Map<string, ChartPart>();
  for (const p of parts) { for (const k of createdBy(p, chart)) if (!partOf.has(k)) partOf.set(k, p); partOf.set(`proof/part/${p.id}`, p); }
  const objects = r.objects.map(o => ({ o, at: parseObjectId(o.id) })).filter(x => x.at && x.at.chart === chart.id && x.at.scope === space && x.at.project === r.project);

  // 1. What the guard stopped on or asks for.
  for (const { o, at } of objects) {
    if (at!.role !== "alive" || o.health !== "degraded") continue;
    const proofId = at!.local.slice("alive/".length);
    const inc = r.incidents?.[proofId];
    const stop = STOPS.includes(String(o.reason)) ? String(o.reason) : inc?.stop;
    if (!stop && !inc?.asked) continue;
    const step = proofStep(r, proofId);
    add(step, stop ?? (step?.startsWith("signin-") ? "SigninMissing" : o.reason), stop ? "person" : askedNeeds(chart, proofId), o.id);
  }

  // A sign-in of the chart's own that is not done (RFC 0070).
  for (const { o, at } of objects)
    if (at!.kind === "connection" && o.reason === "SigninMissing") add(at!.local, "SigninMissing", "person", o.id);

  // 2. A difference: the part that creates the object, or the need of a connection with no provider.
  for (const { o, at } of objects) {
    if (o.sync !== "out-of-sync" || !SYNC_TODO.includes(String(o.reason))) continue;
    if (at!.kind === "connection" && o.reason === "ObjectMissing" && r.record.bindings?.[at!.local] === undefined) { add(`need-${at!.local}`, "NeedUnmet", "person", o.id); continue; }
    const p = partOf.get(`${at!.kind}/${at!.local}`);
    if (p && o.reason === "ObjectMissing" && guardPutsBack(r, p, o.id)) continue;
    if (p) add(`part-${p.id}`, o.reason, o.reason === "ObjectMissing" ? partNeeds(chart, p) : "person", o.id);
  }

  // 3. The install is not finished: its parts' conditions (the only keys of `conditions`), then the required values
  // with no answer.
  const conds = r.record.conditions;
  if (conds && typeof conds === "object" && !Array.isArray(conds)) {
    for (const [step, c] of Object.entries(conds as Record<string, { state?: unknown; reason?: unknown; detail?: unknown }>)) {
      if (!PART_CONDITION_KEY.test(step) || !c || typeof c !== "object" || !(CONDITION_STATES as readonly unknown[]).includes(c.state)) continue;
      if (!OPEN_STATES.includes(c.state as ConditionState) || c.reason === "Busy") continue;
      const why = (CONDITION_REASONS as readonly unknown[]).includes(c.reason) ? c.reason : "PartFirst";
      add(step, why, partNeeds(chart, parts.find(p => `part-${p.id}` === step)), undefined, c.state === "Failed" && typeof c.detail === "string" ? c.detail : undefined);
    }
  }
  const given = withDefaults(chart.values as Record<string, Value> | undefined, r.record.values ?? {});
  for (const [id, v] of Object.entries((chart.values ?? {}) as Record<string, Value>))
    if (v.required && (given[id] === undefined || given[id] === "")) add(`value-${id}`, "ValueMissing", "person");

  return [...out.values()];
}

/** The document's `todo`: every release's, in the order of the releases given. */
export function todos(releases: readonly TodoRelease[]): Todo[] {
  return releases.flatMap(releaseTodos);
}
