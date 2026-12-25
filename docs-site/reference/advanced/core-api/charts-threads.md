---
title: "core/charts/threads.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/threads.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/threads.ts"><code>core/charts/threads.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart says of its agents' threads (alta-chart-extensions-0.2 §9, `agents[].threads`; RFC 0023): whom each agent may open a thread with, who may open one with it, the work it takes, and the limits of the threads it opens. Both sides name each other or no thread opens (`mayTalk`, core/threads/thread.ts). This file holds the rules `alta lint` gives on the field (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`), the widening of a new version, and the agents the risk level names. Pure: no disk, no network.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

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

### `ThreadsPeer` <Badge type="info" text="interface" />

An agent of the space a chart's threads reach now (another instance of the space), as the consent names it.

```ts
interface ThreadsPeer { chart: string; agent: string; role?: string; name?: Words; threads?: AgentThreads }
```

### `ThreadsConsentOptions` <Badge type="info" text="interface" />

What the consent of a chart's threads knows of the space it installs in.

```ts
interface ThreadsConsentOptions {
  /** The agents of the other instances of the space now: the consent names those each peer reaches. */
  peers?: readonly ThreadsPeer[];
  /** The titles of the charts a peer names, when they are installed or known. */
  chartTitles?: Readonly<Record<string, Words>>;
  /** The runtime has no MCP: an agent answers threads but opens none (alta-runtime §6, rule 3). */
  noMcp?: boolean;
}
```

### `threadsConsentLines` <Badge type="info" text="function" />

The lines of the consent for the threads of a chart's agents (RFC 0023 §9, "How it is shown"): per agent that
declares `threads`, whom it may ask, who may ask it, the work it takes and how many threads it opens, with the agents
of the space each list reaches now. Empty when no agent declares threads.

```ts
function threadsConsentLines(c: { id?: unknown; agents?: unknown }, o: ThreadsConsentOptions = {}): { en: string[]; fr: string[] }
```

### `threadsTemplate` <Badge type="info" text="function" />

What `alta template` prints for each agent that holds a role in its space (`space.roles`) and declares no threads: a
`threads` block commented out, for the author to copy into the agent's entry (alta-thread-0.1 §1). The lead hands
work to the members and answers them; another role answers the lead, may ask it, and takes one task.

```ts
function threadsTemplate(c: { agents?: unknown; space?: unknown }): string[]
```
