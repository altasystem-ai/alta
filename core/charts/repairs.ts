// Repairs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §13): the closed list of repair kinds a chart may
// declare, the class of each (what may run by itself under the policy `auto`), and which of them the owner may allow
// to run without being asked each time under `ask` (a standing grant). Pure.

import { isSpaceId } from "../spaces/space-id";
import { holds, type When } from "./values";

export type RepairKind =
  | "service.restart" | "model.pull" | "signin.refresh" | "runtime.recover" | "automation.rerun" | "channel.reconnect"
  | "part.reapply" | "signin.again" | "channel.pair" | "instructions.restore" | "runtime.link" | "runtime.rollback"
  | "runtime.settings" | "disk.clean" | "automations.follow";

/**
 * What a repair touches (RFC 0004 section 5b), closed and in code; a chart cannot change one. `safe`: puts back
 * something the chart owns, nothing typed, nothing paid, nothing removed, doing it twice is doing it once. `person`: a
 * person must type, choose or look. `money`: may cost money or model calls. `data`: removes, archives or writes over
 * the owner's data. Only `safe` runs by itself under `auto`; the others are always asked, with their class as `needs`.
 */
export type RepairClass = "safe" | "person" | "money" | "data";
export const REPAIR_CLASSES: readonly RepairClass[] = ["safe", "person", "money", "data"];

/** The machine's repair policy (RFC 0004 section 5a): `auto` (the default) or `ask`. */
export type RepairPolicy = "auto" | "ask";
export const REPAIR_POLICIES: readonly RepairPolicy[] = ["auto", "ask"];

export interface RepairKindInfo {
  kind: RepairKind;
  /** Its class: only `safe` runs by itself under `auto` (the rule `repair.class`, in `executorTableProblems`). */
  class: RepairClass;
  /**
   * The executor that does it; "part" and "signin": the executor of the part or the sign-in the repair names.
   */
  executor: string | "part" | "signin";
  /**
   * "yes": the owner may tick its box. "not-yet": in the closed list, but no box is offered until the real command of
   * each tool was verified on a machine. "never": always a plan card or an answer of the owner.
   */
  grant: "yes" | "not-yet" | "never";
  /** The arguments the declaration gives (literals only), each one naming something the chart declares. */
  args: readonly string[];
  /** Seconds to wait after a run before the proof is read again (model.pull: until its job ends). */
  settleS: number;
  /** Runs allowed per repair id and per 24 h. */
  dailyCap: number;
}

/**
 * The closed list. Owner's decision (5 December): at launch only service.restart, model.pull and runtime.recover can
 * be granted; instructions.restore joined them (RFC 0046: it puts back only the engine's own blocks, the previous text
 * copied first), then runtime.link (RFC 0048: it puts back only the engine's own plugin),
 * and runtime.rollback (RFC 0050: a version that worked, nothing of the owner's deleted), then runtime.settings and
 * disk.clean (RFC 0074: settings that worked, the broken ones kept; files that programs make again). automations.follow joined them (RFC 0078: texts of Alta nobody changed, no new command allowed); channel.reconnect joined them (RFC 0076: a channel that gave up is started with the account it holds; one somebody
 * stopped or signed out is left as it is). signin.refresh stays "not-yet" until a real command of each tool was verified;
 * automation.rerun is always asked (a run may cost a model call). The classes (RFC 0004 section 5b): signin.refresh
 * is `person` until verified on a machine, as today; part.reapply is `person` here, its class
 * for a proof's repair list. As a sync repair its class depends on the difference (`reapplyClass`): `safe` only for a
 * missing object (`ObjectMissing`) whose part's executor is marked `repair: "auto"` and that spends nothing.
 */
export const REPAIR_KINDS: readonly RepairKindInfo[] = [
  { kind: "service.restart", class: "safe", executor: "service.restart", grant: "yes", args: ["id"], settleS: 30, dailyCap: 6 },
  { kind: "model.pull", class: "safe", executor: "model.pull", grant: "yes", args: ["model"], settleS: 30, dailyCap: 6 },
  { kind: "runtime.recover", class: "safe", executor: "runtime.recover", grant: "yes", args: [], settleS: 30, dailyCap: 6 },
  { kind: "instructions.restore", class: "safe", executor: "instructions.restore", grant: "yes", args: [], settleS: 5, dailyCap: 6 },
  { kind: "runtime.link", class: "safe", executor: "runtime.link", grant: "yes", args: [], settleS: 5, dailyCap: 6 },
  { kind: "runtime.rollback", class: "safe", executor: "runtime.rollback", grant: "yes", args: [], settleS: 60, dailyCap: 2 },
  { kind: "runtime.settings", class: "safe", executor: "runtime.settings", grant: "yes", args: [], settleS: 30, dailyCap: 3 },
  { kind: "disk.clean", class: "safe", executor: "disk.clean", grant: "yes", args: [], settleS: 5, dailyCap: 3 },
  { kind: "automations.follow", class: "safe", executor: "automations.follow", grant: "yes", args: [], settleS: 5, dailyCap: 6 },
  { kind: "signin.refresh", class: "person", executor: "signin.refresh", grant: "not-yet", args: ["tool"], settleS: 30, dailyCap: 6 },
  { kind: "channel.reconnect", class: "safe", executor: "channel.reconnect", grant: "yes", args: ["channel"], settleS: 30, dailyCap: 6 },
  { kind: "automation.rerun", class: "money", executor: "automation.run", grant: "never", args: ["key"], settleS: 30, dailyCap: 1 },
  { kind: "part.reapply", class: "person", executor: "part", grant: "never", args: ["part"], settleS: 30, dailyCap: 6 },
  { kind: "signin.again", class: "person", executor: "signin", grant: "never", args: ["signin"], settleS: 30, dailyCap: 6 },
  { kind: "channel.pair", class: "person", executor: "channel.pair-approve", grant: "never", args: ["channel"], settleS: 30, dailyCap: 6 },
];
export const REPAIR_KIND_IDS: readonly string[] = REPAIR_KINDS.map(r => r.kind);
export const repairKind = (k: unknown) => REPAIR_KINDS.find(r => r.kind === k);
export const grantable = (k: unknown) => repairKind(k)?.grant === "yes";
/** The class of a repair kind; undefined for a kind outside the closed list. */
export const repairClass = (k: unknown): RepairClass | undefined => repairKind(k)?.class;

/** A repair a chart declares. */
export interface Repair { id: string; kind: RepairKind; args?: Record<string, string | number | boolean>; title?: { en?: string; fr?: string }; suggest?: boolean }

// ---------------------------------------------------------------- standing grants (alta.grants/0.1)

export const GRANTS_SCHEMA = "alta.grants/0.1";

/** One standing yes: one repair id of one chart, for the declaration it had when the owner ticked the box. */
export interface Grant {
  id: string;
  chart: string;
  /** The space of the instance the grant allows a repair of (RFC 0020 §11); absent for a chart of the machine scope. */
  space?: string;
  /** The project of a project instance (RFC 0029 §3), always with its space. */
  project?: string;
  repair: string;
  kind: RepairKind;
  /** sha256 of grantSubject(chart, repair): a new version that changes the repair or its target voids it. */
  digest: string;
  grantedAt: string;
  /** Always null: a grant lasts until the owner revokes it (owner's decision, 5 December). */
  expiresAt?: null;
}
export interface GrantsFile { schema: typeof GRANTS_SCHEMA; paused: boolean; grants: Grant[] }

export const emptyGrants = (): GrantsFile => ({ schema: GRANTS_SCHEMA, paused: false, grants: [] });

const GRANT_ID = /^g_[a-z0-9]{4,16}$/;
const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const REPAIR_ID = /^[a-z][a-z0-9-]{0,40}$/;
const SHA256 = /^[0-9a-f]{64}$/;

/** Problems of a grants file (`grants.*`): the server refuses to use a file that has one. */
export function checkGrants(g: unknown): string[] {
  const p: string[] = [];
  if (!g || typeof g !== "object" || Array.isArray(g)) return ["a grants file is an object"];
  const o = g as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!["schema", "paused", "grants"].includes(k)) p.push(`unknown key ${k}`);
  if (o.schema !== GRANTS_SCHEMA) p.push(`schema: ${GRANTS_SCHEMA}`);
  if (typeof o.paused !== "boolean") p.push("paused: true or false");
  if (!Array.isArray(o.grants)) { p.push("grants: a list"); return p; }
  const seen = new Set<string>();
  o.grants.forEach((x, i) => {
    const at = `grants[${i}]`;
    if (!x || typeof x !== "object") { p.push(`${at}: an object`); return; }
    const r = x as Record<string, unknown>;
    for (const k of Object.keys(r)) if (!["id", "chart", "space", "project", "repair", "kind", "digest", "grantedAt", "expiresAt"].includes(k)) p.push(`${at}: unknown key ${k}`);
    if (!GRANT_ID.test(String(r.id))) p.push(`${at}.id: g_ and letters or digits`);
    if (!CHART_ID.test(String(r.chart))) p.push(`${at}.chart: a chart id`);
    if (r.space !== undefined && !isSpaceId(r.space)) p.push(`${at}.space: a space id (absent for a chart of the machine scope)`);
    if (r.project !== undefined && (!isSpaceId(r.project) || r.space === undefined)) p.push(`${at}.project: a project id, with its space`);
    if (!REPAIR_ID.test(String(r.repair))) p.push(`${at}.repair: a repair id`);
    if (!grantable(r.kind)) p.push(`${at}.kind: ${String(r.kind)} cannot be granted (${REPAIR_KINDS.filter(k => k.grant === "yes").map(k => k.kind).join(", ")})`);
    if (!SHA256.test(String(r.digest))) p.push(`${at}.digest: a sha256`);
    if (typeof r.grantedAt !== "string" || Number.isNaN(Date.parse(r.grantedAt))) p.push(`${at}.grantedAt: a date`);
    if (r.expiresAt !== undefined && r.expiresAt !== null) p.push(`${at}.expiresAt: null (a grant lasts until it is revoked)`);
    const key = `${r.space === undefined ? "" : `${String(r.space)}/`}${r.chart}${r.project === undefined ? "" : `@${String(r.project)}`}/${r.repair}`;
    if (seen.has(key)) p.push(`${at}: ${key} is granted twice`);
    seen.add(key);
  });
  return p;
}

/** The parts of a chart a repair's grant covers, as one canonical JSON text: the repair and what it acts on. */
interface ChartLike {
  id: string;
  repairs?: Repair[];
  services?: { id: string }[];
  models?: string[];
  automations?: { key?: string; id?: string }[];
  signins?: Record<string, unknown>;
  parts?: { id: string; repair?: "ask" }[];
  proofs?: { alive?: AliveLike[] };
}
export interface AliveLike { id: string; grace?: number; repair?: string[]; part?: string; when?: When }

const canonical = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map(k => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
};

/** What a grant's digest is the sha256 of (the caller hashes it): null when the chart has no such repair. */
export function grantSubject(chart: ChartLike, repairId: string): string | null {
  const r = (chart.repairs ?? []).find(x => x?.id === repairId);
  if (!r) return null;
  const a = r.args ?? {};
  let target: unknown = null;
  if (r.kind === "service.restart") target = (chart.services ?? []).find(s => s.id === a.id) ?? null;
  else if (r.kind === "model.pull") target = (chart.models ?? []).includes(String(a.model)) ? a.model : null;
  else if (r.kind === "automation.rerun") target = (chart.automations ?? []).find(x => (x.key ?? x.id) === a.key) ?? null;
  else if (r.kind === "signin.refresh") target = a.tool ?? null;
  else if (r.kind === "channel.reconnect") target = a.channel ?? null;
  const { title: _t, suggest: _s, ...decl } = r as Repair & Record<string, unknown>;
  return canonical({ chart: chart.id, repair: decl, target });
}

/** The grants of the instances of one scope (a space id, or `machine` for the grants with no `space`), or of one `project` of that space. */
export const grantsOfScope = <G extends Pick<GrantsFile, "grants">>(g: G, scope: string, project?: string): G =>
  ({ ...g, grants: g.grants.filter(x => (x.space ?? "machine") === scope && x.project === project) });

/** The owner's grant for this repair of this chart, if it still holds (same kind, same digest, grantable). */
export function grantFor(grants: Pick<GrantsFile, "grants">, chartId: string, repair: Repair, digest: string | undefined): Grant | undefined {
  return grants.grants.find(g => g.chart === chartId && g.repair === repair.id && g.kind === repair.kind && grantable(g.kind) && !!digest && g.digest === digest);
}

// ---------------------------------------------------------------- the decision (decideRepair)

/** The decision table (docs/standards/alta-chart-extensions-0.2.md §13), in one place. */
export const REPAIR_RULES = {
  /** Failures in a row before an incident opens, when the proof gives no `grace`. */
  grace: 2,
  /** The delay before each attempt of a repair: at once, 1 minute after the first, 5 minutes after the second. */
  backoffS: [0, 60, 300] as readonly number[],
  attempts: 3,
  /** Once the attempts are used up: one more at this distance from the last one, as long as the incident is open. */
  laterMs: 6 * 3600 * 1000,
  /** Incidents of one proof in 24 h before automatic repair of it stops. */
  flapping: 3,
  /** Automatic runs on the machine in 24 h before every automatic repair is paused. */
  circuit: 20,
  dayMs: 24 * 3600 * 1000,
} as const;

/**
 * An open incident: an alive proof failed `grace` times in a row, or its check answered `outdated` (an update is due:
 * `outdated`, which is no breakdown). It closes only when the proof passes again.
 */
export interface Incident {
  chart: string;
  proof: string;
  openedAt: number;
  /** Failures in a row. */
  failures: number;
  /** Per repair id: the attempts of this incident and when the last one ran. */
  attempts: Record<string, { count: number; last: number }>;
  /** The last run, for the settle time. */
  lastRun?: { repair: string; kind: RepairKind; at: number };
  /** What the proof reads works and waits for the version Alta ships: due at once, never counted as flapping. */
  outdated?: true;
}
/** What happened before, read from the ledger and the guard's state. */
export interface RepairHistory {
  /** Automatic runs: one per run, on this machine. `space`: the instance's space outside the machine scope and
   *  `default` (RFC 0020 §5: those two share bare names), absent otherwise. */
  runs: { at: number; chart: string; repair: string; kind: RepairKind; space?: string }[];
  /** Incidents opened (this one included), per proof, with the same `space`. */
  incidents: { at: number; chart: string; proof: string; space?: string }[];
}
export interface RepairState {
  /** The machine switch `--allow-repair`. */
  capOn: boolean;
  /** The space of the instance whose incident this is (as in RepairHistory); its caps count its own runs only. */
  space?: string;
  /** The owner paused every automatic repair (grants.json `paused`). */
  paused: boolean;
  /** Why the machine is busy, or null: an apply holds the engine's lock, a job of the chart runs, the owner has a run open on the same target. */
  busy: null | "apply" | "job" | "owner-run";
  /** sha256 of grantSubject(chart, repair id), per repair id of the chart. */
  digests: Record<string, string>;
  /**
   * The machine's policy (`repair` in system.toml, `auto` when absent: the caller reads it). `auto`: a `safe` repair
   * runs by itself and grants add nothing; `ask`: only a granted repair runs.
   */
  policy: RepairPolicy;
  /** Repair ids that have nothing to do now (`runtime.rollback` with no version to go back to): passed over, never run nor counted. */
  idle?: readonly string[];
}

export type RepairDecision =
  /** `grant`: under `ask`, the owner's grant that allows it; absent under `auto`, where the class `safe` allows it. */
  | { do: "run"; repair: Repair; class: RepairClass; grant?: Grant; attempt: number }
  | { do: "wait"; until: number; reason: "grace" | "settle" | "backoff" | "busy" }
  /** `not-safe` (under `auto`): no repair of the list is `safe`; `needs` is the class of the first one, for its todo. */
  | { do: "ask"; repairs: string[]; reason: "not-granted" | "not-safe" | "nothing-declared" | "switch-off" | "paused" | "flapping" | "daily-cap" | "circuit-breaker"; pause?: true; needs?: Exclude<RepairClass, "safe"> }
  | { do: "give-up"; reason: "RepairGaveUp"; condition: "Drifted" };

/**
 * The incident after one reading of the proof: null when it passes (the only success), else one more failure. An
 * update due and a breakdown are two incidents: a reading of the other kind opens a new one, which keeps the last run
 * for its settle time.
 */
export function nextIncident(prev: Incident | null, chart: string, proof: string, passed: boolean, now: number, outdated = false): Incident | null {
  if (passed) return null;
  if (prev && !!prev.outdated === outdated) return { ...prev, failures: prev.failures + 1 };
  return { chart, proof, openedAt: now, failures: 1, attempts: {}, ...(prev?.lastRun ? { lastRun: prev.lastRun } : {}), ...(outdated ? { outdated: true as const } : {}) };
}

/**
 * The policy that applies to the repairs of one alive proof (RFC 0004 section 5a): the machine's, or `ask` when the
 * proof names a part (`part`) that says `repair: "ask"`. A part may be more careful than the machine, never less.
 */
export function proofPolicy(chart: ChartLike, proofId: string, machine: RepairPolicy): RepairPolicy {
  const proof = (chart.proofs?.alive ?? []).find(a => a.id === proofId);
  const part = proof?.part === undefined ? undefined : (chart.parts ?? []).find(p => p?.id === proof.part);
  return part?.repair === "ask" ? "ask" : machine;
}

/** What a stop of the guard sets on the object (RFC 0004 section 5e): degraded, with this reason. */
export type StopReason = "RepairGaveUp" | "RepairFlapping" | "RepairsPaused";

/**
 * The reason a decision stops automatic repair of an incident, or null when it is no stop: the attempts used up
 * (`RepairGaveUp`), flapping (`RepairFlapping`), the circuit breaker or the owner's pause (`RepairsPaused`).
 */
export function stopReason(d: RepairDecision): StopReason | null {
  if (d.do === "give-up") return "RepairGaveUp";
  if (d.do !== "ask") return null;
  if (d.reason === "flapping") return "RepairFlapping";
  if (d.reason === "circuit-breaker" || d.reason === "paused") return "RepairsPaused";
  return null;
}

/**
 * What the guard loop does for one failing alive proof, now. Pure: every rule of the table, in this order: grace,
 * the proof's repairs, the machine switch and the pause, flapping, the circuit breaker, busy, settle, then each repair
 * of the proof's list in order (allowed, under its daily cap and its three attempts, after its backoff; the attempts
 * used up, once more every six hours: what stood in the way may have gone, and nobody may be there). A repair is
 * allowed when the policy is `auto` and its class is `safe`, or when the policy is `ask` and the owner granted it.
 * The policy is the machine's (`state.policy`), or `ask` for a proof whose part says so (`proofPolicy`).
 * An incident `outdated` (an update due) waits for no grace and is never flapping; every other rule holds.
 */
export function decideRepair(incident: Incident, chart: ChartLike, grants: Pick<GrantsFile, "grants">, history: RepairHistory, state: RepairState, now: number): RepairDecision {
  const proof = (chart.proofs?.alive ?? []).find(a => a.id === incident.proof);
  const grace = proof?.grace ?? REPAIR_RULES.grace;
  if (!incident.outdated && incident.failures < grace) return { do: "wait", until: now, reason: "grace" };
  const list = (proof?.repair ?? []).map(id => (chart.repairs ?? []).find(r => r.id === id)).filter((r): r is Repair => !!r && !state.idle?.includes(r.id));
  const ids = list.map(r => r.id);
  if (!list.length) return { do: "ask", repairs: [], reason: "nothing-declared" };
  if (!state.capOn) return { do: "ask", repairs: ids, reason: "switch-off" };
  if (state.paused) return { do: "ask", repairs: ids, reason: "paused" };
  const day = now - REPAIR_RULES.dayMs;
  // The daily cap and the flapping count one instance (its space and chart, RFC 0020 §11); the circuit breaker, the machine.
  const mine = (x: { chart: string; space?: string }) => x.chart === chart.id && (x.space ?? undefined) === (state.space ?? undefined);
  const opened = history.incidents.filter(i => mine(i) && i.proof === incident.proof && i.at > day).length;
  if (!incident.outdated && opened >= REPAIR_RULES.flapping) return { do: "ask", repairs: ids, reason: "flapping" };
  const recent = history.runs.filter(r => r.at > day);
  if (recent.length >= REPAIR_RULES.circuit) return { do: "ask", repairs: ids, reason: "circuit-breaker", pause: true };
  if (state.busy) return { do: "wait", until: now + 60_000, reason: "busy" };
  if (incident.lastRun) {
    const settle = (repairKind(incident.lastRun.kind)?.settleS ?? 30) * 1000;
    if (now < incident.lastRun.at + settle) return { do: "wait", until: incident.lastRun.at + settle, reason: "settle" };
  }
  const auto = proofPolicy(chart, incident.proof, state.policy) === "auto";
  let tried = false, capped = false, unsafe: Exclude<RepairClass, "safe"> | undefined;
  for (const r of list) {
    const cls = repairClass(r.kind);
    if (!cls) continue;
    const grant = auto ? undefined : grantFor(grants, chart.id, r, state.digests[r.id]);
    if (auto && cls !== "safe") { unsafe ??= cls; continue; }
    if (!auto && !grant) continue;
    const a = incident.attempts[r.id] ?? { count: 0, last: 0 };
    const usedUp = a.count >= REPAIR_RULES.attempts;
    if (usedUp && now < a.last + REPAIR_RULES.laterMs) { tried = true; continue; }
    const cap = repairKind(r.kind)?.dailyCap ?? 6;
    if (recent.filter(x => mine(x) && x.repair === r.id).length >= cap) { capped = true; continue; }
    const due = a.count === 0 || usedUp ? now : a.last + REPAIR_RULES.backoffS[a.count] * 1000;
    if (now < due) return { do: "wait", until: due, reason: "backoff" };
    return { do: "run", repair: r, class: cls, ...(grant ? { grant } : {}), attempt: a.count + 1 };
  }
  if (tried) return { do: "give-up", reason: "RepairGaveUp", condition: "Drifted" };
  if (capped) return { do: "ask", repairs: ids, reason: "daily-cap" };
  if (auto && unsafe) return { do: "ask", repairs: ids, reason: "not-safe", needs: unsafe };
  return { do: "ask", repairs: ids, reason: "not-granted" };
}

// ---------------------------------------------------------------- what the owner agrees to at install

/**
 * Why a repair is asked instead of running by itself: the machine's policy `ask` (every repair, unless the owner
 * gave a standing grant), its class (`person`, `money`, `data`), a part that says `repair: "ask"`, or no `alive` proof names it (the guard never tries it).
 */
export type AskedWhy = Exclude<RepairClass, "safe"> | "policy" | "part" | "no-proof";

/** One repair of a chart as the consent step and `alta template` say it. */
export interface RepairPlanLine {
  id: string;
  kind: RepairKind;
  title: { en: string; fr: string };
  class: RepairClass;
  /** Runs by itself when its proof fails, then is reported (RFC 0004 section 5c). */
  alone: boolean;
  /** Absent when it runs by itself. */
  asked?: AskedWhy;
}

const word = (v: unknown) => String(v ?? "?");
/** A service, a tool, a sign-in or a channel by its id, as a name: "need-claude" → "Claude", "ollama" → "Ollama". */
const name = (v: unknown) => { const w = word(v).replace(/^need-/, ""); return w.charAt(0).toUpperCase() + w.slice(1); };
/** The words of a repair: its `title`, else a sentence from its kind and arguments. */
export function repairWords(r: Repair): { en: string; fr: string } {
  if (r.title?.en && r.title?.fr) return { en: r.title.en, fr: r.title.fr };
  const a = r.args ?? {};
  switch (r.kind) {
    case "service.restart": return { en: `Restart ${name(a.id)}`, fr: `Relancer ${name(a.id)}` };
    case "model.pull": return { en: `Download ${word(a.model)} again`, fr: `Retélécharger ${word(a.model)}` };
    case "runtime.recover": return { en: "Recover the runtime", fr: "Remettre le runtime en marche" };
    case "instructions.restore": return { en: "Put Alta's rules back in the main agent's instructions", fr: "Remettre les règles d'Alta dans les consignes de l'agent principal" };
    case "runtime.link": return { en: "Link Alta to the runtime again", fr: "Relier de nouveau Alta au runtime" };
    case "runtime.rollback": return { en: "Go back to the last version of the runtime that worked", fr: "Revenir à la dernière version du runtime qui marchait" };
    case "runtime.settings": return { en: "Put back the last settings of the runtime that worked", fr: "Remettre les derniers réglages du runtime qui marchaient" };
    case "disk.clean": return { en: "Free disk space (old temporary files, caches, old logs)", fr: "Libérer de la place sur le disque (vieux fichiers temporaires, caches, vieux journaux)" };
    case "automations.follow": return { en: "Give Alta's automations their new text (never one changed by hand)", fr: "Donner leur nouveau texte aux automatisations d'Alta (jamais à une automatisation modifiée à la main)" };
    case "signin.refresh": return { en: `Renew the sign-in to ${name(a.tool)}`, fr: `Renouveler la connexion à ${name(a.tool)}` };
    case "channel.reconnect": return { en: `Reconnect ${name(a.channel)}`, fr: `Reconnecter ${name(a.channel)}` };
    case "automation.rerun": return { en: `Run ${word(a.key)} again`, fr: `Refaire tourner ${word(a.key)}` };
    case "part.reapply": return { en: `Apply ${word(a.part)} again`, fr: `Appliquer ${word(a.part)} de nouveau` };
    case "signin.again": return { en: `Sign in to ${name(a.signin)} again`, fr: `Se reconnecter à ${name(a.signin)}` };
    case "channel.pair": return { en: `Pair ${name(a.channel)} again`, fr: `Appairer ${name(a.channel)} de nouveau` };
    default: return { en: r.id, fr: r.id };
  }
}

/**
 * Is this repair one the chart can run with these answers? Not when every proof that names it is read only for another
 * answer (its `when` on a value), such as the repairs of the runtime that was not chosen. One no proof names is kept.
 */
export function repairUsed(chart: ChartLike, id: string, chosen?: Record<string, unknown>): boolean {
  const proofs = (chart.proofs?.alive ?? []).filter(a => (a.repair ?? []).includes(id));
  return !chosen || !proofs.length || proofs.some(a => !a.when || "need" in a.when || holds(a.when, chosen));
}

/**
 * Each repair of a (bound) chart under the machine's policy: whether it runs by itself, and why not. The rule of
 * `decideRepair`: under `auto`, a `safe` repair of a proof whose policy is `auto` (`proofPolicy`) runs by itself; the
 * rest is asked. A repair named by several proofs runs by itself when one of them allows it. `chosen`: the answers; a
 * repair they leave out (`repairUsed`) is not listed.
 */
export function repairPlan(chart: ChartLike, policy: RepairPolicy, chosen?: Record<string, unknown>): RepairPlanLine[] {
  const alive = chart.proofs?.alive ?? [];
  return (chart.repairs ?? []).filter(r => repairKind(r?.kind) && repairUsed(chart, r.id, chosen)).map(r => {
    const cls = repairClass(r.kind)!;
    const proofs = alive.filter(a => (a.repair ?? []).includes(r.id));
    let asked: AskedWhy | undefined;
    if (policy === "ask") asked = "policy";
    else if (cls !== "safe") asked = cls;
    else if (!proofs.length) asked = "no-proof";
    else if (!proofs.some(a => proofPolicy(chart, a.id, policy) === "auto")) asked = "part";
    return { id: r.id, kind: r.kind, title: repairWords(r), class: cls, alone: !asked, ...(asked ? { asked } : {}) };
  });
}

const ASKED_WORDS: Readonly<Record<AskedWhy, { en: string; fr: string }>> = {
  person: { en: "a person must act", fr: "quelqu'un doit agir" },
  money: { en: "it may cost money", fr: "ça peut coûter de l'argent" },
  data: { en: "it touches the owner's data", fr: "ça touche aux données du propriétaire" },
  part: { en: "its part is always asked", fr: "sa partie demande toujours" },
  "no-proof": { en: "no proof calls for it", fr: "aucune preuve ne l'appelle" },
  policy: { en: "this machine asks before every repair", fr: "cette machine demande avant chaque réparation" },
};

/**
 * The consent step's block (RFC 0004, "How it is shown"), in English and French: "Fixed without asking, and
 * reported", one line per repair that runs by itself, then what is always asked with why. Under the policy `ask`, one
 * heading for all. Empty for a chart with no repair. Two repairs that read the same (the chart's own `restart-ollama`
 * and the Ollama row's `need-ollama-restart`) are one line: the block says what happens, not how many ids do it.
 */
export function repairLines(all: readonly RepairPlanLine[]): { en: string[]; fr: string[] } {
  const out = { en: [] as string[], fr: [] as string[] };
  const seen = new Set<string>();
  const plan = all.filter(r => { const k = `${r.alone}|${r.asked ?? ""}|${r.title.en}`; if (seen.has(k)) return false; seen.add(k); return true; });
  if (!plan.length) return out;
  if (plan.every(r => r.asked === "policy")) {
    out.en.push(`Asked before it runs (${ASKED_WORDS.policy.en}):`, ...plan.map(r => `- ${r.title.en}`));
    out.fr.push(`Demandé avant de tourner (${ASKED_WORDS.policy.fr}) :`, ...plan.map(r => `- ${r.title.fr}`));
    return out;
  }
  const alone = plan.filter(r => r.alone), asked = plan.filter(r => !r.alone);
  if (alone.length) {
    out.en.push("Fixed without asking, and reported:", ...alone.map(r => `- ${r.title.en}`));
    out.fr.push("Réparé sans demander, et signalé :", ...alone.map(r => `- ${r.title.fr}`));
  }
  if (asked.length) {
    out.en.push("Always asked:", ...asked.map(r => `- ${r.title.en}: ${ASKED_WORDS[r.asked!].en}.`));
    out.fr.push("Toujours demandé :", ...asked.map(r => `- ${r.title.fr} : ${ASKED_WORDS[r.asked!].fr}.`));
  }
  return out;
}

// ---------------------------------------------------------------- the sync repair (RFC 0004 lot 4e)

/** The differences of the sync axis a part can be applied again for (RFC 0004 section 2). */
export type SyncReason = "ObjectMissing" | "ObjectModified" | "PartDrift";

/**
 * The class of `part.reapply` for one difference (RFC 0004 section 5b): `safe` only for `ObjectMissing`, when the
 * part's executor is marked `repair: "auto"` (no secret, no pay, never archives: `executorTableProblems`) and the part
 * spends nothing (`spendsModel`: it turns on an automation with `spends: "model"`, then `money`). A changed object
 * (`ObjectModified`) or a drifted part (`PartDrift`) may be a change the owner made on purpose: always `person`.
 */
export function reapplyClass(reason: unknown, executor: { repair?: "auto" } | undefined, spendsModel = false): Exclude<RepairClass, "data"> {
  if (reason !== "ObjectMissing") return "person";
  if (spendsModel) return "money";
  return executor?.repair === "auto" ? "safe" : "person";
}

/** What the guard knows when it decides a sync repair (the machine, not the object). */
export interface ReapplyState {
  /** The machine switch `--allow-repair`. */
  capOn: boolean;
  /** The owner paused every automatic repair. */
  paused: boolean;
  /** The machine's policy; a part that says `repair: "ask"` makes it `ask` for what it created. */
  policy: RepairPolicy;
  /** Automatic runs on the machine in the last 24 h (the circuit breaker, `REPAIR_RULES.circuit`). */
  recentRuns: number;
  /** Why the machine is busy, or null (as `RepairState.busy`). */
  busy?: null | "apply" | "job" | "owner-run";
}

export type ReapplyDecision =
  | { do: "run"; class: "safe" }
  | { do: "wait"; reason: "busy" }
  | { do: "ask"; reason: "not-safe" | "policy" | "switch-off" | "paused" | "circuit-breaker" | "tried"; needs: Exclude<RepairClass, "safe"> };

/**
 * The guard's decision for one object `out-of-sync` (RFC 0004 lot 4e). Pure. It puts back by itself only a missing
 * object of class `safe` (`reapplyClass`), under `auto` for its part, with the switch on, not paused, under the
 * circuit breaker, and **once**: `tried` (a sync repair of this object already ran in the last 24 h) makes it a
 * request, so a missing object is put back once, then reported to the owner as a todo. Everything else is asked.
 */
export function decideReapply(o: { reason: unknown; class: Exclude<RepairClass, "data">; partAsks?: boolean; tried?: boolean }, state: ReapplyState): ReapplyDecision {
  const needs: Exclude<RepairClass, "safe"> = o.class === "safe" ? "person" : o.class;
  if (o.reason !== "ObjectMissing" || o.class !== "safe") return { do: "ask", reason: "not-safe", needs };
  if (state.policy !== "auto" || o.partAsks) return { do: "ask", reason: "policy", needs };
  if (o.tried) return { do: "ask", reason: "tried", needs };
  if (!state.capOn) return { do: "ask", reason: "switch-off", needs };
  if (state.paused) return { do: "ask", reason: "paused", needs };
  if (state.recentRuns >= REPAIR_RULES.circuit) return { do: "ask", reason: "circuit-breaker", needs };
  if (state.busy) return { do: "wait", reason: "busy" };
  return { do: "run", class: "safe" };
}

/** The repair id of the sync repair of one part, as the journal names it: `reapply-<part id>`, cut to a repair id. */
export const reapplyId = (part: string) => `reapply-${part}`.slice(0, 41).replace(/-+$/, "");
