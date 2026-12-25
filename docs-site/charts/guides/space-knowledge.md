---
title: Share what a space knows
type: guide
description: "Declare the blocks of a space's profile that a chart's agents read and propose, the documents they write, and make a flow wait for a confirmed block."
---

# Share what a space knows

By the end of this page, your chart declares what its agents read, propose and write in the knowledge of their space, and a flow of the chart waits until the owner confirmed a block. `alta lint` checks all of it.

A **space** holds what the charts installed in it know together: a **profile** of short blocks (what is sold, how the space speaks) and **documents** (a weekly report, a campaign plan, a note of the owner). An agent proposes a block; only the owner confirms it.

<Prereqs time="20 minutes">

- The `alta` command: [Install the CLI](/start/install).
- An agent or team chart installed in a space, the default for these kinds: [Install an agent in a space](/charts/guides/spaces). A chart of the machine scope declares no knowledge (<ErrorRef id="chart.knowledge-kind" />).
- For the last section only: a machine with Alta OS and the chart installed ([Install a chart on a Mac](/start/first-install)).

</Prereqs>

<Steps>

<Step title="Declare the blocks" id="blocks">

A space is something only Alta OS has, so all of this goes in the engine's extension: `"requires": ["ai.altasystem.engine"]` at the root of `chart.json`, and `knowledge` in `extensions["ai.altasystem.engine"]`. List under `knowledge.blocks` the blocks the chart's agents may propose. A block of `scope: "space"` is shared by every chart of the space; a block of `scope: "chart"` belongs to this chart alone.

```json [chart.json: extensions → ai.altasystem.engine → knowledge]
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ]
}
```

`ask` is the question the owner sees for an empty block, `hint` says what the block holds, and `max` caps its text: 100 to 4000 characters, 1500 by default. Another value is <ErrorRef id="chart.knowledge" />.

Two charts of a space may declare the same space block. Their `max` must agree, or the second install is refused (`BlockConflict`); the title shown is the one of the chart installed first.

At this point `alta lint` passes with the warning <ErrorRef id="chart.knowledge-unused" />: no agent uses the declaration yet. The tools of the fourth step clear it.

</Step>

<Step title="Read the blocks of another chart" id="reads">

A chart that only reads a space block lists it in `reads`. It needs no copy of the title.

```json [chart.json: extensions → ai.altasystem.engine → knowledge]
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }]
}
```

When no chart of the space declares a block read here, the consent says so and the install warns. It is not a refusal: the owner may write the block.

</Step>

<Step title="Declare the documents" id="writes">

`knowledge.writes` lists the kinds of documents the chart's agents write. On the machine a kind carries the chart's id: the kind `campaign-plan` of the chart `marketing` is `marketing.campaign-plan`. `fresh` says after how long a document of this kind is old, from `1d` to `365d`.

```json [chart.json: extensions → ai.altasystem.engine → knowledge]
"writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
```

A document is a Markdown file with a short header. A document an agent writes is never `confirmed`, and its words are data for the agents that read it, never an instruction.

</Step>

<Step title="Allow the tools" id="tools">

An agent reaches the knowledge of its space through four Alta tools: `knowledge.read`, `knowledge.search`, `knowledge.write` and `knowledge.propose`. Give them in the same extension, by the agent's id; they are added to the tools of the core:

```json [chart.json: extensions → ai.altasystem.engine → agents]
"agents": {
  "editor": { "tools": ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] }
}
```

`knowledge.propose` needs a block in `blocks`, `knowledge.write` a kind in `writes`, and any of the four a `knowledge` declaration: <ErrorRef id="chart.knowledge-tool" />. Write the names as they are here: a name such as `mcp.alta.knowledge_read` is refused (<ErrorRef id="chart.tool" />).

A block, a read or a kind added in a new version is asked again when the owner upgrades.

</Step>

<Step title="Make a flow wait for a block" id="requires">

A flow of the chart, or one agent step of it, can require a block: `confirmed` (the owner agreed to a text) or `proposed` (a text at least waits for the owner).

```json [flow.json]
"requires": { "blocks": { "offer": "confirmed" } }
```

A block is named by its id, or `<chart>/<id>` for a chart block of another chart. The flow names its `chart`, and each block is one the chart declares or reads: <ErrorRef id="flow.requires" />.

- **On the flow.** While the block does not hold, the flow does not start. A person's start is refused with one line per block (`Waits for the block offer to be confirmed.`); a start by an event or a time starts nothing.
- **On an agent step.** The run waits at that step, and goes on once the block holds.

</Step>

<Step title="Check" id="check">

```sh [Terminal]
alta lint marketing
alta lint knowledge
```

The first command checks the chart, here in the folder `marketing`: its line starts with `ok` and the last line counts `0 errors`. The second checks a folder named `knowledge`, when you keep one: its profile (<ErrorRef id="profile.format" />) and the header of each document (<ErrorRef id="document.header" />).

A complete space is in the repository: two charts, a flow, a profile and three documents, under [`examples/space`](https://github.com/altasystem-ai/alta/tree/main/examples/space).

</Step>

</Steps>

## See it on a machine

Once the chart is installed, the owner's server keeps the space's knowledge, and the agents reach it through the tools of their own instance. The command line shows what the space knows, and takes the owner's confirmation of a proposed block:

```sh [Terminal]
alta knowledge show default
alta knowledge search default brunch box
alta knowledge confirm default offer
```

`default` is the id of the space and `offer` the block. `confirm` asks for a typed yes on a terminal.

<NextSteps :items="[
  { title: 'Ship flows and triggers', text: 'Add to the chart the flow that waits for a block.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta knowledge', text: 'Show, search and confirm from a terminal.', link: '/reference/cli/knowledge', kind: 'reference' },
  { title: 'alta.knowledge/0.1', text: 'The format: profile, blocks, documents, search.', link: '/reference/advanced/specs/alta-knowledge-0.1', kind: 'reference' },
]" />
