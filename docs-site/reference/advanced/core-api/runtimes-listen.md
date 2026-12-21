---
title: "core/runtimes/listen.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/listen.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/listen.ts"><code>core/runtimes/listen.ts</code></a> · <code>npm run docs:gen</code></p>

What a runtime tells Alta as it happens, and the caps Alta gives it (alta.runtime/0.1, docs/standards/ alta-runtime-0.1.md §3.7, RFC 0048): the closed list of facts of the verb `events` (`runtimeEvent` reads one, null for anything else) and the input of `limits.set`. What the engine makes of them: core/activity/runtime.ts. Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `TURN_REASONS` <Badge type="info" text="const" />

How a turn failed: an account's limit, a sign-in that ended, anything else.

```ts
const TURN_REASONS = ["limit", "signed-out", "error"] as const
```

### `TurnReason` <Badge type="info" text="type" />

```ts
type TurnReason = (typeof TURN_REASONS)[number];
```

### `RuntimeEvent` <Badge type="info" text="type" />

```ts
type RuntimeEvent =
  | Base & { name: "turn.failed"; reason: TurnReason; ms?: number }
  | Base & { name: "approval.asked" | "approval.closed"; approval: string; session?: string }
  | Omit<Base, "agent"> & { name: "automation.ended"; automation: string; agent?: string; status: "done" | "failed" | "skipped"; ms?: number }
  | Base & { name: "skill.changed"; skill: string; removed?: true }
  | Base & { name: "agent.messaged"; from: string }
  | Base & { name: "agent.capped"; from: string; over: "agent" | "space"; cap: number; used: number };
```

### `runtimeEvent` <Badge type="info" text="function" />

A fact of a runtime, its known fields only; null when it is not one of the closed list.

```ts
function runtimeEvent(x: unknown): RuntimeEvent | null
```

### `RuntimeLimits` <Badge type="info" text="interface" />

The input of `limits.set`: the plugin adds to `used` the messages it saw after the fact `seq`.

```ts
interface RuntimeLimits {
  day: string; tz: string; perAgent: number; perSpace: number;
  /** The space of each agent the engine installed; any other agent is the owner's own, in `rest`. */
  spaces: Record<string, string>;
  rest: string;
  used: { agents: Record<string, number>; spaces: Record<string, number> };
  seq: number;
}
```
