---
title: "core/charts/listing.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/listing.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/listing.ts"><code>core/charts/listing.ts</code></a> · <code>npm run docs:gen</code></p>

What a catalog shows of a chart before it is added (RFC 0019): its card (title, summary, why, icon, categories), what it makes (`previews`), what comes with it (`requires.charts`), what it connects (`signins`), what goes online (`external.services`), what it takes of the machine (`resources`), and, on this machine, why it cannot be added. Pure: the server gives each row of GET /api/charts these fields, an interface draws them.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `ListedPreview` <Badge type="info" text="interface" />

```ts
interface ListedPreview { file: string; kind: "image" | "audio"; caption: Text; when?: When }
```

### `ChartListing` <Badge type="info" text="interface" />

```ts
interface ChartListing {
  status: ChartStatus;
  /** Listed as a card: it has a category, or it is announced. A chart with neither only comes with another one. */
  listed: boolean;
  categories: string[];
  why?: Text;
  /** The icon's file in the chart folder (served by GET /api/charts/file). */
  icon?: string;
  previews: ListedPreview[];
  resources?: Resources;
  /** The charts installed first (`requires.charts`), in order; `optional`: only when the owner wants it. */
  comesWith: { id: string; optional?: true }[];
  /** What it connects, by sign-in: its executor and, for a sign-in tool, the tool. */
  /** Each sign-in, with the name of the service it opens (`service`) when the chart lists it. */
  signins: { id: string; use: string; tool?: string; flow?: string; service?: string }[];
  /** The online services it talks to, and what leaves the machine. */
  services: { id: string; name: string; account?: string; data?: string[]; required?: boolean }[];
  /** Why this machine cannot take it, in a sentence (its resources, else a need no provider here fits). */
  off?: Text;
}
```

### `listingOf` <Badge type="info" text="function" />

The listing of a chart as read from its folder (fields it does not have are left out or empty).

```ts
function listingOf(c: unknown, host?: Host, setup: Setup = {}): ChartListing
```

### `servedFiles` <Badge type="info" text="function" />

The files of a chart a catalog may serve: its icon and its previews (shown or played, never run).

```ts
function servedFiles(c: unknown): string[]
```
