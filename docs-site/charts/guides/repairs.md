---
title: Say how your chart repairs itself
type: guide
description: "Add an alive proof and a repair to a chart: what is safe is fixed without asking and reported, the rest is always asked, and the owner sees both at install."
---

# Say how your chart repairs itself

A chart can say how to tell that it still works, and what to try when it does not. On the owner's machine the guard fixes by itself what is safe, then says what it did; everything else is asked. The owner reads both at install, before saying yes.

## 1. Say how to tell it still works

An `alive` proof is read on a period. This one, from Alta's own chart, checks every 5 minutes that the Ollama service runs, names the repair to try, and names the part it watches.

<!-- example: docs-site/.generated/charts/alta-os.json#/proofs/alive/0 -->
```json [alta-os chart.json: proofs.alive]
(drawn from the CLI)
```

`part` says which part of the chart the proof watches: a failure the guard cannot fix offers that part's step again.

## 2. Declare the repair

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs/0 -->
```json [alta-os chart.json: repairs]
(drawn from the CLI)
```

The kind comes from a [closed list](/charts/concepts/repairs#the-kinds); its arguments name only what the chart declares, never a value or a secret. `alta lint` checks both. Give it a `title` in English and French when the kind's own words are not clear enough.

Each kind has a class, in code; a chart cannot change it:

| Class | What | Runs by itself |
|---|---|---|
| `safe` | puts back something the chart owns, nothing typed, nothing paid, nothing removed: restart a service it owns (`service.restart`), download its model again (`model.pull`), recover the runtime (`runtime.recover`) | yes, then reported |
| `person` | a person must type, choose or look: sign in again, pair a device, apply a part again | never: asked |
| `money` | may cost money or a model call: run an automation again (`automation.rerun`) | never: asked |
| `data` | removes or writes over the owner's data | never: asked |

## 3. Keep a part asked

A part tuned by hand can be more careful than the machine, never less. With `"repair": "ask"` on the part, every repair of a proof that names it is asked, even a safe one:

```json [chart.json: parts]
{ "id": "schedule", "do": "automation.enable", "args": { "key": "morning-brief" }, "requires": ["agent"], "repair": "ask" }
```

## 4. What the owner sees at install

The consent step says it in one block, in the owner's language. `alta template` prints the same block:

```sh [Terminal]
alta template ./my-chart
```

```text [alta template]
repairs (policy auto, the default):
  Fixed without asking, and reported:
  - Restart Ollama
  Always asked:
  - Run morning-brief again: it may cost money.
```

`alta template --json` gives each repair with its `class`, `alone` (it runs by itself) and `asked` (why not).

## 5. What happens on the machine

The installer turns automatic repair on: it writes `allow_repair = true` in `~/.config/alta/system.toml`, on a Mac and on a hosted machine alike. Every 5 minutes the guard reads the proofs. When one fails, it runs the first safe repair of the proof's list and reads the proof again: three tries per repair, then the next one, then it gives up and asks. Only the proof passing again counts as fixed. Each repair, each question and each stop is one line of the journal.

The owner keeps the last word:

```sh [Terminal]
alta repairs policy          # the policy and the machine switch
alta repairs policy ask      # ask before every repair
alta repairs list            # the repairs of each installed chart
alta repairs pause           # stop every automatic repair now
alta repairs resume
alta repairs log             # what was repaired, asked or given up
```

`alta repairs policy ask` writes `repair = "ask"` in `system.toml` (that line and nothing else) and asks before every repair; `alta repairs grant <chart> <repair>` then lets one safe repair run without a question. `allow_repair = false` turns automatic repair off; the installer never writes over it.

<NextSteps :items="[
  { title: 'Repairs and grants', text: 'Classes, backoff, caps, give up, who does what.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta repairs', text: 'Every subcommand and option.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
