---
title: Anatomy of a chart
type: concept
description: "A chart is a folder: chart.json and the files it names. What each section of chart.json is for, and which ones each kind needs."
---

# Anatomy of a chart

A chart is a folder named after its `id`: `chart.json` and the files it names (an agent's `SOUL.md`, an automation's message, a module's scripts). It never holds code the engine runs. This is a full agent chart, a morning brief that writes to its owner on Telegram:

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## The sections

| Section | What it says | Page |
|---|---|---|
| `schema`, `id`, `version`, `kind` | Which standard, which chart, which version (semver), which kind | below |
| `title`, `summary`, `author`, `license`, `price` | What the owner reads before anything else, in English and French | [trust](/charts/concepts/trust) |
| `origin`, `source` | Who made it, and the commit and digest it is pinned to | [trust](/charts/concepts/trust) |
| `support`, `resources` | The systems it runs on, and the smallest machine it needs | below |
| `requires` | The charts it builds on, with version ranges | [dependencies](/charts/concepts/dependencies) |
| `capabilities` | What the owner's server must allow (`install`, `setup`, `ask`) | [trust](/charts/concepts/trust) |
| `values` | What the owner chooses | [values](/charts/concepts/values) |
| `signins` | The accounts to connect | [sign-ins](/charts/concepts/sign-ins) |
| `agents`, `skills`, `automations`, `services`, `hooks` | What the chart adds | [field reference](/reference/standards/chart) |
| `parts` | The changes, in order, each with its undo and its proof | [parts](/charts/concepts/parts) |
| `proofs` | How the machine shows it is installed, ready and still alive | [proofs](/charts/concepts/proofs) |
| `repairs` | Fixes the owner may allow in advance | [repairs](/charts/concepts/repairs) |

## Kinds

`agent`, `team`, `module`, `package`, `skill` and `system` add something to the machine through their parts. `content` is data only: no parts, no capability, nothing run on the machine; it carries data for an app in its `extensions` under the app's id (`extensions["<app id>"]`), which the app documents and checks. An app that does not read an extension leaves it out and says so.

## Support and resources

`support.platforms` lists the systems the author has really run it on; anything else is a note, not a promise. `resources` asks for cores, memory, disk or a GPU. The owner's machine is measured, never guessed: a choice too big for it is greyed, with the reason.

<!-- example: examples/chart-agent/morning-brief/chart.json#/resources -->
```json [chart.json: resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Values', text: 'What the owner chooses, and how a chart refers to it.', link: '/charts/concepts/values', kind: 'concept' },
  { title: 'Every field of chart.json', text: 'The generated field reference.', link: '/reference/standards/chart', kind: 'reference' },
]" />
