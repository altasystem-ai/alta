---
title: Declare repairs
type: guide
description: "What the engine repairs by itself, how to watch a file or a server of the chart, and how to read what is fixed without asking and what is always asked."
---

# Declare repairs

By the end of this page, a chart watches a file and a server of its own, has a repair for the server, and `alta template` shows which repairs the owner's machine runs without asking and which it always asks.

A repair is a fix from a closed list, tried when an `alive` proof fails. On the owner's machine the guard runs by itself what is safe, then reports it. Everything else is asked.

<Prereqs time="10 minutes">

- A chart with an agent that passes `alta lint`. This page uses the `morning-brief` chart of [Package an agent](/charts/guides/agent).
- [Proofs](/charts/concepts/proofs): what `installed`, `ready` and `alive` answer.

</Prereqs>

<Steps>

<Step title="See what is already repaired" id="already">

An agent, an automation, an MCP server or a need is checked and repaired with nothing to write. The end of the plan says how:

```sh [Terminal]
alta template morning-brief --values values.json
```

This page is for what the engine cannot guess: a file the agent must keep, a server the chart brings.

</Step>

<Step title="Watch a file" id="file">

A check of the short format looks at a file, an address of the machine or the lateness of an automation. `run` names the automation that may put it right:

```json [chart.json: checks]
"checks": {
  "archive": {
    "title": { "en": "The archive of the briefs is there", "fr": "L'archive des points est là" },
    "file": "~/Briefs/index.md",
    "run": "morning"
  }
}
```

Running an automation may cost a model call: it is offered to the owner, never done alone.

</Step>

<Step title="Say how to tell a server still works" id="alive">

The rest goes in the engine's extension. A chart that brings a server declares it in `services`, with an `alive` proof that reads it every five minutes:

```json [chart.json: extensions → ai.altasystem.engine]
"services": [
  { "id": "notes", "label": { "macos": "com.example.notes", "linux": "notes" }, "port": 8123 }
],
"proofs": {
  "alive": [
    {
      "id": "notes-up",
      "title": { "en": "The notes server answers", "fr": "Le serveur de notes répond" },
      "check": { "type": "service", "id": "notes" },
      "every": "5m",
      "repair": ["restart-notes"],
      "part": "agent-morning-brief"
    }
  ]
}
```

| Field | What it says |
|---|---|
| `check` | a read-only [check](/reference/standards/checks) that costs nothing: no model call, no network beyond the machine |
| `every` | how often the proof is read: `5m` at least, `15m` when absent |
| `repair` | the ids of the repairs to try, in order |
| `part` | the step the proof watches: a failure nothing repairs offers it again. The steps the engine works out are `agent-<agent>`, `auto-<automation>` and `mcp-<server>` |
| `title` | what the proof proves |

Add `"requires": ["ai.altasystem.engine"]` at the root of `chart.json`, then:

```sh [Terminal]
alta lint morning-brief
```

The first line starts with `FAIL`: <ErrorRef id="repair.proof" />, with the detail `restart-notes is not a repair of this chart`. The next step declares it.

</Step>

<Step title="Declare the repair" id="repair">

Beside `proofs`, add `repairs`, with the id the proof names:

```json [chart.json: extensions → ai.altasystem.engine]
"repairs": [
  { "id": "restart-notes", "kind": "service.restart", "args": { "id": "notes" } }
]
```

`kind` comes from a [closed list](/charts/concepts/repairs#the-kinds). `args` name only what the chart declares, here its service, as literals: never an answer, never a secret. Add a `title` when the kind's own words are not clear enough.

`alta lint morning-brief` now starts with `ok` and counts `0 errors`.

</Step>

<Step title="Read what the owner sees" id="owner">

The consent step says in one block what the chart repairs by itself and what is always asked. `alta template` prints the same block at the end of the plan, and installs nothing:

```text [alta template]
repairs (policy auto, the default):
  Fixed without asking, and reported:
  - Restart Notes
  Always asked:
  - Run morning-brief-morning again: it may cost money.
  - Sign in to Claude again: a person must act.
  - Reconnect Telegram: a person must act.
  - Pair Telegram again: a person must act.
```

The last three lines come from the providers bound to the needs, here Claude and Telegram, and change with them: a chart does not write them.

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

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/proofs/alive/1 -->
```json [alta-os chart.json: proofs.alive]
(drawn from the CLI)
```

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/repairs/1 -->
```json [alta-os chart.json: repairs]
(drawn from the CLI)
```

In the block of `alta template`, a `safe` repair is listed under `Fixed without asking, and reported:`. `suggest` changes nothing to that: under the policy `ask`, it adds the words "suggested by the author" beside the box the owner may tick.

## Keep a part asked {#ask}

A part can be more careful than the machine, never less. With `"repair": "ask"` on a part the chart writes, every repair of a proof that names it is asked, even a safe one:

```json [chart.json: extensions → ai.altasystem.engine → parts]
{ "id": "notes-db", "do": "database.create", "args": { "name": "notes", "database": "need:database" }, "requires": ["need:database"], "undo": "none", "repair": "ask", "proof": [{ "type": "database", "provider": "need:database", "name": "notes" }] }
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
| <ErrorRef id="repair.kind" /> | a kind that is not in the closed list | pick one of the kinds the detail line prints |
| <ErrorRef id="repair.target" /> | `args` names an automation, a service or a model this chart does not declare | name one the chart declares |
| <ErrorRef id="repair.args" /> | an answer such as `$hour`, or a secret, in `args` | write a literal |
| <ErrorRef id="chart.alive-every" /> | `every` under `5m`, or not a duration | write `5m` or more |
| <ErrorRef id="chart.alive-part" /> | `part` names no part of the chart; with repairs and no `part`, a warning | name the part the proof watches |

<NextSteps :items="[
  { title: 'Repairs and grants', text: 'Classes, backoff, caps, give up, who does what.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'Proofs', text: 'installed, ready and alive, and the rules of each.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta repairs', text: 'Every subcommand and option.', link: '/reference/cli/repairs', kind: 'reference' },
]" />
