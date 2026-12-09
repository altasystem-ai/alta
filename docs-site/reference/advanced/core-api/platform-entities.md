---
title: "core/platform/entities.ts"
type: "reference"
outline: [2,3]
---

# `core/platform/entities.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/platform/entities.ts"><code>core/platform/entities.ts</code></a> · <code>npm run docs:gen</code></p>

What a machine has, by kind, and the roles of its agents: the words the system map (alta.map/1), a chart's agents (`role`) and the `world` check name them with. Neutral: no app's own word lives here; each app that draws the map decides how a kind looks and what it is called (core/worldmodel/ reads these as the world model's own).

**Standards that cite this file**: [The extension `alta.world` of a chart, 0.1: `extensions["alta.world"]`](/world/reference/specs/alta-world-extension-0.1)

## Exports

### `ENTITY_KINDS` <Badge type="info" text="const" />

Neutral kinds. Every look of the map must give each of them a label (a contract test checks it).

```ts
const ENTITY_KINDS = [ "core", // the main agent at the centre (memory, the one you talk to) "agent", // one of the four core agents around …
```

### `EntityKind` <Badge type="info" text="type" />

```ts
type EntityKind = (typeof ENTITY_KINDS)[number];
```

### `AGENT_ROLES` <Badge type="info" text="const" />

```ts
const AGENT_ROLES = ["daemon", "architect", "operator", "reviewer", "guardian"] as const
```

### `AgentRole` <Badge type="info" text="type" />

```ts
type AgentRole = (typeof AGENT_ROLES)[number];
```
