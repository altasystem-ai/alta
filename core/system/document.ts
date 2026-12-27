// The state document of a machine, alta.system/1 (RFC 0004 §2 and §4): what is seen, per installed chart and per
// object, on two axes, sync (does what is seen match what is wanted?) and health (does it work?). The apps built on the
// engine and the command line read it; an interface never computes a state, it shows the document's.
// This module is the format, pure: the types, the one state shape, the table from the conditions of alta-chart §14
// to health, the roll-up of a release, the object ids and `checkSystem`. No disk, no clock, no network: the server
// builds the document (server/system/document.mjs) from the release records, the guard's readings and `observe`.

import { CHART_ID } from "../charts/catalog";
import { CONDITION_REASONS, type ConditionReason, type ConditionState } from "../charts/conditions";
import { REPAIR_KIND_IDS, type RepairKind } from "../charts/repairs";
import { isVersion } from "../charts/semver";
import { chartSegment, isProjectId, PROJECT_TITLE_MAX } from "../projects/project";
import { chartMainRole, chartRequires, chartRoles, chartScope, DEFAULT_SPACE, MAIN_AGENT, mainHolder, DEFAULT_SPACE_TITLE, isOneLine, isRole, isScope, isSpaceId, MACHINE_SCOPE, MAX_TALK, SPACE_TITLE_MAX, TALK_FOR, TALK_ID, type Talk } from "../spaces/spaces";
import { phonesProblems, type SystemPhone } from "../phones/phone";
import { ownerVoiceProblems, type SystemOwnerVoice } from "./owner-voice";
import { connectionsProblems, instanceRef, setupProblems, type SystemConnection, type SystemSetup } from "./connections";
import { defaultsProblems, type SystemDefault } from "./defaults";
import { BLOCK_KEY, BLOCK_REASONS, BLOCK_STATES, type BlockReason, type BlockState } from "../knowledge/profile";

export const SYSTEM_FORMAT = "alta.system/1";

// ---------------------------------------------------------------- closed lists

export const SYNC_STATUSES = ["synced", "out-of-sync", "unknown"] as const;
export type SyncStatus = (typeof SYNC_STATUSES)[number];

export const HEALTH_STATUSES = ["healthy", "progressing", "degraded", "missing", "unknown"] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];

/** The machine's repair policy (RFC 0004 §5a): `auto` when `system.toml` says nothing. */
export const REPAIR_POLICIES = ["auto", "ask"] as const;
export type RepairPolicy = (typeof REPAIR_POLICIES)[number];
export const DEFAULT_REPAIR_POLICY: RepairPolicy = "auto";

/**
 * Where the guard tells the owner outside the apps (alta-chart §13, "Telling"; RFC 0004 §5h), read from the owner's
 * alert file (`~/.config/alta/alert.json`, what the engine's sender `pulse.py tell` reads): `ready` when the sender can
 * use it, with `provider` the id of the provider it goes with (an open list: `telegram`…); `none` when there is no alert
 * channel (nothing leaves the machine: the messages exist only in the apps and the journal); `unusable` when
 * the file is there but the sender would refuse it (not mode 600, unreadable, a token in it, a field missing), with
 * `provider` when the file names one. Never the destination, never where the token is kept. Its words: `alertWords`
 * (core/system/titles.ts).
 */
export const ALERT_STATUSES = ["ready", "none", "unusable"] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];
export interface Alert { status: AlertStatus; provider?: string }
/** A provider id in `alert.provider`: the id of a row of the provider table, or of a channel the sender knows. */
export const ALERT_PROVIDER_ID = /^[a-z][a-z0-9-]{0,31}$/;

export const OBJECT_KINDS = ["agent", "skill", "automation", "connection", "proof"] as const;
export type ObjectKind = (typeof OBJECT_KINDS)[number];

/** What `observe` can return with no owner label (RFC 0004 §3): shown, never repaired nor deleted. */
export const OUTSIDE_KINDS = ["agent", "skill", "automation"] as const;
export type OutsideKind = (typeof OUTSIDE_KINDS)[number];

/** What a todo needs (RFC 0004 §5b): the three cases that are always a request, even under `auto`. */
export const TODO_NEEDS = ["person", "money", "data"] as const;
export type TodoNeed = (typeof TODO_NEEDS)[number];

/** The reasons of a difference (RFC 0004 §2, "Reason (new)"). */
export const SYNC_REASONS = ["ObjectMissing", "ObjectModified", "ObjectExtra", "PartDrift", "NotObserved"] as const;
export type SyncReason = (typeof SYNC_REASONS)[number];

/** The reasons of a health the runtime's answer gives: an automation whose last run failed. */
export const RUN_REASONS = ["LastRunFailed"] as const;
export type RunReason = (typeof RUN_REASONS)[number];

/** Every reason the document may carry: the closed list of alta-chart §14, the reasons of a difference and of a run. */
export const SYSTEM_REASONS: readonly Reason[] = [...CONDITION_REASONS, ...SYNC_REASONS, ...RUN_REASONS];
export type Reason = ConditionReason | SyncReason | RunReason;

/**
 * What a proof object's local id starts with: the proof's role (`alive/<id>`, `ready/<n>`, `installed/<n>`, n from
 * 1 in the chart's order) or `part/<part id>`, a part read by its `check` mode. Only a part has a sync axis.
 */
export const PROOF_ROLES = ["alive", "ready", "installed", "part"] as const;
export type ProofRole = (typeof PROOF_ROLES)[number];

/** The `result` of a journal line (`actions.jsonl`, alta-chart §13, RFC 0004 §5g). */
export const REPAIR_RESULTS = ["ran", "failed", "fixed", "asked", "gave-up", "paused", "todo", "told"] as const;
export type RepairResult = (typeof REPAIR_RESULTS)[number];

// ---------------------------------------------------------------- shapes

/** Words in English and French. */
export type Text = { en: string; fr: string };

/** The one state shape (RFC 0004 §2), for the apps and the command line. */
export type State =
  | { type: "sync"; status: SyncStatus; reason?: Reason; message?: string; since: string }
  | { type: "health"; status: HealthStatus; reason?: Reason; message?: string; since: string };
export type SyncState = Extract<State, { type: "sync" }>;
export type HealthState = Extract<State, { type: "health" }>;

/** The two axes of an object flattened (RFC 0004 §4): reason, message and since of the axis that is not fine. */
export interface ObjectState {
  sync?: SyncStatus;
  health: HealthStatus;
  reason?: Reason;
  message?: string;
  since: string;
}

/** A compared field (present or not, `on` or `off`, a version): never a value, a file, a secret, an account or a model. */
export type Compared = boolean | string;

export interface LastRun { at: string; ok: boolean | "unknown" }
export interface LastRepair { at: string; repair: string; kind: RepairKind; result: RepairResult }

export interface SystemObject extends ObjectState {
  kind: ObjectKind;
  /** `<target>/<space or machine>/<chart>/<kind>/<local id>`: unique across machines. */
  id: string;
  title: Text;
  /** One sentence on what it does, when its chart gives one (an agent's `summary`, alta-chart-extensions-0.2 §9). */
  summary?: Text;
  wanted?: Compared;
  seen?: Compared;
  lastRun?: LastRun;
  /** When this object was last read. */
  readAt?: string;
  /** The chart's repairs that can be tried for it. */
  repairs?: string[];
  lastRepair?: LastRepair;
}

export interface SystemRelease {
  chart: string;
  /** The space of the instance, or `machine` (RFC 0020 §3). */
  space: string;
  /** The project of a project instance (RFC 0029 §8): a project of its space; never its path. */
  project?: string;
  version: string;
  revision: number;
  pinned?: true;
  /** The revision the runtime's objects carry, when it is not `revision`. */
  observedRevision?: number;
  /** The machine this release is on (the document's, today). */
  target: string;
  /** The worst of its objects' (`rollUp`). */
  sync: SyncStatus;
  health: HealthStatus;
  objects: SystemObject[];
  /** A bundle's members (RFC 0037): each chart it lists, and its instance's axes here, or `installed: false`. */
  members?: SystemMember[];
}

/** A member of a bundle as the machine's document says it (RFC 0037 §3.2): its instance's axes, read, never computed by a page. */
export interface SystemMember { chart: string; optional?: true; installed: boolean; version?: string; sync?: SyncStatus; health?: HealthStatus }

/**
 * The members of a bundle release, from the other releases of the document: each member's instance in the bundle's
 * space (or the machine scope), its version and axes; `installed: false` when the machine has none.
 */
export function bundleMemberStates(members: readonly { id: string; optional?: boolean }[], space: string, releases: readonly Pick<SystemRelease, "chart" | "space" | "project" | "version" | "sync" | "health">[]): SystemMember[] {
  return members.map(m => {
    const r = releases.find(x => x.chart === m.id && x.project === undefined && (x.space === space || x.space === MACHINE_SCOPE));
    return { chart: m.id, ...(m.optional ? { optional: true as const } : {}), ...(r ? { installed: true, version: r.version, sync: r.sync, health: r.health } : { installed: false }) };
  });
}

export interface OutsideObject { kind: OutsideKind; id: string; name?: string }

/**
 * One thing left to do (section 6). `objects`: the ids of the release's objects that make it a todo (what is missing,
 * modified or failing), in the document's order; absent when no object does (a value, an unfinished step).
 */
export interface Todo { chart: string; space: string; project?: string; step: string; title: Text; why: Reason; /** Its last run failed: what the program said, one line, as an object's `message`. */ message?: string; needs: TodoNeed; objects?: string[]; /** The connection it is about (RFC 0031 §4): an id of `connections`. */ connection?: string }

/** A project of a space, as the machine's document says it (RFC 0029 §8): its id, its title, the worst of its instances'; never its path. */
export interface SystemProject { id: string; title: string; sync: SyncStatus; health: HealthStatus }

/**
 * Who holds a role in a space: an agent of a release of that space, or the machine chart's main agent (`agent: "main"`,
 * a release of the machine scope, RFC 0032). `through`: the release of the space whose agent of that role works as the
 * main agent (its `space.main`): the main agent's directing is on.
 */
export interface RoleHolder { chart: string; agent: string; through?: string }
/** A space of the machine (RFC 0020 §11): its axes, the worst of its releases', who holds each role, what is missing. */
export interface SystemSpace {
  id: string;
  /** The owner's own name for it, as written. */
  title: string;
  sync: SyncStatus;
  health: HealthStatus;
  roles: Record<string, RoleHolder>;
  /** A role an instance requires and no instance of the space holds. */
  missing?: { chart: string; role: string }[];
  /** A role an instance requires that the main agent holds with no release giving it its work (no `through`, RFC 0032). */
  idle?: { chart: string; role: string }[];
  /** What the space knows (RFC 0021, alta-knowledge-0.1 §9): the states of its blocks and counts, never a text. */
  knowledge?: SpaceKnowledge;
  /** Its channel groups as the spaces file names them (alta-spaces-0.1 §3): never a group's address. */
  talk?: Talk[];
  /** Its projects (RFC 0029 §8): each one's axes the worst of its project instances' (`unknown` with none). */
  projects?: SystemProject[];
}

/** The ways a space's documents are searched (alta-knowledge-0.1 §4). */
export const KNOWLEDGE_SEARCH = ["words", "meaning"] as const;
/** The providers a space's search by meaning may use (the embeddings providers, alta-chart-extensions-0.2 §4a). */
export const MEANING_PROVIDERS = ["ollama", "openai", "voyage"] as const;
/** One block of a space's profile, as the machine's document says it: its state, never its text. */
export interface SpaceBlock { key: string; title: Text; scope: "space" | "chart"; state: BlockState; change?: true; reason?: BlockReason; since: string }
/** The knowledge of a space (alta-knowledge-0.1 §9): built by the server from the profile and the index. */
export interface SpaceKnowledge {
  blocks: SpaceBlock[];
  documents: { total: number; stale: number; disputed: number; bytes: number };
  search: (typeof KNOWLEDGE_SEARCH)[number];
  /**
   * With `search: "meaning"`: the provider that makes its vectors (the need `embeddings`), since when, and how many
   * documents still wait to be indexed (alta-knowledge-0.1 §4).
   */
  meaning?: { provider: (typeof MEANING_PROVIDERS)[number]; since?: string; pending: number };
  /** A limit of the space is reached: an agent's new document is refused (alta-knowledge-0.1 §5). */
  full?: true;
}

export interface SystemDocument {
  format: typeof SYSTEM_FORMAT;
  /** When it was computed. */
  at: string;
  /** The machine's name. */
  target: string;
  repair: RepairPolicy;
  /** Where the guard tells the owner outside the apps. */
  alert: Alert;
  /** The spaces of the machine, `default` first (RFC 0020 §11). */
  spaces: SystemSpace[];
  releases: SystemRelease[];
  outside?: OutsideObject[];
  todo: Todo[];
  /** Every connection known here (RFC 0031 §4): channels, sources, accounts; connected, available or to come. */
  connections: SystemConnection[];
  /** The first setup of the machine (RFC 0031 §5). */
  setup: SystemSetup;
  /** The phones paired to the machine's runtime (RFC 0036); absent when it reaches none or cannot tell. */
  phones?: SystemPhone[];
  /** What this machine knows of the owner's voice (RFC 0082); absent on a machine that does not say. */
  ownerVoice?: SystemOwnerVoice;
  /** The machine's default provider of each kind of account, who follows it and who keeps their own (RFC 0031 §6). */
  defaults: SystemDefault[];
}
export type { SystemConnection, SystemDefault, SystemSetup };

/** The spaces of a machine where the owner never made one: `default`, with its title. */
export const DEFAULT_SPACES: readonly { id: string; title: string }[] = [{ id: DEFAULT_SPACE, title: DEFAULT_SPACE_TITLE.en }];

/** A document with nothing installed yet. `spaces`: the spaces file's ids and titles (`default` alone when absent). */
export const emptyDocument = (target: string, at: string, repair: RepairPolicy = DEFAULT_REPAIR_POLICY, alert: Alert = { status: "none" }, spaces: readonly { id: string; title: string }[] = DEFAULT_SPACES): SystemDocument =>
  ({ format: SYSTEM_FORMAT, at, target, repair, alert, spaces: spaceRows(spaces, [], []), releases: [], todo: [], connections: [], setup: { done: false, steps: 0, left: 0 }, defaults: [] });

// ---------------------------------------------------------------- spaces (RFC 0020)

/**
 * The scope of a release: its record's `space` when it says one, else the chart's scope (`default` for a chart of space
 * scope, `machine` otherwise), as a record written before spaces existed is read.
 */
export function releaseScope(chart: { kind?: unknown; space?: unknown } | null | undefined, record?: { space?: unknown } | null): string {
  if (isScope(record?.space)) return record!.space as string;
  return chartScope(chart ?? {}) === "space" ? DEFAULT_SPACE : MACHINE_SCOPE;
}

/**
 * The document's `spaces`, from the spaces file (ids and titles, in its order, `default` first) and the releases with
 * their charts: each space's axes are the worst of its releases' (`unknown` with none), its roles who holds each role an
 * instance of it declares (the first, in the order of the releases), and `missing` each role an instance requires and
 * no other instance of the space holds.
 */
type SpaceIn = { id: string; title: string; talk?: readonly Talk[]; projects?: readonly { id: string; title: string }[] };
export function spaceRows(
  spaces: readonly SpaceIn[],
  releases: readonly (Pick<SystemRelease, "chart" | "space" | "sync" | "health"> & { project?: string })[],
  charts: readonly { id: string; space?: unknown }[],
): SystemSpace[] {
  const list: readonly SpaceIn[] = spaces.some(x => x.id === DEFAULT_SPACE) ? spaces : [...DEFAULT_SPACES, ...spaces];
  const ordered = [...list.filter(x => x.id === DEFAULT_SPACE), ...list.filter(x => x.id !== DEFAULT_SPACE)];
  const chartOf = (id: string) => charts.find(c => c.id === id);
  return ordered.map(({ id, title, talk, projects }) => {
    const mine = releases.filter(r => r.space === id);
    const roles: Record<string, RoleHolder> = {};
    // The machine chart's main agent holds its role of `default` first (RFC 0032 §2).
    const main = mainHolder(releases.filter(r => r.space === MACHINE_SCOPE).map(r => chartOf(r.chart) as never), id);
    for (const [role, agent] of Object.entries(chartRoles(main ?? {}))) roles[role] = { chart: main!.id, agent };
    for (const r of mine) for (const [role, agent] of Object.entries(chartRoles(chartOf(r.chart) ?? {}))) {
      if (!Object.hasOwn(roles, role)) roles[role] = { chart: r.chart, agent };
      else if (roles[role].agent === MAIN_AGENT && !roles[role].through && chartMainRole(chartOf(r.chart) ?? {}) === role) roles[role] = { ...roles[role], through: r.chart };
    }
    // A chart installed in several projects of the space says a missing role once.
    const missing = mine.flatMap(r => chartRequires(chartOf(r.chart) ?? {}).filter(role => !Object.hasOwn(roles, role) || roles[role].chart === r.chart).map(role => ({ chart: r.chart, role })))
      .filter((m, i, all) => all.findIndex(x => x.chart === m.chart && x.role === m.role) === i);
    const idle = mine.flatMap(r => chartRequires(chartOf(r.chart) ?? {}).filter(role => roles[role]?.agent === MAIN_AGENT && !roles[role].through).map(role => ({ chart: r.chart, role })));
    return { id, title, sync: worstSync(mine.map(r => r.sync)), health: worstHealth(mine.map(r => r.health)), roles, ...(missing.length ? { missing } : {}), ...(idle.length ? { idle } : {}),
      ...(talk?.length ? { talk: talk.map(g => ({ id: g.id, title: g.title, provider: g.provider, for: g.for })) } : {}),
      // Its projects (RFC 0029 §8): the id and title only, never the path; the axes the worst of their instances'.
      ...(projects?.length ? { projects: projects.map(p => { const of = mine.filter(r => r.project === p.id); return { id: p.id, title: p.title, sync: worstSync(of.map(r => r.sync)), health: worstHealth(of.map(r => r.health)) }; }) } : {}) };
  });
}

// ---------------------------------------------------------------- the conditions of alta-chart §14 → health

/** The table of RFC 0004 §2: the ten condition states stay what an install uses; health is derived from them. */
export const CONDITION_HEALTH: Readonly<Record<ConditionState, HealthStatus>> = {
  Ready: "healthy",
  Planned: "progressing", Running: "progressing", Repairing: "progressing", NeedsInput: "progressing", Blocked: "progressing",
  Drifted: "degraded", Failed: "degraded",
  Unknown: "unknown", Unsupported: "unknown",
};
export const healthOf = (state: ConditionState): HealthStatus => CONDITION_HEALTH[state];

// ---------------------------------------------------------------- roll-up

/** The orders of the roll-up (RFC 0004 §2): the first that appears wins. */
export const SYNC_WORST_FIRST: readonly SyncStatus[] = ["out-of-sync", "unknown", "synced"];
export const HEALTH_WORST_FIRST: readonly HealthStatus[] = ["degraded", "missing", "progressing", "unknown", "healthy"];

/** The worst of several sync statuses; `unknown` when there are none (nothing was read). */
export function worstSync(list: readonly (SyncStatus | undefined)[]): SyncStatus {
  return SYNC_WORST_FIRST.find(s => list.includes(s)) ?? "unknown";
}
/** The worst of several health statuses; `unknown` when there are none (nothing was read). */
export function worstHealth(list: readonly (HealthStatus | undefined)[]): HealthStatus {
  return HEALTH_WORST_FIRST.find(s => list.includes(s)) ?? "unknown";
}

/**
 * A release's axes: the worst of its objects'. An object with no sync (an `alive` or `ready` proof) counts for health
 * only. An agent, a skill or an automation that was read, is as wanted, and that nothing proves yet (`unknown` with no
 * reason: no proof names it, it never ran) says nothing of the release's health when another object does. An
 * `observedRevision` lower than `revision` (an upgrade or a rollback under way) counts as `progressing`.
 */
export function rollUp(release: Pick<SystemRelease, "revision" | "observedRevision"> & { objects: readonly (Pick<SystemObject, "sync" | "health"> & Partial<Pick<SystemObject, "kind" | "reason">>)[] }): { sync: SyncStatus; health: HealthStatus } {
  const moving = release.observedRevision !== undefined && release.observedRevision < release.revision;
  const silent = (o: (typeof release.objects)[number]) =>
    o.health === "unknown" && o.sync === "synced" && !o.reason && (o.kind === "agent" || o.kind === "skill" || o.kind === "automation");
  return {
    sync: worstSync(release.objects.map(o => o.sync)),
    health: worstHealth([...release.objects.filter(o => !silent(o)).map(o => o.health), ...(moving ? ["progressing" as const] : [])]),
  };
}

/** A release with its axes computed from its objects. */
export function withAxes<R extends Omit<SystemRelease, "sync" | "health">>(release: R): R & { sync: SyncStatus; health: HealthStatus } {
  return { ...release, ...rollUp(release) };
}

const syncFine = (s: SyncState | undefined) => !s || s.status === "synced";
const healthFine = (h: HealthState) => h.status === "healthy";

/**
 * The two states of an object flattened into its fields (RFC 0004 §4): `sync` and `health` are the two statuses;
 * `reason`, `message` and `since` are those of the axis that is not fine, health first when both are not. When both
 * are fine, `since` is the later of the two (when the object last changed).
 */
export function objectState(sync: SyncState | undefined, health: HealthState): ObjectState {
  const from: State = !healthFine(health) ? health : !syncFine(sync) ? sync! : (sync && Date.parse(sync.since) > Date.parse(health.since) ? sync : health);
  return {
    ...(sync ? { sync: sync.status } : {}),
    health: health.status,
    ...(from.reason ? { reason: from.reason } : {}),
    ...(from.message ? { message: from.message } : {}),
    since: from.since,
  };
}

// ---------------------------------------------------------------- object ids

/** A machine's name (RFC 0004 §8, the grammar of alta-runtime §3.1). */
export const TARGET_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** One segment of a local id: an agent id, an automation key, a skill id, a need id, a proof id or number. */
const LOCAL_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;

/**
 * `<target>/<space or machine>/<chart>/<kind>/<local id>`; a project instance's names its project in the chart's
 * segment, `<chart>@<project>` (RFC 0029 §8). A proof's local id is `<role>/<id>` (`proofLocalId`).
 */
export function objectId(target: string, scope: string, chart: string, kind: ObjectKind, local: string, project?: string): string {
  return `${target}/${scope}/${project ? `${chart}@${project}` : chart}/${kind}/${local}`;
}
/** The local id of a proof object: `alive/<id>`, `ready/<n>`, `installed/<n>` (n from 1) or `part/<part id>`. */
export const proofLocalId = (role: ProofRole, id: string | number) => `${role}/${id}`;

export interface ObjectIdParts { target: string; scope: string; chart: string; kind: ObjectKind; local: string; role?: ProofRole; project?: string }

/** The parts of an object id, or null when it does not follow the grammar. */
export function parseObjectId(id: unknown): ObjectIdParts | null {
  if (typeof id !== "string") return null;
  const [target, scope, seg, kind, ...rest] = id.split("/");
  const cs = chartSegment(seg);
  if (!TARGET_ID.test(target ?? "") || !isScope(scope) || !cs || !CHART_ID.test(cs.chart) || !(OBJECT_KINDS as readonly string[]).includes(kind ?? "")) return null;
  // A project instance is in a space, never in the machine scope.
  if (cs.project !== undefined && scope === MACHINE_SCOPE) return null;
  const { chart } = cs, project = cs.project !== undefined ? { project: cs.project } : {};
  if (!rest.length || !rest.every(s => LOCAL_SEGMENT.test(s))) return null;
  if (kind === "proof") {
    if (rest.length !== 2 || !(PROOF_ROLES as readonly string[]).includes(rest[0])) return null;
    if ((rest[0] === "ready" || rest[0] === "installed") && !/^[1-9][0-9]{0,3}$/.test(rest[1])) return null;
    return { target, scope, chart, kind, local: rest.join("/"), role: rest[0] as ProofRole, ...project };
  }
  if (rest.length !== 1) return null;
  return { target, scope, chart, kind: kind as ObjectKind, local: rest[0], ...project };
}

/** Whether an object has a sync axis: every kind, except a proof that is not a part's (`alive`, `ready`, `installed`). */
export const hasSync = (kind: ObjectKind, role?: ProofRole) => kind !== "proof" || role === "part";

// ---------------------------------------------------------------- todo steps

/**
 * A step id of the install plan (`installPlan`, core/charts/plan.ts) a todo may name (RFC 0004 §6): `need-<id>`, `value-<id>`, `part-<id>` (with
 * `part-bind-need-<id>` and `part-main`), `signin-<sign-in id>` and `ready-<n>`.
 */
export const TODO_STEP = /^(?:(?:need|value|part|signin)-[a-z0-9][a-z0-9-]{0,63}|ready-[1-9][0-9]{0,3}|project)$/;
export const isTodoStep = (s: unknown): s is string => typeof s === "string" && TODO_STEP.test(s);

// ---------------------------------------------------------------- checkSystem

/** One problem of a document; `rule` is a rule id `system.*` (RFC 0004, "Rules"). */
export interface SystemProblem { rule: SystemRule; field: string; msg: string }
/** The most objects one todo names. */
export const TODO_OBJECTS_MAX = 64;
export const SYSTEM_RULES = ["system.format", "system.key", "system.status", "system.id", "system.todo-step", "system.diff", "system.space", "system.project", "system.connection", "system.setup", "system.defaults", "system.phone", "system.owner-voice"] as const;
export type SystemRule = (typeof SYSTEM_RULES)[number];
export const formatSystemProblem = (p: SystemProblem) => `${p.field || "document"}: ${p.msg} (${p.rule})`;

const KEYS = {
  document: ["format", "at", "target", "repair", "alert", "spaces", "releases", "outside", "todo", "connections", "setup", "defaults", "phones", "ownerVoice"],
  space: ["id", "title", "sync", "health", "roles", "missing", "idle", "knowledge", "talk", "projects"],
  project: ["id", "title", "sync", "health"],
  talk: ["id", "title", "provider", "for"],
  knowledge: ["blocks", "documents", "search", "meaning", "full"],
  block: ["key", "title", "scope", "state", "change", "reason", "since"],
  documents: ["total", "stale", "disputed", "bytes"],
  holder: ["chart", "agent", "through"],
  missing: ["chart", "role"],
  alert: ["status", "provider"],
  member: ["chart", "optional", "installed", "version", "sync", "health"],
  release: ["chart", "space", "project", "version", "revision", "pinned", "observedRevision", "target", "sync", "health", "objects", "members"],
  object: ["kind", "id", "title", "summary", "sync", "health", "reason", "message", "since", "wanted", "seen", "lastRun", "readAt", "repairs", "lastRepair"],
  lastRun: ["at", "ok"],
  lastRepair: ["at", "repair", "kind", "result"],
  outside: ["kind", "id", "name"],
  todo: ["chart", "space", "project", "step", "title", "why", "message", "needs", "objects", "connection"],
  text: ["en", "fr"],
} as const;

const REPAIR_ID = /^[a-z][a-z0-9-]{0,40}$/;
/** A compared field: true or false, or one short word (`on`, `off`, a version). */
const COMPARED = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;
export const MESSAGE_MAX = 200;
/** The longest name of an object outside any chart. */
export const OUTSIDE_ID_MAX = 128;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
const isRevision = (x: unknown) => Number.isInteger(x) && (x as number) >= 1;
const inList = (list: readonly string[], x: unknown) => typeof x === "string" && list.includes(x);
const isText = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();
const isCompared = (x: unknown) => typeof x === "boolean" || (typeof x === "string" && COMPARED.test(x));

/** Every problem of a document (empty = valid). The server never serves a document that has one. */
export function systemProblems(doc: unknown): SystemProblem[] {
  const out: SystemProblem[] = [];
  const say = (rule: SystemRule, field: string, msg: string) => out.push({ rule, field, msg });
  const keys = (o: Record<string, unknown>, allowed: readonly string[], at: string) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) say("system.key", at ? `${at}.${k}` : k, "unknown key");
  };
  const text = (t: unknown, at: string) => {
    if (!isText(t)) { say("system.format", at, "words in English and French ({ en, fr })"); return; }
    keys(t as Record<string, unknown>, KEYS.text, at);
  };
  const date = (x: unknown, at: string) => { if (!isDate(x)) say("system.format", at, "an ISO date"); };
  const reason = (x: unknown, at: string) => { if (x !== undefined && !inList(SYSTEM_REASONS, x)) say("system.status", at, `${String(x)} is not a known reason`); };
  const message = (x: unknown, at: string) => {
    if (x !== undefined && (typeof x !== "string" || !x.trim() || x.length > MESSAGE_MAX || /[\r\n]/.test(x))) say("system.format", at, `one short line (${MESSAGE_MAX} characters at most)`);
  };

  if (!isObj(doc)) { say("system.format", "", `a document ${SYSTEM_FORMAT} is an object`); return out; }
  keys(doc, KEYS.document, "");
  if (doc.format !== SYSTEM_FORMAT) say("system.format", "format", SYSTEM_FORMAT);
  date(doc.at, "at");
  if (typeof doc.target !== "string" || !TARGET_ID.test(doc.target)) say("system.id", "target", "a machine's name: a lower-case letter, then letters, digits or -, 32 at most");
  if (!inList(REPAIR_POLICIES, doc.repair)) say("system.status", "repair", REPAIR_POLICIES.join(" or "));
  if (!isObj(doc.alert)) say("system.format", "alert", "an object { status, provider? }");
  else {
    keys(doc.alert, KEYS.alert, "alert");
    if (!inList(ALERT_STATUSES, doc.alert.status)) say("system.status", "alert.status", ALERT_STATUSES.join(", "));
    const pv = doc.alert.provider;
    if (pv !== undefined && (typeof pv !== "string" || !ALERT_PROVIDER_ID.test(pv))) say("system.id", "alert.provider", "a provider id: a lower-case letter, then letters, digits or -, 32 at most");
    if (doc.alert.status === "ready" && pv === undefined) say("system.format", "alert.provider", "a ready alert channel names its provider");
    if (doc.alert.status === "none" && pv !== undefined) say("system.format", "alert.provider", "no alert channel names no provider");
  }

  // The knowledge of a space (alta-knowledge-0.1 §9): states and counts, never a text.
  const knowledgeProblems = (k: unknown, at: string) => {
    if (!isObj(k)) { say("system.format", at, "{ blocks, documents, search, meaning?, full? }"); return; }
    keys(k, KEYS.knowledge, at);
    if (!Array.isArray(k.blocks)) say("system.format", `${at}.blocks`, "a list of blocks");
    else {
      const seen = new Set<string>();
      k.blocks.forEach((b, i) => {
        const bat = `${at}.blocks[${i}]`;
        if (!isObj(b)) { say("system.format", bat, "{ key, title, scope, state, change?, reason?, since }"); return; }
        keys(b, KEYS.block, bat);
        if (typeof b.key !== "string" || !BLOCK_KEY.test(b.key)) say("system.id", `${bat}.key`, "a block key: its id, or <chart id>/<id>");
        else if (seen.has(b.key)) say("system.id", `${bat}.key`, `${b.key} is listed twice`);
        else seen.add(b.key);
        text(b.title, `${bat}.title`);
        if (b.scope !== "space" && b.scope !== "chart") say("system.status", `${bat}.scope`, "space or chart");
        if (!inList(BLOCK_STATES, b.state)) say("system.status", `${bat}.state`, BLOCK_STATES.join(", "));
        if (b.change !== undefined && (b.change !== true || b.state !== "confirmed")) say("system.format", `${bat}.change`, "true on a confirmed block a newer proposal waits beside, or left out");
        if (b.reason !== undefined && !inList(BLOCK_REASONS, b.reason)) say("system.status", `${bat}.reason`, BLOCK_REASONS.join(", "));
        date(b.since, `${bat}.since`);
      });
    }
    const d = k.documents;
    if (!isObj(d)) say("system.format", `${at}.documents`, "{ total, stale, disputed, bytes }");
    else {
      keys(d, KEYS.documents, `${at}.documents`);
      for (const n of KEYS.documents) if (!Number.isInteger(d[n]) || (d[n] as number) < 0) say("system.format", `${at}.documents.${n}`, "a whole number, 0 or more");
      if (Number.isInteger(d.total) && ((d.stale as number) > (d.total as number) || (d.disputed as number) > (d.total as number))) say("system.format", `${at}.documents`, "stale and disputed are counted among total");
    }
    if (!inList(KNOWLEDGE_SEARCH, k.search)) say("system.status", `${at}.search`, KNOWLEDGE_SEARCH.join(" or "));
    if (k.search === "meaning" && !isObj(k.meaning)) say("system.format", `${at}.meaning`, "{ provider, since?, pending } with search meaning");
    if (k.meaning !== undefined) {
      const m = k.meaning;
      if (k.search !== "meaning" || !isObj(m)) say("system.format", `${at}.meaning`, "{ provider, since?, pending }, with search meaning only");
      else {
        keys(m, ["provider", "since", "pending"], `${at}.meaning`);
        if (!inList(MEANING_PROVIDERS, m.provider)) say("system.status", `${at}.meaning.provider`, MEANING_PROVIDERS.join(", "));
        if (m.since !== undefined) date(m.since, `${at}.meaning.since`);
        if (!Number.isInteger(m.pending) || (m.pending as number) < 0) say("system.format", `${at}.meaning.pending`, "a whole number, 0 or more");
      }
    }
    if (k.full !== undefined && k.full !== true) say("system.format", `${at}.full`, "true, or left out");
  };

  // ---- spaces (RFC 0020 §11): their shape here, their axes and roles against the releases below
  const spaceIds = new Set<string>();
  const spaceList: Record<string, unknown>[] = [];
  if (!Array.isArray(doc.spaces)) say("system.space", "spaces", `a list of the machine's spaces, "${DEFAULT_SPACE}" first`);
  else {
    if (!doc.spaces.length || (doc.spaces[0] as { id?: unknown })?.id !== DEFAULT_SPACE) say("system.space", "spaces", `"${DEFAULT_SPACE}" is always listed, first`);
    doc.spaces.forEach((x, i) => {
      const at = `spaces[${i}]`;
      if (!isObj(x)) { say("system.space", at, "{ id, title, sync, health, roles, missing? }"); return; }
      keys(x, KEYS.space, at);
      if (!isSpaceId(x.id)) say("system.space", `${at}.id`, "a space id");
      else if (spaceIds.has(x.id)) say("system.space", `${at}.id`, `${x.id} is listed twice`);
      else { spaceIds.add(x.id); spaceList.push(x); }
      if (!isOneLine(x.title)) say("system.space", `${at}.title`, `the owner's title: one line, 1 to ${SPACE_TITLE_MAX} characters`);
      if (!inList(SYNC_STATUSES, x.sync)) say("system.status", `${at}.sync`, SYNC_STATUSES.join(", "));
      if (!inList(HEALTH_STATUSES, x.health)) say("system.status", `${at}.health`, HEALTH_STATUSES.join(", "));
      if (!isObj(x.roles)) say("system.space", `${at}.roles`, "{ <role>: { chart, agent } }");
      else {
        const holders = new Set<string>();
        for (const [role, h] of Object.entries(x.roles)) {
          const rat = `${at}.roles.${role}`;
          if (!isRole(role)) say("system.space", rat, "a role: a word, never member");
          if (!isObj(h) || typeof h.chart !== "string" || !CHART_ID.test(h.chart) || typeof h.agent !== "string" || !h.agent) { say("system.space", rat, "{ chart, agent }: the chart and agent that hold the role"); continue; }
          keys(h, KEYS.holder, rat);
          const k = `${h.chart}/${h.agent}`;
          if (holders.has(k)) say("system.space", rat, `${k} holds two roles: one role per agent`);
          holders.add(k);
        }
      }
      if (x.missing !== undefined) {
        if (!Array.isArray(x.missing) || !x.missing.length) say("system.space", `${at}.missing`, "a list of { chart, role }, or left out");
        else x.missing.forEach((m, j) => {
          if (!isObj(m) || typeof m.chart !== "string" || !CHART_ID.test(m.chart) || !isRole(m.role)) { say("system.space", `${at}.missing[${j}]`, "{ chart, role }"); return; }
          keys(m, KEYS.missing, `${at}.missing[${j}]`);
          if (isObj(x.roles) && Object.hasOwn(x.roles, m.role as string)) say("system.space", `${at}.missing[${j}]`, `${String(m.role)} is held: a missing role is held by no instance`);
        });
      }
      if (x.idle !== undefined) {
        if (!Array.isArray(x.idle) || !x.idle.length) say("system.space", `${at}.idle`, "a list of { chart, role }, or left out");
        else x.idle.forEach((m, j) => {
          if (!isObj(m) || typeof m.chart !== "string" || !CHART_ID.test(m.chart) || !isRole(m.role)) { say("system.space", `${at}.idle[${j}]`, "{ chart, role }"); return; }
          keys(m, KEYS.missing, `${at}.idle[${j}]`);
          const h = isObj(x.roles) ? x.roles[m.role as string] : undefined;
          if (!isObj(h) || h.agent !== MAIN_AGENT || h.through !== undefined) say("system.space", `${at}.idle[${j}]`, `${String(m.role)}: an idle role is held by the main agent, with no through`);
        });
      }
      if (x.knowledge !== undefined) knowledgeProblems(x.knowledge, `${at}.knowledge`);
      // Its channel groups (alta-spaces-0.1 §3): as the spaces file names them, 1 to 4, each id once.
      if (x.talk !== undefined) {
        if (!Array.isArray(x.talk) || !x.talk.length || x.talk.length > MAX_TALK) say("system.space", `${at}.talk`, `a list of 1 to ${MAX_TALK} groups { id, title, provider, for }, or left out`);
        else {
          const seen = new Set<string>();
          x.talk.forEach((g, j) => {
            const gat = `${at}.talk[${j}]`;
            if (!isObj(g) || typeof g.id !== "string" || !TALK_ID.test(g.id) || !isOneLine(g.title) || typeof g.provider !== "string" || !TALK_ID.test(g.provider) || !inList(TALK_FOR, g.for)) { say("system.space", gat, "{ id, title, provider, for: lead, members or all }"); return; }
            keys(g, KEYS.talk, gat);
            if (seen.has(g.id)) say("system.space", `${gat}.id`, `${g.id} is listed twice`);
            seen.add(g.id);
          });
        }
      }
      // Its projects (RFC 0029 §8): id, title and axes, never a path.
      if (x.projects !== undefined) {
        if (!Array.isArray(x.projects) || !x.projects.length || x.projects.length > 32) say("system.project", `${at}.projects`, "a list of 1 to 32 projects { id, title, sync, health }, or left out");
        else {
          const seen = new Set<string>();
          x.projects.forEach((p, j) => {
            const pat = `${at}.projects[${j}]`;
            if (!isObj(p)) { say("system.project", pat, "{ id, title, sync, health }"); return; }
            if (p.path !== undefined) say("system.project", `${pat}.path`, "the machine's document never holds a project's path");
            for (const k of Object.keys(p)) if (k !== "path" && !(KEYS.project as readonly string[]).includes(k)) say("system.project", `${pat}.${k}`, "unknown key; a project here is { id, title, sync, health }");
            if (!isProjectId(p.id)) say("system.project", `${pat}.id`, "a project id");
            else if (seen.has(p.id)) say("system.project", `${pat}.id`, `${p.id} is listed twice`);
            else seen.add(p.id);
            if (!isOneLine(p.title, PROJECT_TITLE_MAX)) say("system.project", `${pat}.title`, `the owner's title: one line, 1 to ${PROJECT_TITLE_MAX} characters`);
            if (!inList(SYNC_STATUSES, p.sync)) say("system.status", `${pat}.sync`, SYNC_STATUSES.join(", "));
            if (!inList(HEALTH_STATUSES, p.health)) say("system.status", `${pat}.health`, HEALTH_STATUSES.join(", "));
          });
        }
      }
    });
  }
  /** The projects of a space of the document. */
  const projectsOf = (space: unknown) => {
    const sp = Array.isArray(doc.spaces) ? (doc.spaces as unknown[]).find(x => isObj(x) && x.id === space) as Record<string, unknown> | undefined : undefined;
    return new Set(Array.isArray(sp?.projects) ? (sp!.projects as unknown[]).filter(isObj).map(p => p.id) : []);
  };

  const ids = new Set<string>();
  const charts = new Set<string>();
  /** The releases whose own axes are right: only those say what their space's axes are (a broken release is said once). */
  const rolled = new Set<unknown>();
  if (!Array.isArray(doc.releases)) say("system.format", "releases", "a list");
  else doc.releases.forEach((r, i) => {
    const at = `releases[${i}]`;
    if (!isObj(r)) { say("system.format", at, "an object"); return; }
    keys(r, KEYS.release, at);
    const chartOk = typeof r.chart === "string" && CHART_ID.test(r.chart);
    if (!chartOk) say("system.format", `${at}.chart`, "a chart id");
    const targetOk = typeof r.target === "string" && TARGET_ID.test(r.target);
    if (!targetOk) say("system.id", `${at}.target`, "a machine's name");
    const scopeOk = isScope(r.space);
    if (!scopeOk) say("system.space", `${at}.space`, "the space of the instance (a space id), or machine");
    else if (r.space !== MACHINE_SCOPE && !spaceIds.has(r.space as string)) say("system.space", `${at}.space`, `${String(r.space)} is not a space of the document`);
    // A project instance (RFC 0029 §8): a project of its space, never in the machine scope.
    if (r.project !== undefined) {
      if (!isProjectId(r.project)) say("system.project", `${at}.project`, "a project id");
      else if (scopeOk && (r.space === MACHINE_SCOPE || !projectsOf(r.space).has(r.project))) say("system.project", `${at}.project`, `${String(r.project)} is not a project of ${String(r.space)}`);
    }
    if (chartOk && targetOk && scopeOk) {
      const key = `${r.target}/${r.space}/${r.chart}${r.project !== undefined ? `@${String(r.project)}` : ""}`;
      if (charts.has(key)) say("system.id", `${at}.chart`, `${r.chart} is listed twice in ${r.space}${r.project !== undefined ? ` (project ${String(r.project)})` : ""} on ${r.target}`);
      charts.add(key);
    }
    if (!isVersion(r.version)) say("system.format", `${at}.version`, "a version (semver)");
    if (!isRevision(r.revision)) say("system.format", `${at}.revision`, "a revision: an integer from 1");
    if (r.pinned !== undefined && r.pinned !== true) say("system.format", `${at}.pinned`, "true, or left out");
    if (r.observedRevision !== undefined) {
      if (!isRevision(r.observedRevision)) say("system.format", `${at}.observedRevision`, "a revision: an integer from 1");
      else if (r.observedRevision === r.revision) say("system.format", `${at}.observedRevision`, "left out when it is the release's revision");
    }
    const syncOk = inList(SYNC_STATUSES, r.sync);
    const healthOk = inList(HEALTH_STATUSES, r.health);
    if (!syncOk) say("system.status", `${at}.sync`, SYNC_STATUSES.join(", "));
    if (!healthOk) say("system.status", `${at}.health`, HEALTH_STATUSES.join(", "));
    if (r.members !== undefined) {
      if (!Array.isArray(r.members)) say("system.format", `${at}.members`, "a list");
      else r.members.forEach((m, j) => {
        const mat = `${at}.members[${j}]`;
        if (!isObj(m) || typeof m.chart !== "string" || !CHART_ID.test(m.chart) || typeof m.installed !== "boolean") { say("system.format", mat, "{ chart, optional?, installed, version?, sync?, health? }"); return; }
        keys(m, KEYS.member, mat);
        if (m.optional !== undefined && m.optional !== true) say("system.format", `${mat}.optional`, "true, or left out");
        if (m.installed) {
          if (!isVersion(m.version)) say("system.format", `${mat}.version`, "a version (semver)");
          if (!inList(SYNC_STATUSES, m.sync)) say("system.status", `${mat}.sync`, SYNC_STATUSES.join(", "));
          if (!inList(HEALTH_STATUSES, m.health)) say("system.status", `${mat}.health`, HEALTH_STATUSES.join(", "));
        } else if (m.version !== undefined || m.sync !== undefined || m.health !== undefined) say("system.format", mat, "a member not installed has no version, sync or health");
      });
    }
    if (!Array.isArray(r.objects)) { say("system.format", `${at}.objects`, "a list"); return; }

    const good: Pick<SystemObject, "kind" | "sync" | "health" | "reason">[] = [];
    r.objects.forEach((o, j) => {
      const oat = `${at}.objects[${j}]`;
      if (!isObj(o)) { say("system.format", oat, "an object"); return; }
      keys(o, KEYS.object, oat);
      const kindOk = inList(OBJECT_KINDS, o.kind);
      if (!kindOk) say("system.status", `${oat}.kind`, OBJECT_KINDS.join(", "));
      const parts = parseObjectId(o.id);
      if (!parts) say("system.id", `${oat}.id`, "<target>/<space or machine>/<chart>/<kind>/<local id> (a proof: <kind>/<alive|ready|installed|part>/<id>)");
      else {
        if (parts.target !== r.target || parts.scope !== r.space || parts.chart !== r.chart || parts.project !== r.project) say("system.id", `${oat}.id`, `starts with its release's ${String(r.target)}/${String(r.space)}/${String(r.chart)}${r.project !== undefined ? `@${String(r.project)}` : ""}`);
        if (kindOk && parts.kind !== o.kind) say("system.id", `${oat}.id`, `names the kind ${parts.kind}, the object is ${String(o.kind)}`);
        if (ids.has(String(o.id))) say("system.id", `${oat}.id`, `${String(o.id)} appears twice`);
        ids.add(String(o.id));
      }
      text(o.title, `${oat}.title`);
      if (o.summary !== undefined) text(o.summary, `${oat}.summary`);
      const withSync = kindOk && hasSync(o.kind as ObjectKind, parts?.role);
      if (o.sync === undefined) { if (withSync) say("system.status", `${oat}.sync`, `a ${String(o.kind)} has a sync: ${SYNC_STATUSES.join(", ")}`); }
      else if (!inList(SYNC_STATUSES, o.sync)) say("system.status", `${oat}.sync`, SYNC_STATUSES.join(", "));
      else if (kindOk && !withSync) say("system.status", `${oat}.sync`, `an ${parts?.role ?? "alive"} proof has no sync: leave it out`);
      if (!inList(HEALTH_STATUSES, o.health)) say("system.status", `${oat}.health`, HEALTH_STATUSES.join(", "));
      else good.push({ kind: o.kind as SystemObject["kind"], ...(o.reason !== undefined ? { reason: o.reason as Reason } : {}), sync: inList(SYNC_STATUSES, o.sync) ? o.sync as SyncStatus : undefined, health: o.health as HealthStatus });
      reason(o.reason, `${oat}.reason`);
      message(o.message, `${oat}.message`);
      date(o.since, `${oat}.since`);
      for (const side of ["wanted", "seen"] as const) if (o[side] !== undefined && !isCompared(o[side])) say("system.format", `${oat}.${side}`, "a compared field: true, false or one short word (on, off, a version)");
      if (o.sync === "synced" && (o.wanted !== undefined || o.seen !== undefined) && o.wanted !== o.seen) say("system.diff", `${oat}.seen`, "a synced object has what was wanted: wanted and seen are the same");
      if (o.lastRun !== undefined) {
        if (!isObj(o.lastRun)) say("system.format", `${oat}.lastRun`, "{ at, ok }");
        else {
          keys(o.lastRun, KEYS.lastRun, `${oat}.lastRun`);
          date(o.lastRun.at, `${oat}.lastRun.at`);
          if (typeof o.lastRun.ok !== "boolean" && o.lastRun.ok !== "unknown") say("system.status", `${oat}.lastRun.ok`, "true, false or unknown");
        }
      }
      if (o.readAt !== undefined) date(o.readAt, `${oat}.readAt`);
      if (o.repairs !== undefined && (!Array.isArray(o.repairs) || !o.repairs.every(x => typeof x === "string" && REPAIR_ID.test(x)))) say("system.format", `${oat}.repairs`, "a list of the chart's repair ids");
      if (o.lastRepair !== undefined) {
        const l = o.lastRepair;
        if (!isObj(l)) say("system.format", `${oat}.lastRepair`, "{ at, repair, kind, result }");
        else {
          keys(l, KEYS.lastRepair, `${oat}.lastRepair`);
          date(l.at, `${oat}.lastRepair.at`);
          if (typeof l.repair !== "string" || !REPAIR_ID.test(l.repair)) say("system.format", `${oat}.lastRepair.repair`, "a repair id of the chart");
          if (!inList(REPAIR_KIND_IDS, l.kind)) say("system.status", `${oat}.lastRepair.kind`, `a repair kind (${REPAIR_KIND_IDS.join(", ")})`);
          if (!inList(REPAIR_RESULTS, l.result)) say("system.status", `${oat}.lastRepair.result`, REPAIR_RESULTS.join(", "));
        }
      }
    });
    if (syncOk && healthOk && good.length === r.objects.length && isRevision(r.revision)) {
      const want = rollUp({ revision: r.revision as number, observedRevision: isRevision(r.observedRevision) ? r.observedRevision as number : undefined, objects: good });
      if (want.sync !== r.sync) say("system.status", `${at}.sync`, `the worst of its objects': ${want.sync}`);
      if (want.health !== r.health) say("system.status", `${at}.health`, `the worst of its objects': ${want.health}`);
      if (want.sync === r.sync && want.health === r.health) rolled.add(r);
    }
  });

  // Each space's axes are the roll-up of its releases'; each holder and each missing role names a release of the space.
  const rels = Array.isArray(doc.releases) ? doc.releases.filter(isObj) : [];
  spaceList.forEach(x => {
    const at = `spaces[${(doc.spaces as unknown[]).indexOf(x)}]`;
    const mine = rels.filter(r => r.space === x.id);
    const has = (chart: unknown) => mine.some(r => r.chart === chart);
    const fine = mine.every(r => rolled.has(r));
    if (fine && inList(SYNC_STATUSES, x.sync)) {
      const want = worstSync(mine.map(r => r.sync as SyncStatus));
      if (want !== x.sync) say("system.space", `${at}.sync`, `the worst of its releases': ${want}`);
    }
    if (fine && inList(HEALTH_STATUSES, x.health)) {
      const want = worstHealth(mine.map(r => r.health as HealthStatus));
      if (want !== x.health) say("system.space", `${at}.health`, `the worst of its releases': ${want}`);
    }
    // Each project's axes are the roll-up of its instances' (RFC 0029 §8).
    if (fine && Array.isArray(x.projects)) (x.projects as unknown[]).forEach((p, j) => {
      if (!isObj(p)) return;
      const of = mine.filter(r => r.project === p.id);
      if (inList(SYNC_STATUSES, p.sync) && worstSync(of.map(r => r.sync as SyncStatus)) !== p.sync) say("system.project", `${at}.projects[${j}].sync`, `the worst of its instances': ${worstSync(of.map(r => r.sync as SyncStatus))}`);
      if (inList(HEALTH_STATUSES, p.health) && worstHealth(of.map(r => r.health as HealthStatus)) !== p.health) say("system.project", `${at}.projects[${j}].health`, `the worst of its instances': ${worstHealth(of.map(r => r.health as HealthStatus))}`);
    });
    // The main agent is a release of the machine scope (RFC 0032); `through` names a release of the space.
    const machine = (chart: unknown) => rels.some(r => r.space === MACHINE_SCOPE && r.chart === chart);
    for (const [role, h] of Object.entries(isObj(x.roles) ? x.roles : {})) {
      if (!isObj(h) || typeof h.chart !== "string") continue;
      if (!(has(h.chart) || (h.agent === MAIN_AGENT && machine(h.chart)))) say("system.space", `${at}.roles.${role}`, `${h.chart} is not a release of ${String(x.id)}`);
      if (h.through !== undefined && (h.agent !== MAIN_AGENT || typeof h.through !== "string" || !has(h.through))) say("system.space", `${at}.roles.${role}.through`, `${String(h.through)}: a release of ${String(x.id)} whose agent works as the main agent`);
    }
    if (Array.isArray(x.idle)) x.idle.forEach((m, j) => { if (isObj(m) && typeof m.chart === "string" && !has(m.chart)) say("system.space", `${at}.idle[${j}]`, `${m.chart} is not a release of ${String(x.id)}`); });
    if (Array.isArray(x.missing)) x.missing.forEach((m, j) => { if (isObj(m) && typeof m.chart === "string" && !has(m.chart)) say("system.space", `${at}.missing[${j}]`, `${m.chart} is not a release of ${String(x.id)}`); });
  });

  if (doc.outside !== undefined) {
    if (!Array.isArray(doc.outside)) say("system.format", "outside", "a list");
    else doc.outside.forEach((x, i) => {
      const at = `outside[${i}]`;
      if (!isObj(x)) { say("system.format", at, "an object"); return; }
      keys(x, KEYS.outside, at);
      if (!inList(OUTSIDE_KINDS, x.kind)) say("system.status", `${at}.kind`, OUTSIDE_KINDS.join(", "));
      if (typeof x.id !== "string" || !x.id.trim() || x.id.length > OUTSIDE_ID_MAX) say("system.format", `${at}.id`, "the runtime's id of the object");
      if (x.name !== undefined && (typeof x.name !== "string" || !x.name.trim() || x.name.length > OUTSIDE_ID_MAX)) say("system.format", `${at}.name`, "a short name");
    });
  }

  // The connections of the machine and its first setup (RFC 0031 §4, §5).
  const instances = new Set(rels.filter(r => typeof r.chart === "string" && typeof r.space === "string").map(r => instanceRef(r as { chart: string; space: string; project?: string })));
  for (const p of connectionsProblems(doc.connections, { spaces: spaceIds, instances, healths: HEALTH_STATUSES, reasons: SYSTEM_REASONS })) say(p.rule, p.field, p.msg);
  for (const p of setupProblems(doc.setup)) say(p.rule, p.field, p.msg);
  // The machine's defaults (RFC 0031 §6).
  for (const p of defaultsProblems(doc.defaults, { instances })) say(p.rule, p.field, p.msg);
  // The phones of the machine's runtime (RFC 0036, section 3d).
  for (const p of phonesProblems((doc as { phones?: unknown }).phones)) say(p.rule as SystemRule, p.field, p.msg);
  // The owner's voice (RFC 0082, section 3f).
  for (const p of ownerVoiceProblems((doc as { ownerVoice?: unknown }).ownerVoice)) say(p.rule, p.field, p.msg);
  const connectionIds = new Set(Array.isArray(doc.connections) ? doc.connections.filter(isObj).map(c => c.id) : []);

  const steps = new Set<string>();
  if (!Array.isArray(doc.todo)) say("system.format", "todo", "a list");
  else doc.todo.forEach((t, i) => {
    const at = `todo[${i}]`;
    if (!isObj(t)) { say("system.format", at, "an object"); return; }
    keys(t, KEYS.todo, at);
    if (typeof t.chart !== "string" || !CHART_ID.test(t.chart)) say("system.format", `${at}.chart`, "a chart id");
    if (!isScope(t.space)) say("system.space", `${at}.space`, "the space of the instance (a space id), or machine");
    else if (t.space !== MACHINE_SCOPE && !spaceIds.has(t.space as string)) say("system.space", `${at}.space`, `${String(t.space)} is not a space of the document`);
    if (t.project !== undefined && (!isProjectId(t.project) || !projectsOf(t.space).has(t.project))) say("system.project", `${at}.project`, `${String(t.project)} is not a project of ${String(t.space)}`);
    message(t.message, `${at}.message`);
    if (!isTodoStep(t.step)) say("system.todo-step", `${at}.step`, "a step of the chart's install plan: need-, value-, part-, signin-<id>, project or ready-<n>");
    else {
      const key = `${String(t.space)}/${String(t.chart)}${t.project !== undefined ? `@${String(t.project)}` : ""}/${t.step}`;
      if (steps.has(key)) say("system.todo-step", `${at}.step`, `${key} is listed twice: one todo per instance and step`);
      steps.add(key);
    }
    text(t.title, `${at}.title`);
    if (!inList(SYSTEM_REASONS, t.why)) say("system.status", `${at}.why`, `${String(t.why)} is not a known reason`);
    if (!inList(TODO_NEEDS, t.needs)) say("system.status", `${at}.needs`, TODO_NEEDS.join(", "));
    if (t.connection !== undefined && (typeof t.connection !== "string" || !connectionIds.has(t.connection))) say("system.connection", `${at}.connection`, `${String(t.connection)} is not a connection of the document`);
    if (t.objects !== undefined) {
      const mine = (x: unknown) => typeof x === "string" && ids.has(x) && parseObjectId(x)?.chart === t.chart && parseObjectId(x)?.scope === t.space;
      if (!Array.isArray(t.objects) || !t.objects.length || t.objects.length > TODO_OBJECTS_MAX) say("system.format", `${at}.objects`, `1 to ${TODO_OBJECTS_MAX} object ids of its release`);
      else (t.objects as unknown[]).forEach((x, j, all) => {
        if (!mine(x)) say("system.id", `${at}.objects[${j}]`, "the id of an object of the todo's release");
        else if (all.indexOf(x) !== j) say("system.id", `${at}.objects[${j}]`, `${String(x)} is listed twice`);
      });
    }
  });
  return out;
}

/** Problems of a document, one line each (empty = valid), as `checkGrants` for a grants file. */
export function checkSystem(doc: unknown): string[] {
  return systemProblems(doc).map(formatSystemProblem);
}
