---
title: "core/runtimes/observe.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/observe.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/observe.ts"><code>core/runtimes/observe.ts</code></a> · <code>npm run docs:gen</code></p>

The verb `observe` and the owner label (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3.2): what a runtime holds on its target, every agent, automation and skill, from a chart or not, in a closed answer. observeProblems(x) the problems of an answer (empty: it is the closed answer), rule ids `observe.*` closeObserve(x) the answer the dispatcher hands on: each list with a problem becomes "unknown" (a runtime that answers wrongly is not believed, and nothing is invented) observeConformance(a, b, forbidden?) the conformance of an adapter (alta-runtime §11): two answers in a row, closed, equal, and with none of the `forbidden` strings (a model id, an account, a file's content) Pure: no disk, no network.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `UNKNOWN` <Badge type="info" text="const" />

"the runtime cannot tell", for a list or a field.

```ts
const UNKNOWN = "unknown" as const
```

### `Unknown` <Badge type="info" text="type" />

```ts
type Unknown = typeof UNKNOWN;
```

### `Owner` <Badge type="info" text="interface" />

The owner label: the chart that created the object, and the release revision it was last written for.

```ts
interface Owner { chart: string; revision: number; /** The space of the instance (RFC 0020 §5); absent for the machine scope. */ space?: string; /** The project of a project instance (RFC 0047), always with its space. */ project?: string }
```

### `ObservedAgent` <Badge type="info" text="interface" />

```ts
interface ObservedAgent { agent: string; owner?: Owner; present: boolean }
```

### `ObservedAutomation` <Badge type="info" text="interface" />

```ts
interface ObservedAutomation {
  key: string; agent?: string; owner?: Owner; state: "on" | "off" | Unknown;
  lastRun?: { at: string; ok: boolean | Unknown }; next?: string;
}
```

### `ObservedSkill` <Badge type="info" text="interface" />

```ts
interface ObservedSkill { id: string; agent?: string; owner?: Owner; present: boolean; version?: string }
```

### `Observe` <Badge type="info" text="interface" />

The answer of `observe {}` on one target.

```ts
interface Observe {
  agents: Unknown | ObservedAgent[];
  automations: Unknown | ObservedAutomation[];
  skills: Unknown | ObservedSkill[];
}
```

### `ObserveKind` <Badge type="info" text="type" />

```ts
type ObserveKind = keyof Observe;
```

### `OBSERVE_KINDS` <Badge type="info" text="const" />

The keys of the answer, closed.

```ts
const OBSERVE_KINDS: readonly ObserveKind[]
```

### `UNKNOWN_OBSERVE` <Badge type="info" text="const" />

The answer of a runtime that cannot tell anything (and of an adapter without the verb).

```ts
const UNKNOWN_OBSERVE: Readonly<Observe>
```

### `OBJECT_NAME` <Badge type="info" text="const" />

A runtime's own name for an object: one word of letters, digits and . _ : @ / -, never a text.

```ts
const OBJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._:@\/-]{0,127}$/
```

### `observeProblems` <Badge type="info" text="function" />

The problems of an answer of `observe` (empty: the closed answer).

```ts
function observeProblems(x: unknown): RuntimeProblem[]
```

### `closeObserve` <Badge type="info" text="function" />

The answer as the dispatcher hands it on: the three lists, each one kept when it has no problem, else "unknown".
Keys outside the closed list are dropped. Never a list made up: what cannot be believed is "unknown".

```ts
function closeObserve(x: unknown): Observe
```

### `observeConformance` <Badge type="info" text="function" />

The conformance of `observe` on one adapter (alta-runtime §11): `first` and `second` are two answers in a row, as
the adapter gave them (before the dispatcher). Each is the closed answer; the second equals the first; neither holds
a `forbidden` string (a model id, an account, a line of a file the adapter was given).

```ts
function observeConformance(first: unknown, second: unknown, forbidden: readonly string[] = []): RuntimeProblem[]
```
