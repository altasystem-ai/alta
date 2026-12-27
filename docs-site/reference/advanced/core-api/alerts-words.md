---
title: "core/alerts/words.ts"
type: "reference"
outline: [2,3]
---

# `core/alerts/words.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/alerts/words.ts"><code>core/alerts/words.ts</code></a> · <code>npm run docs:gen</code></p>

The words around the alert modes (docs/standards/alta-alerts-0.1.md §5, §6): the question a model answers about a message (`judgeText`, `verdictOf`), the alert of a message that left without a sound (`alertText`) and the brief of what waited (`briefText`). In English and French, addressing nobody. Pure: no disk, no clock, no network.

**Standards that cite this file**: [alta.alerts/0.1: when a message alerts the owner](/reference/advanced/specs/alta-alerts-0.1)

## Exports

### `Said` <Badge type="info" text="interface" />

What the question and the lines of a brief need of a message.

```ts
interface Said { source: Source; name?: string; text: string; at: string;
  /** It alerts because no model could judge it. */ unjudged?: boolean;
  /** Who was asked before the alert, in order. */ tried?: Tried[] }
```

### `Tried` <Badge type="info" text="interface" />

One who was asked: an agent with what it says it did, or why the owner must act; a person with what became of it.

```ts
interface Tried { by: string; did?: string; answer?: Answer }
```

### `Answer` <Badge type="info" text="type" />

What became of a message meant for a person: they take it, they cannot, no answer in time, not passed on as it may be private, or it could not be sent.

```ts
type Answer = "taken" | "refused" | "silent" | "private" | "unsent";
```

### `ANSWERS` <Badge type="info" text="const" />

```ts
const ANSWERS: Record<Answer, Record<Lang, string>>
```

### `MAX_JUDGED` <Badge type="info" text="const" />

```ts
const MAX_JUDGED = 4000
```

### `MAX_TITLE` <Badge type="info" text="const" />

```ts
const MAX_TITLE = 160
```

### `MAX_LINES` <Badge type="info" text="const" />

```ts
const MAX_LINES = 20
```

### `whoSaid` <Badge type="info" text="const" />

Who speaks: the name, else the words of the source.

```ts
const whoSaid = (m: Pick<Said, "source" | "name">, lang: Lang): string => …
```

### `titleOf` <Badge type="info" text="function" />

The first line of a text that says something, without the marks of its layout.

```ts
function titleOf(text: string, max = MAX_TITLE): string
```

### `judgeText` <Badge type="info" text="function" />

The question asked about one message: the owner's words, then the message between two marks (`mark`: random, so that a
message cannot close its own), as text by someone else.

```ts
function judgeText(words: string, m: Said, nextBrief: string | undefined, mark: string): string
```

### `PROBE` <Badge type="info" text="const" />

The question that tells whether a model judges at all: it has one answer, yes.

```ts
const PROBE = "Is seven an odd number? Answer with one word: yes or no."
```

### `verdictOf` <Badge type="info" text="function" />

The answer read strictly: one word, else nothing.

```ts
function verdictOf(reply: unknown): "yes" | "no" | undefined
```

### `handleText` <Badge type="info" text="function" />

What the agent asked before the alert gets: the message between two marks (`mark`, as `judgeText`), as text by someone
else, what it may do with it, and the two answers it can give.

```ts
function handleText(words: string, m: Said, minutes: number, mark: string): string
```

### `handledOf` <Badge type="info" text="function" />

The last line of the agent's answer: handled or not, and its sentence. Anything else is not handled.

```ts
function handledOf(reply: unknown): { handled: boolean; did?: string }
```

### `shareText` <Badge type="info" text="function" />

The question asked before a message goes to someone else: the owner's words on what may, then all that would leave, as `judgeText`.

```ts
function shareText(share: string, leaving: string, mark: string): string
```

### `passedOn` <Badge type="info" text="const" />

What a person gets of a message: its words and what the agents said, never who else was asked.

```ts
const passedOn = (m: Said, lang: Lang): string => …
```

### `askText` <Badge type="info" text="function" />

The message a person gets (`leaving`: `passedOn`), its two answers with what the message says once one is given, and what it says too late.

```ts
function askText(leaving: string, minutes: number, lang: Lang): { text: string; answers: { id: "taken" | "refused"; label: string; after: string }[]; late: string }
```

### `alertText` <Badge type="info" text="const" />

The alert of a message already in its channel: who, its words, and that it could not be judged.

```ts
const alertText = (m: Said, lang: Lang): string => …
```

### `briefText` <Badge type="info" text="function" />

What waited, one line per message, the oldest first; the count of those left out.

```ts
function briefText(items: readonly Said[], lang: Lang, tz?: string): string
```
