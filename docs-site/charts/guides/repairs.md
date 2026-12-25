---
title: Declare repairs
type: guide
description: "Add an alive proof and a repair to a chart, check both with alta lint, and read what the owner's machine fixes without asking and what it always asks."
---

# Declare repairs

By the end of this page, a chart has an `alive` proof and a repair for it, `alta lint` accepts both, and `alta template` shows which repairs the owner's machine runs without asking and which it always asks.

A repair is a fix from a closed list, tried when an `alive` proof fails. On the owner's machine the guard runs by itself what is safe, then reports it. Everything else is asked.

<Prereqs time="15 minutes">

- A chart with an automation and its part, that passes `alta lint`. This page uses the `morning-brief` chart of [Package an agent](/charts/guides/agent): its automation is `morning-brief`, its part is `schedule`. That guide already writes the proof and the repair of steps 1 and 2; in another chart, write them with its own names.
- [Proofs](/charts/concepts/proofs): what `installed`, `ready` and `alive` answer.

</Prereqs>

<Steps>

<Step title="Say how to tell it still works" id="alive">

Add an `alive` proof to `proofs`. This one reads, every hour, that the automation ran in the last 26 hours:

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive -->
```json [chart.json: proofs.alive]
(drawn from the example)
```

| Field | What it says |
|---|---|
| `check` | a read-only [check](/reference/standards/checks) that costs nothing: no model call, no network beyond the machine |
| `every` | how often the proof is read: `5m` at least, `15m` when absent |
| `repair` | the ids of the repairs to try, in order |
| `part` | the part the proof watches: a failure nothing repairs offers that part's step again |
| `title` | what the proof proves, in English and French |

```sh [Terminal]
alta lint morning-brief
```

While the chart has no `repairs`, the first line starts with `FAIL`: <ErrorRef id="repair.proof" />, with the detail `rerun is not a repair of this chart`. The next step declares it.

</Step>

<Step title="Declare the repair" id="repair">

Add `repairs`, with the id the proof names:

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs -->
```json [chart.json: repairs]
(drawn from the example)
```

`kind` comes from a [closed list](/charts/concepts/repairs#the-kinds). `args` name only what the chart declares, here its automation, as literals: never a value reference, never a secret. Add a `title` in English and French when the kind's own words are not clear enough.

This kind runs the executor `automation.run`, whose capability is `ask`. Write `"capabilities": ["ask", "install"]`, then check again:

```sh [Terminal]
alta lint morning-brief
```

The first line starts with `ok` and the last one counts `0 errors`.

</Step>

<Step title="Read what the owner sees" id="owner">

The consent step says in one block what the chart repairs by itself and what is always asked. `alta template` prints the same block at the end of the plan, and installs nothing:

```sh [Terminal]
alta template morning-brief
```

```text [alta template]
repairs (policy auto, the default):
  Always asked:
  - Run morning-brief again: it may cost money.
  - Sign in to Claude again: a person must act.
  - Reconnect Telegram: a person must act.
  - Pair Telegram again: a person must act.
```

The first line under `Always asked` is the repair of this chart. The others come from the providers bound to its needs, here Claude and Telegram, and change with them: a chart does not write them.

`alta template --json` gives each repair with its `class`, `alone` (it runs by itself) and `asked` (why not).

</Step>

</Steps>

## Which repairs run without asking {#classes}

Each kind has a class, fixed in the engine. A chart cannot change it:

| Class | What | Runs by itself |
|---|---|---|
| `safe` | puts back something the chart owns, nothing typed, nothing paid, nothing of the owner's removed: restart a service it owns (`service.restart`), download its model again (`model.pull`), recover the runtime (`runtime.recover`), put the engine's rules back in the main agent's instructions (`instructions.restore`), give Alta's own automations their new text (`automations.follow`), link Alta to the runtime again (`runtime.link`), put the runtime back to the last version that worked (`runtime.rollback`), give the runtime back the last settings it could read (`runtime.settings`), remove the temporary files and caches programs make again when the disk is almost full (`disk.clean`), start a channel again when it gave up after an Internet outage (`channel.reconnect`) | yes, then reported |
| `person` | a person must type, choose or look: sign in again, pair a device, apply a part again | never: asked |
| `money` | may cost money or a model call: run an automation again (`automation.rerun`) | never: asked |
| `data` | removes or writes over the owner's data (no kind of the list has this class yet) | never: asked |

A `safe` repair looks like this one, from Alta's own chart. The proof checks every 5 minutes that the Ollama service runs, while the embeddings need is bound to Ollama (`when`). The repair restarts that service, which the chart owns:

<!-- example: docs-site/.generated/charts/alta-os.json#/proofs/alive/0 -->
```json [alta-os chart.json: proofs.alive]
(drawn from the CLI)
```

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs/0 -->
```json [alta-os chart.json: repairs]
(drawn from the CLI)
```

In the block of `alta template`, a `safe` repair is listed under `Fixed without asking, and reported:`. `suggest` changes nothing to that: under the policy `ask`, it adds the words "suggested by the author" beside the box the owner may tick.

## Keep a part asked {#ask}

A part can be more careful than the machine, never less. With `"repair": "ask"` on the part, every repair of a proof that names it is asked, even a safe one:

```json [chart.json: parts]
{ "id": "schedule", "do": "automation.enable", "args": { "key": "morning-brief" }, "requires": ["agent"], "repair": "ask" }
```

A `safe` repair of that proof then moves under `Always asked:`, with the words `its part is always asked`. Any other value than `"ask"` is refused (<ErrorRef id="chart.part-repair" />).

## What happens on the owner's machine

The installer of Alta OS turns automatic repair on: it writes `allow_repair = true` in `~/.config/alta/system.toml`, on a Mac and on a hosted machine alike, and never writes over a value already there.

A guard job runs every 5 minutes and reads each `alive` proof on its own period. After two failures in a row, an incident opens. The guard runs the first allowed repair of the proof's list and reads the proof again: three tries per repair, then the next one, then it gives up and asks the owner.

One thing comes back with no declared repair: a skill or an automation a part created and that is now missing is put back once in 24 hours ([Repairs and grants](/charts/concepts/repairs)).

Only the proof passing again counts as fixed. Each repair, each question and each stop is one line of the journal.

The owner sets the rest with `alta repairs`, on a machine where [Alta OS](/start/alta-os) runs:

| Command | What it does |
|---|---|
| `alta repairs policy` | shows the policy and the machine switch |
| `alta repairs policy ask` | asks before every repair: writes `repair = "ask"` in `system.toml`, that line and nothing else |
| `alta repairs list` | lists the repairs of each installed chart, with the class of each |
| `alta repairs grant <chart> <repair>` | under `ask`, lets one `safe` repair run without a question; `alta repairs revoke` takes it back |
| `alta repairs again <chart> <repair>` | tries again a repair that stopped, without waiting for the next day; the pages of System have the same button |
| `alta repairs pause`, `alta repairs resume` | stops every automatic repair at once, starts them again |
| `alta repairs log` | shows what was repaired, asked or given up |

`allow_repair = false` in `system.toml` turns automatic repair off.

## If alta lint refuses the chart

`alta lint morning-brief --json` gives the validator's full message for each problem.

| Rule | What it found | Fix |
|---|---|---|
| <ErrorRef id="repair.proof" /> | an `alive` proof names a repair the chart does not declare | declare it in `repairs`, or fix the id |
| <ErrorRef id="chart.capabilities" /> | `capabilities` differs from what the repair's executor needs | list exactly what the message gives, here `["ask", "install"]` |
| <ErrorRef id="repair.kind" /> | a kind that is not in the closed list | pick one of the kinds the detail line prints |
| <ErrorRef id="repair.target" /> | `args` names an automation, a service or a model this chart does not declare | name one the chart declares |
| <ErrorRef id="repair.args" /> | a value reference such as `$hour`, or a secret, in `args` | write a literal |
| <ErrorRef id="chart.alive-every" /> | `every` under `5m`, or not a duration | write `5m` or more |
| <ErrorRef id="chart.alive-part" /> | `part` names no part of the chart; with repairs and no `part`, a warning | name the part the proof watches |
| <ErrorRef id="external.undeclared" /> | in a chart with no need for a mind, `automation.rerun` counts as reaching the network | declare what the detail line asks for: [Declare online services](/charts/guides/declare-services) |

<NextSteps :items="[
  { title: 'Repairs and grants', text: 'Classes, backoff, caps, give up, who does what.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'Proofs', text: 'installed, ready and alive, and the rules of each.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta repairs', text: 'Every subcommand and option.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
