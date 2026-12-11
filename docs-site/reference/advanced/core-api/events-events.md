---
title: "core/events/events.ts"
type: "reference"
outline: [2,3]
---

# `core/events/events.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/events/events.ts"><code>core/events/events.ts</code></a> · <code>npm run docs:gen</code></p>

alta.event/0.1: what happened on a machine, said once, for whoever listens (docs/standards/alta-event-0.1.md). An event is a name of a closed catalog and a few plain facts: who, which run, how long. Never the words of a message, the content of a file or a secret. The engine emits its own (a run started, an agent answered, a person is asked); a program of the owner emits the ones it knows of (a recording came in, it was transcribed) and its own, under `custom.`. A flow may start on an event (`on`, alta-flow-0.1 §3.1). Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.event/0.1: the events of a machine](/reference/advanced/specs/alta-event-0.1)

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

### `isEventName` <Badge type="info" text="const" />

Is this a name an event may have: one of the catalog, or a `custom.` name?

```ts
const isEventName = (name: unknown): name is string => …
```

### `eventKeys` <Badge type="info" text="const" />

The facts an event of this name may carry, or null for a `custom.` name (any key).

```ts
const eventKeys = (name: string): string[] | null => …
```

### `checkEventData` <Badge type="info" text="function" />

Problems of the facts of an event of this name (empty = they can be emitted).

```ts
function checkEventData(name: unknown, data: unknown): string[]
```

### `checkEvent` <Badge type="info" text="function" />

Problems of an event (empty = valid).

```ts
function checkEvent(e: unknown): string[]
```

### `eventMatches` <Badge type="info" text="function" />

Does an event hold these facts (a flow's `on.when`: every key equal)?

```ts
function eventMatches(data: Record<string, unknown>, when: Record<string, EventValue> | undefined): boolean
```
