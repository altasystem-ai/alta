---
title: Ship flows and triggers
type: guide
description: "Put a flow in your chart's folder, list it, and add it with a part: the install adds and approves it, and the flow reacts to the events your chart says."
---

# Ship flows and triggers

A **flow** is work that goes through steps done by agents, scripts and people. When a flow goes with your chart (it uses your agents, it reacts to your events), ship it in the chart: the owner installs one thing, and agrees once.

## 1. Put the flow in the chart's folder

```text [studio/]
chart.json
agents/…
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

The folder's name is the flow's id. In `flow.json`, `chart` is your chart's id (or absent), and the agent steps name agents of your chart.

## 2. List it and add it with a part

```json [chart.json]
"flows": ["flows/review-draft"],
"parts": [
  { "id": "editor", "do": "agent.create", "args": { "agent": "editor" }, "undo": "archive", "proof": [{ "type": "agent", "id": "editor" }] },
  { "id": "review-flow", "do": "flow.add", "args": { "flow": "review-draft" }, "requires": ["editor"], "undo": "auto",
    "proof": [{ "type": "flow", "id": "review-draft" }] }
]
```

The part comes after the parts that create the agents the flow uses. At install, its card lists every file of the flow with its fingerprint and says what starts the flow. Agreeing approves those files: a flow with scripts, or one that starts by itself, then runs without a second question. If a file changes later, the proof fails and the step asks again.

## 3. React to your chart's events

The flow starts on an event your chart declares, and says another when its work is done:

```json [flows/review-draft/flow.json]
"on": [
  { "event": "chart.studio.draft.ready", "quiet": "10m", "key": "draft", "inputs": { "draft": { "from": "file" } } }
],
"steps": [
  { "id": "notes", "by": "agent", "agent": "editor", "brief": "briefs/notes.md", "reads": ["draft"], "writes": ["notes"] },
  { "id": "approve", "by": "human", "ask": "review", "after": ["notes"], "reads": ["notes"], "verdict": { "back": "notes" },
    "emits": [{ "event": "chart.studio.review.done", "data": { "drafts": 1 } }] }
]
```

Both events are in the chart's `events`. A flow that starts by itself needs the flows engine that listens to events on the owner's machine.

## 4. Check it

```sh [Terminal]
alta lint ./studio
```

`alta lint` reads the flow too (`chart.flows`): the flow is valid, each listed flow has its part, and every event of your chart the flow names is declared.

## 5. Run it

Once the chart is installed (`alta install ./studio --yes`), the flow is on the machine:

```sh [Terminal]
alta flow list                               # the flows, and what waits for a person
alta flow start review-draft draft=./post.md # a file input takes a path
alta flow status <run> --watch               # step by step, until it ends or asks a person
alta flow answer <run> approve yes           # or: no "<what to change>"
```

The **Flows** page of Alta OS shows the same runs. A complete port, from agents chained by a script to a flow with scripts, loops and people, is in [Port a flow built with Claude agents](/charts/guides/flow-from-claude-agents).

## 6. Let the owner keep some items, and offer a standing yes

A step that proposes several things (ideas, titles, drafts) lists them in `items.json` in the folder it writes; the next human step asks `pick`, and the owner keeps some of them:

```json [flows/weekly-posts/flow.json]
{ "id": "choose", "by": "human", "ask": "pick", "items": "ideas", "pick": { "min": 1, "max": 5 },
  "after": ["ideas"], "writes": ["kept"] },
{ "id": "review-drafts", "by": "human", "ask": "review", "agreeable": true,
  "after": ["drafts"], "reads": ["posts"], "verdict": { "back": "drafts" } }
```

`items.json` holds 1 to 50 items, `{ "id", "title", "file"? }`; the pick writes `picked.json` (the items kept, the ids left, the comment) for the steps after it. The owner's queue shows only how many items wait, never the items.

`agreeable: true` on a review lets the owner answer it yes from then on, within limits they set (a count per day, week or month, and an end date within 90 days). A chart never gives that yes: it only allows the owner to offer it. `alta lint` refuses `agreeable` on a step that is not a review, and on a review followed, before the next person, by a step that spends on a paid service (`flow.agreeable`). A new version of the flow ends every such yes. The complete example is `examples/flow/weekly-posts`; the format is [alta.decisions/0.1](/reference/advanced/specs/alta-decisions-0.1).

## 7. Let an agent drive a phone

An agent step can drive one phone paired to the machine's runtime, through the engine's guards only. The step names
the phone, the apps it may act in, how many acts it gets, and the texts the owner agreed; its `tools` name
`phone.see` and `phone.act`, which the agent's chart allows (both are kept for Alta's own charts for now):

```json [flows/post-video/flow.json]
{ "id": "approve", "by": "human", "ask": "review", "after": ["caption"], "reads": ["caption"],
  "verdict": { "back": "caption" } },
{ "id": "post", "by": "agent", "agent": "social", "brief": "briefs/post.md", "after": ["approve"],
  "reads": ["caption"], "tools": ["phone.see", "phone.act"], "timeout": "20m",
  "phone": { "node": { "from": "phone" }, "apps": ["com.example.video"], "acts": 40, "covers": "caption" } }
```

The step `caption` writes `covers.json` in its folder, `{ "texts": ["Morning light over the bay"] }`, and the owner's
review comes after it: the agent may type only those texts, exactly as written, never into a password or code field.
While the step runs, the engine lends the phone to the agent; when it ends, the engine takes it back. Every act needs a
fresh look (`phone.see`), counts against `acts`, and goes in the run's journal. From the phone's home screen the agent
may only open one of the step's apps; a screen outside them stops the step, and the run says why. `alta lint` checks
the field (`flow.phone`); the format is [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1) §4.1.

<NextSteps :items="[
  { title: 'Say what happens with events', text: 'Declare events, say them from code, a flow or a terminal, and pace the starts.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'alta.flow/0.1', text: 'The format of a flow: steps, verdicts, triggers.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
