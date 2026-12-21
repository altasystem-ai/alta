---
title: Install an agent in a space
type: guide
description: "Choose whether a chart is installed in each space or once per machine, give its agents a role, and share a connection with the other charts of the space."
---

# Install an agent in a space

By the end of this page, your chart says where it is installed on a machine that has several spaces: once in each space or once per machine, with the role its agents hold and the connections of the space it uses. `alta lint` checks every field of this page, with no Alta OS on the machine.

A machine holds one or more **spaces**: named partitions, each with its own chart instances, its connections and its place to talk. The owner names them; your chart never knows what a space is for.

<Prereqs time="15 minutes">

- The `alta` command: [Install the CLI](/start/install).
- An agent chart: the one of the [Quickstart](/start/quickstart), or a new one made with the first command below.

</Prereqs>

```sh [Terminal]
alta chart new social-posts --kind agent
alta lint social-posts
```

<Steps>

<Step title="Choose the scope" id="scope">

An agent or team chart is installed in a space by default: each space gets its own instance, with its own values, its own sign-ins and its own agents. Every other kind is installed once per machine. Write the field when the default does not fit:

```json [chart.json: space]
"space": { "scope": "machine" }
```

- A `system`, `runtime`, `package` or `skill` chart is always installed once per machine, and so is a chart that lists `services` or `hooks`: with `"scope": "space"`, `alta lint` reports <ErrorRef id="chart.space" />.
- A chart whose agents allow the machine's memory (`mcp.gbrain.*`) is of the machine scope by default. With `"scope": "space"` it is refused, because what the machine's memory holds was written by the agents of every space: <ErrorRef id="chart.space-cross" />.
- A `module` or `content` chart may also say `"scope": "project"`: it is installed once per project of a space, and declares no agent. It may declare automations: each names a role of the space as its agent (`"agent": "role:lead"`, with `lead` in `requires`), and a part `automation.enable` creates it in the project. The example `examples/chart-module/project-review` is one; otherwise `alta lint` reports <ErrorRef id="chart.project-scope" />.
- A new version may not change the scope: the owner removes the chart, then installs the new one.

</Step>

<Step title="Give an agent a role" id="role">

A role is a word your chart gives one of its agents in its space. `lead` is the only word with a meaning: the agent that speaks for the space to the owner. Any other word is yours, so that another chart can count on it. The value is the id of an agent of the chart, here `director`:

```json [chart.json: space]
"space": { "roles": { "lead": "director" } }
```

A chart that needs another chart's role in the same space says so in `requires`. It waits, greyed in the catalog, until a chart of the space holds that role:

```json [chart.json: space]
"space": { "roles": { "marketing": "writer" }, "requires": ["lead"] }
```

A role is held by one agent of a space at most, and an agent holds one role at most. `alta lint` reports <ErrorRef id="chart.space" /> for more than four roles, the role `member` (every agent of a space that is not its lead is a member), a role given to an agent the chart does not have, or a role listed in `requires` that the chart itself gives.

Two things to know before choosing `lead`:

- In the space `default`, the machine's main agent can already hold `lead`. A chart that gives `lead` to an agent of its own is then refused there (`RoleTaken`), unless it adds `"main": "lead"`: in that space, its agent is the main agent.
- An agent with another role that may write to the owner (`channel.send`) gets the warning <ErrorRef id="chart.owner-channel" />. The lead speaks to the owner; a member asks through a step of a flow done by a person.

</Step>

<Step title="Share a connection with the space" id="share">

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

A server reached at an address is an online service. Declare it in `external.services` and set `"locality": "cloud"`, as [Declare online services](/charts/guides/declare-services) shows: without them, `alta lint` reports <ErrorRef id="external.undeclared" /> and <ErrorRef id="chart.locality-floor" />.

Another chart of the space uses the server with `uses`, and its agents name its tools (`mcp.posts.list_posts`) as if it declared the server:

```json [chart.json: space]
"space": { "uses": ["mcp:posts"] }
```

With no chart of the space that declares it, the chart that uses it waits (`ConnectionMissing`). Only a chart installed in a space shares a server: `share` in a chart of the machine scope is refused with <ErrorRef id="chart.space-cross" />.

</Step>

<Step title="Write names the runtime can tell apart" id="names">

In a space other than `default`, the runtime knows your agent as `<space>--<id>`: `atelier-nord--writer`. Your chart always writes its own ids; the machine gives the runtime its names. Two rules follow:

- An agent id, an automation key, an MCP server id, a role or a flow id never holds `--`: <ErrorRef id="chart.name-dash" />.
- No MCP server id starts with `alta-`, the names of the machine's own server for each instance: <ErrorRef id="chart.mcp-alta" />.

An agent's files may say which space they serve, with two render marks: `{{space}}` (its id) and `{{space_title}}` (the owner's name for it).

```md [agents/director/SOUL.md]
The agent that speaks for {{space_title}} to {{owner_display}}.
```

</Step>

<Step title="Check the chart" id="check">

```sh [Terminal]
alta lint social-posts
```

The first line reads `ok   social-posts (chart)` and the last one counts `0 errors`. A chart made with `alta chart new` keeps one warning, `chart.source-placeholder`, until its `source` is filled. On an error, the line names the field and the rule, and the [errors page](/reference/errors) gives the fix.

</Step>

</Steps>

A role, a requirement, a use or a shared server added in a new version is asked again when the owner upgrades.

The repository holds two charts of one space: [`space-lead`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/space-lead), a lead that shares a server, and [`social-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/social-posts), a member that needs the lead and uses the server.

<NextSteps :items="[
  { title: 'Share what a space knows', text: 'Blocks of knowledge the charts of a space read and write.', link: '/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Agents that talk to each other', text: 'Threads between the agents of a space, by role.', link: '/charts/guides/agent-threads', kind: 'guide' },
  { title: 'alta.spaces/0.1', text: 'The standard: spaces, instances, roles and refusals.', link: '/reference/advanced/specs/alta-spaces-0.1', kind: 'reference' },
]" />
