---
title: "core/alerts/modes.ts"
type: "reference"
outline: [2,3]
---

# `core/alerts/modes.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/alerts/modes.ts"><code>core/alerts/modes.ts</code></a> · <code>npm run docs:gen</code></p>

The owner's alert modes (docs/standards/alta-alerts-0.1.md): agents always write in their channels; a mode says only whether a message alerts now, waits for the next brief, or is there to be read. This module checks the file (`alertsProblems`), says which mode applies at a time (`modeAt`), when the next brief is (`nextBrief`), what happens to a message (`decide`, then `settle` once the owner's words were judged), and the days ahead as segments a runtime can hold without the engine (`planAhead`). Pure: the file, the message, the time and the owner's time zone are parameters. No disk, no clock, no network.

**Standards that cite this file**: [alta.alerts/0.1: when a message alerts the owner](/reference/advanced/specs/alta-alerts-0.1)

## Exports

### `ALERTS_SCHEMA` <Badge type="info" text="const" />

```ts
const ALERTS_SCHEMA = "alta.alerts/0.1"
```

### `SOURCES` <Badge type="info" text="const" />

What a message comes from. A closed list.

```ts
const SOURCES = ["agent", "automation", "guard", "decisions", "gateway"] as const
```

### `Source` <Badge type="info" text="type" />

```ts
type Source = (typeof SOURCES)[number];
```

### `Rule` <Badge type="info" text="interface" />

An exact rule: every key given must match. `from` is the sender's id or name, `contains` a part of the text.

```ts
interface Rule { source?: Source; from?: string; contains?: string }
```

### `Criterion` <Badge type="info" text="interface" />

What may interrupt: the owner's words (judged), and the exact rules, read first.

```ts
interface Criterion { words?: string; always?: Rule[]; never?: Rule[] }
```

### `Mode` <Badge type="info" text="interface" />

```ts
interface Mode {
  id: string;
  title: string;
  /** The hours of the briefs, HH:MM, the owner's time. */
  briefs: string[];
  /** Everything alerts, nothing does, or what the criterion says. */
  interrupt: "all" | "none" | Criterion;
  /** Who tries to settle what the words let through, one after the other, before it alerts. */
  before?: Before[];
}
```

### `Before` <Badge type="info" text="type" />

An agent, by its runtime name, or a person of the file, by its id, and the minutes they have.

```ts
type Before = { agent: string; minutes: number } | { person: string; minutes: number };
```

### `Person` <Badge type="info" text="interface" />

Someone who can take care of a message: a group of a channel where they answer, and the owner's words on what may be passed on to them.

```ts
interface Person { id: string; name: string; channel: "telegram"; to: string; share: string }
```

### `WeekSlot` <Badge type="info" text="interface" />

A part of the week in a mode. `days`: 1 (Monday) to 7; `to` before `from` ends the next day; `to` may be 24:00.

```ts
interface WeekSlot { days: number[]; from: string; to: string; mode: string }
```

### `DateSlot` <Badge type="info" text="interface" />

Whole days in a mode, both included, YYYY-MM-DD.

```ts
interface DateSlot { from: string; to: string; mode: string }
```

### `Alerts` <Badge type="info" text="interface" />

```ts
interface Alerts {
  schema: typeof ALERTS_SCHEMA;
  /** The mode when nothing else says one. */
  mode: string;
  /** The mode chosen by hand; it ends at `until`, or when another one is chosen. */
  now?: { mode: string; until?: string };
  week?: WeekSlot[];
  dates?: DateSlot[];
  /** Who a mode can name in `before`, beside the agents. */
  people?: Person[];
  modes: Mode[];
}
```

### `alertsDefault` <Badge type="info" text="function" />

What applies while the owner has set nothing: everything alerts, as without modes, and three modes ready to be chosen or
changed. The gateway that stops always alerts: without it, no agent can say anything else.

```ts
function alertsDefault(lang: "en" | "fr" = "en"): Alerts
```

### `ALERTS_DEFAULT` <Badge type="info" text="const" />

```ts
const ALERTS_DEFAULT: Alerts
```

### `MAX_MODES` <Badge type="info" text="const" />

```ts
const MAX_MODES = 20
```

### `MAX_BRIEFS` <Badge type="info" text="const" />

```ts
const MAX_BRIEFS = 12
```

### `MAX_RULES` <Badge type="info" text="const" />

```ts
const MAX_RULES = 50
```

### `MAX_SLOTS` <Badge type="info" text="const" />

```ts
const MAX_SLOTS = 50
```

### `MAX_WORDS` <Badge type="info" text="const" />

```ts
const MAX_WORDS = 1000
```

### `MAX_BEFORE_MIN` <Badge type="info" text="const" />

```ts
const MAX_BEFORE_MIN = 240
```

### `MAX_BEFORE` <Badge type="info" text="const" />

```ts
const MAX_BEFORE = 3
```

### `MAX_PEOPLE` <Badge type="info" text="const" />

```ts
const MAX_PEOPLE = 20
```

### `alertsProblems` <Badge type="info" text="function" />

Why this is not a file of modes (empty: it is one). An unknown key is a problem: a rule misspelt must not be lost.

```ts
function alertsProblems(file: unknown): string[]
```

### `localAt` <Badge type="info" text="function" />

The owner's day (YYYY-MM-DD) and minute of the day at a time; UTC when the zone is not one.

```ts
function localAt(ms: number, tz = "UTC"): { day: string; minute: number }
```

### `instantOf` <Badge type="info" text="function" />

The time at which the owner's clocks show this minute of this day (an hour the clocks skip: just after the change).

```ts
function instantOf(day: string, minute: number, tz = "UTC"): number
```

### `modeAt` <Badge type="info" text="function" />

The mode at a time: the one chosen by hand, else the dates', else the week's, else the usual one.

```ts
function modeAt(a: Alerts, ms: number, tz?: string): Mode
```

### `briefsBetween` <Badge type="info" text="function" />

The times of the briefs after `from`, up to `to`: an hour counts for the mode it falls in, and for the one that ends at it.

```ts
function briefsBetween(a: Alerts, from: number, to: number, tz?: string): number[]
```

### `nextBrief` <Badge type="info" text="function" />

The next brief after a time (ISO), or undefined when none comes within eight days.

```ts
function nextBrief(a: Alerts, ms: number, tz?: string): string | undefined
```

### `briefDue` <Badge type="info" text="const" />

Does what has waited since `oldest` go to the owner now: an hour of brief has passed, or the mode of now lets everything
alert (the owner is there again: nothing waits any longer).

```ts
const briefDue = (a: Alerts, oldest: number, now: number, tz?: string): boolean => …
```

### `AlertMessage` <Badge type="info" text="interface" />

```ts
interface AlertMessage { source: Source; /** The sender's id and name. */ from?: string[]; text?: string }
```

### `Why` <Badge type="info" text="type" />

Why a message alerted or not. A closed list: the words are the page's.

```ts
type Why = "mode-all" | "mode-none" | "always" | "never" | "judged-yes" | "judged-no" | "handled" | "taken" | "unsure" | "no-rule";
```

### `Decision` <Badge type="info" text="interface" />

```ts
interface Decision {
  /** Alert now, at the next brief, never (it is there to be read), or ask for a judgment of the owner's words. */
  alert: "now" | "brief" | "read" | "judge";
  /** Absent while a judgment is asked. */
  why?: Why;
  mode: string;
  /** The rule that decided. */
  rule?: Rule;
  /** At the head of the brief: nobody could tell whether it was urgent. */
  first?: true;
}
```

### `matches` <Badge type="info" text="function" />

Does a rule match: each key it gives.

```ts
function matches(r: Rule, m: AlertMessage): boolean
```

### `decide` <Badge type="info" text="function" />

What happens to a message at a time. The exact rules first, `always` before `never`: a doubt never hides what must alert.

```ts
function decide(a: Alerts, m: AlertMessage, ms: number, tz?: string): Decision
```

### `settle` <Badge type="info" text="function" />

A decision once the words were judged: yes alerts, no waits, anything else (no answer, an odd one) is first in the brief.

```ts
function settle(d: Decision, verdict: unknown): Decision
```

### `Segment` <Badge type="info" text="interface" />

```ts
interface Segment { from: string; to: string; mode: string; interrupt: Mode["interrupt"] }
```

### `planAhead` <Badge type="info" text="function" />

The modes from a time, for `days` days, as segments that touch: what a runtime holds while the engine is stopped.

```ts
function planAhead(a: Alerts, ms: number, days: number, tz?: string): Segment[]
```
