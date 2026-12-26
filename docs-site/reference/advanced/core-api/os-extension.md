---
title: "core/os/extension.ts"
type: "reference"
outline: [2,3]
---

# `core/os/extension.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/os/extension.ts"><code>core/os/extension.ts</code></a> · <code>npm run docs:gen</code></p>

Alta OS's extension of a chart (docs/standards/alta-os-extension-0.1.md): the tabs the page of an instance of the chart shows beside its common tab, and the memory it keeps for its owner, under `extensions["alta.os"]`. The protocol checks only the envelope (core/charts/extensions.ts); this file says what is inside and checks it against the chart: each tab (a view) is an id, a title, an optional lead and sections of a closed list of kinds, each naming only ids the chart declares (the kinds of documents it writes, its flows, its values). No free text beyond the titles, no address, no script, no query: the page draws each section from what the routes already serve. Data only: nothing here is run, and nothing here changes what the chart does on the machine. Importing this file registers the validator (the composition points import it: the server through server/lib/releases.mjs, the SDK and the CLI through @altasystem/sdk).

**Standards that cite this file**: [The extension `alta.os` of a chart, 0.1: `extensions["alta.os"]`](/reference/advanced/specs/alta-os-extension-0.1)

## Exports

### `OS_EXTENSION_ID` <Badge type="info" text="const" />

```ts
const OS_EXTENSION_ID = "alta.os"
```

### `OsText` <Badge type="info" text="interface" />

A text in both languages of the interface.

```ts
interface OsText { en: string; fr: string }
```

### `OS_SECTION_KINDS` <Badge type="info" text="const" />

The kinds of section a view may hold: a closed list, each drawn by the page from a route.

```ts
const OS_SECTION_KINDS = ["documents", "flows", "decisions", "values"] as const
```

### `OsSectionKind` <Badge type="info" text="type" />

```ts
type OsSectionKind = (typeof OS_SECTION_KINDS)[number];
```

### `OsDocumentsSection` <Badge type="info" text="interface" />

The documents of the space this instance wrote, of the kinds listed (its `knowledge.writes`), newest first.

```ts
interface OsDocumentsSection { kind: "documents"; title: OsText; kinds: string[] }
```

### `OsFlowsSection` <Badge type="info" text="interface" />

The flows listed (its `flows`), each with its state and its last run.

```ts
interface OsFlowsSection { kind: "flows"; title: OsText; flows: string[] }
```

### `OsDecisionsSection` <Badge type="info" text="interface" />

What waits for the owner from the flows listed (the queue of decisions).

```ts
interface OsDecisionsSection { kind: "decisions"; title: OsText; flows: string[] }
```

### `OsValuesSection` <Badge type="info" text="interface" />

The values listed (its `values`), as the release holds them, each with the way to change it.

```ts
interface OsValuesSection { kind: "values"; title: OsText; values: string[] }
```

### `OsSection` <Badge type="info" text="type" />

```ts
type OsSection = OsDocumentsSection | OsFlowsSection | OsDecisionsSection | OsValuesSection;
```

### `OsView` <Badge type="info" text="interface" />

One tab of the page of an instance.

```ts
interface OsView { id: string; title: OsText; lead?: OsText; sections: OsSection[] }
```

### `OsMemory` <Badge type="info" text="interface" />

The chart keeps the owner's memory (alta-memory-0.2): it writes the pages the page Memory of the app shows, and
these are the flows (its `flows`) the page starts: `import` reads a folder of sources, `follow` looks at the sources
on its own, `ask` puts what waits to the owner, `note` keeps a sentence the owner adds to a page (its inputs:
`page`, the id of the page, and `said`, the sentence), `settle` applies what the owner decides of a line of a page
(its inputs: `page`, `row`, `decision`: keep, drop or correct, and `said` for a correction).

```ts
interface OsMemory { import: string; follow?: string; ask?: string[]; note?: string; settle?: string }
```

### `OsExtension` <Badge type="info" text="interface" />

`extensions["alta.os"]` of a chart: tabs of its page, or the memory it keeps, or both.

```ts
interface OsExtension { views?: OsView[]; memory?: OsMemory }
```

### `OS_EXTENSION_KEYS` <Badge type="info" text="const" />

The fields of the extension, of a view, and of each kind of section: closed.

```ts
const OS_EXTENSION_KEYS = ["$comment", "views", "memory"] as const
```

### `OS_MEMORY_KEYS` <Badge type="info" text="const" />

```ts
const OS_MEMORY_KEYS = ["import", "follow", "ask", "note", "settle"] as const
```

### `OS_VIEW_KEYS` <Badge type="info" text="const" />

```ts
const OS_VIEW_KEYS = ["id", "title", "lead", "sections"] as const
```

### `OS_SECTION_LIST` <Badge type="info" text="const" />

The list each kind of section names, and what its ids must be in the chart.

```ts
const OS_SECTION_LIST: Record<OsSectionKind, "kinds" | "flows" | "values">
```

### `OS_VIEW_ID` <Badge type="info" text="const" />

A view's id: a lower-case word, the last segment of the page's address.

```ts
const OS_VIEW_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `MAX_VIEWS` <Badge type="info" text="const" />

```ts
const MAX_VIEWS = 6
```

### `MAX_SECTIONS` <Badge type="info" text="const" />

```ts
const MAX_SECTIONS = 6
```

### `MAX_SECTION_IDS` <Badge type="info" text="const" />

The ids one section lists, at most.

```ts
const MAX_SECTION_IDS = 12
```

### `MAX_VIEW_TITLE` <Badge type="info" text="const" />

The length of a view's title, of a section's title, of a lead (characters).

```ts
const MAX_VIEW_TITLE = 32
```

### `MAX_SECTION_TITLE` <Badge type="info" text="const" />

```ts
const MAX_SECTION_TITLE = 60
```

### `MAX_LEAD` <Badge type="info" text="const" />

```ts
const MAX_LEAD = 240
```

### `osProblems` <Badge type="info" text="function" />

The problems of `extensions["alta.os"]` (rules `os.*`), each with its field under the extension.

```ts
function osProblems(x: Record<string, unknown>, chart: Record<string, unknown>): ExtensionProblem[]
```

### `OS_EXTENSION` <Badge type="info" text="const" />

```ts
const OS_EXTENSION: ExtensionValidator
```

### `osViewsOf` <Badge type="info" text="const" />

The views a chart declares for the page of its instances (GET /api/charts, `views`), or undefined.

```ts
const osViewsOf = (c: unknown): OsView[] | undefined => …
```

### `osMemoryOf` <Badge type="info" text="const" />

The memory a chart keeps (GET /api/memory), or undefined.

```ts
const osMemoryOf = (c: unknown): OsMemory | undefined => …
```
