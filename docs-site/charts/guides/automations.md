---
title: Schedule an agent
type: guide
description: "Make an agent do something on its own at a set time: the schedule, its message, the part that turns it on, and the proof that says it ran."
---

# Schedule an agent

By the end of this page, an agent of your chart does something on its own at a set time, the owner can choose the hour, and the machine notices when it stops.

An **automation** is a schedule, an agent and a message: at that time, the agent receives the text and works. For work in several steps, or work that starts on an event, use a [flow](/charts/guides/ship-flows).

<Prereqs time="10 minutes">

- A chart with an agent that passes `alta lint`. This page uses the `morning-brief` chart of [Package an agent](/charts/guides/agent).

</Prereqs>

<Steps>

<Step title="Declare the automation" id="declare">

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

| Field | What it says |
|---|---|
| `key` | its name on the whole machine: start it with the chart's id |
| `title` | the name a person reads, in English and French |
| `agent` | the agent of the chart that does the work |
| `schedule` | when, in one of the forms below |
| `message` | the file that holds what the agent is asked |
| `spends` | `"model"` when a run may cost a model call, else `"none"` |

</Step>

<Step title="Choose when" id="when">

| `schedule` | Runs |
|---|---|
| `{ "daily": "07:30" }` | every day at that time, two digits for the hour |
| `{ "daily": "$hour" }` | every day at the time the owner chose, the [value](/charts/concepts/values) `hour` |
| `{ "every": "2h" }` | again and again, `5m` apart at least |
| `{ "cron": "30 8 * * 1-5", "tz": "owner" }` | at 8:30 from Monday to Friday, in the owner's time zone |
| `{ "cron": "0 17 * * 5", "tz": "Europe/Paris" }` | on Fridays at 17:00, Paris time, wherever the owner is |

`tz` goes with `cron`, and `alta lint` refuses a `cron` without it (<ErrorRef id="chart.automation" />).

</Step>

<Step title="Write the message" id="message">

Put the request in the file `message` names, `automations/morning-brief.message.md` here. The run starts with no conversation around it: say what to do, where to look and where the result goes.

</Step>

<Step title="Turn it on" id="turn-on">

An automation is created **off**. A part turns it on, once its agent is there:

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts/1 -->
```json [chart.json: parts]
(drawn from the example)
```

Without this part, `alta lint` still passes and the automation stays off. `"undo": "auto"` turns it off when the chart is uninstalled.

</Step>

<Step title="Notice when it stops" id="alive">

An `alive` proof reads that it ran lately, and names the repair to try:

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive -->
```json [chart.json: proofs.alive]
(drawn from the example)
```

Take a little more than the time between two runs: 26 hours for a daily one. See [Declare repairs](/charts/guides/repairs).

</Step>

<Step title="Check and install" id="install">

```sh [Terminal]
alta lint morning-brief
alta install ./morning-brief --yes
alta status morning-brief
```

`alta status` has a line of kind `automation` that ends with `wanted on, seen on`. In the app, **Automations** lists it with its next time and its last run, and **Run now** starts it without waiting. If `alta install` stops at a sign-in: [Install it](/charts/guides/agent#install).

</Step>

</Steps>

## Several times a day, or several automations

A chart may hold several automations, each with its own `key`, its message and its part. Give the same agent two automations rather than one long message with an "if it is Monday" in it.

## In a project {#project}

A chart installed once per [project](/charts/guides/spaces) has no agent of its own. Its automation names a role of the space, and the agent that holds it does the work in the project's folder:

<!-- example: examples/chart-module/project-review/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

The chart lists the role in `space.requires`, here `lead`. In its message, `{{project}}` and `{{project_title}}` are filled. The whole chart: [`examples/chart-module/project-review`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/project-review).

<NextSteps :items="[
  { title: 'Declare repairs', text: 'Run it again by itself, or ask first.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'Work in steps, started by hand, at a time or on an event.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Automation fields', text: 'Every field, and its rules.', link: '/reference/standards/chart#automation', kind: 'reference' },
]" />
