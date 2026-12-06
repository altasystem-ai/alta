// Repairs of alta.chart/0.1 (docs/standards/alta-chart-0.1.md §13): the closed list of repair kinds a chart may
// declare, and which of them the owner may allow to run without being asked each time (a standing grant). Pure.

export type RepairKind =
  | "service.restart" | "model.pull" | "signin.refresh" | "runtime.recover" | "automation.rerun" | "channel.reconnect"
  | "part.reapply" | "signin.again" | "channel.pair";

export interface RepairKindInfo {
  kind: RepairKind;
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
 * be granted. signin.refresh and channel.reconnect stay "not-yet" until a real command of each tool was verified;
 * automation.rerun is always asked (a run may cost a model call).
 */
export const REPAIR_KINDS: readonly RepairKindInfo[] = [
  { kind: "service.restart", executor: "service.restart", grant: "yes", args: ["id"], settleS: 30, dailyCap: 6 },
  { kind: "model.pull", executor: "model.pull", grant: "yes", args: ["model"], settleS: 30, dailyCap: 6 },
  { kind: "runtime.recover", executor: "runtime.recover", grant: "yes", args: [], settleS: 30, dailyCap: 6 },
  { kind: "signin.refresh", executor: "signin.refresh", grant: "not-yet", args: ["tool"], settleS: 30, dailyCap: 6 },
  { kind: "channel.reconnect", executor: "channel.reconnect", grant: "not-yet", args: ["channel"], settleS: 30, dailyCap: 6 },
  { kind: "automation.rerun", executor: "automation.run", grant: "never", args: ["key"], settleS: 30, dailyCap: 1 },
  { kind: "part.reapply", executor: "part", grant: "never", args: ["part"], settleS: 30, dailyCap: 6 },
  { kind: "signin.again", executor: "signin", grant: "never", args: ["signin"], settleS: 30, dailyCap: 6 },
  { kind: "channel.pair", executor: "channel.pair-approve", grant: "never", args: ["channel"], settleS: 30, dailyCap: 6 },
];
export const REPAIR_KIND_IDS: readonly string[] = REPAIR_KINDS.map(r => r.kind);
export const repairKind = (k: unknown) => REPAIR_KINDS.find(r => r.kind === k);
export const grantable = (k: unknown) => repairKind(k)?.grant === "yes";

/** A repair a chart declares. */
export interface Repair { id: string; kind: RepairKind; args?: Record<string, string | number | boolean>; title?: { en?: string; fr?: string }; suggest?: boolean }

// ---------------------------------------------------------------- standing grants (alta.grants/0.1)

export const GRANTS_SCHEMA = "alta.grants/0.1";

/** One standing yes: one repair id of one chart, for the declaration it had when the owner ticked the box. */
export interface Grant {
  id: string;
  chart: string;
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
    for (const k of Object.keys(r)) if (!["id", "chart", "repair", "kind", "digest", "grantedAt", "expiresAt"].includes(k)) p.push(`${at}: unknown key ${k}`);
    if (!GRANT_ID.test(String(r.id))) p.push(`${at}.id: g_ and letters or digits`);
    if (!CHART_ID.test(String(r.chart))) p.push(`${at}.chart: a chart id`);
    if (!REPAIR_ID.test(String(r.repair))) p.push(`${at}.repair: a repair id`);
    if (!grantable(r.kind)) p.push(`${at}.kind: ${String(r.kind)} cannot be granted (${REPAIR_KINDS.filter(k => k.grant === "yes").map(k => k.kind).join(", ")})`);
    if (!SHA256.test(String(r.digest))) p.push(`${at}.digest: a sha256`);
    if (typeof r.grantedAt !== "string" || Number.isNaN(Date.parse(r.grantedAt))) p.push(`${at}.grantedAt: a date`);
    if (r.expiresAt !== undefined && r.expiresAt !== null) p.push(`${at}.expiresAt: null (a grant lasts until it is revoked)`);
    const key = `${r.chart}/${r.repair}`;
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
  proofs?: { alive?: AliveLike[] };
}
export interface AliveLike { id: string; grace?: number; repair?: string[] }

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

/** The owner's grant for this repair of this chart, if it still holds (same kind, same digest, grantable). */
export function grantFor(grants: Pick<GrantsFile, "grants">, chartId: string, repair: Repair, digest: string | undefined): Grant | undefined {
  return grants.grants.find(g => g.chart === chartId && g.repair === repair.id && g.kind === repair.kind && grantable(g.kind) && !!digest && g.digest === digest);
}

// ---------------------------------------------------------------- the decision (decideRepair)

/** The decision table (docs/standards/alta-chart-0.1.md §13), in one place. */
export const REPAIR_RULES = {
  /** Failures in a row before an incident opens, when the proof gives no `grace`. */
  grace: 2,
  /** The delay before each attempt of a repair: at once, 1 minute after the first, 5 minutes after the second. */
  backoffS: [0, 60, 300] as readonly number[],
  attempts: 3,
  /** Incidents of one proof in 24 h before automatic repair of it stops. */
  flapping: 3,
  /** Automatic runs on the machine in 24 h before every automatic repair is paused. */
  circuit: 10,
  dayMs: 24 * 3600 * 1000,
} as const;

/** An open incident: an alive proof failed `grace` times in a row. It closes only when the proof passes again. */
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
}
/** What happened before, read from the ledger and the guard's state. */
export interface RepairHistory {
  /** Automatic runs: one per run, on this machine. */
  runs: { at: number; chart: string; repair: string; kind: RepairKind }[];
  /** Incidents opened (this one included), per proof. */
  incidents: { at: number; chart: string; proof: string }[];
}
export interface RepairState {
  /** The machine switch `--allow-repair`. */
  capOn: boolean;
  /** The owner paused every automatic repair (grants.json `paused`). */
  paused: boolean;
  /** Why the machine is busy, or null: an apply holds the engine's lock, a job of the chart runs, the owner has a run open on the same target. */
  busy: null | "apply" | "job" | "owner-run";
  /** sha256 of grantSubject(chart, repair id), per repair id of the chart. */
  digests: Record<string, string>;
}

export type RepairDecision =
  | { do: "run"; repair: Repair; grant: Grant; attempt: number }
  | { do: "wait"; until: number; reason: "grace" | "settle" | "backoff" | "busy" }
  | { do: "ask"; repairs: string[]; reason: "not-granted" | "nothing-declared" | "switch-off" | "paused" | "flapping" | "daily-cap" | "circuit-breaker"; pause?: true }
  | { do: "give-up"; reason: "RepairGaveUp"; condition: "Drifted" };

/** The incident after one reading of the proof: null when it passes (the only success), else one more failure. */
export function nextIncident(prev: Incident | null, chart: string, proof: string, passed: boolean, now: number): Incident | null {
  if (passed) return null;
  return prev ? { ...prev, failures: prev.failures + 1 } : { chart, proof, openedAt: now, failures: 1, attempts: {} };
}

/**
 * What the guard loop does for one failing alive proof, now. Pure: every rule of the table, in this order: grace,
 * the proof's repairs, the machine switch and the pause, flapping, the circuit breaker, busy, settle, then each repair
 * of the proof's list in order (granted, under its daily cap and its three attempts, after its backoff).
 */
export function decideRepair(incident: Incident, chart: ChartLike, grants: Pick<GrantsFile, "grants">, history: RepairHistory, state: RepairState, now: number): RepairDecision {
  const proof = (chart.proofs?.alive ?? []).find(a => a.id === incident.proof);
  const grace = proof?.grace ?? REPAIR_RULES.grace;
  if (incident.failures < grace) return { do: "wait", until: now, reason: "grace" };
  const list = (proof?.repair ?? []).map(id => (chart.repairs ?? []).find(r => r.id === id)).filter((r): r is Repair => !!r);
  const ids = list.map(r => r.id);
  if (!list.length) return { do: "ask", repairs: [], reason: "nothing-declared" };
  if (!state.capOn) return { do: "ask", repairs: ids, reason: "switch-off" };
  if (state.paused) return { do: "ask", repairs: ids, reason: "paused" };
  const day = now - REPAIR_RULES.dayMs;
  const opened = history.incidents.filter(i => i.chart === chart.id && i.proof === incident.proof && i.at > day).length;
  if (opened >= REPAIR_RULES.flapping) return { do: "ask", repairs: ids, reason: "flapping" };
  const recent = history.runs.filter(r => r.at > day);
  if (recent.length >= REPAIR_RULES.circuit) return { do: "ask", repairs: ids, reason: "circuit-breaker", pause: true };
  if (state.busy) return { do: "wait", until: now + 60_000, reason: "busy" };
  if (incident.lastRun) {
    const settle = (repairKind(incident.lastRun.kind)?.settleS ?? 30) * 1000;
    if (now < incident.lastRun.at + settle) return { do: "wait", until: incident.lastRun.at + settle, reason: "settle" };
  }
  let tried = false, capped = false;
  for (const r of list) {
    const grant = grantFor(grants, chart.id, r, state.digests[r.id]);
    if (!grant) continue;
    const a = incident.attempts[r.id] ?? { count: 0, last: 0 };
    if (a.count >= REPAIR_RULES.attempts) { tried = true; continue; }
    const cap = repairKind(r.kind)?.dailyCap ?? 6;
    if (recent.filter(x => x.chart === chart.id && x.repair === r.id).length >= cap) { capped = true; continue; }
    const due = a.count === 0 ? now : a.last + REPAIR_RULES.backoffS[a.count] * 1000;
    if (now < due) return { do: "wait", until: due, reason: "backoff" };
    return { do: "run", repair: r, grant, attempt: a.count + 1 };
  }
  if (tried) return { do: "give-up", reason: "RepairGaveUp", condition: "Drifted" };
  if (capped) return { do: "ask", repairs: ids, reason: "daily-cap" };
  return { do: "ask", repairs: ids, reason: "not-granted" };
}
