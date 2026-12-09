---
title: "core/steps/checks.ts"
type: "reference"
outline: [2,3]
---

# `core/steps/checks.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/checks.ts"><code>core/steps/checks.ts</code></a> · <code>npm run docs:gen</code></p>

Checks, the proofs of a step or a chart, and the closed list of their types. Here: the fields each type takes (`checkProblems`, rule `check.*`), the result the server returns for one, and the stable key a check is run once by. A check is read-only: it never runs anything and its result never carries a value read from the machine.

**Standards that cite this file**: [alta.game/0.3: steps that act, ask and say why](/reference/advanced/specs/alta-game-0.3) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `Check` <Badge type="info" text="interface" />

```ts
interface Check { type: string; [k: string]: unknown }
```

### `PERMISSIONS` <Badge type="info" text="const" />

Permissions of the runtime's app on this Mac a `permission` check reads.

```ts
const PERMISSIONS = ["microphone", "speech", "accessibility", "screen", "notifications", "camera", "location"] as const
```

### `ACCOUNT_SCOPES` <Badge type="info" text="const" />

Accounts an `account` check reads, and the scopes it can ask for.

```ts
const ACCOUNT_SCOPES: Readonly<Record<string, readonly string[]>>
```

### `CHANNEL_STATES` <Badge type="info" text="const" />

```ts
const CHANNEL_STATES = ["configured", "paired"] as const
```

### `BIN_NAME` <Badge type="info" text="const" />

A program name of a `bin` check (found by the server's lib/bins.mjs).

```ts
const BIN_NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/
```

### `INSTALL_PARTS` <Badge type="info" text="const" />

The parts of the Alta install a `part` check reads (engine/STEPS.md; the executors' ALTA_PARTS).

```ts
const INSTALL_PARTS = ["machine", "mind", "memory", "agents", "map", "modules"] as const
```

### `PART_INPUTS` <Badge type="info" text="const" />

The inputs a part of the Alta install is applied with, that its marker keeps (engine/STEPS.md §4): `alta-step
--model`, `--channel` and `--embeddings`. A `part` check may name them (`inputs`): it passes only when the part was applied with them.

```ts
const PART_INPUTS = ["model", "channel", "embeddings"] as const
```

### `MINDS` <Badge type="info" text="const" />

The minds a Daemon can think with, as checks and executors name them.

```ts
const MINDS = ["claude", "codex", "local"] as const
```

### `Mind` <Badge type="info" text="type" />

```ts
type Mind = (typeof MINDS)[number];
```

### `EMBEDDINGS_PROVIDERS` <Badge type="info" text="const" />

The providers an `embeddings` check names: the providers of the need kind `embeddings` (core/charts/needs.ts,
 tested equal). `EMBEDDINGS_MODELS`: the model of the local one, the model the memory part pulls and indexes with
 (engine/scripts/install/alta-bootstrap `OLLAMA_EMBED`, tested equal); a cloud provider's model is the memory's own.

```ts
const EMBEDDINGS_PROVIDERS = ["ollama", "openai", "voyage"] as const
```

### `EMBEDDINGS_MODELS` <Badge type="info" text="const" />

```ts
const EMBEDDINGS_MODELS: Readonly<Partial<Record<(typeof EMBEDDINGS_PROVIDERS)[number], string>>>
```

### `SIGNIN_MINDS` <Badge type="info" text="const" />

Minds signed in through their own command line tool (`signin` check, `llm.signin` executor).

```ts
const SIGNIN_MINDS: readonly Mind[]
```

### `CHECK_TYPE_IDS` <Badge type="info" text="const" />

Every check type a step may name: the core's own (answer, entity, world, mission, seen, item, host) and the server's
table (server/checks/index.mjs, tested equal), plus `probe` (the system's measures) and `script` (bridged to
another type). An unknown type would never be proven: `checkGame` refuses it (rule `check.type`).

```ts
const CHECK_TYPE_IDS = [ "answer", "entity", "world", "mission", "seen", "item", "host", "identity", "module", "automation", "config", "file", …
```

### `SEEN_KEY` <Badge type="info" text="const" />

A scene key of `seen`: "trailer" (the trailer of any world), or a key the game saves ("intro:core.wake").

```ts
const SEEN_KEY = /^(trailer|[a-z]{1,16}:[a-z0-9.\-_]{1,80})$/
```

### `CheckResult` <Badge type="info" text="interface" />

Result of one check, as the server returns it. Never carries a value read from the machine.

```ts
interface CheckResult {
  status: "pass" | "fail" | "unverifiable"; detail: string;
  /** Why it fails, as a word the game can say to the player in their language ("not-installed": the program is missing). */
  reason?: "not-installed";
}
```

### `CORE_CHECKS` <Badge type="info" text="const" />

Checks resolved by the core from what the client holds; the server never runs them.

```ts
const CORE_CHECKS = new Set(["answer", "entity", "world", "mission", "item", "seen", "host"])
```

### `checkKey` <Badge type="info" text="function" />

A stable key for a check: the same check in two steps is run once.

```ts
function checkKey(c: Check): string
```

### `checkProblems` <Badge type="info" text="function" />

Problems of one check against the closed list of check types and the fields each type takes (rule `check.*`).
Used by quest steps and by the proofs of a chart (core/charts/chart.ts).

```ts
function checkProblems(at: string, c: Check): string[]
```
