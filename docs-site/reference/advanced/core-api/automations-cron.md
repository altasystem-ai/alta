---
title: "core/automations/cron.ts"
type: "reference"
outline: [2,3]
---

# `core/automations/cron.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/automations/cron.ts"><code>core/automations/cron.ts</code></a> · <code>npm run docs:gen</code></p>

The five fields of a cron expression (minute, hour, day of the month, month, day of the week) and the name of a time zone, read the same way for an automation of the runtime (automation.ts) and for a flow's `schedule` (core/flows/flow.ts). Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `Cron` <Badge type="info" text="interface" />

```ts
interface Cron { minute: Set<number>; hour: Set<number>; day: Set<number>; month: Set<number>; week: Set<number>; anyDay: boolean; anyWeek: boolean }
```

### `parseCron` <Badge type="info" text="function" />

A cron expression of five fields (numbers, `*`, lists, ranges, steps), or null. Sunday is 0 or 7.

```ts
function parseCron(expr: unknown): Cron | null
```

### `cronNumbers` <Badge type="info" text="function" />

The same expression with the names of months and days (`MON-FRI`) written as numbers; a name that is none stays.

```ts
function cronNumbers(expr: string): string
```

### `zoneOk` <Badge type="info" text="function" />

Is this the name of a time zone there is?

```ts
function zoneOk(tz: string): boolean
```
