---
title: "core/knowledge/index.ts"
type: "reference"
outline: [2,3]
---

# `core/knowledge/index.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/knowledge/index.ts"><code>core/knowledge/index.ts</code></a> · <code>npm run docs:gen</code></p>

The index of a space's documents (docs/standards/alta-knowledge-0.1.md §2, §5): one row per document, rebuilt from the headers (`alta knowledge reindex`), with the status the server computes. And what a new document may say about the documents already there (`linkProblems`). Pure: the headers and the texts are given.

**Standards that cite this file**: [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `EXCERPT_CHARS` <Badge type="info" text="const" />

How many characters of a document's text a row shows.

```ts
const EXCERPT_CHARS = 300
```

### `IndexRow` <Badge type="info" text="interface" />

One row of the index: what a list or a search shows of a document, never its whole text.

```ts
interface IndexRow {
  id: string; title: string; kind: string; by: string; agent?: string; at: string;
  confirmed: boolean; about?: string[]; supersedes?: string; disputes?: string;
  /** The thread whose result it is (a `thread.result`, from its header): a page links a thread to it. */
  thread?: string;
  /** The size of its text (a file of the owner: of the file). */
  bytes: number;
  /** Its path in the knowledge folder: `documents/<yyyy>/<id>.md`. */
  path: string;
  excerpt: string;
}
```

### `IndexedRow` <Badge type="info" text="interface" />

```ts
interface IndexedRow extends IndexRow { status: DocumentStatus }
```

### `documentPath` <Badge type="info" text="const" />

Where a document is kept in the knowledge folder: `documents/<yyyy>/<id>.md`, the year of its id.

```ts
const documentPath = (id: string) => …
```

### `excerptOf` <Badge type="info" text="const" />

The first characters of a text, on one line.

```ts
const excerptOf = (body: string) => …
```

### `indexRow` <Badge type="info" text="function" />

The row of one document. `bytes`: given for a file of the owner (the file's size), else the text's.

```ts
function indexRow(h: DocumentHeader, body: string, bytes?: number): IndexRow
```

### `indexRows` <Badge type="info" text="function" />

The rows with their status, newest first. `ctx` without `superseded` (computed here from the rows) and with a
`freshMs` per kind.

```ts
function indexRows(rows: readonly IndexRow[], ctx: Omit<StatusContext, "superseded" | "freshMs"> & { freshMs?: Readonly<Record<string, number>> }): IndexedRow[]
```

### `documentCounts` <Badge type="info" text="const" />

What the documents of a space count, for the machine's document (`knowledge.documents`).

```ts
const documentCounts = (rows: readonly IndexedRow[]) => …
```

### `linkProblems` <Badge type="info" text="function" />

What a new document says of the others (§2, §5): `supersedes` names a document of the same kind by the same chart
that no other document already supersedes; `disputes` names a document that exists, or a block (`blocks`: the keys
of the space's profile). Empty: it fits.

```ts
function linkProblems(h: Pick<DocumentHeader, "id" | "kind" | "by" | "supersedes" | "disputes">, rows: readonly IndexRow[], blocks: readonly string[] = []): string[]
```
