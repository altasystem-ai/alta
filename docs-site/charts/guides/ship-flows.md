---
title: Ship flows and triggers
type: guide
description: "Put a flow in your chart's folder, list it, and add it with a part: the install adds and approves it, and the flow reacts to the events your chart says."
---

# Ship flows and triggers

By the end of this page, your chart ships a flow: `alta lint` checks the flow with the chart, the install adds it to the owner's machine, and the flow starts on an event your chart says.

A **flow** is work that goes through steps done by agents, scripts and people. When a flow goes with your chart (it uses your agents, it reacts to your events), ship it in the chart: the owner installs one thing, and agrees once.

<Prereqs time="20 minutes">

- The `alta` command: [Install the CLI](/start/install).
- A chart with an agent, such as the one of the [Quickstart](/start/quickstart). Here it is `studio`, and its agent is `editor`.
- To run the flow: a Mac with Alta OS and its Setup done up to **The flows engine** ([Install Alta OS](/start/alta-os)). Writing and checking it needs none.

</Prereqs>

<Steps>

<Step title="Put the flow in the chart's folder" id="folder">

```text [studio/]
chart.json
agents/…
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

The folder's name is the flow's id. In `flow.json`, `chart` is your chart's id (or absent), each agent step names an agent of your chart, and its `tools` are tools that agent may use. The brief is the instruction of the agent step, in Markdown.

<!-- example: examples/chart-team/studio/flows/review-draft/flow.json -->
```json [flows/review-draft/flow.json]
(drawn from the example)
```

</Step>

<Step title="List it and add it with a part" id="part">

```json [chart.json: extensions → ai.altasystem.engine]
"flows": ["flows/review-draft"],
"parts": [
  { "id": "review-flow", "do": "flow.add", "args": { "flow": "review-draft" }, "requires": ["agent-editor"], "last": true, "undo": "auto",
    "proof": [{ "type": "flow", "id": "review-draft" }] }
]
```

A flow is something only Alta OS runs, so both go in the engine's extension, with `"requires": ["ai.altasystem.engine"]` at the root of `chart.json`. `"last": true` puts the part after the steps the engine works out, and `agent-editor` is the one that creates the editor. At install, its plan card lists every file of the flow with its digest and says what starts the flow. Agreeing approves those files: a flow with scripts, or one that starts by itself, then runs without a second question. If a file changes later, the proof fails and the step asks again.

</Step>

<Step title="Declare the events the flow names" id="events">

The flow above starts on an event of the chart, in `on`, and says another when its work is done, in the `emits` of its last step. Their names are `chart.<chart id>.<name>`: `chart.studio.draft.ready` and `chart.studio.review.done`. Both are declared in `events`, beside `flows`:

```json [chart.json: extensions → ai.altasystem.engine → events]
"events": [
  { "name": "draft.ready", "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" }, "needs": ["draft"], "may": ["file", "words"] },
  { "name": "review.done", "title": { "en": "The evening review is done", "fr": "La relecture du soir est faite" }, "may": ["drafts", "file"] }
]
```

A flow that only a person starts has no `on`: leave `on` and `emits` out, and skip this step. A flow that starts by itself needs the flows engine that listens to events on the owner's machine. [Emit events](/charts/guides/emit-events) shows how the chart says `draft.ready`.

</Step>

<Step title="Check it" id="check">

```sh [Terminal]
alta lint studio
```

`alta lint` reads the flow with the chart: one line `ok   studio (chart)`, one line `ok   studio/flows/review-draft/flow.json (flow)`, then `2 checked, 0 errors`. What does not fit between the chart and its flow is reported as <ErrorRef id="chart.flows" />, with a message that says what to change:

| Message | Fix |
|---|---|
| `no part adds this flow` | Add the `flow.add` part of the second step. |
| `the step notes needs fs.write, which the agent editor may not use` | Allow the tool in the agent's permissions, or take it out of the step's `tools`. |
| `the flow names the event chart.studio.draft.ready, which this chart does not declare in events` | Declare the event, as in the third step. |

</Step>

<Step title="Run it" id="run">

On a machine with Alta OS, install the chart (`alta install ./studio --yes`). The flow is then on the machine:

```sh [Terminal]
alta flow list                               # the flows, and what waits for a person
alta flow start review-draft draft=./post.md # a file input takes a path
alta flow status <run> --watch               # step by step, until it ends or asks a person
alta flow answer <run> approve yes           # or: no "<what to change>"
```

`alta flow start` prints the id of the run, to write in place of `<run>`. The **Flows** page of Alta OS shows the same runs.

</Step>

</Steps>

A complete port, from agents chained by a script to a flow with scripts, loops and people, is in [Port a flow built with Claude agents](/charts/guides/flow-from-claude-agents). The chart of this page is [`examples/chart-team/studio`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-team/studio) in the repository.

## Let the owner keep some items, and offer a standing yes

A step that proposes several things (ideas, titles, drafts) lists them in `items.json` in the folder it writes. The next human step asks `pick`, and the owner keeps some of them:

```json [flows/weekly-posts/flow.json]
{ "id": "choose", "by": "human", "ask": "pick", "items": "ideas", "pick": { "min": 1, "max": 5 },
  "after": ["ideas"], "writes": ["kept"] },
{ "id": "review-drafts", "by": "human", "ask": "review", "agreeable": true,
  "after": ["drafts"], "reads": ["posts"], "verdict": { "back": "drafts" } }
```

`items.json` holds 1 to 50 items, `{ "id", "title", "file"? }`. The pick writes `picked.json` (the items kept, the ids left, the comment) for the steps after it. The owner's queue shows only how many items wait, never the items. A malformed pick is <ErrorRef id="flow.pick" />.

`agreeable: true` on a review lets the owner answer it yes from then on, within limits the owner sets: a count per day, week or month, and an end date within 90 days. A chart never gives that yes: it only allows the owner to offer it. A new version of the flow ends every such yes.

`alta lint` refuses `agreeable` on a step that is not a review, and on a review followed, before the next person, by a step that spends on a paid service: <ErrorRef id="flow.agreeable" />. The complete example is [`examples/flow/weekly-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/weekly-posts); the format is [alta.decisions/0.1](/reference/advanced/specs/alta-decisions-0.1).

## Let an agent drive a phone

An agent step can drive one phone paired to the machine's runtime, through the engine's guards only. The step names the phone, the apps it may act in, how many acts it gets, and the texts the owner agreed. Its `tools` name `phone.see` and `phone.act`, which the agent's chart allows. Both tools are kept for Alta's own charts for now: in a community chart, `alta lint` refuses them (<ErrorRef id="chart.tools-floor" />).

```json [flows/post-video/flow.json]
{ "id": "approve", "by": "human", "ask": "review", "after": ["caption"], "reads": ["caption"],
  "verdict": { "back": "caption" } },
{ "id": "post", "by": "agent", "agent": "social", "brief": "briefs/post.md", "after": ["approve"],
  "reads": ["caption"], "tools": ["phone.see", "phone.act"], "timeout": "20m",
  "phone": { "node": { "from": "phone" }, "apps": ["com.example.video"], "acts": 40, "covers": "caption" } }
```

The step `caption` writes `covers.json` in its folder, `{ "texts": ["Morning light over the bay"] }`, and the owner's review comes after it. The agent may type only those texts, exactly as written, never into a password or code field.

While the step runs, the engine lends the phone to the agent; when it ends, the engine takes it back. Every act needs a fresh look (`phone.see`), counts against `acts`, and goes in the run's journal. From the phone's home screen the agent may only open one of the step's apps; a screen outside them stops the step, and the run says why.

`alta lint` checks the field (<ErrorRef id="flow.phone" />); the format is [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1) §4.1.

<NextSteps :items="[
  { title: 'Emit events', text: 'Declare events, say them from code, a flow or a terminal, and pace the starts.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'Port a flow built with Claude agents', text: 'Scripts, loops and people in one flow.', link: '/charts/guides/flow-from-claude-agents', kind: 'guide' },
  { title: 'alta.flow/0.1', text: 'The format of a flow: steps, verdicts, triggers.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
