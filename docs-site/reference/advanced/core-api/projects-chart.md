---
title: "core/projects/chart.ts"
type: "reference"
outline: [2,3]
---

# `core/projects/chart.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/projects/chart.ts"><code>core/projects/chart.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart of scope `project` may say (RFC 0029 §3, §4; alta-chart-0.1 §3b, §9): the rules `chart.project-scope`, `chart.project-kit` and `chart.project-mark`. Pure; core/charts/chart.ts calls them. A project chart owns no object of the runtime: values, needs, sign-ins, `external`, parts whose executors act inside the project's folder, proofs and `requires.charts` only.

**Standards that cite this file**: [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1)

## Exports

### `PROJECT_EXECUTORS` <Badge type="info" text="const" />

The executors that act inside a project's folder: the only ones a project chart's parts may name.

```ts
const PROJECT_EXECUTORS = ["project.kit"] as const
```

### `PROJECT_RENDER_NAMES` <Badge type="info" text="const" />

The render marks of a project instance (alta-chart §9): its id, its title, its real path (given to executors only).

```ts
const PROJECT_RENDER_NAMES = ["project", "project_title", "project_path"] as const
```

### `PROJECT_FORBIDDEN` <Badge type="info" text="const" />

What a project chart never declares: it owns no object of the runtime.

```ts
const PROJECT_FORBIDDEN = ["agents", "automations", "mcp", "flows", "services", "hooks"] as const
```

### `MAX_KIT_MINDS` <Badge type="info" text="const" />

The most minds a part `project.kit` names.

```ts
const MAX_KIT_MINDS = 4
```

### `ProjectChartProblem` <Badge type="info" text="interface" />

```ts
interface ProjectChartProblem { rule: "chart.project-scope" | "chart.project-kit" | "chart.project-mark"; field: string; msg: string }
```

### `isProjectChart` <Badge type="info" text="const" />

Whether a chart says the scope `project`.

```ts
const isProjectChart = (c: { space?: unknown } | null | undefined): boolean => …
```

### `chartProjectProblems` <Badge type="info" text="function" />

The problems of a chart about projects: a project chart that declares what it may not (`chart.project-scope`), a
part that does not act in a project, a space or machine chart that names `project.kit`, and a `project.kit` part's
own arguments (`chart.project-kit`: a kit of the list, `minds` a list of `need:<id>` of kind mind).

```ts
function chartProjectProblems(c: { space?: unknown; parts?: unknown; needs?: unknown; [k: string]: unknown }): ProjectChartProblem[]
```

### `projectMarkProblems` <Badge type="info" text="function" />

The project marks of one text the chart ships (an agent's file, a README): `{{project_path}}` is never shown to the
owner nor given to an agent (`chart.project-mark`: show `{{project_title}}`); `{{project}}` and `{{project_title}}`
get a value only in a project chart.

```ts
function projectMarkProblems(file: string, text: string, projectChart: boolean): ProjectChartProblem[]
```
