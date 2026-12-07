---
title: Let the owner allow a repair
type: guide
description: "Add an alive proof and a repair to a chart; the owner allows it once, sees each use in the journal, and takes it back with one command."
---

# Let the owner allow a repair

A chart can say how to tell that it still works, and what to try when it does not. The owner decides, repair by repair, which ones may run without asking.

## 1. Say how to tell it still works

An `alive` proof is read on a period. This one checks every hour that the morning brief ran in the last 26 hours, and names the repair to try.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive/0 -->
```json [chart.json: proofs.alive]
(drawn from the example)
```

## 2. Declare the repair

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs/0 -->
```json [chart.json: repairs]
(drawn from the example)
```

The kind comes from a [closed list](/charts/concepts/repairs#the-kinds); its arguments name only what the chart declares, never a value or a secret. `alta lint` checks both.

This kind, `automation.rerun`, is always asked: a run may cost a model call. A restart of a service the chart owns (`service.restart`), pulling a model (`model.pull`) and recovering the runtime (`runtime.recover`, done by the adapter of the [runtime](/runtimes/) the chart runs on) may be allowed in advance.

## 3. What the owner sees

The machine has one repair policy. Under `auto` (the default), a safe repair (a restart, a model download, a recovery of the runtime) runs by itself and is reported; every other one is asked. Under `ask`, every repair is asked unless the owner allowed it in advance. A part may say `"repair": "ask"` to be more careful than the machine.

At install, the plan lists the chart's repairs, each with an unticked box when it may be allowed. Later, from a terminal:

```sh [Terminal]
alta repairs policy
alta repairs policy ask
alta repairs list
alta repairs grant alta-os restart-ollama
alta repairs log
alta repairs revoke alta-os restart-ollama
alta repairs pause
alta repairs resume
```

Each command goes through the machine's server, with its token in `WORLD_TOKEN`. `alta repairs policy auto|ask` writes the `repair` line of `~/.config/alta/system.toml` and nothing else; `alta repairs list` shows each repair's class and the policy that applies to it. A grant holds until it is revoked; a new version of the chart that changes the repair voids it.

## 4. What happens on the machine

The guard loop reads the proofs every 5 minutes. When one fails, it runs a repair the policy allows (a safe one under `auto`, a granted one under `ask`) only if the machine switch is on (`allow_repair = true` in `~/.config/alta/system.toml`, shown by `alta repairs policy`), then reads the proof again. Everything else is asked. Each decision is one line of the journal.

<NextSteps :items="[
  { title: 'Repairs and grants', text: 'Backoff, caps, give up, who does what.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta repairs', text: 'Every subcommand and option.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
