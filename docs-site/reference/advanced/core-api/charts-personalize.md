---
title: "core/charts/personalize.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/personalize.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/personalize.ts"><code>core/charts/personalize.ts</code></a> · <code>npm run docs:gen</code></p>

The personalisation of a chart (`personalize`, docs/standards/alta-chart-0.1.md §9a, RFC 0056). An install asks what must be fixed before anything runs (needs, values). What the owner wants from the chart is settled after it, in a conversation: an agent asks, writes a draft, and Alta checks it before it keeps it (`alta-output save`) in one file, the chart's preferences, which the chart's automations read each time they run. Pure: the rules, where the file is, and the words given to the agent.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `Personalize` <Badge type="info" text="interface" />

```ts
interface Personalize {
  /** A text file of the chart: what it does by default, what the agent should learn, what it may offer to try. */
  about: string;
  /** The agent of the chart that holds the conversation. Absent: the machine's main agent. */
  agent?: string;
}
```

### `PERSONALIZE_KEYS` <Badge type="info" text="const" />

```ts
const PERSONALIZE_KEYS = ["$comment", "about", "agent"] as const
```

### `MAX_ABOUT` <Badge type="info" text="const" />

The most characters of the `about` file.

```ts
const MAX_ABOUT = 4000
```

### `MAX_PREFERENCES` <Badge type="info" text="const" />

The most characters of a chart's preferences.

```ts
const MAX_PREFERENCES = 8000
```

### `personalizeOf` <Badge type="info" text="function" />

The declaration of a chart, or null when it has none that can be used.

```ts
function personalizeOf(c: { personalize?: unknown } | null | undefined): Personalize | null
```

### `personalizeProblems` <Badge type="info" text="function" />

What is wrong with `personalize` (rule `chart.personalize`); an unknown key and the file's path are the chart's own checks.

```ts
function personalizeProblems(c: { kind?: unknown; personalize?: unknown; agents?: unknown; space?: unknown },
  files?: Record<string, { text?: string }>, o: { project?: boolean } = {}): { field: string; msg: string }[]
```

### `preferencesPath` <Badge type="info" text="const" />

Where the preferences of an instance are, from the owner's home folder. `space`: absent for the machine and the space `default`.

```ts
const preferencesPath = (chart: string, space?: string): string => …
```

### `firstLines` <Badge type="info" text="function" />

The sentences put before the message of an automation: how to make its edition of the chart's `output` (§9b, which gives
the owner's words too), else, for a chart that is personalised, to read its preferences. "" for any other.

```ts
function firstLines(c: { id?: unknown; personalize?: unknown }, au: { edition?: unknown }, path: string, space?: string): string
```

### `openingContext` <Badge type="info" text="function" />

The purpose given to the agent, and what is kept now.

```ts
function openingContext(a: { chart: string; space?: string; title: string; about: string; language?: string; preferences?: string }): string
```

### `personalizeLines` <Badge type="info" text="const" />

What the consent of an install says of it.

```ts
const personalizeLines = (c: { personalize?: unknown }): { en: string[]; fr: string[] } => …
```
