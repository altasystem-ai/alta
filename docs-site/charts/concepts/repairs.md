---
title: Repairs and standing grants
type: concept
description: "Fixes a chart may offer from a closed list, the owner's standing yes for each one, and how the guard loop tries them, backs off and gives up."
---

# Repairs and standing grants

A repair is a named fix for the day an `alive` proof of a chart fails: restart a service, pull a model again. Repairs exist so that a machine puts back what broke without waiting for its owner, and without a chart being able to do more than the closed list allows.

The engine repairs what it put there with nothing to write: an agent, an automation, an MCP server. A chart adds its own in `extensions["ai.altasystem.engine"].repairs`.

Under the machine's policy `auto` (the default, `alta repairs policy`) the guard fixes by itself, then reports, a repair of the class `safe`; every other repair is asked. Under `ask` every repair is asked, until the owner allows it in advance. That standing yes is a **grant**.

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/repairs -->
```json [alta-os chart.json: repairs]
(drawn from the CLI)
```

## The kinds

<!--@include: @/.generated/charts/repair-kinds.en.txt-->

Signing in again, pairing a device, applying a part again or anything that asks for more rights can never be allowed in advance.

One thing comes back without a declared repair. Under `auto`, when a skill or an automation a part created is missing, the guard applies that part again by itself, once in 24 hours. An automation that calls a model is asked instead, and so is anything that was changed rather than removed.

## A grant

- **Explicit.** One repair at a time, with `alta repairs grant <chart> <repair>`. Nothing is granted at the start, Alta's own charts included. A chart's `suggest` only says that its author advises the grant: it gives nothing.
- **Scoped.** One repair of one chart. If a new version changes that repair or its target, the grant is void and the owner is told.
- **Safe kinds only.** Only a repair of the class `safe` may be granted. Under `auto` it already runs by itself, so a grant matters under `ask`.
- **Never expires** until the owner revokes it: `alta repairs revoke <chart> <repair>`. `alta repairs pause` stops every automatic repair at once; `alta repairs resume` starts them again.
- **Logged.** Each use and each refusal is one line of the Guardian's journal (`alta repairs log`): no value, no output of the program.
- **Machine switch.** The guard runs a repair only when `~/.config/alta/system.toml` says `allow_repair = true`. The installer writes it, on a Mac and on a hosted machine; `allow_repair = false` turns every automatic repair off and is never written over. `alta repairs policy` shows it, read from that file. Without it, every repair is asked.

## One incident

1. The proof fails, `grace` times in a row: an incident opens.
2. The first allowed repair of the proof's list (safe under `auto`, granted under `ask`) runs at once. If the proof still fails, it runs again after 1 minute at least, then after 5 more minutes at least: the guard decides at its rounds, every five minutes.
3. Then the next repair of the list, the same way.
4. The proof passes: the incident closes. Only the proof decides, never the program's exit code.
5. Nothing left to try: the guard gives up. The journal says `gave-up`, the proof is shown degraded with the reason `RepairGaveUp`, and the owner is asked once. Then each repair is tried once more every 6 hours, as long as the proof fails: the owner may be away, and what stood in the way may have gone. The owner can also ask for it at once with `alta repairs again <chart> <repair>`.

Three limits stop automatic repairs until the owner looks:

| Limit | Value |
|---|---|
| Daily cap | 6 runs of one repair of one chart in 24 hours; 3 for `runtime.settings` and `disk.clean`, 2 for `runtime.rollback`, 1 for `automation.rerun` |
| Flapping | 3 incidents of the same proof in 24 hours: that proof is no longer repaired automatically (`RepairFlapping`) |
| Circuit breaker | 20 automatic runs on the machine in 24 hours: every automatic repair is paused (`RepairsPaused`) |

## Who does what

| Who | Does |
|---|---|
| The guard loop | Reads the proofs, decides, runs only allowed repairs, writes the journal. A script, no model; it works when the agents are down. |
| The Guardian | Tells the owner what was repaired, asks for the rest, may suggest a grant. It never gives one and never runs a repair. |
| The owner | Gives, sees and takes back every grant. |

<NextSteps :items="[
  { title: 'Declare repairs', text: 'Watch a file or a server, and add a repair.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Conditions', text: 'The states a part, a proof and a release can be in.', link: '/charts/concepts/conditions', kind: 'concept' },
  { title: 'alta repairs', text: 'The command, its subcommands and options.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
