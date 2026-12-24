---
title: "core/charts/conditions.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/conditions.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/conditions.ts"><code>core/charts/conditions.ts</code></a> · <code>npm run docs:gen</code></p>

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1)

## Exports

### `CONDITION_STATES` <Badge type="info" text="const" />

```ts
const CONDITION_STATES = ["Unknown", "Unsupported", "Blocked", "NeedsInput", "Planned", "Running", "Ready", "Drifted", "Repairing", "Failed"] as const
```

### `ConditionState` <Badge type="info" text="type" />

```ts
type ConditionState = (typeof CONDITION_STATES)[number];
```

### `CONDITION_REASONS` <Badge type="info" text="const" />

Closed list of reasons (rule `condition.reason`).

```ts
const CONDITION_REASONS = [ "OsNotListed", "ArchNotListed", "HostedNo", "NeedsMissing", "ResourcesShort", "RequiresMissing", "PartFirst", …
```

### `ConditionReason` <Badge type="info" text="type" />

```ts
type ConditionReason = (typeof CONDITION_REASONS)[number];
```

### `Condition` <Badge type="info" text="interface" />

```ts
interface Condition {
  state: ConditionState;
  reason?: ConditionReason;
  /** ISO date of the last change of state. */
  since: string;
  /** One short line (a FAIL line of the engine, what is missing): never a secret, never a path of the owner's files. */
  detail?: string;
}
```

### `WORST_FIRST` <Badge type="info" text="const" />

The order of `worst`: the first that appears wins.

```ts
const WORST_FIRST: readonly ConditionState[]
```

### `fromStep` <Badge type="info" text="function" />

An `alta.step/1` status (engine/STEPS.md). `verb`: the engine verb that answered (`ok` of an apply waits for its proof).

```ts
function fromStep(status: string, verb: "plan" | "apply" | "check", since: string, detail?: string): Condition
```

### `fromRun` <Badge type="info" text="function" />

A run of the run engine (server/runs/engine.mjs).

```ts
function fromRun(state: string, since: string, detail?: string): Condition
```

### `fromJob` <Badge type="info" text="function" />

A job (server/lib/jobs.mjs): `unknown` is a job the server lost at a restart.

```ts
function fromJob(state: "running" | "done" | "failed" | "unknown", since: string, detail?: string): Condition
```

### `fromCheck` <Badge type="info" text="function" />

A check result. A failing proof of something that was Ready is a drift; before that it keeps its state.

```ts
function fromCheck(status: "pass" | "fail" | "unverifiable", previous: Condition | undefined, since: string): Condition
```

### `worst` <Badge type="info" text="function" />

The worst of several conditions (a release's condition); Unknown when there are none.

```ts
function worst(list: readonly (Condition | undefined)[], since = new Date(0).toISOString()): Condition
```

### `conditionProblems` <Badge type="info" text="function" />

Problems of a condition read from a file (a release record): state and reason in the closed lists.

```ts
function conditionProblems(at: string, c: unknown): string[]
```

### `conditionKey` <Badge type="info" text="const" />

The copy key of a state or a reason, for the page (content/copy/&lt;lang&gt;/conditions.json).

```ts
const conditionKey = (c: Pick<Condition, "state" | "reason">) => …
```

### `PART_CONDITION_KEY` <Badge type="info" text="const" />

The keys of a release record's `conditions`: one per part, `part-<part id>`, the id of the part's step in the chart's
install plan (`installPlan`: `part-bind-need-<need>` and `part-main` included). Written by the run engine only.
Never a key for a need, a value or a sign-in step: those come from the release (its values and bindings) and the
checks; nor for the release itself, whose condition is computed (the worst of its parts, and what is still asked).

```ts
const PART_CONDITION_KEY = /^part-[a-z][a-z0-9-]{0,63}$/
```

### `partConditionKey` <Badge type="info" text="const" />

```ts
const partConditionKey = (part: string) => …
```

### `nextCondition` <Badge type="info" text="function" />

A part's condition after a change: `since` stays while the state and the reason are the same. `detail`: why its run
failed, as the run said it (scrubbed); kept with a failed run only.

```ts
function nextCondition(previous: Partial<Condition> | undefined, state: ConditionState, reason: ConditionReason | undefined, now: string, detail?: string): Condition
```
