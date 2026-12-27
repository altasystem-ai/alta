---
title: "core/charts/marks.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/marks.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/marks.ts"><code>core/charts/marks.ts</code></a> · <code>npm run docs:gen</code></p>

The marks the engine fills in the texts of a chart.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `OWNER_RENDER_NAMES` <Badge type="info" text="const" />

`{{name}}` marks the engine replaces in an agent's text files when it renders the workspace (alta-chart §9, "Render
marks"): the owner marks always get a value on any machine; an engine mark only on a machine the engine set up, else
it stays as written (`chart.render-engine`, a warning in a community chart).

```ts
const OWNER_RENDER_NAMES = ["owner_slug", "owner_display", "language", "timezone", "home", "space", "space_title"] as const
```

### `ENGINE_RENDER_NAMES` <Badge type="info" text="const" />

```ts
const ENGINE_RENDER_NAMES = ["agents", "engine", "os_repo", "model_primary", "template_ref", "telegram_group", "telegram_topic"] as const
```

### `PROJECT_RENDER_NAMES` <Badge type="info" text="const" />

The marks of a project instance (RFC 0029 §3): `project`, `project_title`; `project_path` only for executors (`chart.project-mark`).

```ts
const PROJECT_RENDER_NAMES = ["project", "project_title", "project_path"] as const
```

### `RENDER_NAMES` <Badge type="info" text="const" />

```ts
const RENDER_NAMES = [...OWNER_RENDER_NAMES, ...ENGINE_RENDER_NAMES, ...PROJECT_RENDER_NAMES] as const
```
