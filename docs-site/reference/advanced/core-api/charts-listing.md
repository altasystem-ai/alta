---
title: "core/charts/listing.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/listing.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/listing.ts"><code>core/charts/listing.ts</code></a> · <code>npm run docs:gen</code></p>

What a catalog shows of a chart before it is added (RFC 0019): its card (title, summary, why, icon, categories), what it makes (`previews`), what comes with it (`requires.charts`), what it connects (`signins`), what goes online (`external.services`), what it takes of the machine (`resources`), and, on this machine, why it cannot be added. Pure: the server gives each row of GET /api/charts these fields, an interface draws them.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `ListedPreview` <Badge type="info" text="interface" />

```ts
interface ListedPreview { file: Text; kind: "image" | "audio"; caption: Text; when?: When }
```

### `ChartListing` <Badge type="info" text="interface" />

```ts
interface ChartListing {
  status: ChartStatus;
  /**
   * Listed as a card: it has a category, or it is announced, or it is a plugin alone (alta-plugin-0.1 §8), and it is not a
   * connector. Any other chart only comes with another one; a connector is set up with the machine's connections (RFC 0031 §1).
   */
  listed: boolean;
  /** A connector: what it connects the machine to (its `connects`, RFC 0031 §1). */
  connects?: Connects;
  /** What it uses (RFC 0031 §7): its needs and the connectors it requires, each said connected on this machine or not. */
  uses: ListedUse[];
  categories: string[];
  why?: Text;
  /** The icon's file in the chart folder (served by GET /api/charts/file). */
  icon?: string;
  previews: ListedPreview[];
  /** Once installed, an agent settles in a conversation what the owner wants from it (RFC 0056). */
  personalized?: true;
  resources?: Resources;
  /** What its parts download is on this machine already (`parts[].downloads`, RFC 0060): the server says it. */
  downloaded?: true;
  /** The charts installed first (`requires.charts`), in order; `optional`: only when the owner wants it. */
  /** `when`: the answer that asks for it, as the chart writes it (a value of the chart). */
  comesWith: { id: string; optional?: true; when?: { value: string; is: string[] } }[];
  /** A bundle (RFC 0037): how many charts it installs in one go, its members being `comesWith`. Absent for any other chart. */
  pack?: number;
  /** What it connects, by sign-in: its executor and, for a sign-in tool, the tool. */
  /** Each sign-in, with the name of the service it opens (`service`) when the chart lists it. */
  /** `when`: the answer that brings it, as the chart writes it (a value of the chart). */
  signins: { id: string; use: string; title?: Text; tool?: string; flow?: string; service?: string; when?: { value: string; is: string[] } }[];
  /**
   * It gives the machine's main agent automations (`agent: "main"`, alta-chart §9): that agent does the work, with its own
   * model.
   */
  main?: true;
  /** The values asked when it is added though they have a default: which agent gets a plugin installed alone, on a machine of several. */
  ask?: string[];
  /** Answers of the release said by a name the chart cannot know (the agent that has a plugin), by value. */
  valueNames?: Record<string, Text>;
  /** The values shown together (`groups`, RFC 0055). */
  groups?: ValueGroup[];
  /** The online services it talks to, and what leaves the machine. */
  services: { id: string; name: string; account?: string; data?: string[]; required?: boolean; when?: { value: string; is: string[] } }[];
  /** Why this machine cannot take it, in a sentence (its resources, else a need no provider here fits). */
  off?: Text;
}
```

### `ListedUse` <Badge type="info" text="type" />

One thing a chart uses, for a card's "Uses" line (RFC 0031 §7): a need (its id, its kind, the provider it goes with on
this machine when one does) or a connector it requires (`requires.charts`). `connected`: already connected here (the
need's provider is bound with nothing left to connect; the connector has a release on this machine). `optional`: an
optional need, or a required chart marked `optional`.

```ts
type ListedUse =
  | { need: string; kind: NeedKind; provider?: string; connected: boolean; optional?: true }
  | { chart: string; connects: Connects["kind"]; connected: boolean; optional?: true; when?: { value: string; is: string[] } };
```

### `usesOf` <Badge type="info" text="function" />

What a chart uses (RFC 0031 §7), pure: each need, in the chart's order, with the provider it goes with on this machine
(bound, to connect or preselected: `bind`), connected when bound with nothing left to connect (and, for a provider a
chart puts on the machine, that chart installed); then each chart of its
`requires.charts` that is a connector (`charts`: the catalog's charts, by id), connected when it is installed here
(`installed`: the ids with a release on this machine). Without a host, a need names no provider.

```ts
function usesOf(c: unknown, { host, setup = {}, charts = {}, installed = [] }: { host?: Host; setup?: Setup; charts?: Readonly<Record<string, unknown>>; installed?: readonly string[] } = {}): ListedUse[]
```

### `listingOf` <Badge type="info" text="function" />

The listing of a chart as read from its folder (fields it does not have are left out or empty). `charts` and
`installed` say which charts it requires are connectors and which are installed (`usesOf`).

```ts
function listingOf(c: unknown, host?: Host, setup: Setup = {}, more: { charts?: Readonly<Record<string, unknown>>; installed?: readonly string[] } = {}): ChartListing
```

### `servedFiles` <Badge type="info" text="function" />

The files of a chart a catalog may serve: its icon and its previews (shown or played, never run).

```ts
function servedFiles(c: unknown): string[]
```
