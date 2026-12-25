---
title: "alta chart"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta chart: creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime."
---


# `alta chart`

Creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime, pins a release at its version, or puts away the copy of a folder installed.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta chart new <dir> [--kind <kind>] [--id <id>] [--force] | inspect <id|dir> [--files] [--file <path>] [--versions] [--json] | plan <dir> [--runtime <id>] [the options of alta template, without --consent] | pin <chart> --reason <text> | unpin <chart> | drop <id>
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `new\|inspect\|plan\|pin\|unpin\|drop` | **requis** | new: create a chart. inspect: read a chart without installing it: what it asks for, its risk level, its files, its versions (read only, no network). plan: the same plan as alta template, with the runtime it runs on, what it asks of that runtime and what is left out (read only). pin: keep an installed release at its version, with a reason: upgrades and rollbacks are skipped (through the machine's server). unpin: take the pin back. drop: put away the copy `alta install <folder>` made: the chart of Alta or of its repository is read again (nothing installed changes). |
| `dir\|id\|chart` | **requis** | new: the folder to write the chart into (created if missing); its name is the chart's id. inspect: a chart folder, or the id of a chart of this machine's folders, of a pulled chart or of a cached index. plan: a chart folder. pin, unpin: an installed chart. drop: the id of a chart installed from a folder. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--kind` | *string* | *Défaut: agent* | new: the chart's kind, one of agent, team, module, skill, content. |
| `--id` | *string* | *Défaut: the folder's name* | new: the chart's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--force` | *flag* |  | new: overwrite files that already exist. |
| `--files` | *flag* |  | inspect: list every file with its size and sha256, and the tree digest. |
| `--file` | *string* |  | inspect: print one text file of the chart (a path inside it). |
| `--versions` | *flag* |  | inspect: the versions in the cached indexes, the ones kept here for a rollback, and the installed one. |
| `--reason` | *string* |  | pin: why this version stays, one line; shown each time an upgrade is skipped. |
| `--runtime` | *string* |  | plan: the runtime to plan on, one of openclaw, hermes (alta runtime list). Absent: the one the rules choose. |
| `--values` | *string* |  | plan: a JSON file with the values the owner chooses. |
| `--bind` | *string* |  | plan: the provider of each need, need=provider, comma separated. |
| `--local-only` | *flag* |  | plan: only providers that keep everything on the machine. |
| `--host` | *string* | *Défaut: local* | plan: the machine, one of local, hosted-free, hosted-paid. |
| `--json` | *flag* |  | Print the result (alta.inspect/1; plan: alta.template/1) as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |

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
created my-agent/chart.json, my-agent/README.md, my-agent/agents/my-agent/SOUL.md, my-agent/agents/my-agent/AGENTS.md (chart, id my-agent)
next: edit the texts, then `alta lint ./my-agent`, then `alta install ./my-agent`
```

<p class="alta-api-caption">A team of agents</p>

```sh [Terminal]
alta chart new my-team --kind team
```

```text [Sortie]
created my-team/chart.json, my-team/README.md, my-team/agents/writer/SOUL.md, my-team/agents/writer/AGENTS.md, my-team/agents/editor/SOUL.md, my-team/agents/editor/AGENTS.md (chart, id my-team)
next: edit the texts, then `alta lint ./my-team`, then `alta install ./my-team`
```

<p class="alta-api-caption">Read a chart before installing it</p>

```sh [Terminal]
alta chart inspect my-agent
```

```text [Sortie]
my-agent 0.1.0 (agent)  My Agent
  A new agent chart: its author has not described it yet.
read from:    this folder
publisher:    you
license:      MIT
price:        free
privacy:      personal
locality:     local-first
risk:         medium
  - It installs programs on this machine.
  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).
  - An agent may reach the network where it chooses (channel.send).
  - It talks to online services while it runs (Claude).
capabilities: install
agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse
requires:     alta-os >=0.1.0 <1.0.0
parts:        agent (agent.create)
ready when:   agent my-agent

more: --files, --file <path>, --versions, --json
```

<p class="alta-api-caption">Its files and their digests</p>

```sh [Terminal]
alta chart inspect my-agent --files
```

```text [Sortie]
my-agent 0.1.0 (agent)  My Agent
  A new agent chart: its author has not described it yet.
read from:    this folder
publisher:    you
license:      MIT
price:        free
privacy:      personal
locality:     local-first
risk:         medium
  - It installs programs on this machine.
  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).
  - An agent may reach the network where it chooses (channel.send).
  - It talks to online services while it runs (Claude).
capabilities: install
agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse
requires:     alta-os >=0.1.0 <1.0.0
parts:        agent (agent.create)
ready when:   agent my-agent

files (4, tree digest 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df):
  README.md                                    184  310cd55acbf3
  agents/my-agent/AGENTS.md                     96  fd3bd50964a0
  agents/my-agent/SOUL.md                      134  9dec2143f833
  chart.json                                  2074  63cc1b684db2
```

<p class="alta-api-caption">Plan its install on a runtime</p>

```sh [Terminal]
alta chart plan my-agent --runtime openclaw
```

```text [Sortie]
my-agent 0.1.0 (agent) on local: installable
runtime: My Agent will run on OpenClaw (openclaw)
  requires: agent.persistent, agent.files, permissions.tools
  result: ok
needs:
  Thinking with the Claude subscription, a strong model · change
risk:
  Risk: medium. The reasons are below.
  - It installs programs on this machine.
  - It needs a sign-in (Claude).
  - An agent may reach the network where it chooses (channel.send).
  - It talks to online services while it runs (Claude).
network:
  Needs online services to work.
  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.
requires:
  alta-os
sign-ins:
  need-claude          signin.cli
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"claude"}   no undo
  agent                agent.create {"agent":"my-agent","chart":"my-agent"}   undo: agent.archive
proofs:
  model
  agent my-agent
repairs (policy auto, the default):
  Always asked:
  - Sign in to Claude again: a person must act.
```

<p class="alta-api-caption">Go back to Alta's chart after working on it from a folder</p>

```sh [Terminal]
alta chart drop morning-brief
```

<p class="alta-api-caption is-note">Demande un chart installé depuis un dossier : déplace la copie dans l'archive et affiche où.</p>

<p class="alta-api-caption">Keep a release at its version</p>

```sh [Terminal]
alta chart pin morning-brief --reason "waiting for my review of 1.2"
```

<p class="alta-api-caption is-note">Parle au serveur de la machine et affiche ce qu'il répond.</p>

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>scaffold</code> de <code>@altasystem/sdk</code> ; à lancer avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta lint](/fr/reference/cli/lint)
- [alta template](/fr/reference/cli/template)
- [`scaffold` (SDK)](/fr/reference/sdk/scaffold)
