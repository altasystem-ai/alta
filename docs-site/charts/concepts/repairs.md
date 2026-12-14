---
title: Repairs and standing grants
type: concept
description: "Fixes a chart may offer from a closed list, the owner's standing yes for each one, and how the guard loop tries them, backs off and gives up."
---

# Repairs and standing grants

When an `alive` proof fails, a chart may offer repairs from a closed list. Under the machine's policy `auto` (the default, `alta repairs policy`) the guard fixes by itself, then reports, a repair of the class `safe`; every other repair is asked. Under `ask` every repair is asked, until the owner allows it in advance. That standing yes is a **grant**.

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs -->
```json [alta-os chart.json: repairs]
(drawn from the CLI)
```

## The kinds

<!--@include: @/.generated/charts/repair-kinds.en.txt-->

Signing in again, pairing a device, applying a part again or anything that asks for more rights can never be allowed in advance.

## A grant

- **Explicit.** One box per repair, unticked, on the install plan or later with `alta repairs grant <chart> <repair>`. Every box starts unticked, Alta's own charts included. A chart's `suggest` only adds the words "suggested by the author".
- **Scoped.** One repair of one chart. If a new version changes that repair or its target, the grant is void and the owner is told.
- **Never expires** until the owner revokes it: `alta repairs revoke <chart> <repair>`. `alta repairs pause` stops every automatic repair at once; `alta repairs resume` starts them again.
- **Logged.** Each use and each refusal is one line of the Guardian's journal (`alta repairs log`): no value, no output of the program.
- **Machine switch.** The guard runs a repair only when `~/.config/alta/system.toml` says `allow_repair = true`. The installer writes it, on a Mac and on a hosted machine; `allow_repair = false` turns every automatic repair off and is never written over. `alta repairs policy` shows it, read from that file. Without it, every repair is asked.

## One incident

1. The proof fails, `grace` times in a row: an incident opens.
2. The first allowed repair of the proof's list (safe under `auto`, granted under `ask`) runs at once; if the proof still fails, again 1 minute later, then 5 minutes after that.
3. Then the next repair of the list, the same way.
4. The proof passes: the incident closes. Only the proof decides, never the program's exit code.
5. Nothing left to try: the release is `Drifted` with the reason `RepairGaveUp`, and the owner is asked once.

Daily caps and a flapping proof (three incidents in a day), both counted per chart instance, and a machine-wide circuit breaker stop automatic repairs until the owner looks.

## Who does what

| Who | Does |
|---|---|
| The guard loop | Reads the proofs, decides, runs only allowed repairs, writes the journal. A script, no model; it works when the agents are down. |
| The Guardian | Tells the owner what was repaired, asks for the rest, may suggest a grant. It never gives one and never runs a repair. |
| The owner | Gives, sees and takes back every grant. |

<NextSteps :items="[
  { title: 'Declare repairs', text: 'Add an alive proof and a repair to a chart.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'alta repairs', text: 'The command, its subcommands and options.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
