// The verb `observe` and the owner label (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3.2): what a runtime
// holds on its target, every agent, automation and skill, from a chart or not, in a closed answer.
//
//   observeProblems(x)          the problems of an answer (empty: it is the closed answer), rule ids `observe.*`
//   closeObserve(x)             the answer the dispatcher hands on: each list with a problem becomes "unknown" (a
//                               runtime that answers wrongly is not believed, and nothing is invented)
//   observeConformance(a, b, forbidden?)
//                               the conformance of an adapter (alta-runtime §11): two answers in a row, closed, equal,
//                               and with none of the `forbidden` strings (a model id, an account, a file's content)
//
// Pure: no disk, no network.

import { isSpaceId } from "../spaces/space-id";
import { CHART_ID } from "../charts/catalog";
import { isProjectId } from "../projects/project";
import type { RuntimeProblem } from "./runtime";

/** "the runtime cannot tell", for a list or a field. */
export const UNKNOWN = "unknown" as const;
export type Unknown = typeof UNKNOWN;

/** The owner label: the chart that created the object, and the release revision it was last written for. */
export interface Owner { chart: string; revision: number; /** The space of the instance (RFC 0020 §5); absent for the machine scope. */ space?: string; /** The project of a project instance (RFC 0047), always with its space. */ project?: string }

export interface ObservedAgent { agent: string; owner?: Owner; present: boolean }
export interface ObservedAutomation {
  key: string; agent?: string; owner?: Owner; state: "on" | "off" | Unknown;
  lastRun?: { at: string; ok: boolean | Unknown }; next?: string;
}
export interface ObservedSkill { id: string; agent?: string; owner?: Owner; present: boolean; version?: string }

/** The answer of `observe {}` on one target. */
export interface Observe {
  agents: Unknown | ObservedAgent[];
  automations: Unknown | ObservedAutomation[];
  skills: Unknown | ObservedSkill[];
}
export type ObserveKind = keyof Observe;

/** The keys of the answer, closed. */
export const OBSERVE_KINDS: readonly ObserveKind[] = ["agents", "automations", "skills"];
/** The answer of a runtime that cannot tell anything (and of an adapter without the verb). */
export const UNKNOWN_OBSERVE: Readonly<Observe> = Object.freeze({ agents: UNKNOWN, automations: UNKNOWN, skills: UNKNOWN });

const ITEM_KEYS: Record<ObserveKind, readonly string[]> = {
  agents: ["agent", "owner", "present"],
  automations: ["key", "agent", "owner", "state", "lastRun", "next"],
  skills: ["id", "agent", "owner", "present", "version"],
};
/** The field that names an object of each list; with `agent`, it identifies it (one entry per object). */
const NAME: Record<ObserveKind, "agent" | "key" | "id"> = { agents: "agent", automations: "key", skills: "id" };

/** A runtime's own name for an object: one word of letters, digits and . _ : @ / -, never a text. */
export const OBJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._:@\/-]{0,127}$/;
/** A date and time, ISO 8601, with its zone. */
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const isDate = (x: unknown) => typeof x === "string" && ISO.test(x) && !Number.isNaN(Date.parse(x));
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isName = (x: unknown) => typeof x === "string" && OBJECT_NAME.test(x);

function ownerProblems(o: unknown, at: string, say: (id: string, at: string, msg: string) => void) {
  if (!isObj(o)) { say("observe.owner", at, "an owner label is { chart, revision, space?, project? }"); return; }
  for (const k of Object.keys(o)) if (k !== "chart" && k !== "revision" && k !== "space" && k !== "project") say("observe.key", `${at}.${k}`, `unknown key ${k}; an owner label is { chart, revision, space?, project? }`);
  if (o.space !== undefined && !isSpaceId(o.space)) say("observe.owner", `${at}.space`, "a space id (absent for the machine scope)");
  if (o.project !== undefined && (!isProjectId(o.project) || o.space === undefined)) say("observe.owner", `${at}.project`, "a project id, with its space");
  if (typeof o.chart !== "string" || !CHART_ID.test(o.chart)) say("observe.owner", `${at}.chart`, "a chart id");
  if (typeof o.revision !== "number" || !Number.isInteger(o.revision) || o.revision < 1) say("observe.owner", `${at}.revision`, "a release revision, a whole number from 1");
}

function itemProblems(kind: ObserveKind, x: unknown, at: string, say: (id: string, at: string, msg: string) => void) {
  if (!isObj(x)) { say("observe.shape", at, "an object"); return; }
  for (const k of Object.keys(x)) if (!ITEM_KEYS[kind].includes(k)) say("observe.key", `${at}.${k}`, `unknown key ${k}; ${kind} accepts ${ITEM_KEYS[kind].join(", ")}`);
  const name = NAME[kind];
  if (!isName(x[name])) say("observe.shape", `${at}.${name}`, "the runtime's name for it: one word, never a text");
  if (kind !== "agents" && x.agent !== undefined && !isName(x.agent)) say("observe.shape", `${at}.agent`, "the agent's name in the runtime");
  if (x.owner !== undefined) ownerProblems(x.owner, `${at}.owner`, say);
  if (kind === "agents" || kind === "skills") { if (typeof x.present !== "boolean") say("observe.shape", `${at}.present`, "true or false"); }
  if (kind === "skills" && x.version !== undefined && !(typeof x.version === "string" && /^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/.test(x.version))) say("observe.shape", `${at}.version`, "a version, such as 1.2.0");
  if (kind === "automations") {
    if (!["on", "off", UNKNOWN].includes(x.state as string)) say("observe.shape", `${at}.state`, "on, off or unknown");
    if (x.lastRun !== undefined) {
      const r = x.lastRun;
      if (!isObj(r)) say("observe.shape", `${at}.lastRun`, "{ at, ok }");
      else {
        for (const k of Object.keys(r)) if (k !== "at" && k !== "ok") say("observe.key", `${at}.lastRun.${k}`, `unknown key ${k}; a last run is { at, ok }`);
        if (!isDate(r.at)) say("observe.date", `${at}.lastRun.at`, "an ISO 8601 date and time with its zone");
        if (typeof r.ok !== "boolean" && r.ok !== UNKNOWN) say("observe.shape", `${at}.lastRun.ok`, "true, false or unknown");
      }
    }
    if (x.next !== undefined && !isDate(x.next)) say("observe.date", `${at}.next`, "an ISO 8601 date and time with its zone");
  }
}

/** The problems of one list of the answer (empty: it is "unknown" or a list of the closed shape). */
function listProblems(kind: ObserveKind, xs: unknown, say: (id: string, at: string, msg: string) => void) {
  if (xs === UNKNOWN) return;
  if (!Array.isArray(xs)) { say("observe.shape", kind, `"unknown" or a list`); return; }
  const seen = new Set<string>();
  xs.forEach((x, i) => {
    itemProblems(kind, x, `${kind}[${i}]`, say);
    if (!isObj(x)) return;
    const id = `${kind === "agents" ? "" : String(x.agent ?? "")}\0${String(x[NAME[kind]])}`;
    if (seen.has(id)) say("observe.duplicate", `${kind}[${i}]`, `${String(x[NAME[kind]])} is listed twice`);
    seen.add(id);
  });
}

/** The problems of an answer of `observe` (empty: the closed answer). */
export function observeProblems(x: unknown): RuntimeProblem[] {
  const out: RuntimeProblem[] = [];
  const say = (id: string, at: string, msg: string) => out.push({ id, at, msg });
  if (!isObj(x)) return [{ id: "observe.shape", at: "", msg: "an object { agents, automations, skills }" }];
  for (const k of Object.keys(x)) if (!(OBSERVE_KINDS as readonly string[]).includes(k)) say("observe.key", k, `unknown key ${k}; observe answers ${OBSERVE_KINDS.join(", ")} only`);
  for (const kind of OBSERVE_KINDS) {
    if (!(kind in x)) say("observe.shape", kind, `${kind} is missing: a list, or "unknown"`);
    else listProblems(kind, x[kind], say);
  }
  return out;
}

/**
 * The answer as the dispatcher hands it on: the three lists, each one kept when it has no problem, else "unknown".
 * Keys outside the closed list are dropped. Never a list made up: what cannot be believed is "unknown".
 */
export function closeObserve(x: unknown): Observe {
  if (!isObj(x)) return { ...UNKNOWN_OBSERVE };
  const out = { ...UNKNOWN_OBSERVE } as Observe;
  for (const kind of OBSERVE_KINDS) {
    const bad: string[] = [];
    listProblems(kind, x[kind], id => bad.push(id));
    if (kind in x && !bad.length) (out as unknown as Record<string, unknown>)[kind] = x[kind];
  }
  return out;
}

/** Strings no answer may hold: under 4 characters, a probe would match by chance, so they are not looked for. */
const holds = (answer: unknown, s: string) => s.length >= 4 && JSON.stringify(answer).includes(s);

/**
 * The conformance of `observe` on one adapter (alta-runtime §11): `first` and `second` are two answers in a row, as
 * the adapter gave them (before the dispatcher). Each is the closed answer; the second equals the first; neither holds
 * a `forbidden` string (a model id, an account, a line of a file the adapter was given).
 */
export function observeConformance(first: unknown, second: unknown, forbidden: readonly string[] = []): RuntimeProblem[] {
  const out = observeProblems(first);
  if (JSON.stringify(first) !== JSON.stringify(second)) out.push({ id: "observe.stable", at: "", msg: "two answers in a row differ: observe reads, it changes nothing" });
  for (const s of forbidden) if (holds(first, s) || holds(second, s)) out.push({ id: "observe.private", at: "", msg: "the answer holds something it never shows (a model, an account, a file's content)" });
  return out;
}
