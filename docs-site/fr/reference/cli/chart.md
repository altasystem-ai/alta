---
title: "alta chart"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta chart: creates a chart from a skeleton (kinds: agent, team, module, skill, quest-pack, universe), reads one without installing it, or pins a release at its version."
---


# `alta chart`

Creates a chart from a skeleton (kinds: agent, team, module, skill, quest-pack, universe), reads one without installing it, or pins a release at its version.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta chart new <dir> [--kind <kind>] [--id <id>] [--force] | inspect <id|dir> [--files] [--file <path>] [--versions] [--json] | pin <chart> --reason <text> | unpin <chart>
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `new|inspect|pin|unpin` | **requis** | new: create a chart. inspect: read a chart without installing it: what it asks for, its risk level, its files, its versions (read only, no network). pin: keep an installed release at its version, with a reason: upgrades and rollbacks are skipped (through the machine's server). unpin: take the pin back. |
| `dir|id|chart` | **requis** | new: the folder to write the chart into (created if missing); its name is the chart's id. inspect: a chart folder, or the id of a chart of this machine's folders, of a pulled chart or of a cached index. pin, unpin: an installed chart. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--kind` | *string* | *Défaut: agent* | new: the chart's kind, one of agent, team, module, skill, quest-pack, universe. |
| `--id` | *string* | *Défaut: the folder's name* | new: the chart's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--force` | *flag* |  | new: overwrite files that already exist. |
| `--files` | *flag* |  | inspect: list every file with its size and sha256, and the tree digest. |
| `--file` | *string* |  | inspect: print one text file of the chart (a path inside it). |
| `--versions` | *flag* |  | inspect: the versions in the cached indexes, the ones kept here for a rollback, and the installed one. |
| `--reason` | *string* |  | pin: why this version stays, one line; shown each time an upgrade is skipped. |
| `--json` | *flag* |  | Print the result (alta.inspect/1) as JSON. |
| `--server` | *string* | *Défaut: http://127.0.0.1:8790* | The machine's server. Its token comes from the WORLD_TOKEN environment variable, never from an argument. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">An agent: its files, its sign-in, its proof</p>

```sh [Terminal]
alta chart new my-agent
```

```text [Sortie]
created my-agent/chart.json, my-agent/README.md, my-agent/agents/helper/SOUL.md, my-agent/agents/helper/AGENTS.md (chart, id my-agent)
next: edit the texts, then `alta lint my-agent`, then `alta template my-agent`
```

<p class="alta-api-caption">A team of agents</p>

```sh [Terminal]
alta chart new my-team --kind team
```

```text [Sortie]
created my-team/chart.json, my-team/README.md, my-team/agents/writer/SOUL.md, my-team/agents/writer/AGENTS.md, my-team/agents/editor/SOUL.md, my-team/agents/editor/AGENTS.md (chart, id my-team)
next: edit the texts, then `alta lint my-team`, then `alta template my-team`
```

<p class="alta-api-caption">Read a chart before installing it</p>

```sh [Terminal]
alta chart inspect my-agent
```

```text [Sortie]
my-agent 0.1.0 (agent)  My Agent
  Replace this summary: what the owner gets, in one sentence.
read from:    this folder
publisher:    you
license:      MIT
price:        free
privacy:      personal
locality:     local-first
risk:         medium
  - It installs programs on your machine.
  - It needs you to sign in (Claude, ChatGPT).
  - An agent may reach the network where it chooses (message).
  - It talks to online services while it runs (Claude).
capabilities: install
agent:        helper (Helper): files SOUL.md, AGENTS.md; tools read, message, never write, edit, exec, browser
requires:     alta-os >=0.1.0 <1.0.0
parts:        agent (agent.create)
ready when:   agent helper

more: --files, --file <path>, --versions, --json
```

<p class="alta-api-caption">Its files and their digests</p>

```sh [Terminal]
alta chart inspect my-agent --files
```

```text [Sortie]
my-agent 0.1.0 (agent)  My Agent
  Replace this summary: what the owner gets, in one sentence.
read from:    this folder
publisher:    you
license:      MIT
price:        free
privacy:      personal
locality:     local-first
risk:         medium
  - It installs programs on your machine.
  - It needs you to sign in (Claude, ChatGPT).
  - An agent may reach the network where it chooses (message).
  - It talks to online services while it runs (Claude).
capabilities: install
agent:        helper (Helper): files SOUL.md, AGENTS.md; tools read, message, never write, edit, exec, browser
requires:     alta-os >=0.1.0 <1.0.0
parts:        agent (agent.create)
ready when:   agent helper

files (4, tree digest 5868a4d8874b1e4ac8b42810aac8e877074190f3efd288e96183e68a2263f322):
  README.md                                    138  cf99df079af0
  agents/helper/AGENTS.md                       94  ebdf78bbcf13
  agents/helper/SOUL.md                        132  e076ab815e8e
  chart.json                                  2042  e0cfa7213726
```

<p class="alta-api-caption">Keep a release at its version</p>

```sh [Terminal]
alta chart pin morning-brief --reason "waiting for my review of 1.2"
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta lint](/fr/reference/cli/lint)
- [alta template](/fr/reference/cli/template)
