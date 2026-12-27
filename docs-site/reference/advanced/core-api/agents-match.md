---
title: "core/agents/match.ts"
type: "reference"
outline: [2,3]
---

# `core/agents/match.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/agents/match.ts"><code>core/agents/match.ts</code></a> · <code>npm run docs:gen</code></p>

The agents and the skills of a machine closest to what its owner says (docs/standards/alta-agent-draft-0.1.md §3). A catalog may hold hundreds of them: an agent is told a few, never all of it. Words are compared without accents nor endings, and a word that many entries share counts for little. Pure.

**Standards that cite this file**: [alta.agent-draft/0.1: an agent made by talking](/reference/advanced/specs/alta-agent-draft-0.1)

## Exports

### `Entry` <Badge type="info" text="interface" />

```ts
interface Entry { id: string; title?: string; summary: string; /** The same in the other languages: compared, never told. */ also?: string }
```

### `closest` <Badge type="info" text="function" />

The entries that share words with `words`, the closest first; [] when none does. A name counts more than a summary.

```ts
function closest<T extends Entry>(entries: readonly T[], words: string, max: number): T[]
```
