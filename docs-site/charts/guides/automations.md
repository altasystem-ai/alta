---
title: Schedule an agent
type: guide
description: "Make an agent do something on its own at a set time: the schedule, its prompt, what each run starts with, and how the machine notices when it stops."
---

# Schedule an agent

By the end of this page, an agent of your chart does something on its own at a set time, the owner can choose the hour, and the machine notices when it stops.

An **automation** is a schedule and a prompt: at that time, the agent receives the text and works. For work in several steps, or work that starts on an event, use a [flow](/charts/guides/ship-flows).

<Prereqs time="10 minutes">

- A chart with an agent that passes `alta lint`. This page uses the `morning-brief` chart of [Package an agent](/charts/guides/agent).

</Prereqs>

<Steps>

<Step title="Declare the automation" id="declare">

```json [chart.json: automations]
"automations": {
  "morning": {
    "title": { "en": "Morning brief", "fr": "Point du matin" },
    "schedule": { "daily": "$hour" },
    "prompt": "Write today's brief: the weather in {{answers.city}}, then the three main news. Send it on the channel."
  }
}
```

| Field | What it says |
|---|---|
| `morning` | its id in the chart. On the machine it is `morning-brief-morning` |
| `schedule` | when, in one of the forms below |
| `prompt` | what the agent is asked, or `{ "file": "prompts/morning.md" }` for a long one |
| `title` | the name a person reads |
| `agent` | who does it, when the chart has several `agents`; `main` for the owner's main agent |
| `when` | exists only for that answer to a question |

</Step>

<Step title="Choose when" id="when">

| `schedule` | Runs |
|---|---|
| `{ "daily": "07:30" }` | every day at that time, two digits for the hour |
| `{ "daily": "$hour" }` | every day at the time the owner chose, the [question](/charts/concepts/values) `hour` |
| `{ "every": "2h" }` | again and again, `5m` apart at least |
| `{ "cron": "30 8 * * 1-5" }` | at 8:30 from Monday to Friday |
| `{ "cron": "0 17 * * 5", "timezone": "Europe/Paris" }` | on Fridays at 17:00, Paris time, wherever the owner is |

Times are in the owner's time zone. `timezone` goes with `cron` only.

</Step>

<Step title="Write the prompt" id="message">

Each run is a new conversation: the agent has its instructions, its skills, its tools and its files, and nothing of what was said before. Say what to do, where to look and where the result goes. **Nothing is sent by itself**: to reach the owner, say "Send it on the channel".

To remember something from one run to the next, have the agent write it to a file and read it back. It then needs `fs.write` in its `tools`:

```json [chart.json: automations → morning]
"prompt": "Read notes/last.md if it is there. Suggest one thing to cook that is not in it. Then write today's dish in notes/last.md."
```

</Step>

<Step title="Notice when it stops" id="alive">

Nothing to write: the engine turns the automation on, puts it back if it goes missing, and tells the owner when a run that was due did not start within two hours. A check changes that delay:

```json [chart.json: checks]
"checks": {
  "went-out": {
    "title": { "en": "The morning brief went out", "fr": "Le point du matin est parti" },
    "automation": "morning",
    "late": "1h"
  }
}
```

A run may cost a model call, so running it again is offered to the owner, never done alone.

</Step>

<Step title="Check and install" id="install">

```sh [Terminal]
alta lint morning-brief
alta install ./morning-brief --values values.json --yes
alta status morning-brief
```

`alta status` has a line of kind `automation` that ends with `wanted on, seen on`. In the app, **Automations** lists it with its next time and its last run, and **Run now** starts it without waiting. If `alta install` stops at a sign-in: [Install it](/charts/guides/agent#install).

</Step>

</Steps>

## Several times a day, or several automations

A chart may hold several automations, each with its own id and its prompt. Give the same agent two automations rather than one long message with an "if it is Monday" in it.

## In a project {#project}

A chart installed once per [project](/charts/guides/spaces) has no agent of its own. Its automation names a role of the space, and the agent that holds it does the work in the project's folder:

<!-- example: examples/chart-module/project-review/chart.json#/extensions/ai.altasystem.engine/automations -->
```json [chart.json: extensions → ai.altasystem.engine → automations]
(drawn from the example)
```

A role is something only Alta OS knows, so the whole automation goes in its extension, with a part `automation.enable` that turns it on. The chart lists the role in `space.requires`, here `lead`. In its message, `{{project}}` and `{{project_title}}` are filled. The whole chart: [`examples/chart-module/project-review`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/project-review).

<NextSteps :items="[
  { title: 'Declare repairs', text: 'What is fixed without asking, and what is always asked.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'Work in steps, started by hand, at a time or on an event.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Automation fields', text: 'Every field, and its rules.', link: '/reference/standards/chart#automation', kind: 'reference' },
]" />
