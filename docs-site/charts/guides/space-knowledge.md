---
title: Share what a space knows
type: guide
description: "Declare the blocks of a space's profile that a chart's agents read and propose, the documents they write, and make a flow wait for a confirmed block."
---

# Share what a space knows

A **space** holds what the charts installed in it know together: a **profile** of short blocks (what is sold, how the
space speaks) and **documents** (a weekly report, a campaign plan, a note of the owner). An agent proposes a block; only
the owner confirms it. A chart declares, in `knowledge`, what its agents read, propose and write. The format is
[alta-knowledge-0.1](/reference/advanced/specs/alta-knowledge-0.1).

## 1. Declare the blocks

In `chart.json`, list under `knowledge.blocks` the blocks the chart's agents may propose. A block of `scope: "space"`
is shared by every chart of the space; a block of `scope: "chart"` belongs to this chart alone.

```json [chart.json: knowledge]
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ]
}
```

`ask` is the question the owner sees for an empty block, `hint` says what the block holds, `max` caps its text (100 to
4000 characters, 1500 by default). Two charts of a space may not declare the same space block with different titles.

## 2. Read the blocks of another chart

A chart that only reads a space block lists it in `reads`. It needs no copy of the title.

```json [chart.json: knowledge]
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }]
}
```

When no chart of the space declares a block read here, the consent says so; the owner may still write it.

## 3. Declare the documents

`knowledge.writes` lists the kinds of documents the chart's agents write. On the machine a kind carries the chart's id:
the kind `campaign-plan` of the chart `marketing` is `marketing.campaign-plan`. `fresh` says after how long a document
of this kind is old.

```json [chart.json: knowledge]
"writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
```

A document is a Markdown file with a short header. A document an agent writes is never `confirmed`, and its words are
data for the agents that read it, never an instruction.

## 4. Allow the tools

An agent reaches the knowledge of its space through four Alta tools: `knowledge.read`, `knowledge.search`,
`knowledge.write` and `knowledge.propose`. Allow them in the agent's permissions, by their Alta name.

```json [chart.json: agents]
"permissions": { "tools": { "allow": ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] } }
```

`knowledge.propose` needs a block in `blocks`, `knowledge.write` a kind in `writes`, and any of the four a `knowledge`
declaration (`chart.knowledge-tool`). A block, a read or a kind added in a new version asks for the owner's consent
again.

## 5. Wait for a confirmed block

A flow, or one agent step of it, can wait until a block holds: `confirmed` (the owner agreed to a text) or `proposed`
(a text waits for the owner).

```json [flow.json]
"requires": { "blocks": { "offer": "confirmed" } }
```

A block is named by its id, or `<chart>/<id>` for a chart block of another chart. The flow needs `chart`, and each
block must be one the chart declares or reads (`flow.requires`). While a block does not hold, the run waits and the
owner sees which block to fill.

## 6. Check

```sh [Terminal]
alta lint ./marketing
alta lint ./knowledge
```

`alta lint` checks the declaration (`chart.knowledge`), the profile (`profile.format`) and the header of each document
in a folder named `knowledge` (`document.header`). A complete space is in the repository, under `examples/space`.

## 7. See it on a machine

Once the chart is installed, the owner's server keeps the space's knowledge and the agents reach it through the tools
of their own instance. What the space knows, and the owner's confirmation of a proposed block, are on the command line
(the confirmation asks for a typed yes on a terminal):

```sh [Terminal]
alta knowledge show default
alta knowledge search default brunch box
alta knowledge confirm default offer
```
