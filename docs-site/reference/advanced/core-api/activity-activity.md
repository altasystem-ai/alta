---
title: "core/activity/activity.ts"
type: "reference"
outline: [2,3]
---

# `core/activity/activity.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/activity/activity.ts"><code>core/activity/activity.ts</code></a> · <code>npm run docs:gen</code></p>

The activity of a space, alta.activity/0.1 (docs/standards/alta-activity-0.1.md, RFC 0034): what each agent of the space did on one day of the owner, and how many messages the engine gave it against a cap the engine holds. Built from the machine's events (alta-event-0.1), the one journal every engine writes: the work flows and missions gave an agent, its threads with other agents, the runs and decisions of each chart, every event of the space. A page and the command line show it; they never count events themselves. Pure: the events, the day, the time zone, the settings and the team are parameters. No disk, no clock, no network.

**Standards that cite this file**: [alta.activity/0.1: what the agents of a space did on a day, and a cap on their messages](/reference/advanced/specs/alta-activity-0.1)

## Exports

### `ACTIVITY_SCHEMA` <Badge type="info" text="const" />

```ts
const ACTIVITY_SCHEMA = "alta.activity/0.1"
```

### `CapSettings` <Badge type="info" text="interface" />

`[activity]` of `~/.config/alta/system.toml`, each key optional: messages a day, per agent and per space.

```ts
interface CapSettings { perAgent?: number; perSpace?: number }
```

### `CAP_DEFAULTS` <Badge type="info" text="const" />

What applies when `[activity]` says nothing.

```ts
const CAP_DEFAULTS: Required<CapSettings>
```

### `MAX_CAP` <Badge type="info" text="const" />

The highest cap the owner may write.

```ts
const MAX_CAP = 10000
```

### `MAX_RECENT` <Badge type="info" text="const" />

The events kept in `recent`, newest first.

```ts
const MAX_RECENT = 50
```

### `MESSAGE_VIAS` <Badge type="info" text="const" />

How a message reached an agent (closed): a step of a flow, a mission, a turn of a thread, another agent.

```ts
const MESSAGE_VIAS = ["flow", "mission", "thread", "agent"] as const
```

### `MessageVia` <Badge type="info" text="type" />

```ts
type MessageVia = (typeof MESSAGE_VIAS)[number];
```

### `CAP_KINDS` <Badge type="info" text="const" />

Which cap a message met (closed).

```ts
const CAP_KINDS = ["agent", "space"] as const
```

### `CapKind` <Badge type="info" text="type" />

```ts
type CapKind = (typeof CAP_KINDS)[number];
```

### `capProblems` <Badge type="info" text="function" />

Why these settings cannot be written (empty: they can).

```ts
function capProblems(s: unknown): string[]
```

### `capSettings` <Badge type="info" text="const" />

The settings with their defaults.

```ts
const capSettings = (s: CapSettings = {}): Required<CapSettings> => …
```

### `ActivityEvent` <Badge type="info" text="interface" />

The part of an event the activity reads.

```ts
interface ActivityEvent { name: string; at: string; space?: string; data: Record<string, string | number | boolean> }
```

### `messageTo` <Badge type="info" text="function" />

The agent a message went to, as `<chart>/<agent>` (or the agent alone when no chart is said: a mission), and how; null
when the event is not a message to an agent. A message is work the engine gives an agent: `agent.asked` (a step of a
flow, a mission), and each turn of a thread after the first, which answers what the other side sent (`thread.answered`
with `turn` 2 or more), and what an agent gives another through the runtime's own tools (`agent.messaged`). The first turn of a thread is written by its opener in its own work: not a message to it.

```ts
function messageTo(e: ActivityEvent): { agent: string; via: MessageVia } | null
```

### `dayOf` <Badge type="info" text="const" />

The owner's day (YYYY-MM-DD) of a time, in a time zone.

```ts
const dayOf = (iso: string, tz?: string): string => …
```

### `nextDay` <Badge type="info" text="function" />

When the owner's next day begins (ISO, to the second): the messages held back by the day's cap may go then.

```ts
function nextDay(iso: string, tz?: string): string
```

### `messagesOn` <Badge type="info" text="function" />

The messages of a scope on a day: per agent, and the whole scope.

```ts
function messagesOn(events: readonly ActivityEvent[], { space, day, tz }: { space?: string; day: string; tz?: string }): { perAgent: Record<string, number>; total: number }
```

### `CapCheck` <Badge type="info" text="type" />

```ts
type CapCheck = { ok: true; used: number } | { ok: false; over: CapKind; cap: number; used: number };
```

### `capCheck` <Badge type="info" text="function" />

May the engine give `agent` one more message now? `counted`: is the message being checked already in `events` (a
step's `agent.asked` is journaled when the step begins, before the agent is reached), so it is left out of the count.
Refused when the messages of the owner's day, this one left out, have reached the agent's cap or the space's.

```ts
function capCheck(events: readonly ActivityEvent[], { space, agent, now, tz, settings, counted = false }:
  { space?: string; agent: string; now: string; tz?: string; settings?: CapSettings; counted?: boolean }): CapCheck
```

### `cappedText` <Badge type="info" text="function" />

What the engine says when it holds a message back (the error of a step, the reason a thread stopped).

```ts
function cappedText(agent: string, c: Extract<CapCheck, { ok: false }>, space?: string): { en: string; fr: string }
```

### `AgentActivity` <Badge type="info" text="interface" />

```ts
interface AgentActivity {
  agent: string;
  chart?: string;
  messages: number;
  capped: boolean;
  asked: number; answered: number; failed: number; refused: number;
  threads: { opened: number; turns: number };
  last?: string;
}
```

### `ChartActivity` <Badge type="info" text="interface" />

```ts
interface ChartActivity {
  chart: string;
  runs: { started: number; done: number; failed: number; cancelled: number };
  decisions: { opened: number; closed: number };
}
```

### `RecentEvent` <Badge type="info" text="interface" />

```ts
interface RecentEvent { at: string; name: string; agent?: string; chart?: string; run?: string; flow?: string; thread?: string; decision?: string; outcome?: string; by?: string }
```

### `Activity` <Badge type="info" text="interface" />

```ts
interface Activity {
  schema: typeof ACTIVITY_SCHEMA;
  space?: string;
  day: string;
  tz: string;
  at: string;
  cap: { perAgent: number; perSpace: number; used: number; reached: boolean };
  agents: AgentActivity[];
  charts: ChartActivity[];
  events: number;
  recent: RecentEvent[];
  words: { en: string; fr: string };
}
```

### `buildActivity` <Badge type="info" text="function" />

The activity of a scope (a space id, or undefined: the machine scope) on the owner's `day` in `tz`. `team`: the
agents of the space now (`<chart>/<agent>`), shown with nothing done; an agent that did something and has left the
space is shown too. `flowCharts`: the chart of each flow id, for the runs (a run's events name its flow only).

```ts
function buildActivity(events: readonly ActivityEvent[], { space, day, tz = "UTC", at, settings, team = [], flowCharts = {} }:
  { space?: string; day: string; tz?: string; at: string; settings?: CapSettings; team?: readonly string[]; flowCharts?: Record<string, string> }): Activity
```

### `activityWords` <Badge type="info" text="function" />

One line that says the day, addressing nobody (the day itself is the page's to show).

```ts
function activityWords(a: Pick<Activity, "agents" | "cap">): { en: string; fr: string }
```

### `checkActivity` <Badge type="info" text="function" />

Problems of an activity document (empty: it is one). The reference of the format.

```ts
function checkActivity(doc: unknown): string[]
```
