---
title: "core/charts/threads.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/threads.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/threads.ts"><code>core/charts/threads.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart says of its agents' threads (alta-chart-0.1 §9, `agents[].threads`; RFC 0023): whom each agent may open a thread with, who may open one with it, the work it takes, and the limits of the threads it opens. Both sides name each other or no thread opens (`mayTalk`, core/threads/thread.ts). This file holds the rules `alta lint` gives on the field (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`), the widening of a new version, and the agents the risk level names. Pure: no disk, no network.

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

## Exports

### `THREADS_KEYS` <Badge type="info" text="const" />

```ts
const THREADS_KEYS = ["$comment", "open", "answer", "tasks", "limits"] as const
```

### `PEER_KEYS` <Badge type="info" text="const" />

```ts
const PEER_KEYS = ["$comment", "role", "chart", "agent"] as const
```

### `TASK_KEYS` <Badge type="info" text="const" />

```ts
const TASK_KEYS = ["$comment", "name", "title", "summary", "result", "timeout"] as const
```

### `LIMITS_KEYS` <Badge type="info" text="const" />

```ts
const LIMITS_KEYS = ["$comment", "turns", "perDay", "timeout"] as const
```

### `THREAD_OPEN` <Badge type="info" text="const" />

The Alta tools of the column Peer (alta-runtime §6).

```ts
const THREAD_OPEN = "thread.open"
```

### `THREAD_READ` <Badge type="info" text="const" />

```ts
const THREAD_READ = "thread.read"
```

### `THREAD_MCP_NAMES` <Badge type="info" text="const" />

The MCP names an author may write by mistake for the two Alta tools (`chart.tool`).

```ts
const THREAD_MCP_NAMES: Readonly<Record<string, string>>
```

### `installsInSpace` <Badge type="info" text="function" />

Does RFC 0020 install this chart in a space: kinds agent and team by default, a module that says `space.scope:
"space"`; never a system, runtime, package or skill chart, nor one that lists services or hooks.

```ts
function installsInSpace(c: { kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown }): boolean
```

### `peerKey` <Badge type="info" text="const" />

A peer in one line, as the consent and the widening name it: `role:lead`, `chart:<id>`, `chart:<id>/<agent>`.

```ts
const peerKey = (p: Peer) => …
```

### `threadsOf` <Badge type="info" text="const" />

An agent's `threads`, or undefined.

```ts
const threadsOf = (a: unknown): AgentThreads | undefined => …
```

### `outwardTools` <Badge type="info" text="function" />

The tools of an agent that act outside: the column Net, and an MCP tool (Alta's own server excepted).

```ts
function outwardTools(a: unknown): string[]
```

### `outwardAnswerers` <Badge type="info" text="function" />

The agents of a chart that answer threads and may act outside (`chart.threads-outward`, `risk.threads-outward`).

```ts
function outwardAnswerers(c: { agents?: unknown }): string[]
```

### `ThreadsProblem` <Badge type="info" text="interface" />

```ts
interface ThreadsProblem { rule: string; field: string; msg: string; level?: "warning" }
```

### `threadsProblems` <Badge type="info" text="function" />

Problems of the agents' `threads` of a chart (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`, `chart.unknown-key`).

```ts
function threadsProblems(c: { id?: unknown; kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown }): ThreadsProblem[]
```

### `threadsWidenings` <Badge type="info" text="function" />

What a new version adds to the threads the owner agreed to (§8, widening): a peer an agent may open a thread with
or that may open one with it, a task, or a higher limit (the defaults count when none is written).

```ts
function threadsWidenings(old: { agents?: unknown }, next: { agents?: unknown }): string[]
```
