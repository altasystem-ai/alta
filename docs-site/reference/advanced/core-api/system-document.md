---
title: "core/system/document.ts"
type: "reference"
outline: [2,3]
---

# `core/system/document.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/document.ts"><code>core/system/document.ts</code></a> · <code>npm run docs:gen</code></p>

The state document of a machine, alta.system/1 (RFC 0004 §2 and §4): what is seen, per installed chart and per object, on two axes, sync (does what is seen match what is wanted?) and health (does it work?). The apps built on the engine and the command line read it; an interface never computes a state, it shows the document's. This module is the format, pure: the types, the one state shape, the table from the conditions of alta-chart §14 to health, the roll-up of a release, the object ids and `checkSystem`. No disk, no clock, no network: the server builds the document (server/system/document.mjs) from the release records, the guard's readings and `observe`.

**Standards that cite this file**: [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `SYSTEM_FORMAT` <Badge type="info" text="const" />

```ts
const SYSTEM_FORMAT = "alta.system/1"
```

### `SYNC_STATUSES` <Badge type="info" text="const" />

```ts
const SYNC_STATUSES = ["synced", "out-of-sync", "unknown"] as const
```

### `SyncStatus` <Badge type="info" text="type" />

```ts
type SyncStatus = (typeof SYNC_STATUSES)[number];
```

### `HEALTH_STATUSES` <Badge type="info" text="const" />

```ts
const HEALTH_STATUSES = ["healthy", "progressing", "degraded", "missing", "unknown"] as const
```

### `HealthStatus` <Badge type="info" text="type" />

```ts
type HealthStatus = (typeof HEALTH_STATUSES)[number];
```

### `REPAIR_POLICIES` <Badge type="info" text="const" />

The machine's repair policy (RFC 0004 §5a): `auto` when `system.toml` says nothing.

```ts
const REPAIR_POLICIES = ["auto", "ask"] as const
```

### `RepairPolicy` <Badge type="info" text="type" />

```ts
type RepairPolicy = (typeof REPAIR_POLICIES)[number];
```

### `DEFAULT_REPAIR_POLICY` <Badge type="info" text="const" />

```ts
const DEFAULT_REPAIR_POLICY: RepairPolicy
```

### `ALERT_STATUSES` <Badge type="info" text="const" />

Where the guard tells the owner outside the apps (alta-chart §13, "Telling"; RFC 0004 §5h), read from the owner's
alert file (`~/.config/alta/alert.json`, what the engine's sender `pulse.py tell` reads): `ready` when the sender can
use it, with `provider` the id of the provider it goes with (an open list: `telegram`…); `none` when there is no alert
channel (nothing leaves the machine: the messages exist only in the apps and the journal); `unusable` when
the file is there but the sender would refuse it (not mode 600, unreadable, a token in it, a field missing), with
`provider` when the file names one. Never the destination, never where the token is kept. Its words: `alertWords`
(core/system/titles.ts).

```ts
const ALERT_STATUSES = ["ready", "none", "unusable"] as const
```

### `AlertStatus` <Badge type="info" text="type" />

```ts
type AlertStatus = (typeof ALERT_STATUSES)[number];
```

### `Alert` <Badge type="info" text="interface" />

```ts
interface Alert { status: AlertStatus; provider?: string }
```

### `ALERT_PROVIDER_ID` <Badge type="info" text="const" />

A provider id in `alert.provider`: the id of a row of the provider table, or of a channel the sender knows.

```ts
const ALERT_PROVIDER_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `OBJECT_KINDS` <Badge type="info" text="const" />

```ts
const OBJECT_KINDS = ["agent", "skill", "automation", "connection", "proof"] as const
```

### `ObjectKind` <Badge type="info" text="type" />

```ts
type ObjectKind = (typeof OBJECT_KINDS)[number];
```

### `OUTSIDE_KINDS` <Badge type="info" text="const" />

What `observe` can return with no owner label (RFC 0004 §3): shown, never repaired nor deleted.

```ts
const OUTSIDE_KINDS = ["agent", "skill", "automation"] as const
```

### `OutsideKind` <Badge type="info" text="type" />

```ts
type OutsideKind = (typeof OUTSIDE_KINDS)[number];
```

### `TODO_NEEDS` <Badge type="info" text="const" />

What a todo needs (RFC 0004 §5b): the three cases that are always a request, even under `auto`.

```ts
const TODO_NEEDS = ["person", "money", "data"] as const
```

### `TodoNeed` <Badge type="info" text="type" />

```ts
type TodoNeed = (typeof TODO_NEEDS)[number];
```

### `SYNC_REASONS` <Badge type="info" text="const" />

The reasons of a difference (RFC 0004 §2, "Reason (new)").

```ts
const SYNC_REASONS = ["ObjectMissing", "ObjectModified", "ObjectExtra", "PartDrift", "NotObserved"] as const
```

### `SyncReason` <Badge type="info" text="type" />

```ts
type SyncReason = (typeof SYNC_REASONS)[number];
```

### `RUN_REASONS` <Badge type="info" text="const" />

The reasons of a health the runtime's answer gives: an automation whose last run failed.

```ts
const RUN_REASONS = ["LastRunFailed"] as const
```

### `RunReason` <Badge type="info" text="type" />

```ts
type RunReason = (typeof RUN_REASONS)[number];
```

### `SYSTEM_REASONS` <Badge type="info" text="const" />

Every reason the document may carry: the closed list of alta-chart §14, the reasons of a difference and of a run.

```ts
const SYSTEM_REASONS: readonly Reason[]
```

### `Reason` <Badge type="info" text="type" />

```ts
type Reason = ConditionReason | SyncReason | RunReason;
```

### `PROOF_ROLES` <Badge type="info" text="const" />

What a proof object's local id starts with: the proof's role (`alive/<id>`, `ready/<n>`, `installed/<n>`, n from
1 in the chart's order) or `part/<part id>`, a part read by its `check` mode. Only a part has a sync axis.

```ts
const PROOF_ROLES = ["alive", "ready", "installed", "part"] as const
```

### `ProofRole` <Badge type="info" text="type" />

```ts
type ProofRole = (typeof PROOF_ROLES)[number];
```

### `REPAIR_RESULTS` <Badge type="info" text="const" />

The `result` of a journal line (`actions.jsonl`, alta-chart §13, RFC 0004 §5g).

```ts
const REPAIR_RESULTS = ["ran", "failed", "fixed", "asked", "gave-up", "paused", "todo", "told"] as const
```

### `RepairResult` <Badge type="info" text="type" />

```ts
type RepairResult = (typeof REPAIR_RESULTS)[number];
```

### `Text` <Badge type="info" text="type" />

Words in English and French.

```ts
type Text = { en: string; fr: string };
```

### `State` <Badge type="info" text="type" />

The one state shape (RFC 0004 §2), for the apps and the command line.

```ts
type State =
  | { type: "sync"; status: SyncStatus; reason?: Reason; message?: string; since: string }
  | { type: "health"; status: HealthStatus; reason?: Reason; message?: string; since: string };
```

### `SyncState` <Badge type="info" text="type" />

```ts
type SyncState = Extract<State, { type: "sync" }>;
```

### `HealthState` <Badge type="info" text="type" />

```ts
type HealthState = Extract<State, { type: "health" }>;
```

### `ObjectState` <Badge type="info" text="interface" />

The two axes of an object flattened (RFC 0004 §4): reason, message and since of the axis that is not fine.

```ts
interface ObjectState {
  sync?: SyncStatus;
  health: HealthStatus;
  reason?: Reason;
  message?: string;
  since: string;
}
```

### `Compared` <Badge type="info" text="type" />

A compared field (present or not, `on` or `off`, a version): never a value, a file, a secret, an account or a model.

```ts
type Compared = boolean | string;
```

### `LastRun` <Badge type="info" text="interface" />

```ts
interface LastRun { at: string; ok: boolean | "unknown" }
```

### `LastRepair` <Badge type="info" text="interface" />

```ts
interface LastRepair { at: string; repair: string; kind: RepairKind; result: RepairResult }
```

### `SystemObject` <Badge type="info" text="interface" />

```ts
interface SystemObject extends ObjectState {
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
```

### `SystemRelease` <Badge type="info" text="interface" />

```ts
interface SystemRelease {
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
```

### `SystemMember` <Badge type="info" text="interface" />

A member of a bundle as the machine's document says it (RFC 0037 §3.2): its instance's axes, read, never computed by a page.

```ts
interface SystemMember { chart: string; optional?: true; installed: boolean; version?: string; sync?: SyncStatus; health?: HealthStatus }
```

### `bundleMemberStates` <Badge type="info" text="function" />

The members of a bundle release, from the other releases of the document: each member's instance in the bundle's
space (or the machine scope), its version and axes; `installed: false` when the machine has none.

```ts
function bundleMemberStates(members: readonly { id: string; optional?: boolean }[], space: string, releases: readonly Pick<SystemRelease, "chart" | "space" | "project" | "version" | "sync" | "health">[]): SystemMember[]
```

### `OutsideObject` <Badge type="info" text="interface" />

```ts
interface OutsideObject { kind: OutsideKind; id: string; name?: string }
```

### `Todo` <Badge type="info" text="interface" />

One thing left to do (section 6). `objects`: the ids of the release's objects that make it a todo (what is missing,
modified or failing), in the document's order; absent when no object does (a value, an unfinished step).

```ts
interface Todo { chart: string; space: string; project?: string; step: string; title: Text; why: Reason; /** Its last run failed: what the program said, one line, as an object's `message`. */ message?: string; needs: TodoNeed; objects?: string[]; /** The connection it is about (RFC 0031 §4): an id of `connections`. */ connection?: string }
```

### `SystemProject` <Badge type="info" text="interface" />

A project of a space, as the machine's document says it (RFC 0029 §8): its id, its title, the worst of its instances'; never its path.

```ts
interface SystemProject { id: string; title: string; sync: SyncStatus; health: HealthStatus }
```

### `RoleHolder` <Badge type="info" text="interface" />

Who holds a role in a space: an agent of a release of that space, or the machine chart's main agent (`agent: "main"`,
a release of the machine scope, RFC 0032). `through`: the release of the space whose agent of that role works as the
main agent (its `space.main`): the main agent's directing is on.

```ts
interface RoleHolder { chart: string; agent: string; through?: string }
```

### `SystemSpace` <Badge type="info" text="interface" />

A space of the machine (RFC 0020 §11): its axes, the worst of its releases', who holds each role, what is missing.

```ts
interface SystemSpace {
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
```

### `KNOWLEDGE_SEARCH` <Badge type="info" text="const" />

The ways a space's documents are searched (alta-knowledge-0.1 §4).

```ts
const KNOWLEDGE_SEARCH = ["words", "meaning"] as const
```

### `MEANING_PROVIDERS` <Badge type="info" text="const" />

The providers a space's search by meaning may use (the embeddings providers, alta-chart-extensions-0.2 §4a).

```ts
const MEANING_PROVIDERS = ["ollama", "openai", "voyage"] as const
```

### `SpaceBlock` <Badge type="info" text="interface" />

One block of a space's profile, as the machine's document says it: its state, never its text.

```ts
interface SpaceBlock { key: string; title: Text; scope: "space" | "chart"; state: BlockState; change?: true; reason?: BlockReason; since: string }
```

### `SpaceKnowledge` <Badge type="info" text="interface" />

The knowledge of a space (alta-knowledge-0.1 §9): built by the server from the profile and the index.

```ts
interface SpaceKnowledge {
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
```

### `SystemDocument` <Badge type="info" text="interface" />

```ts
interface SystemDocument {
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
```

### export … <Badge type="info" text="re-export" />

```ts
export type { SystemConnection, SystemDefault, SystemSetup };
```

### `DEFAULT_SPACES` <Badge type="info" text="const" />

The spaces of a machine where the owner never made one: `default`, with its title.

```ts
const DEFAULT_SPACES: readonly { id: string; title: string }[]
```

### `emptyDocument` <Badge type="info" text="const" />

A document with nothing installed yet. `spaces`: the spaces file's ids and titles (`default` alone when absent).

```ts
const emptyDocument = (target: string, at: string, repair: RepairPolicy = DEFAULT_REPAIR_POLICY, alert: Alert = { status: "none" }, spaces: readonly { id: string; title: string }[] = DEFAULT_SPACES): SystemDocument => …
```

### `releaseScope` <Badge type="info" text="function" />

The scope of a release: its record's `space` when it says one, else the chart's scope (`default` for a chart of space
scope, `machine` otherwise), as a record written before spaces existed is read.

```ts
function releaseScope(chart: { kind?: unknown; space?: unknown } | null | undefined, record?: { space?: unknown } | null): string
```

### `spaceRows` <Badge type="info" text="function" />

```ts
function spaceRows(
  spaces: readonly SpaceIn[],
  releases: readonly (Pick<SystemRelease, "chart" | "space" | "sync" | "health"> & { project?: string })[],
  charts: readonly { id: string; space?: unknown }[],
): SystemSpace[]
```

### `CONDITION_HEALTH` <Badge type="info" text="const" />

The table of RFC 0004 §2: the ten condition states stay what an install uses; health is derived from them.

```ts
const CONDITION_HEALTH: Readonly<Record<ConditionState, HealthStatus>>
```

### `healthOf` <Badge type="info" text="const" />

```ts
const healthOf = (state: ConditionState): HealthStatus => …
```

### `SYNC_WORST_FIRST` <Badge type="info" text="const" />

The orders of the roll-up (RFC 0004 §2): the first that appears wins.

```ts
const SYNC_WORST_FIRST: readonly SyncStatus[]
```

### `HEALTH_WORST_FIRST` <Badge type="info" text="const" />

```ts
const HEALTH_WORST_FIRST: readonly HealthStatus[]
```

### `worstSync` <Badge type="info" text="function" />

The worst of several sync statuses; `unknown` when there are none (nothing was read).

```ts
function worstSync(list: readonly (SyncStatus | undefined)[]): SyncStatus
```

### `worstHealth` <Badge type="info" text="function" />

The worst of several health statuses; `unknown` when there are none (nothing was read).

```ts
function worstHealth(list: readonly (HealthStatus | undefined)[]): HealthStatus
```

### `rollUp` <Badge type="info" text="function" />

A release's axes: the worst of its objects'. An object with no sync (an `alive` or `ready` proof) counts for health
only. An agent, a skill or an automation that was read, is as wanted, and that nothing proves yet (`unknown` with no
reason: no proof names it, it never ran) says nothing of the release's health when another object does. An
`observedRevision` lower than `revision` (an upgrade or a rollback under way) counts as `progressing`.

```ts
function rollUp(release: Pick<SystemRelease, "revision" | "observedRevision"> & { objects: readonly (Pick<SystemObject, "sync" | "health"> & Partial<Pick<SystemObject, "kind" | "reason">>)[] }): { sync: SyncStatus; health: HealthStatus }
```

### `withAxes` <Badge type="info" text="function" />

A release with its axes computed from its objects.

```ts
function withAxes<R extends Omit<SystemRelease, "sync" | "health">>(release: R): R & { sync: SyncStatus; health: HealthStatus }
```

### `objectState` <Badge type="info" text="function" />

The two states of an object flattened into its fields (RFC 0004 §4): `sync` and `health` are the two statuses;
`reason`, `message` and `since` are those of the axis that is not fine, health first when both are not. When both
are fine, `since` is the later of the two (when the object last changed).

```ts
function objectState(sync: SyncState | undefined, health: HealthState): ObjectState
```

### `TARGET_ID` <Badge type="info" text="const" />

A machine's name (RFC 0004 §8, the grammar of alta-runtime §3.1).

```ts
const TARGET_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `objectId` <Badge type="info" text="function" />

`<target>/<space or machine>/<chart>/<kind>/<local id>`; a project instance's names its project in the chart's
segment, `<chart>@<project>` (RFC 0029 §8). A proof's local id is `<role>/<id>` (`proofLocalId`).

```ts
function objectId(target: string, scope: string, chart: string, kind: ObjectKind, local: string, project?: string): string
```

### `proofLocalId` <Badge type="info" text="const" />

The local id of a proof object: `alive/<id>`, `ready/<n>`, `installed/<n>` (n from 1) or `part/<part id>`.

```ts
const proofLocalId = (role: ProofRole, id: string | number) => …
```

### `ObjectIdParts` <Badge type="info" text="interface" />

```ts
interface ObjectIdParts { target: string; scope: string; chart: string; kind: ObjectKind; local: string; role?: ProofRole; project?: string }
```

### `parseObjectId` <Badge type="info" text="function" />

The parts of an object id, or null when it does not follow the grammar.

```ts
function parseObjectId(id: unknown): ObjectIdParts | null
```

### `hasSync` <Badge type="info" text="const" />

Whether an object has a sync axis: every kind, except a proof that is not a part's (`alive`, `ready`, `installed`).

```ts
const hasSync = (kind: ObjectKind, role?: ProofRole) => …
```

### `TODO_STEP` <Badge type="info" text="const" />

A step id of the install plan (`installPlan`, core/charts/plan.ts) a todo may name (RFC 0004 §6): `need-<id>`, `value-<id>`, `part-<id>` (with
`part-bind-need-<id>` and `part-main`), `signin-<sign-in id>` and `ready-<n>`.

```ts
const TODO_STEP = /^(?:(?:need|value|part|signin)-[a-z0-9][a-z0-9-]{0,63}|ready-[1-9][0-9]{0,3}|project)$/
```

### `isTodoStep` <Badge type="info" text="const" />

```ts
const isTodoStep = (s: unknown): s is string => …
```

### `SystemProblem` <Badge type="info" text="interface" />

One problem of a document; `rule` is a rule id `system.*` (RFC 0004, "Rules").

```ts
interface SystemProblem { rule: SystemRule; field: string; msg: string }
```

### `TODO_OBJECTS_MAX` <Badge type="info" text="const" />

The most objects one todo names.

```ts
const TODO_OBJECTS_MAX = 64
```

### `SYSTEM_RULES` <Badge type="info" text="const" />

```ts
const SYSTEM_RULES = ["system.format", "system.key", "system.status", "system.id", "system.todo-step", "system.diff", "system.space", …
```

### `SystemRule` <Badge type="info" text="type" />

```ts
type SystemRule = (typeof SYSTEM_RULES)[number];
```

### `formatSystemProblem` <Badge type="info" text="const" />

```ts
const formatSystemProblem = (p: SystemProblem) => …
```

### `MESSAGE_MAX` <Badge type="info" text="const" />

```ts
const MESSAGE_MAX = 200
```

### `OUTSIDE_ID_MAX` <Badge type="info" text="const" />

The longest name of an object outside any chart.

```ts
const OUTSIDE_ID_MAX = 128
```

### `systemProblems` <Badge type="info" text="function" />

Every problem of a document (empty = valid). The server never serves a document that has one.

```ts
function systemProblems(doc: unknown): SystemProblem[]
```

### `checkSystem` <Badge type="info" text="function" />

Problems of a document, one line each (empty = valid), as `checkGrants` for a grants file.

```ts
function checkSystem(doc: unknown): string[]
```
