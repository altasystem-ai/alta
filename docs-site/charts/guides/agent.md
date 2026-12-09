---
title: Package an agent
type: guide
description: "An agent chart end to end: a mind and a channel it needs, the agent and what it may do, a daily schedule, the proofs and a repair."
---

# Package an agent

This guide walks through a real agent chart: a morning brief that writes to its owner on Telegram every day at the hour they choose. The whole folder is in the repository's examples.

```text
morning-brief/
  chart.json                              what the chart is and what it needs (the schedule too)
  README.md                               what the owner reads first
  agents/brief/SOUL.md                    who the agent is
  agents/brief/IDENTITY.md                its name and voice
  agents/brief/AGENTS.md                  what it does
  automations/morning-brief.message.md    what it is asked each morning
```

## 1. Start from the skeleton

```sh [Terminal]
alta chart new morning-brief --kind agent
```

## 2. What it needs

A mind to think with, and a channel that can write first (`push`). You do not name Claude or Telegram: the owner's own choices are reused, and the engine adds the accounts to connect. See [Needs](/charts/concepts/needs).

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

## 3. The choices

The owner picks an hour. A value is for what is the chart's own, never to pick a provider.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

## 4. The agent and what it may do

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

`"need:mind"` gives the agent the mind bound to that need, `"need:channel"` its channel. Its tools are listed: everything else is denied.

## 5. The schedule

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

An automation is created off. A part turns it on, after the owner's yes.

## 6. The parts, in order

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

## 7. The proofs and a repair

`ready` says the channel works (`{ "type": "need", "id": "channel" }`, the proof of whichever provider is bound) and the schedule is on; `alive` checks every hour that the brief ran in the last 26 hours, and offers a repair. See [say how your chart repairs itself](/charts/guides/repairs).

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

## 8. Lint, look, install

```sh [Terminal]
alta lint morning-brief
alta template morning-brief --values values.json --bind mind=local
alta install morning-brief --values values.json
```

`values.json` holds the owner's answers, for example `{ "hour": "06:45" }`; `--bind` picks a provider for a need, as the owner's "change" does. `alta install` prints the plan; add `--yes` to run it.

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Anatomy of a chart', text: 'Every section, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
]" />
