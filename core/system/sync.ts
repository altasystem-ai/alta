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
//   skill        present; its version, when the chart pins one (a version the runtime does not give: `unknown`)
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

import type { Observe, ObservedAgent, ObservedAutomation, ObservedSkill, Owner } from "../runtimes/observe";
import type { Compared, LastRun, OutsideKind, OutsideObject, Reason, SyncStatus } from "./document";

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

function find(kind: ObservedKind, entries: Entry[], local: string, chart: string): Entry | undefined {
  const hits = entries.filter(e => sameName(kind, e, local));
  return hits.find(e => e.owner?.chart === chart && presentOf(kind, e)) ?? hits.find(e => presentOf(kind, e)) ?? hits.find(e => e.owner?.chart === chart) ?? hits[0];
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
  const e = find(w.kind, entries, w.local, owner.chart);
  if (!e || !presentOf(w.kind, e))
    return { sync: { status: "out-of-sync", reason: "ObjectMissing" }, missing: true, wanted: true, seen: false, read: true };

  if (w.kind === "agent") {
    const o = e.owner;
    if (o && o.chart !== owner.chart) return { sync: { status: "out-of-sync", reason: "ObjectModified", message: `labelled for the chart ${o.chart}` }, read: true };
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
  if (nameOf(w.kind, e) !== w.local) return { sync: { status: "synced" }, ...lastRun, read: true };
  if (a.state !== onOff.wanted) return { sync: { status: "out-of-sync", reason: "ObjectModified" }, ...onOff, seen: a.state, ...lastRun, read: true };
  return { sync: { status: "synced" }, ...onOff, seen: a.state, ...lastRun, read: true };
}

/**
 * What the answer lists with this chart's owner label, present, and that the release does not want (`ObjectExtra`,
 * RFC 0004 §2): `{ kind, local }`, once per kind and name, in the order of the answer.
 */
export function extraObjects(chart: string, wanted: readonly Pick<WantedObject, "kind" | "local">[], seen: Observe | undefined): { kind: ObservedKind; local: string }[] {
  const out: { kind: ObservedKind; local: string }[] = [];
  const has = new Set(wanted.map(w => `${w.kind}\0${w.local}`));
  for (const kind of KINDS) {
    const entries = list(seen, kind);
    if (entries === "unknown") continue;
    for (const e of entries) {
      const key = `${kind}\0${nameOf(kind, e)}`;
      if (e.owner?.chart !== chart || !presentOf(kind, e) || has.has(key)) continue;
      has.add(key);
      out.push({ kind, local: nameOf(kind, e) });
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
      if (e.owner?.chart !== owner.chart || !presentOf(kind, e)) continue;
      const n = nameOf(kind, e), m = kind === "automation" ? ENGINE_JOB.exec(n) : null;
      if (labelOk(e.owner.revision, owner, carried, `${kind}/${n}`) || (m && labelOk(e.owner.revision, owner, carried, `${kind}/${m[1]}-${m[2]}`))) continue;
      other.add(e.owner.revision);
    }
  }
  return other.size ? Math.min(...other) : undefined;
}

/** The key by which a release claims an entry with no label it compared (`claimKey`), for `outsideObjects`. */
export function claimKey(kind: ObservedKind, seen: Observe | undefined, local: string, chart: string): string | null {
  const entries = list(seen, kind);
  if (entries === "unknown") return null;
  const e = find(kind, entries, local, chart);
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
      const id = nameOf(kind, e);
      if (!out.has(`${kind}\0${id}`)) out.set(`${kind}\0${id}`, { kind, id });
    }
  }
  return [...out.values()].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
