---
title: Proofs
type: concept
description: "How the machine shows a chart is installed, ready and still alive: read-only checks that never return a secret."
---

# Proofs

A proof is a read-only [check](/reference/standards/checks) the machine runs. Proofs exist because a program that exits without an error proves nothing: a part is done, and a chart is working, only when a check read on the machine says so. A chart has three kinds, for three questions.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

| | The question | When it is read | What a failure means |
|---|---|---|---|
| `installed` | Are the files and programs there? | after each part is applied | the install is not finished |
| `ready` | Does it work once, end to end? | at the end of the install; the release is `Ready` when all pass | the install is not finished |
| `alive` | Does it still work? | on a period (`every`), by the guard loop | after `grace` failures in a row: the proof is `Drifted` and an incident opens |

An incident names the [repairs](/charts/concepts/repairs) the proof lists in `repair`. A proof without one asks the owner.

## The rules that bite

- **`ready` is required**, and not empty, for the kinds `agent`, `team` and `module` (<ErrorRef id="chart.proof-ready" />).
- **`every`** is a duration (`"5m"`, `"1h"`, `"26h"`): at least `5m`, `15m` when absent. **`grace`** is 2 when absent (<ErrorRef id="chart.alive-every" />).
- **An `alive` check costs nothing**: no model call, and no network beyond `127.0.0.1` and the tools' own status commands (<ErrorRef id="chart.alive-cost" />).
- **`part`** names the part an `alive` proof watches, so that a failure nothing repairs offers that part's step again (<ErrorRef id="chart.alive-part" />).
- **Several checks in one proof**: `{ "type": "all", "of": [ … ] }` holds when each of its 1 to 16 checks holds.
- **The proof of a provider** is `{ "type": "need", "id": "<need id>" }`: Claude signed in, Telegram paired, whichever provider the owner bound.

## What a check may read

A check reads: is a program on the path, is an agent there, is a channel paired, has an automation run in the last hours, does a service answer on its port. It never returns what it read, never reads a secret, and never changes anything. The check types are a [closed list](/reference/standards/checks): a chart cannot add one.

## Why the run alone proves nothing

A program can exit 0 and leave nothing behind. Only the proof turns a part green, and only a passing proof ends an incident.

<NextSteps :items="[
  { title: 'Repairs and standing grants', text: 'What happens when an alive proof fails.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'Conditions', text: 'The states a release can be in.', link: '/charts/concepts/conditions', kind: 'concept' },
  { title: 'Check types', text: 'Every check a proof may name, with its arguments.', link: '/reference/standards/checks', kind: 'reference' },
]" />
