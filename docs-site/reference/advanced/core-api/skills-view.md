---
title: "core/skills/view.ts"
type: "reference"
outline: [2,3]
---

# `core/skills/view.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/skills/view.ts"><code>core/skills/view.ts</code></a> · <code>npm run docs:gen</code></p>

The skills made on this machine as one space sees them (docs/standards/alta-skill-0.1.md §5): who learned each revision, who has it, and the agents of the space it can be given to. Pure.

**Standards that cite this file**: [alta.skill/0.1: the skills made on a machine](/reference/advanced/specs/alta-skill-0.1)

## Exports

### `SkillAgent` <Badge type="info" text="interface" />

An agent of the space: `name`, the runtime's name for it, which `skill.give` takes.

```ts
interface SkillAgent { name: string; chart: string; agent: string; title: string | { en: string; fr: string } }
```

### `SkillRevisionRow` <Badge type="info" text="interface" />

```ts
interface SkillRevisionRow { n: number; at: string; flow?: string; agent?: SkillAgent }
```

### `SkillRow` <Badge type="info" text="interface" />

```ts
interface SkillRow {
  slug: string;
  description: string;
  /** The revision an agent of this space gets when none is named. */
  current: number;
  /** Newest first. */
  revisions: SkillRevisionRow[];
  /** Newest first; `newer`: a later revision than the one the agent has is `current`. */
  given: { agent: SkillAgent; revision: number; at: string; newer?: true }[];
}
```

### `skillsIn` <Badge type="info" text="function" />

The store's skills a space sees, the last changed first. A revision an agent of another space learned is left out,
with the skill when nothing else is left; a revision no agent learned (a flow's) belongs to every space.

```ts
function skillsIn(docs: readonly SkillDoc[], space: string, agents: readonly SkillAgent[]): SkillRow[]
```

### `agentLabel` <Badge type="info" text="function" />

The name a page shows for an agent in a list: its title, then, when another agent of the list has the same title, its
chart, or the runtime's own name when the chart is the same too.

```ts
function agentLabel(a: SkillAgent, all: readonly SkillAgent[], lang: "en" | "fr"): string
```
