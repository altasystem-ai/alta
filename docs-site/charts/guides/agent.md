---
title: Package an agent
type: guide
description: "Turn the skeleton of alta chart new into a complete agent chart: its instructions, its tools, a channel, two questions, a daily schedule and a check."
---

# Package an agent

By the end of this page, the skeleton that `alta chart new` writes is a complete agent chart: a morning brief that writes to its owner every day, at the hour they choose, on the channel they chose. `alta lint` passes it and `alta template` prints its install plan.

<Prereqs time="10 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- For the last step only, Alta OS running on the machine: [Install a chart on a Mac](/start/first-install).

</Prereqs>

<Steps>

<Step title="Start from the skeleton" id="skeleton">

```sh [Terminal]
alta chart new morning-brief --kind agent
```

The command writes a folder with two files that matter: `chart.json`, and `AGENTS.md`, what the agent is told. Skip it if the folder of the Quickstart is still there.

</Step>

<Step title="Say who the agent is" id="instructions">

Replace the text of `AGENTS.md`:

```md [morning-brief/AGENTS.md]
You are Brief. You write one short message a day, never more than ten lines.
You say where each piece of news comes from. When a site does not answer, you say so and go on.
You answer in {{language}}.
```

`{{language}}` becomes the language of the owner. The other marks are `{{owner}}`, `{{timezone}}` and `{{answers.<question>}}`.

</Step>

<Step title="Give it tools" id="agent">

An agent can read its own files and use its plugins. Everything else is listed in `tools`. This one searches the web:

```json [chart.json: agent]
"agent": {
  "instructions": "AGENTS.md",
  "tools": ["web.search", "web.fetch"]
}
```

The names are one [closed list](/reference/advanced/specs/alta-chart-0.2#tools), the same on every runtime. For the tools of an MCP server: [Give an agent MCP tools](/charts/guides/mcp-servers).

</Step>

<Step title="Say what it needs" id="needs">

To write to its owner, the agent needs a channel that can write first (`push`):

```json [chart.json: needs]
"needs": {
  "channel": { "features": ["push"] }
}
```

The chart names neither Telegram nor a model: the owner's own choices are reused, and the engine adds the sign-ins. See [Needs](/charts/concepts/needs).

</Step>

<Step title="Ask the owner" id="values">

Two questions. The hour has a `default`, so it is shown with "change" and not asked; the city is asked.

```json [chart.json: questions]
"questions": {
  "hour": {
    "ask": { "en": "At what time?", "fr": "À quelle heure ?" },
    "type": "time",
    "default": "07:30"
  },
  "city": {
    "ask": { "en": "The weather of which city?", "fr": "La météo de quelle ville ?" },
    "type": "text"
  }
}
```

A question holds what is the chart's own. It never asks for a password, and never picks a provider. See [Questions](/charts/concepts/values).

</Step>

<Step title="Schedule it" id="schedule">

Every day at the owner's hour, the agent receives the prompt. In `chart.json` an answer is `"$hour"`, the whole string; in a text the agent reads, it is `{{answers.city}}`.

```json [chart.json: automations]
"automations": {
  "morning": {
    "title": { "en": "Morning brief", "fr": "Point du matin" },
    "schedule": { "daily": "$hour" },
    "prompt": "Write today's brief: the weather in {{answers.city}}, then the three main news. Send it on the channel."
  }
}
```

Each run is a new conversation, and nothing is sent by itself: the prompt says "Send it on the channel". More: [Schedule an agent](/charts/guides/automations).

</Step>

<Step title="Say when it is late" id="proofs">

The engine already checks that the agent is there, that the automation is on and that it ran when it was due, and puts back what goes missing. A check says more, here that a brief one hour late is already a problem:

```json [chart.json: checks]
"checks": {
  "went-out": {
    "title": { "en": "The morning brief went out", "fr": "Le point du matin est parti" },
    "automation": "morning",
    "late": "1h"
  }
}
```

</Step>

<Step title="Check it and read the plan" id="lint">

```sh [Terminal]
alta lint morning-brief
```

The first line starts with `ok` and the last one reads `1 checked, 0 errors, 0 warnings`.

Then print the install plan with an owner's answers:

```sh [Terminal]
echo '{ "hour": "06:45", "city": "Lyon" }' > values.json
alta template morning-brief --values values.json --bind mind=local
```

`--bind` picks a provider for a need, as the owner's "change" does. The plan shows the answers under `values`, and under `parts` the steps the engine worked out: `agent-morning-brief`, then `auto-morning`, each with its undo. Nothing is installed.

</Step>

<Step title="Install it" id="install">

With Alta OS running on the machine:

```sh [Terminal]
alta install ./morning-brief --values values.json
```

The `./` matters: a bare `morning-brief` is read as the name of a chart of the catalog, not as this folder. `alta install` prints the plan; with `--yes`, each step runs in order and its proof is shown. `alta status morning-brief` then reads the state of the release.

A sign-in that asks for a code, such as the pairing with a messaging service, stops the command: finish it in the app, then run the rest with `alta upgrade morning-brief --yes`, which keeps the parts already there.

</Step>

</Steps>

## If alta lint refuses the chart

Each problem names the field, says what is wrong there and how to fix it.

| What it says | Fix |
|---|---|
| `there is no field …` (<ErrorRef id="chart.core" />) | correct the name: the message lists the fields of that place |
| a file that is not there (<ErrorRef id="chart.core" />) | write the file, or correct its path from the chart's folder |
| `… is not a question of this chart` (<ErrorRef id="chart.core" />) | add the question, or correct the mark |

The other common ones, before and after: [Troubleshooting](/troubleshooting).

<NextSteps :items="[
  { title: 'Package a skill', text: 'Know-how the agent opens when a task calls for it.', link: '/charts/guides/skill', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Anatomy of a chart', text: 'Every field, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
]" />
