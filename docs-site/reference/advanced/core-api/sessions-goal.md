---
title: "core/sessions/goal.ts"
type: "reference"
outline: [2,3]
---

# `core/sessions/goal.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/sessions/goal.ts"><code>core/sessions/goal.ts</code></a> · <code>npm run docs:gen</code></p>

A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and writes the result in one place. Two things use it: the personalisation of an installed chart (its result is the chart's preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The server opens it (`begin`, server/sessions/store.mjs) with the context written here. Pure: the words only.

**Standards that cite this file**: No standard page cites this file yet.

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
  /** What happens without an answer. */
  unanswered: string;
  result: {
    /** Where the result is written: a file or a folder. */
    path: string;
    /** What is written there, and how. */
    how: string;
    /** What follows once it is written. */
    then: string;
    /** What is there now, in words. */
    now: string;
  };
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

### `goalContext` <Badge type="info" text="function" />

The context the agent is given with the opening text.

```ts
function goalContext(g: Goal): string
```
