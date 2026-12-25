---
title: Parts
type: concept
description: "The changes a chart makes, in order: each one names an action from a closed list, shows a plan, is proven by a check, and says how it is undone."
---

# Parts

A part is one change on the machine: create an agent, turn on an automation, install a program. Parts exist so that an install is a list of small steps the owner can read, each one proven and each one undone on its own. A part names an action from the [closed list of executors](/reference/standards/executors), never a command of its own.

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

## Plan, apply, check

| | What happens | Writes |
|---|---|---|
| **Plan** | The action reads the live state and says what it would write and how it is undone; values are resolved to literals | nothing |
| **Apply** | The action runs, exactly as planned, after the owner's yes on that plan | yes |
| **Check** | The part's `proof` is read on the machine | nothing |

A part is done when its proof passes, not when its program exits. A part whose action writes needs at least one proof (<ErrorRef id="chart.part-proof" />).

## What each field does

| Field | Meaning |
|---|---|
| `id` | Its name in the chart: a lowercase letter, then lowercase letters, digits or `-` |
| `do` | The executor, from the closed list (<ErrorRef id="chart.part-executor" />) |
| `args` | Its arguments: literals, or `"$<value>"` for a [value](/charts/concepts/values). Never a secret |
| `requires` | What must be done first: a part (`"agent"`), a sign-in (`"signin:<id>"`) or a need (`"need:<id>"`) |
| `when` | The part exists only for some answers to a value, or some providers of a need |
| `host` | The part exists only on some machines: `local`, `hosted`, `hosted-free` or `hosted-paid` |
| `resources` | What this part asks of the machine, beyond the chart's own `resources` |
| `undo` | How the part is taken back (below) |
| `repair` | `"ask"`: a repair of what this part installed always asks the owner first |
| `proof` | The read-only checks that show the part is done |
| `title` | Optional: the words of its step. Without it, the executor names the step |

## Order

Parts run with `requires` first, then in the order of the list, one at a time on a machine. `"need:<id>"` waits until the provider bound to that need is connected. A cycle is refused (<ErrorRef id="chart.part-cycle" />).

## Undo

`undo` says how the part is taken back. It may not promise more than its executor can do (<ErrorRef id="chart.part-undo" />).

| `undo` | What it means |
|---|---|
| `"auto"` | the action knows its inverse |
| `"archive"` | what the part created is moved to `~/.local/share/archive/<date>/alta-charts/<chart id>/` (under `spaces/<space>/` for a space other than `default`); nothing is deleted |
| `"command"` | a command the plan shows |
| `"none"` | the plan says, before the yes, that it cannot be undone |

`alta uninstall` runs each undo in reverse order, then archives the release record.

## Jobs

Some actions take minutes (pulling a model). They run as a job that survives a page reload. After a restart of the server, a job whose end was not seen is reported as unknown, never as done.

<NextSteps :items="[
  { title: 'Proofs', text: 'What a check may read, and what it never returns.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'Executors', text: 'Every action a part may name.', link: '/reference/standards/executors', kind: 'reference' },
  { title: 'Every field of a part', text: 'The generated field reference.', link: '/reference/standards/chart#part', kind: 'reference' },
]" />
