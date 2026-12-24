---
title: "core/agents/conversation.ts"
type: "reference"
outline: [2,3]
---

# `core/agents/conversation.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/agents/conversation.ts"><code>core/agents/conversation.ts</code></a> · <code>npm run docs:gen</code></p>

The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): what the agent that holds it is told, and what it reads once Alta has checked its draft. Pure.

**Standards that cite this file**: [alta.agent-draft/0.1: an agent made by talking](/reference/advanced/specs/alta-agent-draft-0.1)

## Exports

### `Listed` <Badge type="info" text="interface" />

What exists on the machine, as the conversation is told it.

```ts
interface Listed { agents: { id: string; title: string; summary: string }[]; skills: { id: string; summary: string }[] }
```

### `ABOUT` <Badge type="info" text="const" />

```ts
const ABOUT = (l: Listed): string => …
```

### `FORM` <Badge type="info" text="const" />

What the draft holds and how it is written.

```ts
const FORM = [ "The draft is one JSON object, the whole of it each time:", JSON.stringify({ name: "<its name, as the owner would …
```

### `THEN` <Badge type="info" text="const" />

What follows a draft that is kept.

```ts
const THEN = "In one or two sentences, without repeating the draft, which the owner sees beside the conversation: when the draft …
```

### `openingContext` <Badge type="info" text="const" />

What opens the conversation: the purpose, what to learn, the draft.

```ts
const openingContext = (a: { file: string; language?: string } & Listed): string => …
```

### `keptText` <Badge type="info" text="const" />

What is kept, in words the agent compares with what the owner asked for.

```ts
const keptText = (d: AgentDraft | null): string => …
```

### `draftReminder` <Badge type="info" text="const" />

What the agent is given with each later text of the owner: what is kept, and what to do before it answers. A small model
forgets by then what opened the conversation, so what matters is said again, with the agents until the first draft.

```ts
const draftReminder = (a: { file: string; draft: AgentDraft | null; agents: Listed["agents"] }): string => …
```

### `missingDraft` <Badge type="info" text="const" />

What the agent is given when it wrote no draft and the owner is left with nothing: no draft yet, or an answer that only announces one.

```ts
const missingDraft = (a: { file: string; draft: AgentDraft | null; answer: string }): string | undefined => …
```
