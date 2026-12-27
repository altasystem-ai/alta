---
title: Personalise a chart
type: guide
description: "Let an agent ask the owner what they want from your chart, in a conversation that opens once it is installed, and have your automations follow the answer."
---

# Personalise a chart

By the end of this page, your chart opens a conversation once it is installed: an agent asks the owner what they want from it, keeps the answer, and every automation of the chart follows it.

A chart is set up at two moments. **Before the install**, a form asks the few things that must be fixed: what to connect (`needs`), at what time (`questions`). **After it**, an agent asks about the work itself: what a brief talks about, what it leaves out, its tone. Those questions are easier to answer in a conversation, once there is something to try.

<Prereqs time="10 minutes">

- The `alta` command: [Install the CLI](/start/install).
- A chart with an automation: [Automations](/charts/guides/automations). Here it is `reading-digest`.

</Prereqs>

<Steps>

<Step title="Write what the agent should learn" id="about">

Create a text file in the chart. It is written for the agent, in English, 4,000 characters at most, and says three things: what the chart does by default, what to learn from the owner, what to offer to try.

<!-- example: examples/chart-module/reading-digest/personalize/about.md -->
```md [personalize/about.md]
(drawn from the example)
```

It is no list of questions to read out: the agent asks two or three of them in its own words, and skips what it already knows.

</Step>

<Step title="Name the file in the chart" id="declare">

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.output/personalize -->
```json [chart.json: extensions → ai.altasystem.output → personalize]
(drawn from the example)
```

The machine's main agent holds the conversation. To give it to an agent of the chart, add `"agent": "<its id>"`; its tools must allow `fs.read` and `fs.write`.

```sh [Terminal]
alta lint reading-digest
```

</Step>

<Step title="Leave out the questions the conversation replaces" id="one-source">

What the owner says is kept in one file, the chart's **preferences**: `~/.local/share/alta/preferences/reading-digest.md`. The agent writes a draft, and Alta checks it after its answer: it is kept, or given back to the agent with what is wrong. Each automation of the chart is told to follow that file first, so its prompt needs no change. Remove any question that asks the same thing: two sources end up saying two things.

Keep the question that sets the hour (`"schedule": { "daily": "$at" }`). The owner can ask for another hour in the conversation too: Alta changes the answer to that question and the automation together.

A chart that makes a page, a message or a speech declares its sections too, so that the owner can add, remove and move them: [What a chart makes](/charts/guides/output).

</Step>

</Steps>

## What the owner sees

- The conversation opens as soon as the chart is installed, once. Without an answer, the chart works with its defaults.
- The chart's page shows what it makes and what is asked of it, to change by hand or by talking about it again, and a way back to the defaults.
- On a runtime without conversations, none opens. The defaults, the file and the page work the same.

Every rule: [Personalisation](/reference/advanced/specs/alta-chart-extensions-0.2#_9a-personalisation) in the standard.

<NextSteps :items="[
  { title: 'What a chart makes', text: 'The sections of a page, a message or a speech, which the owner can change.', link: '/charts/guides/output', kind: 'guide' },
  { title: 'Automations', text: 'The scheduled work that follows the preferences.', link: '/charts/guides/automations', kind: 'guide' },
]" />
