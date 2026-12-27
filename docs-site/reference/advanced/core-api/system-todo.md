---
title: "core/system/todo.ts"
type: "reference"
outline: [2,3]
---

# `core/system/todo.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/todo.ts"><code>core/system/todo.ts</code></a> · <code>npm run docs:gen</code></p>

`todo` of the state document alta.system/1 (RFC 0004 §6, docs/standards/alta-system-1.md §6): what is left to do, as steps of the chart's install plan (`installPlan`, core/charts/plan.ts), so doing a todo is doing that step again: the same plan card, the same inputs, the same proof. Nothing new can be run through a todo. Pure: from one release's chart, record, objects (as the document has them) and the guard's open incidents. No disk, no clock. The server calls it (server/system/document.mjs) each time it builds the document; a todo closes by itself when its cause is gone at the next build. Where a todo comes from, in this order (the first cause of a step gives its `why` and `needs`): 1. the guard stopped or asks (RFC 0004 §5e): a failing alive proof, degraded, whose incident has a stop (`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`) or a repair the guard asks for (under `auto` one that is not `safe`, under `ask` one not granted, the machine switch off, the daily cap, no repair declared). The step is the proof's `part`; for a need's provider proof (`need-<provider>`), the provider's first sign-in step, or the step of the need bound to a provider with no sign-in. A proof with neither has no step: no todo (rule `chart.alive-part`). While the guard runs or waits for a repair, there is no todo. 2. a difference (sync): an object `out-of-sync` with `ObjectModified`, `PartDrift` or `ObjectMissing` gives the step of the part that creates it; a connection with no provider gives its need step (`NeedUnmet`). A missing object the guard puts back by itself (`decideReapply`, RFC 0004 lot 4e: class `safe`, policy `auto`, not tried yet) has no todo: it becomes one only when the guard asks (it already tried once, the switch is off, the owner paused). 3. the install is not finished: a part whose condition in the release record (alta-chart §14, `part-<id>`, written by the run engine) waits for the owner (`NeedsInput`, `Blocked` but not `Busy`, `Planned`) or failed (`Failed`, `Drifted`), and a required value with no answer (`value-<id>`, `ValueMissing`). A need, a value or a sign-in step has no stored condition: what it waits for is read from the release and the objects. A step the chart's install plan does not have is never a todo.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `TodoIncident` <Badge type="info" text="interface" />

The guard's open incident of one alive proof, as its state keeps it (server/charts/guard.mjs): only what a todo reads.

```ts
interface TodoIncident {
  /** Why automatic repair stopped for it (RFC 0004 §5e). */
  stop?: StopReason;
  /** The reason of the guard's last request (`decideRepair`'s `ask`); cleared when a repair runs. */
  asked?: string;
}
```

### `TodoRelease` <Badge type="info" text="interface" />

One installed release, as the document is built from it.

```ts
interface TodoRelease {
  /** The chart with its needs bound (`expandChart`): its parts, sign-ins, alive proofs and repairs. */
  chart: Chart;
  /** The chart file (its needs as written); the chart when absent. */
  raw?: { needs?: unknown } | null;
  /** The release record: what it was installed with, and its conditions per step of the install plan. */
  record: { values?: Record<string, unknown>; bindings?: Record<string, unknown>; conditions?: unknown; space?: unknown };
  /** The space of the instance, or `machine` (RFC 0020): `releaseScope` of the chart and record when absent. */
  space?: string;
  /** The project of a project instance (RFC 0029 §8), in its space. */
  project?: string;
  /** The chosen values with the bindings (what a reference `$<id>` reads); the record's values when absent. */
  chosen?: Record<string, unknown>;
  /** The names for people of the machine's agents, by their name in the runtime: a plugin installed alone goes to one of them. */
  agentNames?: Readonly<Record<string, { en: string; fr: string }>>;
  /** The release's objects in the document. */
  objects: readonly Pick<SystemObject, "kind" | "id" | "sync" | "health" | "reason">[];
  /** The guard's open incidents, per alive proof id. */
  incidents?: Readonly<Record<string, TodoIncident | null | undefined>>;
  /**
   * What the guard's sync repair goes by (RFC 0004 lot 4e): the machine's state and the object ids it already put back
   * once in the last 24 h. Absent: the guard puts nothing back by itself, every difference is a todo.
   */
  reapply?: { state: ReapplyState; tried: readonly string[] };
}
```

### `createdBy` <Badge type="info" text="function" />

What a part creates, as `<kind>/<local id>` of the document's objects. `chart`: the skills it gives, for a part
`agent.create` (the chart's own skills its agent's entry lists, RFC 0027) and for a part `workflow.install` (the
chart's own skills no agent lists: the engine's modules part installs them).

```ts
function createdBy(p: Pick<ChartPart, "id" | "do" | "args">, chart: Pick<Chart, "agents" | "skills"> = {}): string[]
```

### `proofStep` <Badge type="info" text="function" />

The step of the install plan that a failing alive proof offers, or undefined (RFC 0004 §6).

```ts
function proofStep(r: Pick<TodoRelease, "chart" | "record">, proofId: string): string | undefined
```

### `stepTitle` <Badge type="info" text="function" />

The words of a step, as the install plan titles it (core/charts/plan.ts).

```ts
function stepTitle(r: Pick<TodoRelease, "chart" | "raw" | "record" | "chosen" | "agentNames">, step: string): Text
```

### `hasStep` <Badge type="info" text="function" />

Can this step be a todo of the release (a step id its install plan generates for it)?

```ts
function hasStep(r: Pick<TodoRelease, "chart" | "raw" | "project"> & Partial<Pick<TodoRelease, "record" | "chosen">>, step: string): boolean
```

### `releaseTodos` <Badge type="info" text="function" />

The todos of one release, one per step, in the order of the causes above.

```ts
function releaseTodos(r: TodoRelease): Todo[]
```

### `todos` <Badge type="info" text="function" />

The document's `todo`: every release's, in the order of the releases given.

```ts
function todos(releases: readonly TodoRelease[]): Todo[]
```
