// Steps, what a chart's install plan, or any file that holds steps, asks of the owner, one at a time. A step is a kind, its words,
// where it exists (os, arch, host), what proves it (`check`), what it asks (`choices`, `inputs`), what it runs (an
// executor of the closed list, `run`) and what it needs of the machine (`resources`). `checkStep` holds the rules of a
// step, said under the id of what holds it (the uid of the list of steps).
//
// The protocol's step kinds are STEP_KINDS. An app adds the kinds only it can play (a step its renderer draws, with a
// field of its own and the proof that comes with it) with `registerStepKind`, in code, at its composition points
// (RFC 0009), as it adds its check types (RFC 0008): never from a file. `alta lint` refuses a kind that neither the
// protocol nor a registered app knows (rule `step.kind`); when an entry announced that an app of its package adds it
// (`announceStepKinds`), the message names that entry.

import type { Text } from "./text";
import { checkProblems, type Check } from "./checks";
import { EXTENSION_ID } from "../charts/extensions";
import { checkSupport, isHostCond, isPerOSTable, onHost, pick, OSES, REF_HOSTS, REF_HOST_IDS, type Arch, type Host, type HostCond, type OS, type PerOS, type Support } from "../platform/platform";
import { checkResources, mergeResources, missing as missingResources, shortText, SMALLEST_MACHINE, type Resources } from "../platform/resources";
import { EXECUTOR_IDS, executorAccepts, executorInfo, paramKind, paramValues, type ParamSpec } from "../runs/executors";
import { SIGNIN_TOOL_IDS, defaultFlow, signinArgsProblems, type SigninFlow } from "../runs/signin";
import { ANSWER_REF, INPUT_ID, INPUT_KINDS, NOT_MAX, TEXT_CAP, isAnswerRef, isInputRef, paramProblems, safePattern, sourceProblem, type ArgValue, type Input } from "../runs/inputs";

export type { ArgValue, Input, InputKind } from "../runs/inputs";
export type { OS } from "../platform/platform";

/** An executor of the closed list and its arguments: literals, or (0.3) `{ input }` and `{ answer }` references. */
export interface RunSpec { do: string; args?: Record<string, ArgValue> }

/** Why a step stays with the owner (0.3, required on a manual step). */
export const HUMAN_REASONS = ["speak", "approve", "device", "external", "judge", "before"] as const;
export type HumanReason = (typeof HUMAN_REASONS)[number];

/** One answer of a choice step (0.2 adds host, off, resources, hint, recommended; none of them changes the evaluation). */
export interface Choice {
  id: string; label: Text;
  /** Shown only there. */
  host?: HostCond;
  /** Shown there but cannot be picked, with the reason said to the owner. With no `host` (a generated step only), everywhere. */
  off?: { host?: HostCond; why: Text };
  /**
   * What it needs of the machine (core/platform/resources.ts): greyed where the server measured less, with the reason
   * that names what is missing. A resource not measured is never refused. `off` comes first when both hold.
   */
  resources?: Resources;
  /** One sentence under the label: what this choice promises. */
  hint?: Text;
  /** Shown with a "Recommended" tag. */
  recommended?: boolean;
  /** Announced, not ready yet: shown greyed with "Soon" on every host, never picked, its answer refused (RFC 0018). */
  soon?: boolean;
  /**
   * The icon beside the label: a name the renderer knows (a product's mark), lower-case letters, digits and dashes.
   * A name it does not know shows the first letter of the label (RFC 0018).
   */
  icon?: string;
}
/** The form of a choice's `icon`. */
export const CHOICE_ICON = /^[a-z][a-z0-9-]{0,31}$/;
/** What a choice announced for later says. */
export const SOON: Text = { en: "Soon", fr: "Bientôt" };

export interface Step {
  id: string;
  /** The kinds of the standard, or a kind an app registers (`registerStepKind`) or its renderer draws. */
  kind: "manual" | "choice" | "check" | "action" | "command" | "link" | (string & {});
  title: Text;
  hint?: Text;
  /** 0.3: the verb on the button that does the step's `run`, one to three words; before the executor's own. */
  cta?: Text;
  /** 0.3: the one sentence under the step's title in a brief view (what it does for the owner); before the executor's. */
  lead?: Text;
  os?: OS[] | null;
  arch?: Arch[] | null;
  /** Where this step exists (0.2): hidden elsewhere, like a step of another system. */
  host?: HostCond | null;
  optional?: boolean;
  check?: Check | null;
  choices?: Choice[] | null;
  saves?: string | null;
  cmd?: PerOS<string> | null;
  open?: PerOS<string> | null;
  ask?: Text;
  when?: { answer: string; equals: string } | null;
  agent?: string | null;
  /** An action of the closed list of executors; never run without a plan card (unless it changes nothing). */
  run?: PerOS<RunSpec> | null;
  /** 0.3: what the step asks the owner before its `run` (a form in the plan card). */
  inputs?: Input[] | null;
  /**
   * What it needs of the machine, with those of the executor it runs (core/platform/resources.ts): where the server
   * measured less, the step says what is missing instead of its "Do it". Never hides it, never proves it.
   */
  resources?: Resources | null;
  /** 0.3: why only the owner can do this step. Required on a manual step. */
  human?: HumanReason | null;
  /** 0.3: the id of another step of the same list whose proof proves this one too. */
  provenBy?: string | null;
  /**
   * 0.3, set by the install plan on a step generated from a chart only (RFC 0003 §4, §6): the selector it comes with
   * (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`). An app's content may name them.
   */
  selector?: string | null;
}

/** Problems of a choice's `soon` and `icon` (RFC 0018), the same in every format with choices. */
export function choiceLookProblems(c: Choice): string[] {
  return [
    ...(c.soon !== undefined && typeof c.soon !== "boolean" ? ["soon must be true or false"] : []),
    ...(c.icon !== undefined && (typeof c.icon !== "string" || !CHOICE_ICON.test(c.icon)) ? ["icon is a name of 1 to 32 lower-case letters, digits and dashes"] : []),
  ];
}

/** The choices of a step on this host: those it shows, each with the reason it cannot be picked here (`off`). */
export function choicesFor(s: Step, host: Host | undefined): { choice: Choice; off?: Text }[] {
  return (s.choices ?? []).filter(c => onHost(c.host, host)).map(c => {
    if (c.soon) return { choice: c, off: SOON };
    if (c.off && onHost(c.off.host, host)) return { choice: c, off: c.off.why };
    const short = missingResources(c.resources, host);
    return short.length ? { choice: c, off: shortText(short) } : { choice: c };
  });
}

/** What a step needs of the machine: its own `resources` and those of the executor it runs on this system. */
export function stepResources(s: Step, os: OS): Resources | undefined {
  const run = s.run ? pick(s.run, os) : undefined;
  return mergeResources(s.resources, run ? executorInfo(run.do)?.resources : undefined);
}

/**
 * The step kinds of the protocol. A file an author writes uses one of these or a kind a registered app adds (`alta
 * lint`, rule `step.kind`); a renderer may also draw a kind of its own, so `checkStep` only checks the format of an
 * unknown kind.
 */
export const STEP_KINDS = ["manual", "choice", "check", "action", "command", "link"] as const;

/**
 * A step kind an app adds (RFC 0009): a step only that app plays, such as one its renderer draws. Registered in code by
 * the app's composition points (`registerStepKind`), never by a file. A chart's install plan never builds one.
 */
export interface AppStepKind {
  kind: string;
  /** The app's id, dotted lower-case words (an extension id, core/charts/extensions.ts): `acme.notes`. */
  app: string;
  /** The module that registers it, named when a step of this kind is met where it is not registered. */
  entry: string;
  /** The field of a step that belongs to this kind (`acme.notes`'s `note`): refused on a step of another kind. */
  field?: string;
  /** The problems of one step of this kind (its field rules), each written `<at>: …`. */
  problems?(at: string, s: Step): string[];
  /** What proves a step of this kind that has no `check` of its own: a check of the same app (RFC 0008). */
  proof?: Check;
}

const APP_KINDS = new Map<string, AppStepKind>();
const ANNOUNCED_KINDS = new Map<string, { app: string; entry: string }>();
const KIND_ID = /^[a-z][a-z0-9-]{1,31}$/;
const isProtocolKind = (k: string) => (STEP_KINDS as readonly string[]).includes(k);

/** Registers an app's step kind (its composition points do: the server, the client, the SDK). A second registration of
 *  the same kind by the same app replaces it; a protocol kind, or one another app registered, is refused. */
export function registerStepKind(def: AppStepKind): void {
  if (!KIND_ID.test(def.kind)) throw new Error(`${def.kind} is not a step kind id (${KIND_ID})`);
  if (isProtocolKind(def.kind)) throw new Error(`${def.kind} is a step kind of the protocol`);
  if (!EXTENSION_ID.test(def.app)) throw new Error(`${def.app} is not an app id (${EXTENSION_ID})`);
  const had = APP_KINDS.get(def.kind);
  if (had && had.app !== def.app) throw new Error(`${def.kind} is registered by ${had.app}`);
  if (def.field !== undefined) {
    const other = [...APP_KINDS.values()].find(k => k.field === def.field && k.kind !== def.kind);
    if (other || def.field in STEP_FIELDS) throw new Error(`${def.field} is a field of ${other ? `the step kind ${other.kind}` : "the protocol's steps"}`);
  }
  APP_KINDS.set(def.kind, def);
}
/** Removes a registered step kind (tests). */
export function unregisterStepKind(kind: string): void { APP_KINDS.delete(kind); }
/** The step kinds the apps registered here. */
export const registeredStepKinds = (): readonly AppStepKind[] => [...APP_KINDS.values()];
/** The registered app step kind of that name, or undefined (a protocol kind, or unknown here). */
export const appStepKind = (kind: string): AppStepKind | undefined => APP_KINDS.get(kind);
/** Every step kind known here: the protocol's, then the registered apps'. */
export const stepKindIds = (): string[] => [...STEP_KINDS, ...APP_KINDS.keys()];
/** Whether a step kind is known here (the protocol's, or a registered app's). */
export const isStepKind = (kind: string): boolean => isProtocolKind(kind) || APP_KINDS.has(kind);

/**
 * Says which entry registers an app's step kinds, before (or without) importing it: a package that ships the app
 * announces them, so that a step of such a kind met where the app is not registered is refused with the entry to
 * import. Announcing changes nothing else: the kind stays unknown until the app registers it.
 */
export function announceStepKinds(app: string, entry: string, kinds: readonly string[]): void {
  for (const k of kinds) if (!isProtocolKind(k)) ANNOUNCED_KINDS.set(k, { app, entry });
}

/** Why a step kind is refused (rule `step.kind`): unknown, or an app's that is not registered (and the entry that
 *  registers it). Empty for a kind known here. */
export function stepKindProblem(kind: string): string {
  if (isStepKind(kind)) return "";
  const a = ANNOUNCED_KINDS.get(kind);
  return a ? `kind unknown ${kind}: a step kind of the app ${a.app}, not registered here (import ${a.entry} to register it)` : `kind unknown ${kind} (${stepKindIds().join(", ")})`;
}

/** What proves a step: its own `check`, else the proof its app's kind comes with, else nothing. */
export const stepProof = (s: Pick<Step, "kind" | "check">): Check | null => s.check ?? (typeof s.kind === "string" ? APP_KINDS.get(s.kind)?.proof : undefined) ?? null;

/** The fields of the protocol's steps (an app's kind cannot claim one of them as its own). */
const STEP_FIELDS: Readonly<Record<string, true>> = Object.fromEntries([
  "id", "kind", "title", "hint", "cta", "lead", "os", "arch", "host", "optional", "check", "choices", "saves", "cmd", "open", "ask", "when",
  "agent", "run", "inputs", "resources", "human", "provenBy", "selector",
].map(k => [k, true]));

/**
 * What holds a step being checked (a list of steps): the id its problems are said under, the steps a `provenBy` may name, and
 * the support its per-OS tables are checked against before the branch's.
 */
export interface StepOwner { uid: string; steps: Step[]; support?: Support }

/**
 * Problems of one step (pushed to `p`), by the version of the steps format the file declares (`v`): its id and kind, where it
 * exists, its choices on every reference host, its check, its run, the 0.3 fields. `generated`: the step comes from a
 * chart (it may write a chart's values and carry a selector).
 */
export function checkStep(q: StepOwner, s: Step, p: string[], v = 0.3, branchSupport?: Support, generated = false) {
  const at = `${q.uid}/${s.id}`;
  if (!s.id || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(s.id)) p.push(`${at}: step id malformed`);
  if (typeof s.kind !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(s.kind)) p.push(`${at}: kind malformed ${String(s.kind)}`);
  // An app's kind: its own field rules; its field on a step of another kind is refused.
  const app = typeof s.kind === "string" ? APP_KINDS.get(s.kind) : undefined;
  if (app?.problems) p.push(...app.problems(at, s));
  for (const k of APP_KINDS.values()) if (k.field && k.kind !== s.kind && (s as unknown as Record<string, unknown>)[k.field] != null) p.push(`${at}: ${k.field} only on a ${k.kind} step`);
  if (s.os && s.os.some(o => !OSES.includes(o))) p.push(`${at}: unknown os`);
  if (s.host != null && !isHostCond(s.host)) p.push(`${at}: unknown host ${String(s.host)}`);
  // `saves: "values.<id>"` writes a value of a chart's release: only a step generated from a chart has it (RFC 0003).
  if (!generated && typeof s.saves === "string" && s.saves.startsWith("values.")) p.push(`${at}: saves values.<id> is only on a step generated from a chart; an answer the renderer keeps is answers.<key>`);
  // `selector` says what a generated step comes with: the install plan sets it, never a file (RFC 0003 §6).
  if (!generated && s.selector != null) p.push(`${at}: selector is only on a step generated from a chart; remove it (a guide's only names the step or a selector)`);
  if (s.resources != null) for (const x of checkResources(s.resources)) p.push(`${at}: ${x}`);
  for (const c of s.choices ?? []) {
    if (c.host !== undefined && !isHostCond(c.host)) p.push(`${at}: choice ${c.id}: unknown host ${String(c.host)}`);
    if (c.off !== undefined) {
      if (!c.off || !isHostCond(c.off.host)) p.push(`${at}: choice ${c.id}: off.host unknown`);
      if (!c.off?.why?.en || !c.off?.why?.fr) p.push(`${at}: choice ${c.id}: off.why needs en and fr`);
    }
    if (c.resources !== undefined) for (const x of checkResources(c.resources)) p.push(`${at}: choice ${c.id}: ${x}`);
    if (c.recommended !== undefined && typeof c.recommended !== "boolean") p.push(`${at}: choice ${c.id}: recommended must be true or false`);
    for (const x of choiceLookProblems(c)) p.push(`${at}: choice ${c.id}: ${x}`);
  }
  if (s.kind === "choice" && s.choices?.length) {
    // Every reference host and, when a choice needs resources, each of them as the smallest machine (one core, 1 GB of
    // memory, no free disk, no GPU). A problem the small machine shares with its reference host is said once.
    const small = s.choices.some(c => c.resources);
    // A need's step is generated for one machine, its recommended provider picked among those it can carry (RFC 0018).
    const perMachine = (s.check as { type?: string; need?: string } | null | undefined)?.type === "chart" && !!(s.check as { need?: string }).need;
    const hosts = REF_HOST_IDS.flatMap(id => [[id, id, REF_HOSTS[id]], ...(small ? [[id, `${id} as the smallest machine`, { ...REF_HOSTS[id], machine: SMALLEST_MACHINE }]] : [])] as [string, string, Host][]);
    const said = new Set<string>();
    const say = (k: string, msg: string) => { if (!said.has(k)) { said.add(k); p.push(msg); } };
    for (const [base, id, h] of hosts) {
      if (!onHost(s.host, h)) continue;
      const cs = choicesFor(s, h);
      if (!cs.some(c => !c.off)) say(`none:${base}`, `${at}: no choice can be picked ${id}`);
      for (const c of cs) if (c.off && c.choice.recommended && !(perMachine && id !== base)) say(`off:${base}:${c.choice.id}`, `${at}: choice ${c.choice.id}: recommended but off ${id}`);
      // One "Recommended" per choice: two would leave the owner where they started.
      const rec = cs.filter(c => c.choice.recommended);
      if (rec.length > 1) say(`rec:${base}`, `${at}: choice ${rec[1].choice.id}: recommended twice on ${id} (${rec.map(c => c.choice.id).join(", ")})`);
    }
  }
  if (s.check != null) p.push(...checkProblems(at, s.check));
  const opens = s.open == null ? [] : isPerOSTable(s.open) ? Object.values(s.open) : [s.open];
  for (const o of opens) if (typeof o !== "string" || !o.startsWith("https://")) p.push(`${at}: open must be an https:// address`);
  if (s.run != null) {
    const rows: [string, RunSpec | undefined][] = isPerOSTable(s.run) ? Object.entries(s.run) as [string, RunSpec][] : [["*", s.run as RunSpec]];
    for (const [os, r] of rows) {
      if (!r || !EXECUTOR_IDS.includes(r.do)) p.push(`${at}: run.do ${String(r?.do)} is not an executor`);
      else if (os !== "*" && !executorAccepts(r.do, os as OS)) p.push(`${at}: executor ${r.do} does not run on ${os}`);
      else for (const x of paramProblems(r.do, r.args)) p.push(`${at}: run.args of ${r.do}: ${x}`);
      if (r?.do === "signin.cli") signinStep(at, s, r, p);
      if (r && EXECUTOR_IDS.includes(r.do) && s.kind === "manual" && executorInfo(r.do)?.card !== "none") p.push(`${at}: a manual step only runs a helper that changes nothing (${r.do} shows a plan card)`);
    }
  }
  checkV3(q, s, v, p, generated);
  // The per-OS tables of a step (cmd, open, run) are checked against the support that applies: the list's own
  // (StepOwner.support), else the one around it. With neither, the step's own tables say where it plays, so they must name the same systems.
  const tables = ([["cmd", s.cmd], ["open", s.open], ["run", s.run]] as const).filter(([, t]) => isPerOSTable(t));
  const support = q.support ?? branchSupport;
  if (support) for (const [name, t] of tables) p.push(...checkSupport(support, { [`${at}.${name}`]: t }).filter(x => x.startsWith(`${at}.`)));
  else if (tables.length > 1) {
    const systems = new Set(tables.flatMap(([, t]) => Object.keys(t as object)));
    for (const [name, t] of tables) for (const os of systems) if (!(os in (t as object))) p.push(`${at}.${name}: missing ${os}`);
  }
}

/**
 * A `signin.cli` step against the closed table of sign-in tools (core/runs/signin.ts): its tool offers the flow, its
 * hosts are the tool's own, the `secret` flow takes its token from a secret input (and only it does), and the step is
 * proven by `signin` with the same tool. Literal arguments only (a value from an input is checked when it is planned).
 */
function signinStep(at: string, s: Step, r: RunSpec, p: string[]) {
  const a = r.args ?? {};
  const lit = Object.fromEntries(Object.entries(a).filter(([k, v]) => k !== "token" && (typeof v === "string" || typeof v === "number" || typeof v === "boolean")));
  if (typeof lit.tool !== "string" || !SIGNIN_TOOL_IDS.includes(lit.tool)) return;
  for (const x of signinArgsProblems(lit)) p.push(`${at}: signin.cli ${x}`);
  const flow = (typeof lit.flow === "string" ? lit.flow : defaultFlow(lit.tool)) as SigninFlow;
  const token = a.token as { input?: string } | undefined;
  const secretInput = token && typeof token === "object" && typeof token.input === "string" && (s.inputs ?? []).some(i => i.id === token.input && i.kind === "secret");
  if (flow === "secret" && !secretInput) p.push(`${at}: signin.cli token: the secret flow needs "token": { "input": "<id> of a secret input" }`);
  if (flow !== "secret" && token !== undefined) p.push(`${at}: signin.cli token: only the secret flow takes a token`);
  const k = s.check;
  if (!k || k.type !== "signin" || (k.tool ?? k.mind) !== lit.tool) p.push(`${at}: signin.cli proof: the step needs "check": { "type": "signin", "tool": "${lit.tool}" }`);
}

/** Does an input fit an executor's parameter? A secret only meets a secret; a closed list takes a choice inside it. */
function inputFits(i: Input, spec: ParamSpec): boolean {
  const pk = paramKind(spec), vs = paramValues(spec);
  if (pk === "secret" || i.kind === "secret") return pk === "secret" && i.kind === "secret";
  if (vs) return i.kind === "choice" && !!i.choices?.length && i.choices.every(c => vs.includes(c.id));
  return pk === i.kind || (pk === "text" && (i.kind === "choice" || i.kind === "email" || i.kind === "path" || i.kind === "time"));
}

function defaultFits(i: Input): boolean {
  const d = (i as { default?: unknown }).default;
  if (d === undefined) return true;
  if (i.kind === "number") return typeof d === "number" && Number.isFinite(d);
  if (i.kind === "boolean") return typeof d === "boolean";
  if (i.kind === "choice") return typeof d === "string" && !!i.choices?.some(c => c.id === d);
  return typeof d === "string";
}

/** The longest `cta` (a button) and `lead` (one sentence), in characters, in every language. */
export const CTA_MAX = 32, LEAD_MAX = 200;

/** The rules of version 0.3 of the steps format: inputs, references in run.args, human, provenBy, cta and lead. `v` is the version the file declares. */
function checkV3(q: StepOwner, s: Step, v: number, p: string[], generated = false) {
  const at = `${q.uid}/${s.id}`;
  const rows: RunSpec[] = s.run == null ? [] : isPerOSTable(s.run) ? Object.values(s.run).filter(Boolean) as RunSpec[] : [s.run as RunSpec];
  const refs = rows.some(r => Object.values(r?.args ?? {}).some(a => a !== null && typeof a === "object"));
  if (v < 0.3) {
    for (const [f, has] of [["inputs", s.inputs != null], ["human", s.human != null], ["provenBy", s.provenBy != null], ["cta", s.cta != null], ["lead", s.lead != null], ["a reference in run.args", refs]] as const)
      if (has) p.push(`${at}: ${f} needs alta.game/0.3`);
    return;
  }
  // The words of a brief view: a verb short enough for a button, one sentence; only for a step that acts.
  for (const [f, v, max] of [["cta", s.cta, CTA_MAX], ["lead", s.lead, LEAD_MAX]] as const) {
    if (v == null) continue;
    const texts = typeof v === "string" ? [v] : Object.values(v as Record<string, unknown>);
    if (!texts.length || texts.some(x => typeof x !== "string" || !x.trim() || x.length > max)) p.push(`${at}: ${f} is a text of 1 to ${max} characters in each language`);
  }
  if (s.cta != null && s.run == null) p.push(`${at}: cta names the button of a run: the step has no run`);
  // Why a step stays with the owner.
  if (s.human != null && !(HUMAN_REASONS as readonly unknown[]).includes(s.human)) p.push(`${at}: human must be one of ${HUMAN_REASONS.join(", ")}`);
  if (s.kind === "manual" && s.human == null) p.push(`${at}: a manual step says why only the owner can do it (human)`);
  // Proven by another step: it exists, the chain ends on a proof, never a loop.
  if (s.provenBy != null) {
    const seen = new Set([s.id]);
    let id: string | null | undefined = s.provenBy, problem = "";
    while (id != null) {
      const t = q.steps.find(x => x.id === id);
      if (!t) { problem = `provenBy ${id} is not a step of this list`; break; }
      if (seen.has(id)) { problem = `provenBy ${s.provenBy} makes a loop`; break; }
      seen.add(id);
      if (stepProof(t)) break;
      if (t.provenBy == null) { problem = `provenBy ${id} has no proof of its own`; break; }
      id = t.provenBy;
    }
    if (problem) p.push(`${at}: ${problem}`);
    if (s.check) p.push(`${at}: provenBy is for a step without a check of its own`);
  }
  // Inputs.
  if (s.inputs != null && !Array.isArray(s.inputs)) { p.push(`${at}: inputs must be a list`); return; }
  const inputs = s.inputs ?? [];
  // A value step a chart generates (`value-<id>`) asks its one field with no run: the answer goes to the release.
  const toRelease = (i: Input | undefined) => generated && typeof (i as { saves?: unknown } | undefined)?.saves === "string" && String((i as { saves?: unknown }).saves).startsWith("values.");
  if (inputs.length && !rows.length && !inputs.every(toRelease)) p.push(`${at}: inputs need a run to feed`);
  const ids = new Set<string>();
  for (const i of inputs) {
    const id = String(i?.id);
    if (!i || typeof i !== "object" || !INPUT_ID.test(id)) { p.push(`${at}: input ${id}: id malformed`); continue; }
    if (ids.has(id)) p.push(`${at}: input ${id}: id repeated`);
    ids.add(id);
    if (!i.label || typeof i.label !== "object" || !i.label.en) p.push(`${at}: input ${id}: label needs en`);
    if (!(INPUT_KINDS as readonly unknown[]).includes(i.kind)) { p.push(`${at}: input ${id}: unknown kind ${String(i.kind)}`); continue; }
    if (i.required !== undefined && typeof i.required !== "boolean") p.push(`${at}: input ${id}: required must be true or false`);
    const o = i as unknown as Record<string, unknown>;
    if (o.get !== undefined) { const gp = sourceProblem(o.get); if (gp) p.push(`${at}: input ${id}: ${gp}`); }
    if (i.kind === "secret") {
      const extra = ["default", "from", "saves", "pattern", "choices", "must", "max", "min", "not"].filter(k => o[k] !== undefined);
      if (extra.length) p.push(`${at}: input ${id}: a secret has no ${extra.join(", ")} (it is never prefilled, kept or shown)`);
      continue;
    }
    if (o.choices !== undefined && i.kind !== "choice") p.push(`${at}: input ${id}: choices only on a choice input`);
    if (i.kind === "choice" && (!Array.isArray(i.choices) || !i.choices.length || i.choices.some(c => !c?.id))) p.push(`${at}: input ${id}: a choice input needs choices`);
    if (o.must !== undefined && (i.kind !== "path" || !["exist", "dir", "file"].includes(String(o.must)))) p.push(`${at}: input ${id}: must is exist, dir or file, on a path input`);
    if (o.pattern !== undefined && (i.kind !== "text" || !safePattern(String(o.pattern)))) p.push(`${at}: input ${id}: pattern is an anchored expression (^…$, 200 characters at most) on a text input`);
    if (o.not !== undefined) {
      const n = o.not as { values?: unknown; why?: { en?: unknown } } | null;
      if (i.kind !== "text") p.push(`${at}: input ${id}: not only on a text input`);
      else if (!n || typeof n !== "object" || !Array.isArray(n.values) || !n.values.length || n.values.length > NOT_MAX || n.values.some(x => typeof x !== "string" || !x || x.length > TEXT_CAP))
        p.push(`${at}: input ${id}: not.values is a list of 1 to ${NOT_MAX} texts`);
      else if (!n.why || typeof n.why !== "object" || typeof n.why.en !== "string" || !n.why.en) p.push(`${at}: input ${id}: not.why needs en`);
    }
    if ((o.min !== undefined || o.max !== undefined) && i.kind !== "text" && i.kind !== "number") p.push(`${at}: input ${id}: min and max only on a text or number input`);
    for (const k of ["min", "max"] as const) if (o[k] !== undefined && (typeof o[k] !== "number" || !Number.isFinite(o[k]))) p.push(`${at}: input ${id}: ${k} must be a number`);
    if (i.kind === "text" && typeof i.max === "number" && (i.max < 1 || i.max > TEXT_CAP)) p.push(`${at}: input ${id}: max is 1 to ${TEXT_CAP} characters`);
    if (!defaultFits(i)) p.push(`${at}: input ${id}: default does not fit its kind`);
    for (const k of ["from", "saves"] as const) if (o[k] !== undefined && !ANSWER_REF.test(String(o[k])) && !(k === "saves" && toRelease(i))) p.push(`${at}: input ${id}: ${k} must be answers.<key>`);
  }
  // References in run.args.
  const used = new Set<string>();
  for (const r of rows) {
    const spec = r && typeof r.do === "string" ? executorInfo(r.do)?.args : undefined;
    for (const [k, a] of Object.entries(r?.args ?? {})) {
      const ps = spec?.[k];
      if (isInputRef(a)) {
        const i = inputs.find(x => x?.id === a.input);
        if (!i) { p.push(`${at}: run.args.${k}: unknown input ${a.input}`); continue; }
        used.add(i.id);
        if (i.kind === "secret" && (!ps || paramKind(ps) !== "secret")) p.push(`${at}: run.args.${k}: a secret input only feeds an argument the executor declares secret`);
        else if (ps && paramKind(ps) === "secret" && i.kind !== "secret") p.push(`${at}: run.args.${k}: a secret argument only takes a secret input`);
        else if (ps && !inputFits(i, ps)) p.push(`${at}: run.args.${k}: input ${i.id} (${i.kind}) does not fit this argument (${paramValues(ps) ? `one of ${paramValues(ps)!.join(", ")}` : paramKind(ps)})`);
      } else if (isAnswerRef(a)) {
        if (!ANSWER_REF.test(a.answer)) p.push(`${at}: run.args.${k}: an answer reference is answers.<key>`);
        if (ps && paramKind(ps) === "secret") p.push(`${at}: run.args.${k}: a secret argument only takes a secret input`);
      } else if (a !== null && typeof a === "object") p.push(`${at}: run.args.${k}: a reference is { "input": id } or { "answer": "answers.<key>" }`);
    }
  }
  for (const i of inputs) if (i?.id && INPUT_ID.test(String(i.id)) && !used.has(i.id) && !(i.kind !== "secret" && i.saves))
    p.push(`${at}: input ${i.id} is not used by run.args${i.kind === "secret" ? "" : " and not saved"}`);
}

export function command(s: Step, os: OS): string | null { return pick(s.cmd, os); }
