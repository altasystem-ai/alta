---
title: What a chart makes
type: guide
description: "Declare the sections of a brief, a digest or a report. A model fills them, and Alta lays them out as a page, a message or a speech the owner can change."
---

# What a chart makes

By the end of this page, your chart makes a digest that always looks right: you name its sections, a model fills them, and Alta lays them out, counts the pages and cuts what does not fit.

A chart that sends a plain message does not need this page.

<Prereqs time="15 minutes">

- The `alta` command: [Install the CLI](/start/install).
- A chart with an automation: [Automations](/charts/guides/automations). Here it is `reading-digest`.
- To try it from its folder: a machine with Alta OS ([Install Alta OS](/start/alta-os)), which has the command `alta-output`. Writing the chart and `alta lint` need none.

</Prereqs>

<Steps>

<Step title="Name the sections" id="declare">

The layout is an extension of the format, `ai.altasystem.output`. Name it in `requires` at the root of `chart.json`, with the engine's:

<!-- example: examples/chart-module/reading-digest/chart.json#/requires -->
```json [chart.json: requires]
(drawn from the example)
```

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.output/output -->
```json [chart.json: extensions → ai.altasystem.output → output]
(drawn from the example)
```

- `sections`: what it can hold. The `type` says what the data is, and Alta draws it: `text`, `callout`, `list`, `checklist`, `timeline`, `facts` or `lines`. `ask` tells the model what to write there.
- `editions`: what it makes, such as a morning and an evening. `required` lists what the owner cannot leave out.
- `cut`: what gets shorter first when the page is too long.
- `theme`: a small CSS file, for your colours and fonts. It is optional.

</Step>

<Step title="Say which edition the automation makes" id="edition">

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.engine/automations -->
```json [chart.json: extensions → ai.altasystem.engine → automations]
(drawn from the example)
```

The automation itself, its hour and its prompt, is in `automations` at the root, as in any chart. The prompt says what the work is and what to do with the result, and nothing of the layout. Alta puts the rest before it.

<!-- example: examples/chart-module/reading-digest/automations/reading-digest.message.md -->
```md [automations/reading-digest.message.md]
(drawn from the example)
```

</Step>

<Step title="Try it from its folder" id="try">

```sh [Terminal]
alta lint reading-digest
alta-output start reading-digest daily --from reading-digest
```

The second command prints what the model is told: each section, the shape of its data, and the file to write. Write that file by hand once, then make the digest:

```sh [Terminal]
alta-output make reading-digest daily --from reading-digest
```

It prints the file of each rendering, or each thing to correct.

</Step>

</Steps>

## What the owner can change

Everything you do not forbid, by [talking with an agent](/charts/guides/personalise): the sections and their order, their titles, how long they are, the name of the edition, the language, the number of pages up to your limit, and whether it is a page, a message or a text to say aloud.

They can also ask for something you did not foresee, the price of a coin at the top of the page for example. Their agent adds a section of their own, or writes a small program that gives its data. Alta runs that program once before it keeps it. If it fails one day, the digest comes without that section and the agent is asked to repair it. `custom` limits these sections, and `"custom": { "max": 0 }` forbids them.

## When the chart changes

Change the sections freely in a new version. To rename one, add `"renamed": { "<old id>": "<new id>" }`, and what the owners chose follows. What no longer exists is set aside, and the digest is made as usual.

Every rule: [Output](/reference/advanced/specs/alta-chart-extensions-0.2#_9b-output) in the standard.

<NextSteps :items="[
  { title: 'Personalise a chart', text: 'The conversation where the owner says what they want.', link: '/charts/guides/personalise', kind: 'guide' },
  { title: 'Automations', text: 'When the digest is made, and what it is asked.', link: '/charts/guides/automations', kind: 'guide' },
]" />
