// The sync axis of alta.system/1 (RFC 0004 §2, "Sync: the release record against the runtime"; docs/standards/
// alta-system-1.md §2): what a release wants, compared with what the runtime's `observe` answers (alta-runtime §3.2),
// per object, on a closed list of fields. Pure: no disk, no clock, no network. The server (server/system/document.mjs)
// gives it the wanted objects of each release and the answer of the release's bound runtime.
//
//   compareObject(w, seen, owner, carried?)  one wanted agent, skill or automation against the answer: its sync, the compared
//                                     field on both sides, `missing` when it is not there, an automation's last run
//   extraObjects(chart, wanted, seen) what the answer lists with this chart's owner label and the release no longer
//                                     wants (`ObjectExtra`)
//   observedRevision(owner, seen, carried?)  the revision this chart's labelled objects carry, when it is neither the
//                                     release's nor the one `carried` (the record's `labels`) says the object keeps
//   outsideObjects(seen, claimed)     what the answer lists with no owner label (`outside`), except what a release
//                                     claims by its name
//
// The compared fields (RFC 0004 §2), and nothing else (an agent's files, tools and model are not compared):
//   agent        present; its owner label names this chart and revision, or the revision that last wrote it when
//                later revisions kept it (`carried`) (a label of another chart or another revision: `ObjectModified`)
//   skill        present (a skill a chart gives to its agents: in each one's own skills); its version, when the chart
//                pins one (a version the runtime does not give: `unknown`)
//   automation   present; `on` or `off`, "on" only when a part of the chart turns it on (`automation.enable`)
// The rules shared by every kind:
//   - a list the runtime answered "unknown" (it could not read it, or a duplicate made it unbelievable): `unknown`
//     (`NotObserved`), never `synced`; a field it answered "unknown" (an automation's state, a version it does not
//     give): the same.
//   - wanted and not listed, or listed `present: false`: `out-of-sync`, `ObjectMissing`, health `missing`. A runtime
//     that omits an object it lost (a labelled automation whose job is gone) says the same thing.
//   - an object is found by its name in the runtime (an agent's id, an automation's key, a skill's id: its slug, or the
//     name of an `@scope/name` ref); among several entries of that name (one per agent), the one
//     labelled for this chart, else one present.
//   - an object listed with no owner label that a release wants by its name (the runtime's main agent, a label not
//     written yet) is that release's: it is compared, and it is not `outside`.
//   - spaces (RFC 0020 §5): an agent or an automation of an instance in a space other than `default` is named
//     `<space>--<id>` in the runtime (`runtimeName`); a label is the release's when its chart and its space are (a
//     label with no `space` is the release of that chart in `default` or the machine scope).

import type { Observe, ObservedAgent, ObservedAutomation, ObservedSkill, Owner } from "../runtimes/observe";
import { OUTSIDE_ID_MAX, type Compared, type LastRun, type OutsideKind, type OutsideObject, type Reason, type SyncStatus } from "./document";
import { DEFAULT_SPACE } from "../spaces/space-id";
import { MAIN_AGENT } from "../spaces/spaces";

/** The machine scope's word (RFC 0020 §1). */
const MACHINE = "machine";
/** A release's owner label, or a chart id alone (the machine scope or `default`, as a label with no space). */
type Who = Owner | string;
const chartOf = (w: Who) => (typeof w === "string" ? w : w.chart);
const spaceOf = (w: Who) => (typeof w === "string" ? undefined : w.space);
const projectOf = (w: Who) => (typeof w === "string" ? undefined : w.project);
/**
 * Whether an object's label is this release's (RFC 0020 §5): the same chart, the same space and the same project; a label with no `space`
 * (written before spaces) is the release of that chart in `default` or the machine scope.
 */
export function sameOwner(label: Owner | undefined, who: Who): boolean {
  if (!label || label.chart !== chartOf(who) || label.project !== projectOf(who)) return false;
  const mine = spaceOf(who);
  if (label.space === undefined) return mine === undefined || mine === DEFAULT_SPACE;
  return label.space === mine;
}
/** The runtime's name of a wanted object of the release (an agent or an automation of a space other than `default`, or
 *  an automation of a project: `<space>--<project>--<key>`). */
const nameIn = (kind: ObservedKind, local: string, who: Who) => {
  const sp = spaceOf(who), pj = projectOf(who);
  if (kind !== "skill" && pj) return `${sp}--${pj}--${local}`;
  return kind !== "skill" && sp && sp !== DEFAULT_SPACE && sp !== MACHINE ? `${sp}--${local}` : local;
};
/** The local id of a runtime name of the release's (the space's prefix taken off). */
const localIn = (kind: ObservedKind, name: string, who: Who) => {
  const sp = spaceOf(who), pj = projectOf(who), pre = pj ? `${sp}--${pj}--` : `${sp}--`;
  return kind !== "skill" && sp && (pj || sp !== DEFAULT_SPACE) && name.startsWith(pre) ? name.slice(pre.length) : name;
};

/** The kinds `observe` answers for, as the document names them. */
export type ObservedKind = OutsideKind;

/** One object a release wants (RFC 0004 §2, "Wanted"): from the release record's chart, values and bindings. */
export interface WantedObject {
  kind: ObservedKind;
  /** Its local id in the document: an agent's id, an automation's key, a skill's id. */
  local: string;
  /** An automation: whether a part of the chart turns it on (`automation.enable`). */
  on?: boolean;
  /** A skill: the version the chart pins, when it pins one. */
  version?: string;
  /**
   * A skill the chart gives to its agents (`agents[].skills`, RFC 0027): the runtime names of those agents. It is read
   * among each one's own skills (the runtime's entries with that `agent`); absent: among the skills of the runtime's
   * main agent (entries with no `agent`), else any.
   */
  agents?: readonly string[];
}

/** The comparison of one object. */
export interface Compare {
  sync: { status: SyncStatus; reason?: Reason; message?: string };
  /** Wanted and not seen: its health is `missing` (`ObjectMissing`). */
  missing?: true;
  wanted?: Compared;
  seen?: Compared;
  /** An automation's last run, as the runtime gives it. */
  lastRun?: LastRun;
  /** The runtime answered for this kind (a list, not "unknown"): the object was read now. */
  read: boolean;
}

const LIST: Record<ObservedKind, keyof Observe> = { agent: "agents", automation: "automations", skill: "skills" };
const KINDS: readonly ObservedKind[] = ["agent", "skill", "automation"];

type Entry = ObservedAgent | ObservedAutomation | ObservedSkill;
/** The runtime's name of an entry. */
const nameOf = (kind: ObservedKind, e: Entry): string =>
  kind === "agent" ? (e as ObservedAgent).agent : kind === "automation" ? (e as ObservedAutomation).key : (e as ObservedSkill).id;
const presentOf = (kind: ObservedKind, e: Entry) => kind === "automation" || (e as ObservedAgent | ObservedSkill).present === true;
/** One entry of the answer, by kind, the agent it belongs to and its name. */
const keyOf = (kind: ObservedKind, e: Entry) => `${kind}\0${"agent" in e && kind !== "agent" ? e.agent ?? "" : ""}\0${nameOf(kind, e)}`;

/** The list of one kind, or "unknown". */
function list(seen: Observe | undefined, kind: ObservedKind): Entry[] | "unknown" {
  const l = seen?.[LIST[kind]];
  return Array.isArray(l) ? (l as Entry[]) : "unknown";
}

/** The entry of a wanted object: by name; the one labelled for this chart first, then one present. */
/**
 * The engine names a core agent's job `alta:agent-<agent>:<slug>` (its automation templates); the chart that declares
 * it says `<agent>-<slug>`. Both are that job.
 */
const ENGINE_JOB = /^alta:agent-([a-z][a-z0-9-]*):([a-z0-9][a-z0-9-]*)$/;
const sameName = (kind: ObservedKind, e: Entry, local: string) => {
  const n = nameOf(kind, e);
  if (n === local) return true;
  const m = kind === "automation" ? ENGINE_JOB.exec(n) : null;
  return !!m && `${m[1]}-${m[2]}` === local;
};

/** The agent an entry of the answer belongs to (a skill or an automation), "" when none. */
const agentOf = (e: Entry) => ("agent" in e && typeof e.agent === "string" ? e.agent : "");

function find(kind: ObservedKind, entries: Entry[], local: string, who: Who, agent?: string): Entry | undefined {
  const name = nameIn(kind, local, who);
  const named = entries.filter(e => sameName(kind, e, name));
  // A skill: an agent's own (`agent` given; the main agent's entries name no agent), else the main agent's first.
  const hits = kind !== "skill" ? named : agent !== undefined ? named.filter(e => (agentOf(e) || MAIN_AGENT) === agent)
    : named.some(e => !agentOf(e)) ? named.filter(e => !agentOf(e)) : named;
  return hits.find(e => sameOwner(e.owner, who) && presentOf(kind, e)) ?? hits.find(e => presentOf(kind, e)) ?? hits.find(e => sameOwner(e.owner, who)) ?? hits[0];
}

const notObserved = (read: boolean, extra: Partial<Compare> = {}): Compare => ({ sync: { status: "unknown", reason: "NotObserved" }, read, ...extra });

/**
 * The revisions whose owner label an object kept from an earlier revision still carries (the release record's
 * `labels`, alta-chart §14): `"<kind>/<name>"` → revision. An upgrade, a rollback or a provider change that does not
 * write an object again leaves its label at the revision that last wrote it.
 */
export type CarriedLabels = Readonly<Record<string, number>>;
/** Whether a label's revision is the release's, or the one the object was last written for. */
const labelOk = (rev: number, owner: Owner, carried: CarriedLabels | undefined, key: string) => rev === owner.revision || (!!carried && carried[key] === rev);

/** One wanted object against the answer of its release's runtime. `owner`: the release's own label. */
export function compareObject(w: WantedObject, seen: Observe | undefined, owner: Owner, carried?: CarriedLabels): Compare {
  const entries = list(seen, w.kind);
  const onOff = w.kind === "automation" ? { wanted: (w.on ? "on" : "off") as Compared } : {};
  if (entries === "unknown") return notObserved(false, onOff);
  // A skill given to agents: each of them must hold it.
  if (w.kind === "skill" && w.agents?.length) {
    for (const agent of w.agents) {
      const x = find("skill", entries, w.local, owner, agent);
      if (!x || !presentOf("skill", x)) return { sync: { status: "out-of-sync", reason: "ObjectMissing", message: `not in the skills of the agent ${agent}` }, missing: true, wanted: true, seen: false, read: true };
    }
  }
  const e = find(w.kind, entries, w.local, owner, w.kind === "skill" ? w.agents?.[0] : undefined);
  if (!e || !presentOf(w.kind, e))
    return { sync: { status: "out-of-sync", reason: "ObjectMissing" }, missing: true, wanted: true, seen: false, read: true };

  if (w.kind === "agent") {
    const o = e.owner;
    if (o && !sameOwner(o, owner)) return { sync: { status: "out-of-sync", reason: "ObjectModified", message: o.chart !== owner.chart ? `labelled for the chart ${o.chart}` : `labelled for the space ${o.space ?? MACHINE}` }, read: true };
    if (o && !labelOk(o.revision, owner, carried, `agent/${w.local}`)) return { sync: { status: "out-of-sync", reason: "ObjectModified", message: `written for revision ${o.revision}, not ${owner.revision}` }, read: true };
    return { sync: { status: "synced" }, read: true };
  }

  if (w.kind === "skill") {
    if (w.version === undefined) return { sync: { status: "synced" }, read: true };
    const v = (e as ObservedSkill).version;
    if (v === undefined) return notObserved(true, { sync: { status: "unknown", reason: "NotObserved", message: "the runtime does not give its version" } });
    if (v !== w.version) return { sync: { status: "out-of-sync", reason: "ObjectModified" }, wanted: w.version, seen: v, read: true };
    return { sync: { status: "synced" }, read: true };
  }

  const a = e as ObservedAutomation;
  const lastRun = a.lastRun ? { lastRun: { at: a.lastRun.at, ok: a.lastRun.ok } } : {};
  if (a.state !== "on" && a.state !== "off") return notObserved(true, { ...onOff, ...lastRun });
  // A job the engine made (alta:agent-<agent>:<slug>) is on or off as the engine and the owner left it: no part of the
  // chart turns it, so its state is not compared.
  if (nameOf(w.kind, e) !== nameIn(w.kind, w.local, owner)) return { sync: { status: "synced" }, ...lastRun, read: true };
  if (a.state !== onOff.wanted) return { sync: { status: "out-of-sync", reason: "ObjectModified" }, ...onOff, seen: a.state, ...lastRun, read: true };
  return { sync: { status: "synced" }, ...onOff, seen: a.state, ...lastRun, read: true };
}

/**
 * What the answer lists with this chart's owner label, present, and that the release does not want (`ObjectExtra`,
 * RFC 0004 §2): `{ kind, local }`, once per kind and name, in the order of the answer.
 */
export function extraObjects(chart: Who, wanted: readonly Pick<WantedObject, "kind" | "local">[], seen: Observe | undefined): { kind: ObservedKind; local: string }[] {
  const out: { kind: ObservedKind; local: string }[] = [];
  const has = new Set(wanted.map(w => `${w.kind}\0${w.local}`));
  for (const kind of KINDS) {
    const entries = list(seen, kind);
    if (entries === "unknown") continue;
    for (const e of entries) {
      const local = localIn(kind, nameOf(kind, e), chart);
      const key = `${kind}\0${local}`;
      if (!sameOwner(e.owner, chart) || !presentOf(kind, e) || has.has(key)) continue;
      has.add(key);
      out.push({ kind, local });
    }
  }
  return out;
}

/**
 * The revision the runtime's objects of this chart carry (their owner labels, objects present only), when it is not
 * the release's: the oldest one that differs (an upgrade or a rollback under way, RFC 0004 §4). Undefined when every
 * label names the release's revision, or none was read.
 */
export function observedRevision(owner: Owner, seen: Observe | undefined, carried?: CarriedLabels): number | undefined {
  const other = new Set<number>();
  for (const kind of KINDS) {
    const entries = list(seen, kind);
    if (entries === "unknown") continue;
    for (const e of entries) {
      if (!e.owner || !sameOwner(e.owner, owner) || !presentOf(kind, e)) continue;
      const n = localIn(kind, nameOf(kind, e), owner), m = kind === "automation" ? ENGINE_JOB.exec(n) : null;
      if (labelOk(e.owner.revision, owner, carried, `${kind}/${n}`) || (m && labelOk(e.owner.revision, owner, carried, `${kind}/${m[1]}-${m[2]}`))) continue;
      other.add(e.owner.revision);
    }
  }
  return other.size ? Math.min(...other) : undefined;
}

/** The key by which a release claims an entry with no label it compared (`claimKey`), for `outsideObjects`. */
export function claimKey(kind: ObservedKind, seen: Observe | undefined, local: string, chart: Who, agent?: string): string | null {
  const entries = list(seen, kind);
  if (entries === "unknown") return null;
  const e = find(kind, entries, local, chart, agent);
  return e && !e.owner ? keyOf(kind, e) : null;
}

/**
 * What the answer lists with no owner label (RFC 0004 §3, §4 `outside`): `{ kind, id }`, id the runtime's name, once
 * per kind and name (the same skill in two profiles is one line), agents then skills then automations, by name. An
 * entry a release claimed by its name (`claimed`, from `claimKey`) is that release's, not outside. Never a state.
 */
export function outsideObjects(seen: Observe | undefined, claimed: ReadonlySet<string> = new Set()): OutsideObject[] {
  const out = new Map<string, OutsideObject>();
  for (const kind of KINDS) {
    const entries = list(seen, kind);
    if (entries === "unknown") continue;
    for (const e of entries) {
      if (e.owner || !presentOf(kind, e) || claimed.has(keyOf(kind, e))) continue;
      // Its name is the owner's to choose: cut to what the document takes, and left out when it is blank.
      const id = nameOf(kind, e).slice(0, OUTSIDE_ID_MAX);
      if (!id.trim()) continue;
      if (!out.has(`${kind}\0${id}`)) out.set(`${kind}\0${id}`, { kind, id });
    }
  }
  return [...out.values()].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
