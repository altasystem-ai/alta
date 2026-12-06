---
title: Proofs
type: concept
description: "How the machine shows a chart is installed, ready and still alive: read-only checks that never return a secret."
---

# Proofs

A proof is a read-only [check](/reference/standards/checks) the machine runs. A chart has three kinds, for three questions.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

| | The question | When it is read |
|---|---|---|
| `installed` | Is it on the machine? | after the parts |
| `ready` | Does it work now? | at the end of the install; the release is `Ready` when all pass |
| `alive` | Does it still work? | on a period (`every`), by the guard loop |

An `alive` proof that fails `grace` times in a row opens an incident: it names the [repairs](/charts/concepts/repairs) that may be tried. Without one, the owner is asked.

## What a check may read

A check reads: is a program on the path, is an agent there, is a channel paired, has an automation run in the last hours, does a service answer on its port. It never returns what it read, never reads a secret, and never changes anything.

## Why the run alone proves nothing

A program can exit 0 and leave nothing behind. Only the proof turns a part green, and only a passing proof ends an incident.

<NextSteps :items="[
  { title: 'Repairs and grants', text: 'What happens when an alive proof fails.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'Conditions', text: 'The states a release can be in.', link: '/charts/concepts/conditions', kind: 'concept' },
]" />
