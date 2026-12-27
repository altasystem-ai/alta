---
title: "core/steps/checks.ts"
type: "reference"
outline: [2,3]
---

# `core/steps/checks.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/checks.ts"><code>core/steps/checks.ts</code></a> · <code>npm run docs:gen</code></p>

Checks, the proofs of a step or a chart, and the closed list of their types. Here: the fields each type takes (`checkProblems`, rule `check.*`), the result the server returns for one, and the stable key a check is run once by. A check is read-only: it never runs anything and its result never carries a value read from the machine. The protocol's own types are CHECK_TYPE_IDS. An app adds the types only it can answer (what its renderer holds) with `registerCheckType`, in code, at its composition points (RFC 0008): never from a file, so the list stays closed to downloads. A type that neither the protocol nor a registered app knows is refused (rule `check.type`); when an entry announced that an app of its package adds it (`announceCheckTypes`), the message names that entry.

**Standards that cite this file**: [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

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

What a `channel` check reads (RFC 0041): `configured` (an account), `paired` (no pairing request waits), `default` (the
runtime sends the messages no conversation asked for, automations and alerts, to the person paired on that channel).

```ts
const CHANNEL_STATES = ["configured", "paired", "default"] as const
```

### `AUTOMATIONS_STATES` <Badge type="info" text="const" />

What an `automations` check reads (RFC 0078).

```ts
const AUTOMATIONS_STATES = ["current", "allowed"] as const
```

### `UNDO_STEP` <Badge type="info" text="const" />

The id of a step of a chart's removal (core/charts/plan.ts: `undo-<part id>`, `undo-uses-<server>`), as `chart { id, undone }` names it.

```ts
const UNDO_STEP = /^undo-[a-z0-9][a-z0-9-]{0,63}$/
```

### `BIN_NAME` <Badge type="info" text="const" />

A program name of a `bin` check (found by the server's lib/bins.mjs).

```ts
const BIN_NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/
```

### `INSTALL_PARTS` <Badge type="info" text="const" />

The parts of the Alta install a `part` check reads (engine/STEPS.md; the executors' ALTA_PARTS).

```ts
const INSTALL_PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"] as const
```

### `PART_INPUTS` <Badge type="info" text="const" />

The inputs a part of the Alta install is applied with, that its marker keeps (engine/STEPS.md §4): `alta-step
--model`, `--channel`, `--embeddings`, `--rerank` and `--database`. A `part` check may name them (`inputs`): it passes only when the part was applied with them.

```ts
const PART_INPUTS = ["model", "channel", "embeddings", "rerank", "database"] as const
```

### `BROWSER_SITE` <Badge type="info" text="const" />

A site a `browser` check reads and `browser.signin` opens: one host name, lower case, no port, no wildcard.

```ts
const BROWSER_SITE = /^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/
```

### `MINDS` <Badge type="info" text="const" />

The minds a Daemon can think with, as checks and executors name them (the mind providers of core/charts/needs.ts).

```ts
const MINDS = ["claude", "codex", "gemini", "antigravity", "local"] as const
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

### `RERANK_PROVIDERS` <Badge type="info" text="const" />

The providers a `rerank` check names: the providers of the need kind `rerank` (RFC 0066, tested equal).

```ts
const RERANK_PROVIDERS = ["memory-order", "voyage-rerank"] as const
```

### `DATABASE_PROVIDERS` <Badge type="info" text="const" />

The providers a `database` check names: the providers of the need kind `database` (core/charts/needs.ts, tested
 equal). `DATABASE_FEATURES`: what it may ask the database to offer (the need's features).

```ts
const DATABASE_PROVIDERS = ["postgres-own", "postgres-existing"] as const
```

### `DATABASE_FEATURES` <Badge type="info" text="const" />

```ts
const DATABASE_FEATURES = ["vector"] as const
```

### `DATABASE_NAME` <Badge type="info" text="const" />

A database's name, as a check or the engine writes it.

```ts
const DATABASE_NAME = /^[a-z][a-z0-9_]{0,30}$/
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

The protocol's check types: those the renderer answers from what it holds (answer, host) and the server's table
(server/checks/index.mjs, tested equal), plus `probe` (the system's measures) and `script` (bridged to another type).
An app's own types are added by `registerCheckType` (`checkTypeIds()` lists both). An unknown type would never be
proven: `checkProblems` refuses it (rule `check.type`).

```ts
const CHECK_TYPE_IDS = [ "answer", "host", "identity", "module", "automation", "config", "file", "skill", "service", "task", "signin", …
```

### `CheckResult` <Badge type="info" text="interface" />

Result of one check, as the server returns it. Never carries a value read from the machine.

```ts
interface CheckResult {
  status: "pass" | "fail" | "unverifiable"; detail: string;
  /**
   * Why it fails, as a word: "not-installed", the program is missing (a renderer says it to the owner in their
   * language); "outdated", what is there works and waits for the version Alta ships: an update, not a breakdown
   * (the guard's incident, alta-chart §13); "stopped", a channel that is set up and signed in, and that does not run
   * (its sign-in still holds: nobody signs in again for it).
   */
  reason?: "not-installed" | "outdated" | "stopped";
  /** Until when a session is kept, as the check read it (the check `browser`, RFC 0038 §2): an ISO date, never a value of the session. */
  expires?: string;
  /**
   * What to do when it does not pass, in the owner's words (en, fr): the server fills it with `checkFix` when the check
   * itself says nothing more precise. A screen shows it in place of a bare "not yet", so the screen alone is enough.
   */
  fix?: FixText;
}
```

### `FixText` <Badge type="info" text="interface" />

A sentence in both languages of the app, never addressed to "you" (the screens' impersonal register).

```ts
interface FixText { en: string; fr: string }
```

### `checkFix` <Badge type="info" text="function" />

What to do when a check does not pass, from its type, its fields and its result (never a value read from the
machine). One sentence per type the charts use, then a sentence for any other type. Unverifiable: nothing is proven
either way, so the sentence says to check again later. Pass: nothing to do.

```ts
function checkFix(c: Check, r: Pick<CheckResult, "status" | "detail" | "reason">): FixText | undefined
```

### `CheckAnsweredBy` <Badge type="info" text="type" />

Who answers a check: the renderer, from what it already holds (the owner's answers, the host it was given); the
owner's server, by reading the machine; or the renderer when it holds what the check reads, else the server.

```ts
type CheckAnsweredBy = "renderer" | "server" | "renderer-or-server";
```

### `AppCheckType` <Badge type="info" text="interface" />

A check type an app adds (RFC 0008): what only that app can answer, such as what its renderer holds. Registered in
code by the app's composition points (`registerCheckType`), never by a file. An app's check is never a chart's proof:
a proof reads the machine (core/charts/chart.ts).

```ts
interface AppCheckType {
  type: string;
  /** The app's id, dotted lower-case words (an extension id, core/charts/extensions.ts): `acme.notes`. */
  app: string;
  /** The module that registers it, named when a check of this type is met where it is not registered. */
  entry: string;
  answeredBy: CheckAnsweredBy;
  /** The problems of the fields of one check of this type, each written `<at>: <type> check …` (rule `check.<type>`). */
  problems?(at: string, c: Check): string[];
  /** The variants of its sentence (core/system/titles.ts, `system.check.<type>[.<variant>]`): "" alone by default. */
  sentences?: readonly string[];
  /** The variant of a check's sentence, from the optional fields it has. */
  variant?(c: Check): string;
  /** Words for a field its sentence names when the check leaves it out (`{ min: "1" }`). */
  defaults?: Readonly<Record<string, string>>;
}
```

### `RENDERER_CHECKS` <Badge type="info" text="const" />

Checks resolved by the renderer from what it holds, the protocol's and the registered apps' (an app adds to it); the
 server never runs those answered by the renderer alone.

```ts
const RENDERER_CHECKS = new Set<string>(["answer", "host"])
```

### `registerCheckType` <Badge type="info" text="function" />

Registers an app's check type (its composition points do: the server, the CLI, the SDK). A second registration of
 the same type by the same app replaces it; a protocol type, or one another app registered, is refused.

```ts
function registerCheckType(def: AppCheckType): void
```

### `unregisterCheckType` <Badge type="info" text="function" />

Removes a registered check type (tests).

```ts
function unregisterCheckType(type: string): void
```

### `registeredCheckTypes` <Badge type="info" text="const" />

The check types the apps registered here.

```ts
const registeredCheckTypes = (): readonly AppCheckType[] => …
```

### `appCheckType` <Badge type="info" text="const" />

The registered app check type of that name, or undefined (a protocol type, or unknown here).

```ts
const appCheckType = (type: string): AppCheckType | undefined => …
```

### `checkTypeIds` <Badge type="info" text="const" />

Every check type known here: the protocol's, then the registered apps'.

```ts
const checkTypeIds = (): string[] => …
```

### `answeredBy` <Badge type="info" text="function" />

Who answers a check type known here (the protocol's: `answer` the renderer, `host` either, the others the server).

```ts
function answeredBy(type: string): CheckAnsweredBy | undefined
```

### `isCheckType` <Badge type="info" text="const" />

Whether a check type is known here (the protocol's, or a registered app's).

```ts
const isCheckType = (type: string): boolean => …
```

### `announceCheckTypes` <Badge type="info" text="function" />

Says which entry registers an app's check types, before (or without) importing it: a package that ships the app
announces them, so that a check of such a type met where the app is not registered is refused with the entry to
import. Announcing changes nothing else: the type stays unknown until the app registers it.

```ts
function announceCheckTypes(app: string, entry: string, types: readonly string[]): void
```

### `checkKey` <Badge type="info" text="function" />

A stable key for a check: the same check in two steps is run once.

```ts
function checkKey(c: Check): string
```

### `checkProblems` <Badge type="info" text="function" />

Problems of one check against the closed list of check types (the protocol's and the registered apps') and the
fields each type takes (rule `check.*`). Used by any file that holds steps and by the proofs of a chart
(core/charts/chart.ts).

```ts
function checkProblems(at: string, c: Check): string[]
```
