---
title: "core/agents/conversation.ts"
type: "reference"
outline: [2,3]
---

# `core/agents/conversation.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/agents/conversation.ts"><code>core/agents/conversation.ts</code></a> · <code>npm run docs:gen</code></p>

The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): what the agent that holds it is told, and what `alta-agent` prints to it. Pure.

**Standards that cite this file**: [alta.agent-draft/0.1: an agent made by talking](/reference/advanced/specs/alta-agent-draft-0.1)

## Exports

### `agentCommand` <Badge type="info" text="const" />

```ts
const agentCommand = (verb: "show" | "save" | "agents" | "skills" | "look", id: string): string => …
```

### `ABOUT` <Badge type="info" text="const" />

```ts
const ABOUT = (id: string): string => …
```

### `openingContext` <Badge type="info" text="const" />

What opens the conversation: the purpose, what to learn, the draft's commands.

```ts
const openingContext = (a: { id: string; language?: string }): string => …
```

### `showText` <Badge type="info" text="const" />

What `alta-agent show` prints.

```ts
const showText = (a: { file: string; draft: AgentDraft | null; id: string }): string => …
```
