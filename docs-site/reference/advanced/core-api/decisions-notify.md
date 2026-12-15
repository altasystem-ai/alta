---
title: "core/decisions/notify.ts"
type: "reference"
outline: [2,3]
---

# `core/decisions/notify.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/decisions/notify.ts"><code>core/decisions/notify.ts</code></a> · <code>npm run docs:gen</code></p>

The budget of messages to the owner about decisions (docs/standards/alta-decisions-0.1.md §4, RFC 0022 §5): one per machine, across spaces, for what the engine sends outside the apps. A message is a digest, never an item: how many items wait, per space, by the spaces' titles; an open item is named again at most twice. This module says when the next message may leave (`nextMessage`), what a digest holds (`digestOf`) and its words (`digestText`). The sending is the server's, through the owner's alert channel. Pure: the settings, the times of the messages sent, the queue, the time and the owner's time zone are parameters. No disk, no clock, no network.

**Standards that cite this file**: [alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages](/reference/advanced/specs/alta-decisions-0.1)

## Exports

### `NotifySettings` <Badge type="info" text="interface" />

`[notify]` of `~/.config/alta/system.toml`, each key optional.

```ts
interface NotifySettings { perDay?: number; quiet?: string; gap?: string }
```

### `NOTIFY_DEFAULTS` <Badge type="info" text="const" />

What applies when `[notify]` says nothing.

```ts
const NOTIFY_DEFAULTS: Required<NotifySettings>
```

### `REMIND_AFTER_DAYS` <Badge type="info" text="const" />

An open item is named again after one day, then after three (`reminded` 1, then 2).

```ts
const REMIND_AFTER_DAYS = [1, 3] as const
```

### `notifyProblems` <Badge type="info" text="function" />

Why these settings cannot be written (empty: they can).

```ts
function notifyProblems(s: unknown): string[]
```

### `notifySettings` <Badge type="info" text="const" />

The settings with their defaults.

```ts
const notifySettings = (s: NotifySettings = {}): Required<NotifySettings> => …
```

### `gapMs` <Badge type="info" text="const" />

```ts
const gapMs = (gap: string): number => …
```

### `localTime` <Badge type="info" text="function" />

The owner's local date and minute of the day at a time, in a time zone (an IANA name; UTC when it is not one).

```ts
function localTime(iso: string, tz = "UTC"): { day: string; minute: number }
```

### `inQuiet` <Badge type="info" text="function" />

Is this minute of the day in the quiet hours?

```ts
function inQuiet(minute: number, quiet: string): boolean
```

### `usedOn` <Badge type="info" text="const" />

The messages sent on the owner's day of `now`.

```ts
const usedOn = (sent: readonly string[], now: string, tz?: string) => …
```

### `reminderDue` <Badge type="info" text="function" />

Is a reminder due for this item now: named again after one day, then after three, never before its `later`.

```ts
function reminderDue(d: Pick<Decision, "since" | "reminded" | "later">, now: string): boolean
```

### `waiting` <Badge type="info" text="const" />

The items that wait for a message: open and not put aside.

```ts
const waiting = (q: Pick<Decisions, "open">, now: string) => …
```

### `MessageContext` <Badge type="info" text="interface" />

```ts
interface MessageContext {
  /** When the messages about decisions were sent (ISO dates). */
  sent: readonly string[];
  now: string;
  /** The owner's time zone (an IANA name). Default UTC. */
  tz?: string;
}
```

### `nextMessage` <Badge type="info" text="function" />

May a message leave now, and when may the next one? A message is due when something waits and there is something
to say: an item opened since the last message, a reminder due, or no message yet since the quiet hours ended (the
day's digest). It leaves when the gap has passed, outside the quiet hours, under the day's count; over the budget, it
waits for the next free time (`at`). With `perDay` 0, nothing ever leaves (the apps only).

```ts
function nextMessage(settings: NotifySettings, q: Pick<Decisions, "open">, ctx: MessageContext): { now: boolean; at?: string; used: number; due: boolean }
```

### `notifyState` <Badge type="info" text="function" />

The queue's `notify`: the budget as a page shows it ("Next message at 08:00"), never computed by the page.

```ts
function notifyState(settings: NotifySettings, q: Pick<Decisions, "open">, ctx: MessageContext): Notify
```

### `Digest` <Badge type="info" text="interface" />

What one message holds: counts, the spaces' titles, the chart's words of the oldest item. Never a run's title, an
 agent's words, a comment or an item a run wrote.

```ts
interface Digest {
  total: number;
  /** Per space, most first; `space` absent for the machine scope. */
  spaces: { space?: string; title?: string; count: number }[];
  /** The items named again: how long they have waited, what they ask, their space's title. */
  reminders: { id: string; days: number; ask: DecisionAsk; space?: string; title?: string }[];
  /** The chart's words of the oldest item. */
  oldest?: { title: { en: string; fr?: string }; space?: string };
}
```

### `digestOf` <Badge type="info" text="function" />

The digest of the queue now (`spaces`: the spaces' titles by id, RFC 0020), and the queue with the reminders counted.

```ts
function digestOf(q: Decisions, now: string, spaces: Readonly<Record<string, string>> = {}): { digest: Digest; queue: Decisions }
```

### `digestText` <Badge type="info" text="function" />

The words of a message, in English or French, addressing nobody: "3 decisions are waiting: 2 for Acme, 1 for Studio."

```ts
function digestText(d: Digest, lang: "en" | "fr" = "en"): string
```
