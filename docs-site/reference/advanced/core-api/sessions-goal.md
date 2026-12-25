---
title: "core/sessions/goal.ts"
type: "reference"
outline: [2,3]
---

# `core/sessions/goal.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/sessions/goal.ts"><code>core/sessions/goal.ts</code></a> · <code>npm run docs:gen</code></p>

A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and writes a draft in the file it is given. After each of its answers the engine looks for that draft, checks it itself, keeps it or not, and gives the agent the outcome in a turn of its own: what an agent says it saved is no proof, and it needs nothing but its file tools. Two things use it: the personalisation of an installed chart (its result is the chart's preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The server opens it (`begin`, server/sessions/store.mjs) with the context written here. Pure: the words only.

**Standards that cite this file**: [alta.agent-draft/0.1: an agent made by talking](/reference/advanced/specs/alta-agent-draft-0.1)

## Exports

### `Goal` <Badge type="info" text="interface" />

```ts
interface Goal {
  /** What the conversation is for, in one or two sentences. */
  purpose: string;
  /** What the agent should learn, and what it may offer: text written for it, no fixed question. */
  about: string;
  /** What the first message says before it asks. */
  first: string;
  /** How it asks after that; absent: two or three short questions at most. */
  asks?: string;
  /** What happens without an answer. */
  unanswered: string;
  /** The file the draft is written to. */
  draft: string;
  /** What the draft may hold and how it is written, and what is kept now. */
  form: string;
  /** What follows once it is kept. */
  then: string;
  /** The language's name the owner reads. */
  language?: string;
}
```

### `OPENING_TEXT` <Badge type="info" text="const" />

The text that opens such a conversation. A runtime takes no turn without one; it is the engine's, so a page never shows
it as words of the owner. One fixed text, so that a history read back from the runtime is recognised.

```ts
const OPENING_TEXT = "[The owner has just opened this conversation. Write your first message to them now.]"
```

### `CHECKED_TEXT` <Badge type="info" text="const" />

The text that gives the agent the outcome of its draft (in the context). Never shown either.

```ts
const CHECKED_TEXT = "[Alta has checked your draft. Write to the owner now.]"
```

### `withoutEngineTexts` <Badge type="info" text="const" />

An owner's text as the runtime replays it, without the engine's own texts: "" when there was nothing else.

```ts
const withoutEngineTexts = (text: string): string => …
```

### `goalContext` <Badge type="info" text="function" />

The context the agent is given with the opening text.

```ts
function goalContext(g: Goal): string
```

### `SAME_ADDRESS` <Badge type="info" text="const" />

Said again with each turn: an agent forgets by then how it began.

```ts
const SAME_ADDRESS = "Address the owner exactly as in your first message, with the same form (in French, the same \"vous\" or \"tu\" to the end)."
```

### `goalReminder` <Badge type="info" text="const" />

What the agent is given with each later text of the owner: what is kept is read on the disk, not remembered.

```ts
const goalReminder = (g: { draft: string; now: string }): string => …
```

### `goalChecked` <Badge type="info" text="function" />

What the agent is given once its draft is checked. `answer`: what the check says; `ok`: it is kept.

```ts
function goalChecked(g: { ok: boolean; answer: string; draft: string; then: string; last?: boolean }): string
```
