---
title: "core/charts/quest-uid.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/quest-uid.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/quest-uid.ts"><code>core/charts/quest-uid.ts</code></a> · <code>npm run docs:gen</code></p>

The uid of an instance's generated quest (alta-onboarding-0.3, "A chart's install"; RFC 0020 §3): what the server renders an installed chart's plan as, and what a client asks for. Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `chartQuestUid` <Badge type="info" text="function" />

The uid of a chart's generated quest (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
`<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
number of segments tells the two apart.

```ts
function chartQuestUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core"): string
```

### `chartQuestOf` <Badge type="info" text="function" />

The instance a generated quest's uid names, with its branch and what it does: `{ branch, chart, space?, what }`, or
undefined. `space` is absent for the machine scope and `default` (chartQuestUid).

```ts
function chartQuestOf(uid: unknown): { branch: string; chart: string; space?: string; what: "install" | "remove" | "rollback" } | undefined
```

### `installQuestChart` <Badge type="info" text="function" />

The instance whose generated install quest a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A guide may play it for any
chart of the server's catalog, installed or not: the client asks for it (GET /api/game?install=&lt;chart&gt; or
&lt;space&gt;/&lt;chart&gt;) and the server renders it, its consent first (alta-onboarding-0.3, "A chart's install").

```ts
function installQuestChart(uid: unknown): string | undefined
```
