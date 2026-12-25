---
title: Proofs
type: concept
description: "How the machine shows a chart is installed, ready and still alive: read-only checks that never return a secret."
---

# Proofs

A proof is a read-only [check](/reference/standards/checks) the machine runs. Proofs exist because a program that exits without an error proves nothing: a part is done, and a chart is working, only when a check read on the machine says so.

**The engine writes most of them.** Each agent, automation, MCP server and need of a chart is checked with nothing to write. `checks` adds what only the author can know:

<!-- example: examples/chart-agent/morning-brief/chart.json#/checks -->
```json [chart.json: checks]
(drawn from the example)
```

| A check has one of | It holds when |
|---|---|
| `automation`, with `late` | the last run that was due did start, `late` after its time at most |
| `file` | this file, `~/…`, is there |
| `url` | this address of the machine, `http://127.0.0.1:<port>/…`, answers |

`run` names the automation that may put it right: it is always offered, never run alone.

## Three moments

A proof is read at one of three moments, for three questions:

| | The question | When it is read | What a failure means |
|---|---|---|---|
| `installed` | Are the files and programs there? | after each part is applied | the install is not finished |
| `ready` | Does it work once, end to end? | at the end of the install; the release is `Ready` when all pass | the install is not finished |
| `alive` | Does it still work? | on a period (`every`), by the guard loop | after `grace` failures in a row: the proof is `Drifted` and an incident opens |

## Proofs of its own

`extensions["ai.altasystem.engine"].proofs` takes any check of the [closed list](/reference/standards/checks), under `installed`, `ready` or `alive`. This one looks at a service every five minutes:

```json [chart.json: extensions → ai.altasystem.engine → proofs]
"proofs": {
  "alive": [
    { "id": "notes-up", "every": "5m", "check": { "type": "service", "id": "notes" }, "repair": ["restart-notes"] }
  ]
}
```

An incident names the [repairs](/charts/concepts/repairs) the proof lists in `repair`. A proof without one asks the owner.

The rules that bite:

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
