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
alta template <dir> [--values <file>] [--bind <need=provider,…>] [--local-only] [--host <host>] [--runtime <id>] [--consent] [--json]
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
| `--bind` | *string* |  | The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the owner's "change". Absent: the owner's own choice. |
| `--local-only` | *flag* |  | 100% local: only providers that keep everything on the machine. |
| `--host` | *string* | *Défaut: local* | The machine, one of local, hosted-free, hosted-paid. |
| `--runtime` | *string* |  | The runtime to plan on, one of openclaw, hermes (alta runtime list). Absent: the one the rules choose (the machine's own, else the chart's preference, else the registry's order). |
| `--consent` | *flag* |  | Only the consent step: what the owner agrees to before anything runs (what the chart asks for, each need and its provider, the risk level and its reasons, what it uses online, what repairs itself), as the step says it. With --json, the result always carries it (`consent`). |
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

<p class="alta-api-caption">What the owner agrees to</p>

```sh [Terminal]
alta template my-agent --consent
```

```text [Sortie]
What this asks for

Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.

- Thinking with the Claude subscription, a strong model · change

Risk: medium. The reasons are below.
- It installs programs on this machine.
- It needs a sign-in (Claude).
- An agent may reach the network where it chooses (channel.send).
- It talks to online services while it runs (Claude).

Needs online services to work.
- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.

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
        "fr": "Se reconnecter à Claude"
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
  },
  "consent": {
    "title": {
      "en": "What this asks for",
      "fr": "Ce que ça demande"
    },
    "text": {
      "en": "Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.\n\n- Thinking with the Claude subscription, a strong model · change\n\nRisk: medium. The reasons are below.\n- It installs programs on this machine.\n- It needs a sign-in (Claude).\n- An agent may reach the network where it chooses (channel.send).\n- It talks to online services while it runs (Claude).\n\nNeeds online services to work.\n- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.\n\nAlways asked:\n- Sign in to Claude again: a person must act.",
      "fr": "Demandé par « My Agent » : 1 agent : My Agent ; 1 connexion. Chaque changement montre sa propre carte avant de tourner.\n\n- Réflexion avec l'abonnement Claude, un modèle fort · changer\n\nRisque : moyen. Les raisons sont ci-dessous.\n- Il installe des programmes sur cette machine.\n- Il demande une connexion (Claude).\n- Un agent peut aller sur le réseau où il veut (channel.send).\n- Il parle à des services en ligne quand il tourne (Claude).\n\nA besoin de services en ligne pour marcher.\n- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande.\n\nToujours demandé :\n- Se reconnecter à Claude : quelqu'un doit agir."
    },
    "risk": {
      "level": "medium",
      "reasons": [
        {
          "rule": "risk.install",
          "level": "medium",
          "en": "It installs programs on this machine.",
          "fr": "Il installe des programmes sur cette machine."
        },
        {
          "rule": "risk.signin",
          "level": "medium",
          "en": "It needs a sign-in (Claude).",
          "fr": "Il demande une connexion (Claude)."
        },
        {
          "rule": "risk.net-tool",
          "level": "medium",
          "en": "An agent may reach the network where it chooses (channel.send).",
          "fr": "Un agent peut aller sur le réseau où il veut (channel.send)."
        },
        {
          "rule": "risk.run-service",
          "level": "medium",
          "en": "It talks to online services while it runs (Claude).",
          "fr": "Il parle à des services en ligne quand il tourne (Claude)."
        }
      ]
    },
    "needs": [
      {
        "need": "mind",
        "kind": "mind",
        "status": "choose",
        "provider": "claude",
        "candidates": [
          "claude",
          "codex",
          "gemini",
          "local"
        ],
        "optional": false
      }
    ],
    "asks": {
      "en": [
        "1 agent: My Agent",
        "1 sign-in"
      ],
      "fr": [
        "1 agent : My Agent",
        "1 connexion"
      ]
    },
    "online": {
      "en": [
        "Needs online services to work.",
        "- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked."
      ],
      "fr": [
        "A besoin de services en ligne pour marcher.",
        "- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande."
      ]
    },
    "repairs": {
      "en": [
        "Always asked:",
        "- Sign in to Claude again: a person must act."
      ],
      "fr": [
        "Toujours demandé :",
        "- Se reconnecter à Claude : quelqu'un doit agir."
      ]
    }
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
