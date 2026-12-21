---
title: "core/system/sync.ts"
type: "reference"
outline: [2,3]
---

# `core/system/sync.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/sync.ts"><code>core/system/sync.ts</code></a> · <code>npm run docs:gen</code></p>

The sync axis of alta.system/1 (RFC 0004 §2, "Sync: the release record against the runtime"; docs/standards/ alta-system-1.md §2): what a release wants, compared with what the runtime's `observe` answers (alta-runtime §3.2), per object, on a closed list of fields. Pure: no disk, no clock, no network. The server (server/system/document.mjs) gives it the wanted objects of each release and the answer of the release's bound runtime. compareObject(w, seen, owner, carried?) one wanted agent, skill or automation against the answer: its sync, the compared field on both sides, `missing` when it is not there, an automation's last run extraObjects(chart, wanted, seen) what the answer lists with this chart's owner label and the release no longer wants (`ObjectExtra`) observedRevision(owner, seen, carried?) the revision this chart's labelled objects carry, when it is neither the release's nor the one `carried` (the record's `labels`) says the object keeps outsideObjects(seen, claimed) what the answer lists with no owner label (`outside`), except what a release claims by its name The compared fields (RFC 0004 §2), and nothing else (an agent's files, tools and model are not compared): agent present; its owner label names this chart and revision, or the revision that last wrote it when later revisions kept it (`carried`) (a label of another chart or another revision: `ObjectModified`) skill present (a skill a chart gives to its agents: in each one's own skills); its version, when the chart pins one (a version the runtime does not give: `unknown`) automation present; `on` or `off`, "on" only when a part of the chart turns it on (`automation.enable`) The rules shared by every kind: - a list the runtime answered "unknown" (it could not read it, or a duplicate made it unbelievable): `unknown` (`NotObserved`), never `synced`; a field it answered "unknown" (an automation's state, a version it does not give): the same. - wanted and not listed, or listed `present: false`: `out-of-sync`, `ObjectMissing`, health `missing`. A runtime that omits an object it lost (a labelled automation whose job is gone) says the same thing. - an object is found by its name in the runtime (an agent's id, an automation's key, a skill's id: its slug, or the name of an `@scope/name` ref); among several entries of that name (one per agent), the one labelled for this chart, else one present. - an object listed with no owner label that a release wants by its name (the runtime's main agent, a label not written yet) is that release's: it is compared, and it is not `outside`. - spaces (RFC 0020 §5): an agent or an automation of an instance in a space other than `default` is named `<space>--<id>` in the runtime (`runtimeName`); a label is the release's when its chart and its space are (a label with no `space` is the release of that chart in `default` or the machine scope).

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `sameOwner` <Badge type="info" text="function" />

Whether an object's label is this release's (RFC 0020 §5): the same chart, the same space and the same project; a label with no `space`
(written before spaces) is the release of that chart in `default` or the machine scope.

```ts
function sameOwner(label: Owner | undefined, who: Who): boolean
```

### `ObservedKind` <Badge type="info" text="type" />

The kinds `observe` answers for, as the document names them.

```ts
type ObservedKind = OutsideKind;
```

### `WantedObject` <Badge type="info" text="interface" />

One object a release wants (RFC 0004 §2, "Wanted"): from the release record's chart, values and bindings.

```ts
interface WantedObject {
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
```

### `Compare` <Badge type="info" text="interface" />

The comparison of one object.

```ts
interface Compare {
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
```

### `CarriedLabels` <Badge type="info" text="type" />

The revisions whose owner label an object kept from an earlier revision still carries (the release record's
`labels`, alta-chart §14): `"<kind>/<name>"` → revision. An upgrade, a rollback or a provider change that does not
write an object again leaves its label at the revision that last wrote it.

```ts
type CarriedLabels = Readonly<Record<string, number>>;
```

### `compareObject` <Badge type="info" text="function" />

One wanted object against the answer of its release's runtime. `owner`: the release's own label.

```ts
function compareObject(w: WantedObject, seen: Observe | undefined, owner: Owner, carried?: CarriedLabels): Compare
```

### `extraObjects` <Badge type="info" text="function" />

What the answer lists with this chart's owner label, present, and that the release does not want (`ObjectExtra`,
RFC 0004 §2): `{ kind, local }`, once per kind and name, in the order of the answer.

```ts
function extraObjects(chart: Who, wanted: readonly Pick<WantedObject, "kind" | "local">[], seen: Observe | undefined): { kind: ObservedKind; local: string }[]
```

### `observedRevision` <Badge type="info" text="function" />

The revision the runtime's objects of this chart carry (their owner labels, objects present only), when it is not
the release's: the oldest one that differs (an upgrade or a rollback under way, RFC 0004 §4). Undefined when every
label names the release's revision, or none was read.

```ts
function observedRevision(owner: Owner, seen: Observe | undefined, carried?: CarriedLabels): number | undefined
```

### `claimKey` <Badge type="info" text="function" />

The key by which a release claims an entry with no label it compared (`claimKey`), for `outsideObjects`.

```ts
function claimKey(kind: ObservedKind, seen: Observe | undefined, local: string, chart: Who, agent?: string): string | null
```

### `outsideObjects` <Badge type="info" text="function" />

What the answer lists with no owner label (RFC 0004 §3, §4 `outside`): `{ kind, id }`, id the runtime's name, once
per kind and name (the same skill in two profiles is one line), agents then skills then automations, by name. An
entry a release claimed by its name (`claimed`, from `claimKey`) is that release's, not outside. Never a state.

```ts
function outsideObjects(seen: Observe | undefined, claimed: ReadonlySet<string> = new Set()): OutsideObject[]
```
