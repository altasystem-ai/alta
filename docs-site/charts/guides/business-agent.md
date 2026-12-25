---
title: "Build a business agent"
type: guide
split: true
aside: false
description: "Read the video editor example field by field: where it works, its agent and automation, its parts and proofs, its data for apps. Selling is not open yet."
---

# Build a business agent

By the end of this page, you have read a complete business agent chart, the video editor, and checked it with `alta lint`. A person drops rushes in a folder and gets a cut teaser back. Every part of it is a field of the standard, so your own agent can be written the same way.

<Callout type="soon">

**Paid charts are not open yet.** The example says `"price": "paid"`: the standard has the field, and `alta lint` accepts it. Selling a chart is not available. Every chart of the store is free, and a community repository refuses a paid version (<ErrorRef id="index.price" />). See [what works today](#today).

</Callout>

<Prereqs time="25 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- A clone of the repository (`git clone https://github.com/altasystem-ai/alta.git`): the example is in `examples/chart-agent/teaser-editor/`, and the commands of this page run from the repository folder.

</Prereqs>

<Steps>

<Step title="Say where it works" id="support">

This agent works on a Mac with Apple silicon, macOS 14 or later, and on Linux. On a hosted machine it is `limited`: the note says what changes, in words the owner reads on the consent step.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/support -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Declare the agent and its automation" id="agent">

`agents` declares the agent itself: its name, the files of its instructions (in `agents/editor/`) and the tools it may use. It thinks with the model the owner chose. `automations` declares what wakes it up: here, every 15 minutes, a prompt from a file of the chart.

The engine works out the rest: the step that creates the agent, the one that turns the automation on, how each is undone, and the checks that prove they hold.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/agents -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-agent/teaser-editor/chart.json#/automations -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Say what to watch, and what only Alta OS knows" id="parts">

`checks` says what the chart watches once it is installed: here, that the automation did run, at most one hour late. See [Proofs](/charts/concepts/proofs).

What only Alta OS knows goes in its extension, `ai.altasystem.engine`: here, the `role` of the agent, which an app may show.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/agents -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-agent/teaser-editor/chart.json#/checks -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Carry data for an app" id="extensions">

`extensions` holds data for the apps that read it, under each app's id: here, what an app shows of the editor once the chart is installed. The protocol checks only its envelope; the app that reads it says what it holds and checks it.

It is data: nothing in it is run, and it never changes what the chart does on the machine.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn -->
```json [teaser-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

Run the check from the repository folder. It checks the folder's files, the parts against the closed list, the proofs, and each extension against the checks of the app that reads it.

The first line starts with `ok`, and the last one counts no error and no warning. A chart that fails prints `FAIL`, then one line per problem with its rule and how to fix it: [Errors](/reference/errors#standard-chart).

<template #code>

```sh [Terminal]
alta lint examples/chart-agent/teaser-editor
```

```text [Output]
ok   examples/chart-agent/teaser-editor (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1], agents[0].permissions.tools.allow[2])
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta template examples/chart-agent/teaser-editor">

It prints the plan an owner reads before installing: the runtime, the need and its sign-in, the value `rushes`, three parts and how each is undone, and the proofs. Nothing is installed.

</TryIt>

## What works today, and what does not {#today}

| Today | Not open yet |
|---|---|
| Write a chart like this one and check it with `alta lint` | Selling a chart: no payment exists for charts |
| Read its plan with `alta template` | A paid version in the store: every chart there is free |
| Package it with `alta package`, and [share it](/charts/guides/share) | A paid version in a community repository: its index refuses it |
| [Publish it](/marketplace/publish) with `"price": "free"` | |

To publish a chart today, write `"price": "free"`. The field takes `free` or `paid` and never an amount: an amount belongs to a catalog. What an owner is shown about where a chart comes from: [Badges](/marketplace/badges).

## Pitfalls

| Do | Avoid |
|---|---|
| A proof that reads a result the machine shows | A proof that trusts what the agent says it did |
| `support` that says `limited`, with a note, where a path differs | A chart that claims every system and fails on one |
| A proof for every part that writes | A part without proof: refused (<ErrorRef id="chart.part-proof" />) |
| The price as `free` or `paid` | An amount in the chart (<ErrorRef id="chart.price" />) |

<NextSteps :items="[
  { title: 'Declare repairs', text: 'An alive proof, and what may be fixed without asking.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Publish a chart', text: 'List a free chart in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Agent Chart', text: 'Every field, the parts and the proofs.', link: '/reference/standards/chart', kind: 'reference' },
]" />
