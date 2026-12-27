---
title: "core/charts/personalize.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/personalize.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/personalize.ts"><code>core/charts/personalize.ts</code></a> · <code>npm run docs:gen</code></p>

The personalisation of a chart (`personalize`, docs/standards/alta-chart-extensions-0.2.md §9a, RFC 0056). An install asks what must be fixed before anything runs (needs, values). What the owner wants from the chart is settled after it, in a conversation: an agent asks and writes a draft, which Alta checks (`alta-output save`) before it keeps it in one file, the chart's preferences, which the chart's automations read each time they run. Pure: the rules, where the file is, and the words given to the agent.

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
const MAX_PREFERENCES = 12_000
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

### `draftPath` <Badge type="info" text="const" />

Where the agent writes the draft of it, with the programs of its sections beside it in `<chart>.blocks/`.

```ts
const draftPath = (chart: string, space?: string): string => …
```

### `beforePath` <Badge type="info" text="const" />

Where what was kept before the last change is, from the path of the preferences; its programs beside it.

```ts
const beforePath = (path: string): string => …
```

### `firstLines` <Badge type="info" text="function" />

The sentences put before the message of an automation: how to make its edition of the chart's `output` (§9b, which gives
the owner's words too), else, for a chart that is personalised, to read its preferences. "" for any other.

```ts
function firstLines(c: { id?: unknown; personalize?: unknown }, au: { edition?: unknown }, path: string, space?: string): string
```

### `Hour` <Badge type="info" text="interface" />

An hour the conversation may change: the answer to a question of kind `time` that sets when automations of the chart run.

```ts
interface Hour { id: string; label: string; now: string }
```

### `hourIds` <Badge type="info" text="function" />

The questions of kind `time` an automation's schedule reads (`daily: "$<id>"`), and that no part's arguments read: a
new hour then changes when these automations run, and nothing else on the machine.

```ts
function hourIds(c: { values?: unknown; automations?: unknown; parts?: unknown }): string[]
```

### `hoursForm` <Badge type="info" text="function" />

What the agent is told of the hours, after the draft's form; "" for a chart that has none to change.

```ts
function hoursForm(hours: readonly Hour[]): string
```

### `hoursNow` <Badge type="info" text="const" />

The hours now, in one sentence, for each later text of the owner.

```ts
const hoursNow = (hours: readonly Hour[]): string => …
```

### `takeHours` <Badge type="info" text="function" />

Takes the hours out of a draft: `{ answers, rest, problems }`. `rest` is the draft without them, "" when it held
nothing else. A head that cannot be read is left as it is: the check of the draft says what is wrong with it.

```ts
function takeHours(raw: string, hours: readonly Hour[]): { answers: Record<string, string>; rest: string; problems: string[] }
```

### `THEN` <Badge type="info" text="const" />

What follows once what the owner wants is kept.

```ts
const THEN = "Say in one sentence what changes. When you were given something to offer to try, offer it."
```

### `openingContext` <Badge type="info" text="function" />

The purpose given to the agent. `form`: what `alta-output show --draft` prints; `draft`: the file it names.

```ts
function openingContext(a: { title: string; about: string; draft: string; form: string; language?: string }): string
```

### `personalizeLines` <Badge type="info" text="const" />

What the consent of an install says of it.

```ts
const personalizeLines = (c: { personalize?: unknown }): { en: string[]; fr: string[] } => …
```
