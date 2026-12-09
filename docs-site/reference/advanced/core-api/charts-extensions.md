---
title: "core/charts/extensions.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/extensions.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/extensions.ts"><code>core/charts/extensions.ts</code></a> · <code>npm run docs:gen</code></p>

Extensions (alta-chart §3a, RFC 0007): the data a chart carries for an app, under that app's id. The protocol checks only the envelope (the id, a JSON object, its size, the folder of its files) and never reads what is inside: an app says what its extension holds on its own page and checks it with a validator it registers here, in code. An extension is data: nothing in it is run, and it never widens what the chart does on the machine (no executor, need, part, sign-in or online service is read from it; the risk and the locality are computed without it). A reader that does not know an extension leaves it out and says so; an install never fails because of one.

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1) · [The Alta World extension of a chart, 0.1: `extensions["alta.world"]`](/reference/advanced/specs/alta-world-extension-0.1)

## Exports

### `EXTENSION_ID` <Badge type="info" text="const" />

An app id: dotted lower-case words, two at least ("alta.world", "alta.company", "acme.notes").

```ts
const EXTENSION_ID = /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/
```

### `MAX_EXTENSIONS` <Badge type="info" text="const" />

At most this many extensions in one chart.

```ts
const MAX_EXTENSIONS = 8
```

### `EXTENSION_MAX_BYTES` <Badge type="info" text="const" />

The JSON of one extension, in bytes (chart.json itself stays at most 256 KB).

```ts
const EXTENSION_MAX_BYTES = 128 * 1024
```

### `extensionFolder` <Badge type="info" text="const" />

The folder a chart keeps an extension's files in: `extensions/<app id>/`.

```ts
const extensionFolder = (id: string) => …
```

### `ExtensionProblem` <Badge type="info" text="interface" />

A problem an extension's validator finds, as a chart's own (alta-chart §18): its field starts with `extensions["<id>"]`.

```ts
interface ExtensionProblem { rule: string; field: string; msg: string; level?: "warning" }
```

### `ExtensionContext` <Badge type="info" text="interface" />

What a validator is given: the chart, its files (when the caller read the folder), and its app's own environment.

```ts
interface ExtensionContext {
  /** The whole chart, as given (not validated by the extension: the protocol checks it). */
  chart: Record<string, unknown>;
  /** The field the extension is at: `extensions["<id>"]`. Every problem's field starts with it. */
  field: string;
  /** The files of the chart folder, when the caller gave them (ChartEnv.files). */
  files?: Record<string, ChartFile>;
  /** What the caller gave this app (ChartEnv.apps[<id>]): opaque to the protocol. */
  app?: unknown;
}
```

### `ExtensionValidator` <Badge type="info" text="interface" />

An app's extension: its id, the page that specifies it, and its validator. Registered in code, never by a file.

```ts
interface ExtensionValidator {
  id: string;
  /** The page of docs/standards that says what the extension holds. */
  standard?: string;
  /** The problems of the extension's value (an object, already checked by the envelope). */
  problems(value: Record<string, unknown>, ctx: ExtensionContext): ExtensionProblem[];
}
```

### `registerExtension` <Badge type="info" text="function" />

Registers an app's validator (the composition points do: the server, the CLI, the SDK). A second one with the same id replaces it.

```ts
function registerExtension(v: ExtensionValidator): void
```

### `unregisterExtension` <Badge type="info" text="function" />

Removes a registered validator (tests).

```ts
function unregisterExtension(id: string): void
```

### `registeredExtensions` <Badge type="info" text="const" />

The validators registered here, by id.

```ts
const registeredExtensions = (): readonly ExtensionValidator[] => …
```

### `extensionField` <Badge type="info" text="const" />

The field of an extension: `extensions["alta.world"]`.

```ts
const extensionField = (id: string) => …
```

### `extensionsOf` <Badge type="info" text="const" />

The extensions a chart carries, as given (an empty object when it has none or the field is not an object).

```ts
const extensionsOf = (c: unknown): Record<string, unknown> => …
```

### `unknownExtensions` <Badge type="info" text="function" />

The ids of the extensions a chart carries that no validator here knows: a reader leaves them out and says so.

```ts
function unknownExtensions(c: unknown, known: readonly ExtensionValidator[] = registeredExtensions()): string[]
```

### `extensionProblems` <Badge type="info" text="function" />

The problems of a chart's `extensions` (rules `chart.extension`, `chart.extension-unknown`): the envelope, the files
under `extensions/`, then each known extension by its app's validator. `known`: the validators to use (default: the
registered ones); `apps`: what the caller gives each app.

```ts
function extensionProblems(c: Record<string, unknown>, o: { known?: readonly ExtensionValidator[]; files?: Record<string, ChartFile>; apps?: Record<string, unknown> } = {}): ExtensionProblem[]
```
