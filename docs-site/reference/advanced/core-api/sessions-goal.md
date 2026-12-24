---
title: "core/sessions/goal.ts"
type: "reference"
outline: [2,3]
---

# `core/sessions/goal.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/sessions/goal.ts"><code>core/sessions/goal.ts</code></a> · <code>npm run docs:gen</code></p>

A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and has the result saved by a command of the engine, which checks it: what an agent says it did is no proof. Two things use it: the personalisation of an installed chart (its result is the chart's preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The server opens it (`begin`, server/sessions/store.mjs) with the context written here. Pure: the words only.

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
  result: {
    /** The command that says what may be settled, where the draft is written and how. */
    show: string;
    /** The command that checks the draft and keeps it, or says what is wrong. It prints SAVED when it is kept. */
    save: string;
    /** What follows once it is saved. */
    then: string;
    /** What is kept now, in words. */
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

### `goalReminder` <Badge type="info" text="const" />

The reminder given with each later text of the owner in such a conversation: what is kept is read on the disk, not remembered.

```ts
const goalReminder = (g: { show: string; save: string; now: string }): string => …
```
