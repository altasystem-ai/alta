---
title: "core/events/events.ts"
type: "reference"
outline: [2,3]
---

# `core/events/events.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/events/events.ts"><code>core/events/events.ts</code></a> · <code>npm run docs:gen</code></p>

alta.event/0.1: what happened on a machine, said once, for whoever listens (docs/standards/alta-event-0.1.md). An event is a name of a closed catalog and a few plain facts: who, which run, how long. Never the words of a message, the content of a file or a secret. The engine emits its own (a run started, an agent answered, a person is asked); a program of the owner emits the ones it knows of (a recording came in, it was transcribed) and its own, under `custom.`; a chart declares the ones its agents and programs say, under `chart.<chart id>.` (alta-chart-extensions-0.2 §9). A flow may start on an event (`on`, alta-flow-0.1 §3.1). Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.event/0.1: the events of a machine](/reference/advanced/specs/alta-event-0.1) · [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1) · [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

## Exports

### `EVENT_SCHEMA` <Badge type="info" text="const" />

```ts
const EVENT_SCHEMA = "alta.event/0.1"
```

### `EventValue` <Badge type="info" text="type" />

```ts
type EventValue = string | number | boolean;
```

### `AltaEvent` <Badge type="info" text="interface" />

```ts
interface AltaEvent {
  schema: typeof EVENT_SCHEMA;
  /** Unique: the same id is the same event, sent twice at most by mistake (a listener keeps one). */
  id: string;
  name: string;
  /** When it happened, ISO 8601. */
  at: string;
  /** Who says so: `flows`, `missions`, or the short name a program gives itself. */
  source: string;
  /** The space it happened in (RFC 0020 §7), set by the emitter, never a fact of `data`; absent: the machine scope. */
  space?: string;
  data: Record<string, EventValue>;
}
```

### `EVENT_ID` <Badge type="info" text="const" />

```ts
const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._#@:-]{5,159}$/
```

### `EVENT_SOURCE` <Badge type="info" text="const" />

```ts
const EVENT_SOURCE = /^[a-z][a-z0-9-]{1,31}$/
```

### `EVENT_KEY` <Badge type="info" text="const" />

```ts
const EVENT_KEY = /^[a-z][A-Za-z0-9]{0,31}$/
```

### `CUSTOM_EVENT` <Badge type="info" text="const" />

A name an owner's program gives its own events: `custom.` then one to three words.

```ts
const CUSTOM_EVENT = /^custom(\.[a-z][a-z0-9-]{0,31}){1,3}$/
```

### `CHART_EVENT_NAME` <Badge type="info" text="const" />

The name of an event inside the chart that declares it: one to three words (`order.paid`).

```ts
const CHART_EVENT_NAME = /^[a-z][a-z0-9-]{0,31}(\.[a-z][a-z0-9-]{0,31}){0,2}$/
```

### `CHART_EVENT` <Badge type="info" text="const" />

The full name of an event a chart declares: `chart.<chart id>.<name>`.

```ts
const CHART_EVENT = /^chart\.([a-z][a-z0-9-]{1,40})\.([a-z][a-z0-9-]{0,31}(?:\.[a-z][a-z0-9-]{0,31}){0,2})$/
```

### `chartEventName` <Badge type="info" text="const" />

```ts
const chartEventName = (chart: string, name: string) => …
```

### `MAX_CHART_EVENTS` <Badge type="info" text="const" />

The most events one chart declares.

```ts
const MAX_CHART_EVENTS = 32
```

### `MAX_EVENT_KEYS` <Badge type="info" text="const" />

```ts
const MAX_EVENT_KEYS = 24
```

### `MAX_EVENT_TEXT` <Badge type="info" text="const" />

```ts
const MAX_EVENT_TEXT = 500
```

### `MAX_EVENT_DEPTH` <Badge type="info" text="const" />

How many runs may follow one another, each started by an event of the one before (alta-flow-0.1 §3.1).

```ts
const MAX_EVENT_DEPTH = 5
```

### `RUN_FACTS` <Badge type="info" text="const" />

Where an event a run says comes from: the facts the engine adds to it, whatever its chart lists (loops end on them).

```ts
const RUN_FACTS = ["run", "flow", "step", "depth"] as const
```

### `EventKind` <Badge type="info" text="interface" />

```ts
interface EventKind {
  title: { en: string; fr: string };
  /** The facts every event of this name carries. */
  needs: readonly string[];
  /** The facts it may carry. */
  may: readonly string[];
}
```

### `EVENTS` <Badge type="info" text="const" />

The catalog (closed): every name the engine or a program may emit, apart from `custom.` names.

```ts
const EVENTS: Record<string, EventKind>
```

### `EVENT_NAMES` <Badge type="info" text="const" />

```ts
const EVENT_NAMES = Object.keys(EVENTS)
```

### `isCustomEvent` <Badge type="info" text="const" />

```ts
const isCustomEvent = (name: unknown): name is string => …
```

### `isChartEvent` <Badge type="info" text="const" />

Is this the name of an event a chart declares (`chart.<chart id>.<name>`)?

```ts
const isChartEvent = (name: unknown): name is string => …
```

### `chartOfEvent` <Badge type="info" text="const" />

The chart that declares an event of this name, or null.

```ts
const chartOfEvent = (name: unknown): string | null => …
```

### `isEventName` <Badge type="info" text="const" />

Is this a name an event may have: one of the catalog, a `custom.` name, or a chart's (`chart.<chart id>.<name>`)?

```ts
const isEventName = (name: unknown): name is string => …
```

### `isSayable` <Badge type="info" text="const" />

The facts an event of this name may carry, or null for a `custom.` or a chart's name (any key, here). 
 Can a step of a flow say this event when it ends (`emits`)? A chart's or a `custom.` one: never one of the catalog.

```ts
const isSayable = (name: unknown): name is string => …
```

### `saidByEngine` <Badge type="info" text="const" />

The events the engine computes itself (a run's, an agent's, a person's, the knowledge of a space, a decision's, a thread's, an approval's, an automation's, a learned skill's): never said by a program from outside.

```ts
const saidByEngine = (name: unknown): boolean => …
```

### `eventKeys` <Badge type="info" text="const" />

```ts
const eventKeys = (name: string): string[] | null => …
```

### `ChartEventDecl` <Badge type="info" text="interface" />

What a chart says of one event it emits (alta-chart-extensions-0.2 §9, `events`).

```ts
interface ChartEventDecl { name: string; title: { en: string; fr: string }; needs?: string[]; may?: string[] }
```

### `DeclaredEvents` <Badge type="info" text="type" />

The events the charts of a machine declare, by full name: what a `chart.` event is checked against.

```ts
type DeclaredEvents = Record<string, Pick<EventKind, "needs" | "may"> & { title?: { en: string; fr: string }; chart?: string }>;
```

### `declaredBy` <Badge type="info" text="function" />

The events a chart declares, by full name.

```ts
function declaredBy(chart: { id?: unknown; events?: unknown }): DeclaredEvents
```

### `checkEventData` <Badge type="info" text="function" />

Problems of the facts of an event of this name (empty = they can be emitted). `declared`: the events the charts of
the machine declare; when given, a `chart.` event must be one of them, with the facts its chart lists.

```ts
function checkEventData(name: unknown, data: unknown, declared?: DeclaredEvents): string[]
```

### `EventScope` <Badge type="info" text="interface" />

What the machine holds of its spaces, for the space of an event: the spaces of the spaces file, and the instances
(`<space>/<chart>`). When given, an event of a space no longer there is refused, and a `chart.<chart id>.` event of a
space only when that chart has an instance in that space (RFC 0020 §7).

```ts
interface EventScope { spaces?: readonly string[]; instances?: readonly string[] }
```

### `checkEvent` <Badge type="info" text="function" />

Problems of an event (empty = valid). `declared`: as `checkEventData`; `scope`: as `EventScope`.

```ts
function checkEvent(e: unknown, declared?: DeclaredEvents, scope?: EventScope): string[]
```

### `eventMatches` <Badge type="info" text="function" />

Does an event hold these facts (a flow's `on.when`: every key equal)?

```ts
function eventMatches(data: Record<string, unknown>, when: Record<string, EventValue> | undefined): boolean
```
