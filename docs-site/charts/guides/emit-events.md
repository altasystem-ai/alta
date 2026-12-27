---
title: Emit events
type: guide
description: "Declare the events your chart's agents and programs say, say them from the machine, and let a flow start on one."
---

# Emit events

By the end of this page, your chart declares its events, one of its agents or programs says one on the owner's machine, and a flow starts on it.

An **event** says that something happened: an order was paid, a draft is ready, a report was sent. On the owner's machine each one is kept in a journal and given to Inngest, and a flow can start on it. An event holds facts (an id, a count, a path), never the words of a message, the content of a file or a secret.

<Prereqs time="20 minutes">

- The `alta` command: [Install the CLI](/start/install).
- A chart, such as the one of the [Quickstart](/start/quickstart). Here it is `studio`.
- To say an event and start a flow: a Mac with Alta OS, its Setup done up to **The flows engine** ([Install Alta OS](/start/alta-os)), and the chart installed. Declaring and checking the events needs none.

</Prereqs>

<Steps>

<Step title="Declare the events" id="declare">

In `chart.json`, events go in the engine's extension: `"requires": ["ai.altasystem.engine"]` at the root, and `events` in `extensions["ai.altasystem.engine"]`. List each event with a name, a title in English and French, and the facts it carries: `needs` for the facts every event has, `may` for the ones it may have.

```json [chart.json: extensions → ai.altasystem.engine → events]
"events": [
  { "name": "draft.ready",
    "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" },
    "needs": ["draft"], "may": ["file", "words"] }
]
```

A name is one to three lower-case words joined by dots. A fact is a short word (`draft`, `file`, `wordCount`). On the machine, the event's full name carries your chart's id: for the chart `studio`, it is `chart.studio.draft.ready`. Two charts never share a name.

```sh [Terminal]
alta lint studio
```

The chart's line reads `ok   studio (chart)`. A name of four words or with a capital letter, or a fact listed in both `needs` and `may`, is <ErrorRef id="chart.events" />; a title without its French is <ErrorRef id="chart.texts" />.

</Step>

<Step title="Say an event" id="say">

Once the chart is installed, an agent, an automation or a program of the chart says the event. Your code needs no client and no key of the flows engine: it tells the owner's machine, which checks the event against what your chart declares, keeps it and passes it on. Each way below refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get.

**From Node**, with `emit` of the SDK:

```js [scripts/publish.mjs]
import { emit } from "@altasystem/sdk/node";

const said = await emit("draft.ready", { draft: "fire-safety", file: "/Users/me/drafts/fire-safety.md", words: 612 }, { chart: "studio" });
if (!said.ok) console.error(said.error);
```

`emit` finds the server of the machine by itself and never throws: when nothing can be said (the app is closed, the chart does not declare the name), it returns `{ ok: false, error }` and your program goes on. The option `id`, as in `{ chart: "studio", id: "draft-fire-safety.ready" }`, makes the same fact said twice count once.

**From any other language**, send the same request to the machine's server. While it runs, the server keeps its address and its token in `~/.local/share/alta/server.json`, a file only the owner's account reads. The token goes in the header `X-Alta-Token`, never in an address or on a command line:

```py [scripts/publish.py]
import json, os, urllib.request

server = json.load(open(os.path.expanduser("~/.local/share/alta/server.json")))
body = {"name": "chart.studio.draft.ready", "data": {"draft": "fire-safety", "words": 612}}
request = urllib.request.Request(server["url"] + "/api/events", json.dumps(body).encode(), method="POST",
    headers={"X-Alta-Token": server["token"], "Origin": server["url"], "Content-Type": "application/json"})
print(json.load(urllib.request.urlopen(request))["event"]["id"])
```

**From a terminal or a shell script**, with the events command, on a machine where the flows engine is installed:

```sh [Terminal]
flows-inngest event emit chart.studio.draft.ready draft=fire-safety file=/Users/me/drafts/fire-safety.md words=612 --source studio
```

A value that reads as a number, `true` or `false` is one; anything else is a text of 500 characters at most. `--id <id>` makes the same fact said twice count once.

**From an agent**, with a tool, not a shell. Only Alta OS has the tool `mcp.alta.event_emit`, so it is given in the same extension, by the agent's id. Tell the agent when to use it in its instructions:

```json [chart.json: extensions → ai.altasystem.engine → agents]
"agents": { "editor": { "tools": ["mcp.alta.event_emit"] } }
```

The tool takes the event's full name and its facts. It is served by Alta's own MCP server for the chart's instance: no chart declares that server. A chart whose agents have one of its tools gets a step for it, `alta`, which connects the agents at install. `alta template studio` lists it.

**From a flow**, without code: list the event in the `emits` of a step, and the step says it when it is done.

```json [flow.json: a step]
{ "id": "publish", "title": { "en": "Publish the draft", "fr": "Publier le brouillon" },
  "by": "script", "run": "scripts/publish.mjs", "after": ["review"],
  "emits": [{ "event": "chart.studio.draft.ready", "data": { "draft": { "from": "topic" }, "words": 612 } }] }
```

A fact is a value written in the flow, or `{ "from": "<input>" }` to take a text or choice input of the run. The engine adds the run, the flow and the step. A step that fails says nothing.

To see what was said:

```sh [Terminal]
flows-inngest event list chart.studio     # the latest events of the chart
flows-inngest event names                 # every event of this machine, with its facts
```

</Step>

<Step title="Start a flow on it" id="start">

A flow names the event in `on` and takes its inputs from the event's facts:

```json [flow.json: on]
"on": [
  { "event": "chart.studio.draft.ready",
    "inputs": { "draft": { "from": "file" } } }
]
```

A flow that starts by itself runs only once the owner approved it: the install of the chart that ships it does so, and `alta flow approve <id>` does it for a flow added by hand. Each `draft.ready` then starts one run, with the file as its input `draft`.

To pace the starts, the trigger says so:

| In the trigger | What it does |
|---|---|
| `"batch": { "max": 10, "wait": "60s" }` | One run for the events that come together, with all of them. |
| `"quiet": "30m"` | One run once no such event came for 30 minutes, with the last one. Never with `batch`. |
| `"limit": { "runs": 10, "per": "1h" }` | At most 10 starts per hour; the events beyond wait their turn. With `"over": "drop"`, they start nothing. |
| `"key": "draft"` | One count per value of that fact: each draft has its own `quiet`, `limit` and `batch`. |

A flow also starts at a time, with a schedule instead of an event:

```json [flow.json: on]
"on": [
  { "schedule": "0 8 * * 1-5", "tz": "Europe/Paris", "inputs": { "topic": "the morning brief" } }
]
```

A trigger `alta lint` refuses is <ErrorRef id="flow.on" />, its pace <ErrorRef id="flow.on-pace" />, its schedule <ErrorRef id="flow.on-schedule" />.

</Step>

</Steps>

## Start a flow on what the engine says {#engine-events}

The engine says its own events, with no code of yours: a run started, ended or failed (`flow.run.…`), a step too (`flow.step.…`), an agent was asked, answered, failed or refused (`agent.…`), a person was asked or answered (`person.…`). It also says what the agents' runtime does on its own: a turn that failed (`agent.turn.failed`), an agent that gave another one work (`agent.messaged`), a command that waits for an approval (`approval.asked`, `approval.closed`), an automation that ran or failed (`automation.done`, `automation.failed`), a skill an agent learned (`skill.learned`). `flows-inngest event names` lists them with their facts. `emit`, the machine's server and the agents' tool refuse to say them.

A flow starts on one as on a chart's event. This one hands each refusal of an agent to another agent, which writes what to change:

```json [flow.json: on]
"inputs": {
  "agent": { "kind": "text", "label": { "en": "Agent that refused", "fr": "Agent qui a refusé" } },
  "reason": { "kind": "text", "label": { "en": "Its reason", "fr": "Sa raison" } }
},
"on": [
  { "event": "agent.refused", "inputs": { "agent": { "from": "agent" }, "reason": { "from": "reason" } } }
],
"steps": [
  { "id": "analyse", "title": { "en": "Analyse the refusal", "fr": "Analyser le refus" },
    "by": "agent", "agent": "editor", "brief": "briefs/analyse.md", "writes": ["analysis"] }
]
```

`when` keeps only some of them: `"when": { "flow": "course-localization" }` for the refusals of one flow, `"when": { "agent": "translator-a" }` for one agent. The same shape works on `flow.run.failed` (fact `error`) or `flow.step.failed`.

A run a flow started never starts that flow again, so a refusal inside the analysis does not loop. The example [`course-localization-crew`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-flow/course-localization-crew) ships this flow as `refusal-review`.

## What stays out of an event {#stays-out}

- The words of a message, an agent's answer, the content of a file: give a path (`file`) instead, and the listener reads it.
- A secret, a token, a password.
- A person's private data. An id is enough.

<NextSteps :items="[
  { title: 'Ship flows and triggers', text: 'Put the flow that starts on the event in the chart.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta.event/0.1', text: 'The format, the engine\'s own events, the journal and the send to Inngest.', link: '/reference/advanced/specs/alta-event-0.1', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Flows, and how one starts on an event.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
