---
title: Say what happens in your chart with events
type: guide
description: "Declare the events your chart's agents and programs say, say them from the machine, and let a flow start on one."
---

# Say what happens in your chart with events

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

Once the chart is installed, an agent, an automation or a program of the chart says the event with the events command, on a machine where the flows engine is installed:

```sh [Terminal]
flows-inngest event emit chart.studio.draft.ready draft=fire-safety file=/Users/me/drafts/fire-safety.md words=612 --source studio
```

A value that reads as a number, `true` or `false` is one; anything else is a text of 500 characters at most. The command refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get. `--id <id>` makes the same fact said twice count once.

To let an agent say it, write the command in the agent's own instructions (a file of `agents/<id>/`), and allow the agent the tool `shell.run`.

```sh [Terminal]
flows-inngest event list chart.studio     # the latest events of the chart
flows-inngest event names                 # every event of this machine, with its facts
```

## 3. Start a flow on it

A flow names the event in `on` and takes its inputs from the event's facts:

```json [flow.json: on]
"on": [
  { "event": "chart.studio.draft.ready",
    "inputs": { "draft": { "from": "file" } } }
]
```

The owner approves a flow that starts by itself before it runs (`flows-inngest flow approve <id>`). Each `draft.ready` then starts one run, with the file as its input `draft`. With `"batch": { "max": 10, "wait": "60s" }`, events that come together start one run.

## 4. What stays out of an event

- The words of a message, an agent's answer, the content of a file: give a path (`file`) instead, and the listener reads it.
- A secret, a token, a password.
- A person's private data. An id is enough.

<NextSteps :items="[
  { title: 'alta.event/0.1', text: 'The format, the engine\'s own events, the journal and the send to Inngest.', link: '/reference/advanced/specs/alta-event-0.1', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Flows, and how one starts on an event.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
