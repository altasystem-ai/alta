---
title: "core/charts/owner-channel.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/owner-channel.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/owner-channel.ts"><code>core/charts/owner-channel.ts</code></a> · <code>npm run docs:gen</code></p>

Who may write to the owner (RFC 0022 §5, `chart.owner-channel`): the lead of a space speaks for it; a member asks the owner through a flow's human step, so its question goes through the queue of decisions and its budget of messages. In a chart of space scope that gives its agents roles (`space.roles`, RFC 0020 §4), an agent that does not hold `lead` and may write on a channel itself (the runtime's `channel.send`, an agent's `channel`, a channel in `permissions.channels`) bypasses that budget: a warning, never an error. A chart that gives no role is installed as before (its channel binds to the owner's), and is not warned. Pure.

**Standards that cite this file**: [alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages](/reference/advanced/specs/alta-decisions-0.1)

## Exports

### `chartScope` <Badge type="info" text="function" />

The scope a chart is installed in (RFC 0020 §3): `space.scope`, else `space` for an agent or team chart.

```ts
function chartScope(c: { kind?: unknown; space?: unknown }): "space" | "machine"
```

### `rolesOf` <Badge type="info" text="function" />

The roles a chart gives its agents (`space.roles`, RFC 0020 §4), or null when it gives none.

```ts
function rolesOf(c: { space?: unknown }): Record<string, unknown> | null
```

### `leadOf` <Badge type="info" text="function" />

The agent that holds the role `lead` in the chart's `space.roles`, if any.

```ts
function leadOf(c: { space?: unknown }): string | undefined
```

### `ownerChannelWarnings` <Badge type="info" text="function" />

The warnings of a space chart whose members may write to the owner directly: `<field>: <message> (chart.owner-channel)`.

```ts
function ownerChannelWarnings(c: unknown): { rule: "chart.owner-channel"; field: string; msg: string; level: "warning" }[]
```
