---
title: Emit events
type: guide
description: "Declare the events your chart's agents and programs say, say them from the machine, and let a flow start on one."
---

# Emit events

An **event** says that something happened: an order was paid, a draft is ready, a report was sent. Your chart declares the events its agents and programs say. On the owner's machine each one is kept in a journal and given to Inngest, and a flow can start on it. An event holds facts (an id, a count, a path), never the words of a message, the content of a file or a secret.

## 1. Declare the events

In `chart.json`, list each event with a name, a title in English and French, and the facts it carries: `needs` for the facts every event has, `may` for the ones it may have.

```json [chart.json: events]
"events": [
  { "name": "draft.ready",
    "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" },
    "needs": ["draft"], "may": ["file", "words"] }
]
```

A name is one to three lower-case words joined by dots. A fact is a short word (`draft`, `file`, `wordCount`). On the machine, the event's full name carries your chart's id: for the chart `studio`, it is `chart.studio.draft.ready`. Two charts never share a name.

```sh [Terminal]
alta lint ./studio
```

`alta lint` checks the names and the facts (`chart.events`).

## 2. Say an event

Once the chart is installed, an agent, an automation or a program of the chart says the event. Your code needs no client and no key of the flows engine: it tells the owner's machine, which checks the event against what your chart declares, keeps it and passes it on.

**From Node**, with `emit` of the SDK:

```js [scripts/publish.mjs]
import { emit } from "@altasystem/sdk/node";

const said = await emit("draft.ready", { draft: "fire-safety", file: "/Users/me/drafts/fire-safety.md", words: 612 }, { chart: "studio" });
if (!said.ok) console.error(said.error);
```

`emit` finds the server of the machine by itself and never throws: when nothing can be said (the app is closed, the chart does not declare the name), it returns `{ ok: false, error }` and your program goes on. `{ id: "draft-fire-safety.ready" }` makes the same fact said twice count once.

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

A value that reads as a number, `true` or `false` is one; anything else is a text of 500 characters at most. Each of these ways refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get. `--id <id>` makes the same fact said twice count once.

**From an agent**, with a tool, not a shell. Allow the agent the tool `mcp.alta.event_emit` in `chart.json`, and tell it when to use it in its own instructions (a file of `agents/<id>/`):

```json [chart.json: an agent]
"permissions": { "tools": { "allow": ["fs.read", "fs.write", "mcp.alta.event_emit"], "deny": ["shell.run"] } }
```

The tool takes the event's full name and its facts, and refuses what your chart does not declare. It comes from the events server of the machine, which the `flows-inngest` module (0.3.0 and later) declares as the MCP server `alta`: it installs with the module, with its plan card and its proof. See [MCP servers](/charts/guides/mcp-servers).

```sh [Terminal]
flows-inngest event list chart.studio     # the latest events of the chart
flows-inngest event names                 # every event of this machine, with its facts
```

## 3. Say an event from a flow

A step of a flow says an event when it is done, without code: list it in the step's `emits`.

```json [flow.json: a step]
{ "id": "publish", "by": "script", "run": "scripts/publish.mjs", "after": ["review"],
  "emits": [{ "event": "chart.studio.draft.ready", "data": { "draft": { "from": "topic" }, "words": 612 } }] }
```

A fact is a value written in the flow, or `{ "from": "<input>" }` to take a text or choice input of the run. The engine adds the run, the flow and the step. A step that fails says nothing.

## 4. Start a flow on it

A flow names the event in `on` and takes its inputs from the event's facts:

```json [flow.json: on]
"on": [
  { "event": "chart.studio.draft.ready",
    "inputs": { "draft": { "from": "file" } } }
]
```

The owner approves a flow that starts by itself before it runs (`alta flow approve <id>`). Each `draft.ready` then starts one run, with the file as its input `draft`. With `"batch": { "max": 10, "wait": "60s" }`, events that come together start one run.

To pace the starts, the trigger says so:

| In the trigger | What it does |
|---|---|
| `"batch": { "max": 10, "wait": "60s" }` | One run for the events that come together, with all of them. |
| `"quiet": "30m"` | One run once no such event came for 30 minutes, with the last one. |
| `"limit": { "runs": 10, "per": "1h" }` | At most 10 starts per hour; the events beyond wait their turn. With `"over": "drop"`, they start nothing. |
| `"key": "draft"` | One count per value of that fact: each draft has its own `quiet`, `limit` and `batch`. |

A flow also starts at a time, with a schedule instead of an event:

```json [flow.json: on]
"on": [
  { "schedule": "0 8 * * 1-5", "tz": "Europe/Paris", "inputs": { "topic": "the morning brief" } }
]
```

## 5. Start a flow on what the engine says

The engine says its own events, with no code of yours: a run started, ended or failed (`flow.run.…`), a step too
(`flow.step.…`), an agent was asked, answered, failed or refused (`agent.…`), a person was asked or answered
(`person.…`). `flows-inngest event names` lists them with their facts. A flow starts on one as on a chart's event. This
one hands each refusal of an agent to another agent, which writes what to change:

```json [flow.json: on]
"inputs": {
  "agent": { "kind": "text", "label": { "en": "Agent that refused", "fr": "Agent qui a refusé" } },
  "reason": { "kind": "text", "label": { "en": "Its reason", "fr": "Sa raison" } }
},
"on": [
  { "event": "agent.refused", "inputs": { "agent": { "from": "agent" }, "reason": { "from": "reason" } } }
],
"steps": [
  { "id": "analyse", "by": "agent", "agent": "editor", "brief": "briefs/analyse.md", "writes": ["analysis"] }
]
```

`when` keeps only some of them: `"when": { "flow": "course-localization" }` for the refusals of one flow,
`"when": { "agent": "translator-a" }` for one agent. The same shape works on `flow.run.failed` (fact `error`) or
`flow.step.failed`. A run a flow started never starts that flow again, so a refusal inside the analysis does not loop.
The example `examples/chart-flow/course-localization-crew` ships this flow as `refusal-review`.

## 6. What stays out of an event

- The words of a message, an agent's answer, the content of a file: give a path (`file`) instead, and the listener reads it.
- A secret, a token, a password.
- A person's private data. An id is enough.

<NextSteps :items="[
  { title: 'alta.event/0.1', text: 'The format, the engine\'s own events, the journal and the send to Inngest.', link: '/reference/advanced/specs/alta-event-0.1', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Flows, and how one starts on an event.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
