---
title: "core/events/run-events.ts"
type: "reference"
outline: [2,3]
---

# `core/events/run-events.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/events/run-events.ts"><code>core/events/run-events.ts</code></a> · <code>npm run docs:gen</code></p>

What a run says as it moves (alta-event-0.1 §3): the events between two states of the same run. Every engine saves a run each time it moves (server/flows/store.mjs `saveRun`), so the events are born in one place, the same on the local engine and on Inngest. Pure. An event's id is made of the run, the instance and its attempt: the same move seen twice gives the same id.

**Standards that cite this file**: [alta.event/0.1: the events of a machine](/reference/advanced/specs/alta-event-0.1)

## Exports

### `RunEvent` <Badge type="info" text="interface" />

```ts
interface RunEvent { id: string; name: string; at: string; data: Record<string, EventValue> }
```

### `runEvents` <Badge type="info" text="function" />

The events of the move from `before` (null: the run did not exist) to `after`.

```ts
function runEvents(flow: Flow, before: Run | null, after: Run): RunEvent[]
```
