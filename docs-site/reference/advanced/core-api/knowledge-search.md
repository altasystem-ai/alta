---
title: "core/knowledge/search.ts"
type: "reference"
outline: [2,3]
---

# `core/knowledge/search.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/knowledge/search.ts"><code>core/knowledge/search.ts</code></a> · <code>npm run docs:gen</code></p>

Search by words in a space's documents (docs/standards/alta-knowledge-0.1.md §4): the texts and the query are folded (case, accents), split into words, and matched against the word index (`words.json`: each word, the documents that hold it and how often). No model is called, nothing leaves the machine. Pure: the index and the rows are given.

**Standards that cite this file**: [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `QUERY_MAX` <Badge type="info" text="const" />

The longest query, in characters, and the most rows one page of a search returns.

```ts
const QUERY_MAX = 200
```

### `SEARCH_N` <Badge type="info" text="const" />

```ts
const SEARCH_N = { min: 1, max: 20, default: 10 } as const
```

### `FROM_MAX` <Badge type="info" text="const" />

The first row of a page (`from`, counted from 0): at most the documents a space holds (SPACE_LIMITS).

```ts
const FROM_MAX = 5000
```

### `words` <Badge type="info" text="function" />

A text folded and split into words: lower case, accents taken away, every other character a separator.

```ts
function words(text: string): string[]
```

### `WordIndex` <Badge type="info" text="type" />

The word index of a space (`words.json`): each word, the documents that hold it and how many times.

```ts
type WordIndex = Record<string, Record<string, number>>;
```

### `wordIndex` <Badge type="info" text="function" />

The word index of some documents, from their title and text (a file of the owner: its title and note only).

```ts
function wordIndex(docs: readonly { id: string; title: string; body: string }[]): WordIndex
```

### `SearchQuery` <Badge type="info" text="interface" />

```ts
interface SearchQuery {
  q?: string;
  kind?: string;
  /** A block key: only documents about it. */
  about?: string;
  /** Only documents written at or after this time (ISO 8601). */
  since?: string;
  /** Only documents written by this chart, `owner` or `engine` (their `by`). */
  by?: string;
  /** Only the documents of this thread (a `thread.result`). */
  thread?: string;
  n?: number;
  /** The rank of the page's first row, from 0: the `next` of the page before. */
  from?: number;
}
```

### `SearchPage` <Badge type="info" text="interface" />

One page of a search: its rows, how many rows the whole search has, and where the next page starts (none: the last).

```ts
interface SearchPage<R = IndexedRow> { rows: R[]; total: number; next?: number }
```

### `queryProblem` <Badge type="info" text="function" />

Why a query is refused (the tool answers it), or undefined.

```ts
function queryProblem(q: SearchQuery): string | undefined
```

### `pageOf` <Badge type="info" text="function" />

One page of the rows a list holds, from `from` (0), `n` of them (SEARCH_N.default).

```ts
function pageOf<R>(all: readonly R[], q: Pick<SearchQuery, "n" | "from">): SearchPage<R>
```

### `searchAll` <Badge type="info" text="function" />

The rows a search finds (§4): confirmed first, then by the words of the query a row holds (how many of them, then
how often), then newest. A replaced document is left out (it is read by its id). Without words, every row that fits
the other filters, confirmed first, then newest.

```ts
function searchAll(index: WordIndex, rows: readonly IndexedRow[], q: SearchQuery): IndexedRow[]
```

### `searchRows` <Badge type="info" text="const" />

One page of a search (§4): `n` rows from `from`, the whole count, and where the next page starts.

```ts
const searchRows = (index: WordIndex, rows: readonly IndexedRow[], q: SearchQuery): SearchPage => …
```
