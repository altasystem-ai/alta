---
title: "alta template"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta template: what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan)."
---


# `alta template`

What installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan).

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta template <dir> [--values <file>] [--bind <need=provider,…>] [--local-only] [--host <host>] [--runtime <id>] [--renderer game] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `dir` | **requis** | The chart folder. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--values` | *string* |  | A JSON file with the values the owner chooses. |
| `--bind` | *string* |  | The provider of each need, need=provider, comma separated (such as mind=local,channel=world): the player's "change". Absent: the player's own choice. |
| `--local-only` | *flag* |  | 100% local: only providers that keep everything on the machine. |
| `--host` | *string* | *Défaut: local* | The machine, one of local, hosted-free, hosted-paid. |
| `--runtime` | *string* |  | The runtime to plan on, one of openclaw, hermes (alta runtime list). Absent: the one the rules choose (the world's own, else the chart's preference, else the registry's order). |
| `--renderer` | *string* |  | game: the same as the game renders it (quests, steps, achievements). |
| `--json` | *flag* |  | Print the result (alta.template/1) as JSON. |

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

<p class="alta-api-caption">What installing it does</p>

```sh [Terminal]
alta template my-agent
```

```text [Sortie]
my-agent 0.1.0 (agent) on local: installable
runtime: My Agent will run on OpenClaw (openclaw)
  requires: agent.persistent, agent.files, permissions.tools
  result: ok
needs:
  My Agent will think with your Claude subscription · change
risk:
  Risk: medium. Read why below before you agree.
  - It installs programs on your machine.
  - It needs you to sign in (Claude).
  - An agent may reach the network where it chooses (channel.send).
  - It talks to online services while it runs (Claude).
network:
  Needs online services to work.
  - Claude: It thinks with your Claude subscription: what you ask goes to Claude. A paid account is needed. What leaves your machine: what you ask.
requires:
  alta-os
sign-ins:
  need-claude          signin.cli
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"claude"}   no undo
  agent                agent.create {"agent":"helper","chart":"my-agent"}   undo: agent.archive
proofs:
  model
  agent helper
repairs (policy auto, the default):
  Always asked:
  - Sign in to Claude again: a person must act.
```

<p class="alta-api-caption">On a hosted machine</p>

```sh [Terminal]
alta template my-agent --host hosted-free
```

```text [Sortie]
my-agent 0.1.0 (agent) on hosted-free: installable
runtime: My Agent will run on OpenClaw (openclaw)
  requires: agent.persistent, agent.files, permissions.tools
  result: ok
needs:
  My Agent will think with your Claude subscription · change
risk:
  Risk: medium. Read why below before you agree.
  - It installs programs on your machine.
  - It needs you to sign in (Claude).
  - An agent may reach the network where it chooses (channel.send).
  - It talks to online services while it runs (Claude).
network:
  Needs online services to work.
  - Claude: It thinks with your Claude subscription: what you ask goes to Claude. A paid account is needed. What leaves your machine: what you ask.
requires:
  alta-os
sign-ins:
  need-claude          signin.cli
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"claude"}   no undo
  agent                agent.create {"agent":"helper","chart":"my-agent"}   undo: agent.archive
proofs:
  model
  agent helper
repairs (policy auto, the default):
  Always asked:
  - Sign in to Claude again: a person must act.
```

<p class="alta-api-caption">As the game shows it</p>

```sh [Terminal]
alta template my-agent --renderer game
```

```text [Sortie]
core.my-agent.install  Install My Agent
  consent                  choice  What this asks for  [achievement: chart my-agent]
  requires-alta-os         check   Install alta-os first  [achievement: chart alta-os]
  need-mind                choice  The mind it thinks with  [achievement: chart my-agent]
  signin-need-claude       action  Connect your Claude subscription.  [runs signin.cli]  [achievement: signin]
  part-bind-need-mind      action  Connect OpenClaw to your Claude subscription  [runs runtime.bind]  [achievement: model]
  part-agent               action  Create the agent helper  [runs agent.create]  [achievement: agent helper]
  ready-1                  check   My Agent works  [achievement: agent helper]

core.my-agent.remove  Remove My Agent
  undo-agent               action  Put the agent helper away  [runs agent.archive]
```

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta template my-agent --json
```

```json [Sortie]
{
  "schema": "alta.template/1",
  "chart": "my-agent",
  "version": "0.1.0",
  "host": "local",
  "values": {},
  "bindings": {
    "mind": "claude"
  },
  "installable": {
    "ok": true
  },
  "repairPolicy": "auto",
  "repairs": [
    {
      "id": "need-claude-again",
      "kind": "signin.again",
      "title": {
        "en": "Sign in to Claude again",
        "fr": "Te reconnecter à Claude"
      },
      "class": "person",
      "alone": false,
      "asked": "person"
    }
  ],
  "runtime": {
    "required": [
      {
        "cap": "agent.persistent",
        "optional": false,
        "sources": [
          {
            "at": "agents[0]",
            "optional": false
          }
        ]
      },
      {
        "cap": "agent.files",
        "optional": false,
        "sources": [
          {
            "at": "agents[0].files",
            "optional": false
          }
        ]
      },
      {
        "cap": "permissions.tools",
        "optional": false,
        "sources": [
          {
            "at": "agents[0]",
            "optional": false
          }
        ]
      }
    ],
    "id": "openclaw",
    "state": "ok",
    "leftOut": [],
    "reasons": []
  }
}
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta install](/fr/reference/cli/install)
- [alta lint](/fr/reference/cli/lint)
