---
title: "core/alerts/view.ts"
type: "reference"
outline: [2,3]
---

# `core/alerts/view.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/alerts/view.ts"><code>core/alerts/view.ts</code></a> · <code>npm run docs:gen</code></p>

What a page and `alta alerts` show of the owner's alert modes (docs/standards/alta-alerts-0.1.md §6): the mode of now, the next brief, and the messages with why each alerted or not. Pure: what was read, the time and the zone are parameters.

**Standards that cite this file**: [alta.alerts/0.1: when a message alerts the owner](/reference/advanced/specs/alta-alerts-0.1)

## Exports

### `Logged` <Badge type="info" text="interface" />

A message of the log, as the server keeps it.

```ts
interface Logged {
  id: string; at: string; source: Source; from?: string[]; agent?: string; channel?: string; text: string;
  /** `new` while it is not decided. */
  alert: "new" | "now" | "brief" | "read"; why?: Why; rule?: Rule; mode?: string; first?: boolean;
  /** When it alerted, and when a brief gave it. */
  rang?: string; briefed?: string;
}
```

### `AlertRow` <Badge type="info" text="interface" />

```ts
interface AlertRow { id: string; at: string; source: Source; who: string; title: string; alert: Logged["alert"]; channel?: string; why?: Why; rule?: Rule; mode?: string; briefed?: string }
```

### `AlertsView` <Badge type="info" text="interface" />

```ts
interface AlertsView {
  at: string; tz: string; file: Alerts;
  /** The owner has a file; what is wrong with it (it is then not used). */
  own: boolean; problems: string[];
  now: { mode: string; title: string; all: boolean; until?: string; chosen: boolean };
  nextBrief?: string; lastBrief?: string;
  /** The alert channel, or null: nothing is then without a sound. */
  channel: string | null;
  /** The channels where a message can leave without a sound. */
  silent: string[];
  waiting: number;
  messages: AlertRow[];
}
```

### `said` <Badge type="info" text="const" />

A message as the words need it: its sender's name, when it has another one than its id.

```ts
const said = (m: Logged): Said => …
```

### `waits` <Badge type="info" text="const" />

Does it wait for a brief.

```ts
const waits = (m: Logged): boolean => …
```

### `ToView` <Badge type="info" text="interface" />

```ts
interface ToView { file: Alerts; own: boolean; problems: string[]; messages: readonly Logged[]; channel: string | null; silent: string[]; now: number; tz: string; lang: "en" | "fr" }
```

### `viewOf` <Badge type="info" text="function" />

```ts
function viewOf({ file, own, problems, messages, channel, silent, now, tz, lang }: ToView): AlertsView
```

### `AlertsDemo` <Badge type="info" text="interface" />

The demo (content/demo/alerts.demo.json): a week and messages in both languages, at a time of its own.

```ts
interface AlertsDemo { now: string; tz: string; channel: string; silent: string[]; week: WeekSlot[]; messages: (Omit<Logged, "id" | "text"> & { text: { en: string; fr: string } })[] }
```

### `demoView` <Badge type="info" text="const" />

```ts
const demoView = (d: AlertsDemo, lang: "en" | "fr"): AlertsView => …
```
