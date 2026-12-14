---
title: Install an agent in a space
type: guide
description: "Say whether your chart is installed in each space of a machine or once per machine, give its agents a role in their space, and share a connection with the other charts of the space."
---

# Install an agent in a space

A machine holds one or more **spaces**: named partitions, each with its own chart instances, its connections and its place to talk. The owner names them; your chart never knows what a space is for. Your chart says whether it is installed once in each space or once per machine, which role its agents hold in their space, and which connections of the space it uses. The standard is [alta.spaces/0.1](/reference/advanced/specs/alta-spaces-0.1), and the field is `space` of [alta.chart/0.1](/reference/advanced/specs/alta-chart-0.1).

## 1. Choose the scope

An agent or team chart is installed in a space by default: each space gets its own instance, with its own values, its own sign-ins and its own agents. Every other kind is installed once per machine. Say it when the default does not fit:

```json [chart.json: space]
"space": { "scope": "machine" }
```

- A `system`, `runtime`, `package` or `skill` chart is always installed once per machine.
- A chart that lists `services` or `hooks`, or whose agents allow the machine's memory (`mcp.gbrain.*`), is of the machine scope by default. With `"scope": "space"`, `alta lint` refuses it: what the machine's memory holds was written by the agents of every space (`chart.space-cross`).
- A new version may not change the scope: the owner removes the chart, then installs the new one.

## 2. Give an agent a role

A role is a word your chart gives one of its agents in its space. `lead` is the only word with a meaning: the agent that speaks for the space to the owner. Any other word is yours, so that another chart can count on it.

```json [chart.json: space]
"space": { "roles": { "lead": "director" } }
```

A chart that needs another chart's role in the same space says so in `requires`. It waits, greyed in the catalog, until a chart of the space holds that role:

```json [chart.json: space]
"space": { "roles": { "marketing": "writer" }, "requires": ["lead"] }
```

A role is held by one agent of a space at most, and an agent holds one role at most. A chart gives four roles at most, and never `member`: every agent of a space that is not its lead is a member.

## 3. Share a connection with the space

An MCP server your chart declares with `"share": "space"` is registered once for the whole space, with its secrets asked once:

```json [chart.json: mcp]
"posts": {
  "title": { "en": "The posts calendar of the space", "fr": "Le calendrier des publications de l'espace" },
  "from": { "url": "https://mcp.example.com/posts" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "Key of the posts calendar", "fr": "Clé du calendrier des publications" } } },
  "tools": ["list_posts", "plan_post"],
  "share": "space"
}
```

Another chart of the space uses it with `uses`, and its agents name its tools as if it declared the server:

```json [chart.json: space]
"space": { "uses": ["mcp:posts"] }
```

With no chart of the space that declares it, the chart that uses it waits (`ConnectionMissing`). Only a chart installed in a space shares a server.

## 4. Write names the runtime can tell apart

In a space other than `default`, the runtime knows your agent as `<space>--<id>`: `atelier-nord--writer`. Your chart always writes its own ids; the machine gives the runtime its names. So an agent id, an automation key, an MCP server id, a role or a flow id never holds `--` (`chart.name-dash`), and no MCP server id starts with `alta-`, the names of the machine's own server for each instance (`chart.mcp-alta`).

An agent's files may say which space they serve, with two render marks: `{{space}}` (its id) and `{{space_title}}` (the owner's name for it).

```md [agents/director/SOUL.md]
The agent that speaks for {{space_title}} to {{owner_display}}.
```

## 5. Check the chart

```sh [Terminal]
alta lint ./social-posts
```

`alta lint` checks the field `space` (`chart.space`), what a scope forbids (`chart.space-cross`) and the names (`chart.name-dash`). A role, a requirement, a use or a shared server added in a new version is asked again when the owner upgrades. The examples `examples/chart-agent/space-lead` and `examples/chart-agent/social-posts` are two charts of one space: a lead that shares a server, and a member that needs the lead and uses the server.
