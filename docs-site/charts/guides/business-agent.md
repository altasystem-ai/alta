---
title: "A paid business agent, end to end"
type: guide
split: true
aside: false
description: "The video editor example: a paid agent chart that adds an agent and its automation, proves each part, and carries data for the apps that show it."
---

# A paid business agent, end to end

You follow a complete paid chart, the video editor: a person drops rushes in a folder and gets a cut teaser back. The chart adds an agent, turns on an automation that watches the folder, proves each part by reading the machine, and carries data for the apps that show it. Every part is a field of the standard, so your own agent can be written the same way.

<Prereqs time="25 minutes">

- [Package a quest pack](/world/guides/quest-pack): the card, `support` and `extensions` work the same way.
- The repository cloned (see [Install the CLI](/start/install)): the example is in `examples/chart-agent/video-editor/`.

</Prereqs>

<Steps>

<Step title="Say where it works" id="support">

This agent works on recent Macs with Apple chips and on Linux. In a hosted world it is `limited`: the note says what changes, in words the player reads before agreeing.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/support -->
```json [video-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Declare the agent and its automation" id="agent">

`agents` declares the agent itself: its name, the files of its folder (`agents/editor/`), its model and the tools it may and may not use. `automations` declares what wakes it up: here, every 15 minutes, a message from a file of the chart. Nothing is created yet; these are declarations the parts use.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/agents -->
```json [video-editor/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-agent/video-editor/chart.json#/automations -->
```json [video-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Parts, undo, proof" id="parts">

`parts` lists the steps of the plan, each an executor from the closed list, run after the player agrees: create the agent, then turn on the automation. Each part says how it is undone (`archive` keeps the agent's folder; nothing is deleted) and the read-only checks that prove it holds. `proofs` says when the chart is installed, ready and still alive.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/parts -->
```json [video-editor/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-agent/video-editor/chart.json#/proofs -->
```json [video-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Carry data for an app" id="extensions">

`extensions` holds data for the apps that read it, under each app's id: here, what an app shows of the editor once the chart is installed, and the steps that lead a person to a first teaser. The protocol checks only its envelope; the app that reads it says what it holds and checks it ([an example of such a page](/world/reference/specs/alta-world-extension-0.1)). It is data: nothing in it is run, and it never changes what the chart does on the machine.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/extensions/alta.world/spawn -->
```json [video-editor/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

Run the check from the repository folder. It checks the folder's files, the parts against the closed list, the proofs, and each extension against the checks of the app that reads it.

<template #code>

```sh [Terminal]
alta lint examples/chart-agent/video-editor
```

```text [Output]
ok   examples/chart-agent/video-editor (chart)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev examples/chart-agent/video-editor">

Open the address it prints, then the quest **Your first cut** in the journal. In the demo, nothing is installed on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| A first quest that ends on a result the machine sees | A first quest that ends on "I did it" |
| One step per system when a path differs | A proof that only holds on one system, offered on both |
| A proof for every part that writes | A part without proof: refused |
| The price as `free` or `paid` | An amount in the chart: the catalog holds it |

Known limits, said plainly: an agent added by a chart cannot take a mission itself yet; the mission goes to one of the game's agents (here, the operator). A check cannot be written per system yet, hence the two steps.

## Go further

- [Agent Chart](/reference/standards/chart): every field, the parts and the proofs.
- [Badges](/marketplace/badges): where a chart comes from, and what the player is shown.
- [Errors](/reference/errors#standard-chart): each rule of `alta lint` for a chart.

<NextSteps :items="[
  { title: 'Send an agent on a mission', text: 'How the teaser step works.', link: '/world/guides/missions/send-agent', kind: 'guide' },
  { title: 'Publish a chart', text: 'Share a chart from your own repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Executors', text: 'What a step and a chart can run.', link: '/reference/standards/executors', kind: 'reference' },
]" />
