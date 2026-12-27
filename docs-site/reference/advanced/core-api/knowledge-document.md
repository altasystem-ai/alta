---
title: "core/knowledge/document.ts"
type: "reference"
outline: [2,3]
---

# `core/knowledge/document.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/knowledge/document.ts"><code>core/knowledge/document.ts</code></a> · <code>npm run docs:gen</code></p>

alta.document/0.1: a document of a space (docs/standards/alta-knowledge-0.1.md §2). One Markdown file: a header between two `---` lines, one `key: value` per line, each value one JSON value (no YAML, no nesting), then its text. This module reads a header (`parseDocument`), writes one (`writeDocument`), says what a header may hold (`checkDocumentHeader`) and what status a document has in the index (`documentStatus`). Pure: no disk, no clock.

**Standards that cite this file**: [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `DOCUMENT_SCHEMA` <Badge type="info" text="const" />

```ts
const DOCUMENT_SCHEMA = "alta.document/0.1"
```

### `DOCUMENT_ID` <Badge type="info" text="const" />

A document's id, made by the server: `d-`, the day, `-`, six letters or digits.

```ts
const DOCUMENT_ID = /^d-[0-9]{8}-[a-z0-9]{6}$/
```

### `KIND_NAME` <Badge type="info" text="const" />

The kind a chart declares (`writes`): a plain word; on the machine it is `<chart id>.<kind>`.

```ts
const KIND_NAME = /^[a-z][a-z0-9-]{0,31}$/
```

### `CHART_KIND` <Badge type="info" text="const" />

The kind of a chart's document on the machine.

```ts
const CHART_KIND = /^([a-z][a-z0-9-]{1,40})\.([a-z][a-z0-9-]{0,31})$/
```

### `ENGINE_KINDS` <Badge type="info" text="const" />

The engine's kinds (closed, in code): the owner's note and file, what the owner said to an agent, a thread's result.

```ts
const ENGINE_KINDS = ["owner.note", "owner.file", "owner.said", "thread.result"] as const
```

### `EngineKind` <Badge type="info" text="type" />

```ts
type EngineKind = (typeof ENGINE_KINDS)[number];
```

### `ENGINE_KIND_TITLES` <Badge type="info" text="const" />

The titles of the engine's kinds, as a page shows them; a chart gives those of its own (`knowledge.writes[].title`).

```ts
const ENGINE_KIND_TITLES: Record<EngineKind, { en: string; fr: string }>
```

### `DOCUMENT_SOURCES` <Badge type="info" text="const" />

```ts
const DOCUMENT_SOURCES = ["agent", "owner", "thread"] as const
```

### `DocumentSource` <Badge type="info" text="type" />

```ts
type DocumentSource = (typeof DOCUMENT_SOURCES)[number];
```

### `FILE_EXTENSIONS` <Badge type="info" text="const" />

The files the owner may add (`files/<id>.<ext>`).

```ts
const FILE_EXTENSIONS = ["pdf", "png", "jpg", "webp", "txt", "md", "csv"] as const
```

### `TITLE_MAX` <Badge type="info" text="const" />

```ts
const TITLE_MAX = 120
```

### `ABOUT_MAX` <Badge type="info" text="const" />

```ts
const ABOUT_MAX = 8
```

### `BODY_MAX` <Badge type="info" text="const" />

A document's text, in bytes: its kind's `max` (1024 to 262144), 65536 when it says none.

```ts
const BODY_MAX = { min: 1024, max: 256 * 1024, default: 64 * 1024 } as const
```

### `SPACE_LIMITS` <Badge type="info" text="const" />

The limits of a space (§5).

```ts
const SPACE_LIMITS = { documents: 5000, bytes: 500 * 1024 * 1024, file: 25 * 1024 * 1024, perChartPerDay: 200 } as const
```

### `DocumentHeader` <Badge type="info" text="interface" />

```ts
interface DocumentHeader {
  schema: typeof DOCUMENT_SCHEMA;
  id: string;
  title: string;
  kind: string;
  source: DocumentSource;
  by: string;
  agent?: string;
  at: string;
  confirmed: boolean;
  seal?: string;
  about?: string[];
  supersedes?: string;
  disputes?: string;
  run?: string;
  thread?: string;
  file?: string;
}
```

### `HEADER_KEYS` <Badge type="info" text="const" />

The keys of a header, in the order the server writes them.

```ts
const HEADER_KEYS = ["schema", "id", "title", "kind", "source", "by", "agent", "at", "confirmed", "seal", "about", "supersedes", …
```

### `ParsedDocument` <Badge type="info" text="interface" />

```ts
interface ParsedDocument { header: Record<string, unknown> | undefined; body: string; problems: string[] }
```

### `parseDocument` <Badge type="info" text="function" />

Reads a document: the lines between the first two `---` lines are its header, each `key: value` with one JSON value;
what follows is its text. The problems say why a header cannot be read (`(document.header)`); the header's content
is checked by `checkDocumentHeader`.

```ts
function parseDocument(text: string): ParsedDocument
```

### `writeDocument` <Badge type="info" text="function" />

Writes a document: its header (known keys only, in their order, one JSON value each), then its text.

```ts
function writeDocument(h: DocumentHeader, body: string): string
```

### `chartOfKind` <Badge type="info" text="const" />

The chart whose kind it is (`marketing.campaign-plan` → `marketing`), or undefined for an engine kind.

```ts
const chartOfKind = (kind: string): string | undefined => …
```

### `checkDocumentHeader` <Badge type="info" text="function" />

Problems of a document's header (empty = valid). Each message ends with its rule, `(document.header)`.

```ts
function checkDocumentHeader(h: unknown): string[]
```

### `bodyProblems` <Badge type="info" text="function" />

Problems of a document's text: at most `max` bytes, nothing that looks like a key or a token.

```ts
function bodyProblems(body: string, max: number = BODY_MAX.default): string[]
```

### `checkDocument` <Badge type="info" text="function" />

Problems of a whole document file (its header, then its text).

```ts
function checkDocument(text: string, opts: { max?: number } = {}): string[]
```

### `DOCUMENT_STATUSES` <Badge type="info" text="const" />

```ts
const DOCUMENT_STATUSES = ["current", "replaced", "stale", "disputed"] as const
```

### `DocumentStatus` <Badge type="info" text="type" />

```ts
type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];
```

### `StatusContext` <Badge type="info" text="interface" />

What a document's status is computed from: the rest of the index, and the owner's gestures.

```ts
interface StatusContext {
  /** Now, ISO 8601. */
  now: string;
  /** The ids that a later document `supersedes`. */
  superseded: ReadonlySet<string>;
  /** Its kind's `fresh`, in milliseconds (absent: it never gets old by itself). */
  freshMs?: number;
  /** The ids the owner marked stale. */
  markedStale?: ReadonlySet<string>;
  /** What is confirmed now: block keys whose state is confirmed, ids of confirmed documents. */
  confirmed: ReadonlySet<string>;
  /** When the owner last made a gesture on a block or a document (decline, write, confirm, stale), by key or id. */
  gestures?: Readonly<Record<string, string>>;
}
```

### `documentStatus` <Badge type="info" text="function" />

The status of a document in the index (§5), computed by the server, never written by an agent. In this order:
`replaced` (a later document supersedes it), `disputed` (it disputes something confirmed and the owner has made no
gesture on that since it was written), `stale` (older than its kind's `fresh`, or marked by the owner), `current`.

```ts
function documentStatus(h: Pick<DocumentHeader, "id" | "at" | "disputes">, ctx: StatusContext): DocumentStatus
```
