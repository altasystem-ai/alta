---
title: "core/activity/runtime.ts"
type: "reference"
outline: [2,3]
---

# `core/activity/runtime.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/activity/runtime.ts"><code>core/activity/runtime.ts</code></a> · <code>npm run docs:gen</code></p>

What the engine makes of the facts a runtime tells it (core/runtimes/listen.ts, docs/standards/alta-runtime-0.1.md §3.7, RFC 0048): toEvent(runtime, e, who) the event of the machine a fact is (alta-event-0.1 §2), or null when it is not one limitsFor(...) what the verb `limits.set` gives: the owner's caps, today's count, whose space an agent is in Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `Who` <Badge type="info" text="type" />

Whose a runtime's agent is: its space, its chart and its id there; null for an agent of a space that is gone.

```ts
type Who = (agent: string) => { space: string; chart: string; agent: string } | null;
```

### `SaidEvent` <Badge type="info" text="interface" />

```ts
interface SaidEvent { id: string; name: string; at: string; space?: string; data: Record<string, string | number | boolean> }
```

### `toEvent` <Badge type="info" text="function" />

The machine's event of a runtime's fact: its id made of the runtime and the fact's number, so it is said once.

```ts
function toEvent(runtime: string, e: RuntimeEvent, who: Who): SaidEvent | null
```

### `limitsFor` <Badge type="info" text="function" />

The caps and the day's count, by the runtime's own names of the agents.

```ts
function limitsFor(events: readonly ActivityEvent[], agents: readonly { name: string; space: string; chart: string; agent: string }[],
  { runtime, now, tz, settings, seq }: { runtime: string; now: string; tz: string; settings?: CapSettings; seq: number }): RuntimeLimits
```
