---
title: "core/flows/said.ts"
type: "reference"
outline: [2,3]
---

# `core/flows/said.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/said.ts"><code>core/flows/said.ts</code></a> · <code>npm run docs:gen</code></p>

What a step says to people (alta-flow-0.1 §5.3): its note, and why it failed or refused. In English and in French ({ en, fr }), or one string for words that are the same in both: a name, a path, what a program or a service answered. Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.flow/0.1: a flow of work](/reference/advanced/specs/alta-flow-0.1)

## Exports

### `Said` <Badge type="info" text="type" />

```ts
type Said = string | { en: string; fr: string };
```

### `readSaid` <Badge type="info" text="function" />

What was said, read from an answer: one string, or both languages; undefined for anything else.

```ts
function readSaid(v: unknown): Said | undefined
```

### `saidIn` <Badge type="info" text="const" />

Said in a language: French when it is asked for, English for every other.

```ts
const saidIn = (said: Said, lang: string): string => …
```

### `saidEn` <Badge type="info" text="const" />

Said in English: what an agent, an event and a log read.

```ts
const saidEn = (said: Said): string => …
```

### `mapSaid` <Badge type="info" text="function" />

The same change made to each language ("&lt;step&gt;: &lt;why&gt;"). One string stays one, when the change is the same in both.

```ts
function mapSaid(said: Said, change: (words: string, lang: "en" | "fr") => string): Said
```

### `cutSaid` <Badge type="info" text="const" />

Said in `max` characters at most, in each language.

```ts
const cutSaid = (said: Said, max: number): Said => …
```
