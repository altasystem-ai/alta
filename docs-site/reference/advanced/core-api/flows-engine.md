---
title: "core/flows/engine.ts"
type: "reference"
outline: [2,3]
---

# `core/flows/engine.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/engine.ts"><code>core/flows/engine.ts</code></a> · <code>npm run docs:gen</code></p>

alta.flow-engine/0.1: the manifest of an engine of flows (docs/standards/alta-flow-0.1.md §8). The engines are a closed list of two (RFC 0011): Inngest and the local engine; a flow never names one. The manifest says what the engine of a run can do, for the API and a page. Every engine moves runs with the same rules (core/flows/run.ts) and answers the same four commands: start, answer, cancel, status.

**Standards that cite this file**: [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1)

## Exports

### `ENGINE_SCHEMA` <Badge type="info" text="const" />

```ts
const ENGINE_SCHEMA = "alta.flow-engine/0.1"
```

### `ENGINE_CAPABILITIES` <Badge type="info" text="const" />

What an engine of flows can do (closed).

```ts
const ENGINE_CAPABILITIES = [ "durable", // a run survives a restart of the engine's process and of the machine "wait.people", // waits days for a …
```

### `EngineCapability` <Badge type="info" text="type" />

```ts
type EngineCapability = (typeof ENGINE_CAPABILITIES)[number];
```

### `FlowEngine` <Badge type="info" text="interface" />

```ts
interface FlowEngine {
  schema: typeof ENGINE_SCHEMA;
  id: string;
  title: { en: string; fr: string };
  adapter: string;
  /** The program it needs, outside Alta (absent: none). */
  needs?: { program: string; version: string };
  capabilities: Record<EngineCapability, boolean>;
  /** Where it runs: on the owner's machine, on a server, or both. */
  hosts: ("local" | "server")[];
}
```

### `ENGINE_ID` <Badge type="info" text="const" />

```ts
const ENGINE_ID = /^[a-z][a-z0-9-]{1,31}$/
```

### `checkEngine` <Badge type="info" text="function" />

Problems of an engine's manifest (empty = valid).

```ts
function checkEngine(e: unknown): string[]
```
