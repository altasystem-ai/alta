---
title: "core/automations/automation.ts"
type: "reference"
outline: [2,3]
---

# `core/automations/automation.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/automations/automation.ts"><code>core/automations/automation.ts</code></a> · <code>npm run docs:gen</code></p>

Automations (RFC "Automations": the automation verbs of alta-runtime §3.6, the routes /api/automations of runs-routes-checks). An automation is what an agent does on its own, at a time the runtime keeps: the runtime starts it, this file only says what a page reads of it (a row, its runs, the times of a week) and what an owner may ask. Pure: no disk, no clock of its own, no network. The protocol names no app.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export { parseCron };
```

### `When` <Badge type="info" text="type" />

When an automation runs: a cron expression of five fields (with its time zone), an interval, or one time.

```ts
type When = { cron: string; tz?: string } | { every: string } | { at: string };
```

### `AUTOMATION_VERBS` <Badge type="info" text="const" />

```ts
const AUTOMATION_VERBS = ["automation.list", "automation.runs", "automation.write", "automation.remove"] as const
```

### `AUTOMATION_STATES` <Badge type="info" text="const" />

```ts
const AUTOMATION_STATES = ["on", "off", "unknown"] as const
```

### `AutomationState` <Badge type="info" text="type" />

```ts
type AutomationState = (typeof AUTOMATION_STATES)[number];
```

### `RUN_STATUSES` <Badge type="info" text="const" />

```ts
const RUN_STATUSES = ["ok", "failed", "skipped", "unknown"] as const
```

### `RunStatus` <Badge type="info" text="type" />

```ts
type RunStatus = (typeof RUN_STATUSES)[number];
```

### `Owner` <Badge type="info" text="interface" />

An owner label, as `observe` gives it (alta-runtime §3.2).

```ts
interface Owner { chart: string; revision: number; space?: string }
```

### `RuntimeAutomation` <Badge type="info" text="interface" />

An automation as an adapter's `automation.list` names it (alta-runtime §3.6).

```ts
interface RuntimeAutomation {
  key: string;
  agent?: string;
  owner?: Owner;
  /** Something declares it (a chart, the engine's install, a part of the runtime): the automation verbs do not write it. */
  fixed?: boolean;
  title?: string;
  when?: When;
  text?: string;
  state: AutomationState;
  next?: string;
  lastRun?: { at: string; status: RunStatus; ms?: number };
  running?: boolean;
  deliver?: boolean;
}
```

### `RuntimeRun` <Badge type="info" text="interface" />

One run of an automation as an adapter's `automation.runs` names it, the newest first.

```ts
interface RuntimeRun { at: string; status: RunStatus; ms?: number; summary?: string; session?: string }
```

### `AutomationRow` <Badge type="info" text="interface" />

One automation in a list. `mine`: no chart made it, so the owner may change and remove it.

```ts
interface AutomationRow {
  id: string;
  space: string;
  agent: AgentRef;
  title: string;
  when?: When;
  state: AutomationState;
  next?: string;
  lastRun?: { at: string; status: RunStatus; ms?: number };
  running?: boolean;
  deliver?: boolean;
  project?: { id: string; title: string };
  chart?: string;
  mine: boolean;
  /** Why the engine paused it, while it is off: the AI of the machine is too slow to do it and to answer. */
  paused?: "slow-ai";
}
```

### `RunRow` <Badge type="info" text="interface" />

One run in a page; `session` the id of the session it ran in (a row of /api/sessions), when the runtime names it.

```ts
interface RunRow { at: string; status: RunStatus; ms?: number; summary?: string; session?: string }
```

### `MAX_AUTOMATION_TEXT` <Badge type="info" text="const" />

```ts
const MAX_AUTOMATION_TEXT = 16000
```

### `MAX_RUNTIME_TEXT` <Badge type="info" text="const" />

The most a runtime is given and gives back as the text of an automation: a project's context, then the instruction.

```ts
const MAX_RUNTIME_TEXT = 33000
```

### `MAX_AUTOMATION_TITLE` <Badge type="info" text="const" />

```ts
const MAX_AUTOMATION_TITLE = 80
```

### `MAX_RUNS` <Badge type="info" text="const" />

```ts
const MAX_RUNS = 100
```

### `MAX_TIMES` <Badge type="info" text="const" />

The most times of one automation a range lists: a week of an automation that runs every five minutes.

```ts
const MAX_TIMES = 2100
```

### `MAX_SUMMARY` <Badge type="info" text="const" />

```ts
const MAX_SUMMARY = 300
```

### `EVERY` <Badge type="info" text="const" />

```ts
const EVERY = /^([1-9]\d{0,3})(m|h|d)$/
```

### `oneLine` <Badge type="info" text="const" />

One line of at most `max` characters.

```ts
const oneLine = (x: unknown, max = MAX_AUTOMATION_TITLE): string => …
```

### `automationId` <Badge type="info" text="const" />

The id of an automation in a route: its runtime key in base64url (as a session's id), URL-safe and stable.

```ts
const automationId = (key: string): string => …
```

### `keyOfId` <Badge type="info" text="function" />

The runtime key of an id, or null.

```ts
function keyOfId(id: unknown): string | null
```

### `whenProblems` <Badge type="info" text="function" />

The problems of a `when` an owner gives: none when it can be kept.

```ts
function whenProblems(w: unknown, at = "when"): string[]
```

### `whenOf` <Badge type="info" text="const" />

A `when` as a runtime gave it, kept only when it is well formed.

```ts
const whenOf = (w: unknown): When | undefined => …
```

### `times` <Badge type="info" text="function" />

The times an automation runs between `from` (included) and `to` (excluded), ISO, in order, `max` at most. `zone`:
the zone a cron with no `tz` is read in (the machine's). An interval is counted from `anchor` (its next run, when the
runtime gives one), else it has no time to say. What cannot be read gives none. On the day of a clock change, a cron
of one time a day still runs once, as the runtimes do: the first of the two times when the hour comes twice, the
first minute after the jump when the hour is skipped.

```ts
function times(when: When | undefined, from: Date, to: Date, { zone, anchor, max = MAX_TIMES }: { zone?: string; anchor?: string; max?: number } = {}): string[]
```

### `runtimeAutomation` <Badge type="info" text="function" />

An automation of `automation.list`, its fields checked one by one; null when it has no key.

```ts
function runtimeAutomation(x: unknown): RuntimeAutomation | null
```

### `runtimeRun` <Badge type="info" text="function" />

A run of `automation.runs`, its fields checked one by one; null when it has no time.

```ts
function runtimeRun(x: unknown): RuntimeRun | null
```

### `withProject` <Badge type="info" text="function" />

The text a runtime is given for an automation of a project: the project's context and its folder, framed as the
context of a session's first turn is (RFC 0042 §3), then the owner's instruction.

```ts
function withProject(text: string, context: string | undefined, folder: string): string
```

### `instructionOf` <Badge type="info" text="const" />

The owner's instruction of a text a runtime keeps (the text itself when it carries no project's context).

```ts
const instructionOf = (text: string): string => …
```

### `checkAutomationsDemo` <Badge type="info" text="function" />

The problems of the demo's automations file (`content/demo/automations.demo.json`): `{ space, zone, automations:
[{ automation, text?, runs }] }`. A row is as the routes answer it, without `next` and `lastRun`: the demo says them
from the row's `when` and the day it is read. A run is `{ status, ms?, summary? }`, the newest first: its time is the
time the automation last ran before it.

```ts
function checkAutomationsDemo(doc: unknown): string[]
```

### `timesBefore` <Badge type="info" text="function" />

The times an automation ran before `now`, the newest first, `n` at most: read back day by day, 62 days at most.
What the demo dates its runs with.

```ts
function timesBefore(when: When | undefined, now: Date, n: number, zone?: string): string[]
```
