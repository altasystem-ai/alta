---
title: "core/charts/repairs.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/repairs.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/repairs.ts"><code>core/charts/repairs.ts</code></a> · <code>npm run docs:gen</code></p>

Repairs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §13): the closed list of repair kinds a chart may declare, the class of each (what may run by itself under the policy `auto`), and which of them the owner may allow to run without being asked each time under `ask` (a standing grant). Pure.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `RepairKind` <Badge type="info" text="type" />

```ts
type RepairKind =
  | "service.restart" | "model.pull" | "signin.refresh" | "runtime.recover" | "automation.rerun" | "channel.reconnect"
  | "part.reapply" | "signin.again" | "channel.pair" | "instructions.restore" | "runtime.link" | "runtime.rollback"
  | "runtime.settings" | "disk.clean" | "automations.follow";
```

### `RepairClass` <Badge type="info" text="type" />

What a repair touches (RFC 0004 section 5b), closed and in code; a chart cannot change one. `safe`: puts back
something the chart owns, nothing typed, nothing paid, nothing removed, doing it twice is doing it once. `person`: a
person must type, choose or look. `money`: may cost money or model calls. `data`: removes, archives or writes over
the owner's data. Only `safe` runs by itself under `auto`; the others are always asked, with their class as `needs`.

```ts
type RepairClass = "safe" | "person" | "money" | "data";
```

### `REPAIR_CLASSES` <Badge type="info" text="const" />

```ts
const REPAIR_CLASSES: readonly RepairClass[]
```

### `RepairPolicy` <Badge type="info" text="type" />

The machine's repair policy (RFC 0004 section 5a): `auto` (the default) or `ask`.

```ts
type RepairPolicy = "auto" | "ask";
```

### `REPAIR_POLICIES` <Badge type="info" text="const" />

```ts
const REPAIR_POLICIES: readonly RepairPolicy[]
```

### `RepairKindInfo` <Badge type="info" text="interface" />

```ts
interface RepairKindInfo {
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
```

### `REPAIR_KINDS` <Badge type="info" text="const" />

The closed list. Owner's decision (5 December): at launch only service.restart, model.pull and runtime.recover can
be granted; instructions.restore joined them (RFC 0046: it puts back only the engine's own blocks, the previous text
copied first), then runtime.link (RFC 0048: it puts back only the engine's own plugin),
and runtime.rollback (RFC 0050: a version that worked, nothing of the owner's deleted), then runtime.settings and
disk.clean (RFC 0074: settings that worked, the broken ones kept; files that programs make again). automations.follow joined them (RFC 0078: texts of Alta nobody changed, no new command allowed); channel.reconnect joined them (RFC 0076: a channel that gave up is started with the account it holds; one somebody
stopped or signed out is left as it is). signin.refresh stays "not-yet" until a real command of each tool was verified;
automation.rerun is always asked (a run may cost a model call). The classes (RFC 0004 section 5b): signin.refresh
is `person` until verified on a machine, as today; part.reapply is `person` here, its class
for a proof's repair list. As a sync repair its class depends on the difference (`reapplyClass`): `safe` only for a
missing object (`ObjectMissing`) whose part's executor is marked `repair: "auto"` and that spends nothing.

```ts
const REPAIR_KINDS: readonly RepairKindInfo[]
```

### `REPAIR_KIND_IDS` <Badge type="info" text="const" />

```ts
const REPAIR_KIND_IDS: readonly string[]
```

### `repairKind` <Badge type="info" text="const" />

```ts
const repairKind = (k: unknown) => …
```

### `grantable` <Badge type="info" text="const" />

```ts
const grantable = (k: unknown) => …
```

### `repairClass` <Badge type="info" text="const" />

The class of a repair kind; undefined for a kind outside the closed list.

```ts
const repairClass = (k: unknown): RepairClass | undefined => …
```

### `Repair` <Badge type="info" text="interface" />

A repair a chart declares.

```ts
interface Repair { id: string; kind: RepairKind; args?: Record<string, string | number | boolean>; title?: { en?: string; fr?: string }; suggest?: boolean }
```

### `GRANTS_SCHEMA` <Badge type="info" text="const" />

```ts
const GRANTS_SCHEMA = "alta.grants/0.1"
```

### `Grant` <Badge type="info" text="interface" />

One standing yes: one repair id of one chart, for the declaration it had when the owner ticked the box.

```ts
interface Grant {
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
```

### `GrantsFile` <Badge type="info" text="interface" />

```ts
interface GrantsFile { schema: typeof GRANTS_SCHEMA; paused: boolean; grants: Grant[] }
```

### `emptyGrants` <Badge type="info" text="const" />

```ts
const emptyGrants = (): GrantsFile => …
```

### `checkGrants` <Badge type="info" text="function" />

Problems of a grants file (`grants.*`): the server refuses to use a file that has one.

```ts
function checkGrants(g: unknown): string[]
```

### `AliveLike` <Badge type="info" text="interface" />

```ts
interface AliveLike { id: string; grace?: number; repair?: string[]; part?: string; when?: When }
```

### `grantSubject` <Badge type="info" text="function" />

What a grant's digest is the sha256 of (the caller hashes it): null when the chart has no such repair.

```ts
function grantSubject(chart: ChartLike, repairId: string): string | null
```

### `grantsOfScope` <Badge type="info" text="const" />

The grants of the instances of one scope (a space id, or `machine` for the grants with no `space`), or of one `project` of that space.

```ts
const grantsOfScope = (g: G, scope: string, project?: string): G => …
```

### `grantFor` <Badge type="info" text="function" />

The owner's grant for this repair of this chart, if it still holds (same kind, same digest, grantable).

```ts
function grantFor(grants: Pick<GrantsFile, "grants">, chartId: string, repair: Repair, digest: string | undefined): Grant | undefined
```

### `REPAIR_RULES` <Badge type="info" text="const" />

The decision table (docs/standards/alta-chart-extensions-0.2.md §13), in one place.

```ts
const REPAIR_RULES = { /** Failures in a row before an incident opens, when the proof gives no `grace`. */ grace: 2, /** The delay before …
```

### `Incident` <Badge type="info" text="interface" />

An open incident: an alive proof failed `grace` times in a row, or its check answered `outdated` (an update is due:
`outdated`, which is no breakdown). It closes only when the proof passes again.

```ts
interface Incident {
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
```

### `RepairHistory` <Badge type="info" text="interface" />

What happened before, read from the ledger and the guard's state.

```ts
interface RepairHistory {
  /** Automatic runs: one per run, on this machine. `space`: the instance's space outside the machine scope and
   *  `default` (RFC 0020 §5: those two share bare names), absent otherwise. */
  runs: { at: number; chart: string; repair: string; kind: RepairKind; space?: string }[];
  /** Incidents opened (this one included), per proof, with the same `space`. */
  incidents: { at: number; chart: string; proof: string; space?: string }[];
}
```

### `RepairState` <Badge type="info" text="interface" />

```ts
interface RepairState {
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
```

### `RepairDecision` <Badge type="info" text="type" />

```ts
type RepairDecision =
  /** `grant`: under `ask`, the owner's grant that allows it; absent under `auto`, where the class `safe` allows it. */
  | { do: "run"; repair: Repair; class: RepairClass; grant?: Grant; attempt: number }
  | { do: "wait"; until: number; reason: "grace" | "settle" | "backoff" | "busy" }
  /** `not-safe` (under `auto`): no repair of the list is `safe`; `needs` is the class of the first one, for its todo. */
  | { do: "ask"; repairs: string[]; reason: "not-granted" | "not-safe" | "nothing-declared" | "switch-off" | "paused" | "flapping" | "daily-cap" | "circuit-breaker"; pause?: true; needs?: Exclude<RepairClass, "safe"> }
  | { do: "give-up"; reason: "RepairGaveUp"; condition: "Drifted" };
```

### `nextIncident` <Badge type="info" text="function" />

The incident after one reading of the proof: null when it passes (the only success), else one more failure. An
update due and a breakdown are two incidents: a reading of the other kind opens a new one, which keeps the last run
for its settle time.

```ts
function nextIncident(prev: Incident | null, chart: string, proof: string, passed: boolean, now: number, outdated = false): Incident | null
```

### `proofPolicy` <Badge type="info" text="function" />

The policy that applies to the repairs of one alive proof (RFC 0004 section 5a): the machine's, or `ask` when the
proof names a part (`part`) that says `repair: "ask"`. A part may be more careful than the machine, never less.

```ts
function proofPolicy(chart: ChartLike, proofId: string, machine: RepairPolicy): RepairPolicy
```

### `StopReason` <Badge type="info" text="type" />

What a stop of the guard sets on the object (RFC 0004 section 5e): degraded, with this reason.

```ts
type StopReason = "RepairGaveUp" | "RepairFlapping" | "RepairsPaused";
```

### `stopReason` <Badge type="info" text="function" />

The reason a decision stops automatic repair of an incident, or null when it is no stop: the attempts used up
(`RepairGaveUp`), flapping (`RepairFlapping`), the circuit breaker or the owner's pause (`RepairsPaused`).

```ts
function stopReason(d: RepairDecision): StopReason | null
```

### `decideRepair` <Badge type="info" text="function" />

What the guard loop does for one failing alive proof, now. Pure: every rule of the table, in this order: grace,
the proof's repairs, the machine switch and the pause, flapping, the circuit breaker, busy, settle, then each repair
of the proof's list in order (allowed, under its daily cap and its three attempts, after its backoff; the attempts
used up, once more every six hours: what stood in the way may have gone, and nobody may be there). A repair is
allowed when the policy is `auto` and its class is `safe`, or when the policy is `ask` and the owner granted it.
The policy is the machine's (`state.policy`), or `ask` for a proof whose part says so (`proofPolicy`).
An incident `outdated` (an update due) waits for no grace and is never flapping; every other rule holds.

```ts
function decideRepair(incident: Incident, chart: ChartLike, grants: Pick<GrantsFile, "grants">, history: RepairHistory, state: RepairState, now: number): RepairDecision
```

### `AskedWhy` <Badge type="info" text="type" />

Why a repair is asked instead of running by itself: the machine's policy `ask` (every repair, unless the owner
gave a standing grant), its class (`person`, `money`, `data`), a part that says `repair: "ask"`, or no `alive` proof names it (the guard never tries it).

```ts
type AskedWhy = Exclude<RepairClass, "safe"> | "policy" | "part" | "no-proof";
```

### `RepairPlanLine` <Badge type="info" text="interface" />

One repair of a chart as the consent step and `alta template` say it.

```ts
interface RepairPlanLine {
  id: string;
  kind: RepairKind;
  title: { en: string; fr: string };
  class: RepairClass;
  /** Runs by itself when its proof fails, then is reported (RFC 0004 section 5c). */
  alone: boolean;
  /** Absent when it runs by itself. */
  asked?: AskedWhy;
}
```

### `repairWords` <Badge type="info" text="function" />

The words of a repair: its `title`, else a sentence from its kind and arguments.

```ts
function repairWords(r: Repair): { en: string; fr: string }
```

### `repairUsed` <Badge type="info" text="function" />

Is this repair one the chart can run with these answers? Not when every proof that names it is read only for another
answer (its `when` on a value), such as the repairs of the runtime that was not chosen. One no proof names is kept.

```ts
function repairUsed(chart: ChartLike, id: string, chosen?: Record<string, unknown>): boolean
```

### `repairPlan` <Badge type="info" text="function" />

Each repair of a (bound) chart under the machine's policy: whether it runs by itself, and why not. The rule of
`decideRepair`: under `auto`, a `safe` repair of a proof whose policy is `auto` (`proofPolicy`) runs by itself; the
rest is asked. A repair named by several proofs runs by itself when one of them allows it. `chosen`: the answers; a
repair they leave out (`repairUsed`) is not listed.

```ts
function repairPlan(chart: ChartLike, policy: RepairPolicy, chosen?: Record<string, unknown>): RepairPlanLine[]
```

### `repairLines` <Badge type="info" text="function" />

The consent step's block (RFC 0004, "How it is shown"), in English and French: "Fixed without asking, and
reported", one line per repair that runs by itself, then what is always asked with why. Under the policy `ask`, one
heading for all. Empty for a chart with no repair. Two repairs that read the same (the chart's own `restart-ollama`
and the Ollama row's `need-ollama-restart`) are one line: the block says what happens, not how many ids do it.

```ts
function repairLines(all: readonly RepairPlanLine[]): { en: string[]; fr: string[] }
```

### `SyncReason` <Badge type="info" text="type" />

The differences of the sync axis a part can be applied again for (RFC 0004 section 2).

```ts
type SyncReason = "ObjectMissing" | "ObjectModified" | "PartDrift";
```

### `reapplyClass` <Badge type="info" text="function" />

The class of `part.reapply` for one difference (RFC 0004 section 5b): `safe` only for `ObjectMissing`, when the
part's executor is marked `repair: "auto"` (no secret, no pay, never archives: `executorTableProblems`) and the part
spends nothing (`spendsModel`: it turns on an automation with `spends: "model"`, then `money`). A changed object
(`ObjectModified`) or a drifted part (`PartDrift`) may be a change the owner made on purpose: always `person`.

```ts
function reapplyClass(reason: unknown, executor: { repair?: "auto" } | undefined, spendsModel = false): Exclude<RepairClass, "data">
```

### `ReapplyState` <Badge type="info" text="interface" />

What the guard knows when it decides a sync repair (the machine, not the object).

```ts
interface ReapplyState {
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
```

### `ReapplyDecision` <Badge type="info" text="type" />

```ts
type ReapplyDecision =
  | { do: "run"; class: "safe" }
  | { do: "wait"; reason: "busy" }
  | { do: "ask"; reason: "not-safe" | "policy" | "switch-off" | "paused" | "circuit-breaker" | "tried"; needs: Exclude<RepairClass, "safe"> };
```

### `decideReapply` <Badge type="info" text="function" />

The guard's decision for one object `out-of-sync` (RFC 0004 lot 4e). Pure. It puts back by itself only a missing
object of class `safe` (`reapplyClass`), under `auto` for its part, with the switch on, not paused, under the
circuit breaker, and **once**: `tried` (a sync repair of this object already ran in the last 24 h) makes it a
request, so a missing object is put back once, then reported to the owner as a todo. Everything else is asked.

```ts
function decideReapply(o: { reason: unknown; class: Exclude<RepairClass, "data">; partAsks?: boolean; tried?: boolean }, state: ReapplyState): ReapplyDecision
```

### `reapplyId` <Badge type="info" text="const" />

The repair id of the sync repair of one part, as the journal names it: `reapply-<part id>`, cut to a repair id.

```ts
const reapplyId = (part: string) => …
```
