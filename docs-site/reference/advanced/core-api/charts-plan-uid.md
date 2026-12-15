---
title: "core/charts/plan-uid.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/plan-uid.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/plan-uid.ts"><code>core/charts/plan-uid.ts</code></a> · <code>npm run docs:gen</code></p>

The uid of an instance's generated plan sections (alta-onboarding-0.3, "A chart's install"; RFC 0020 §3): the name a client asks for and renders an installed chart's install, remove or rollback under. Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `planUid` <Badge type="info" text="function" />

The uid of a chart's generated section (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
`<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
number of segments tells the two apart.

```ts
function planUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core", project?: string): string
```

### `planUidOf` <Badge type="info" text="function" />

The instance a generated uid names, with its branch and what it does: `{ branch, chart, space?, project?, what }`,
or undefined. `space` is absent for the machine scope and `default` (planUid), except for a project instance.

```ts
function planUidOf(uid: unknown): { branch: string; chart: string; space?: string; project?: string; what: "install" | "remove" | "rollback" } | undefined
```

### `installUidChart` <Badge type="info" text="function" />

The instance whose generated install a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A client may ask for it for
any chart of the server's catalog, installed or not (`install=<chart>` or `<space>/<chart>`), and the server renders
it, its consent first (alta-onboarding-0.3, "A chart's install").

```ts
function installUidChart(uid: unknown): string | undefined
```
