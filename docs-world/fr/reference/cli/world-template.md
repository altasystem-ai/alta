---
title: "alta world template"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta world template: what installing the chart does, as the game shows it: its quests, steps and achievements (read only; the same plan as alta template)."
---


# `alta world template`

What installing the chart does, as the game shows it: its quests, steps and achievements (read only; the same plan as alta template).

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta world template <dir> [--values <file>] [--bind <need=provider,…>] [--local-only] [--host <host>] [--runtime <id>] [--json]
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

<p class="alta-api-caption">As the game shows it</p>

```sh [Terminal]
alta world template my-agent
```

```text [Sortie]
core.my-agent.install  Install My Agent
  consent                  choice  What this asks for  [achievement: chart my-agent]
  requires-alta-os         check   Install alta-os first  [achievement: chart alta-os]
  need-mind                choice  The mind it thinks with  [achievement: chart my-agent]
  signin-need-claude       action  Connect the Claude subscription.  [runs signin.cli]  [achievement: signin]
  part-bind-need-mind      action  Connect OpenClaw to the Claude subscription  [runs runtime.bind]  [achievement: model]
  part-agent               action  Create the agent my-agent  [runs agent.create]  [achievement: agent my-agent]
  ready-1                  check   My Agent: proven  [achievement: agent my-agent]

core.my-agent.remove  Uninstall My Agent
  undo-agent               action  Put the agent my-agent away  [runs agent.archive]  [achievement: chart my-agent]
```

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta world template my-agent --json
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
          "antigravity",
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
  },
  "game": {
    "schema": "alta.quests/0.3",
    "branch": "core",
    "quests": [
      {
        "id": "my-agent-install",
        "uid": "core.my-agent.install",
        "act": 2,
        "giver": "operator",
        "title": {
          "en": "Install My Agent",
          "fr": "Installer My Agent"
        },
        "summary": {
          "en": "A new agent chart: its author has not described it yet.",
          "fr": "Un nouveau chart : son auteur ne l'a pas encore décrit."
        },
        "reward": {
          "xp": 40
        },
        "steps": [
          {
            "id": "consent",
            "kind": "choice",
            "title": {
              "en": "What this asks for",
              "fr": "Ce que ça demande"
            },
            "hint": {
              "en": "Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.\n\n- Thinking with the Claude subscription, a strong model · change\n\nRisk: medium. The reasons are below.\n- It installs programs on this machine.\n- It needs a sign-in (Claude).\n- An agent may reach the network where it chooses (channel.send).\n- It talks to online services while it runs (Claude).\n\nNeeds online services to work.\n- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.\n\nAlways asked:\n- Sign in to Claude again: a person must act.",
              "fr": "Demandé par « My Agent » : 1 agent : My Agent ; 1 connexion. Chaque changement montre sa propre carte avant de tourner.\n\n- Réflexion avec l'abonnement Claude, un modèle fort · changer\n\nRisque : moyen. Les raisons sont ci-dessous.\n- Il installe des programmes sur cette machine.\n- Il demande une connexion (Claude).\n- Un agent peut aller sur le réseau où il veut (channel.send).\n- Il parle à des services en ligne quand il tourne (Claude).\n\nA besoin de services en ligne pour marcher.\n- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande.\n\nToujours demandé :\n- Se reconnecter à Claude : quelqu'un doit agir."
            },
            "choices": [
              {
                "id": "agree",
                "label": {
                  "en": "I agree",
                  "fr": "Je suis d'accord"
                }
              }
            ],
            "check": {
              "type": "chart",
              "id": "my-agent"
            },
            "selector": "consent"
          },
          {
            "id": "requires-alta-os",
            "kind": "check",
            "title": {
              "en": "Install alta-os first",
              "fr": "Installer alta-os d'abord"
            },
            "check": {
              "type": "chart",
              "id": "alta-os",
              "version": ">=0.1.0 <1.0.0"
            },
            "selector": "consent"
          },
          {
            "id": "need-mind",
            "kind": "choice",
            "title": {
              "en": "The mind it thinks with",
              "fr": "L'esprit avec lequel il pense"
            },
            "hint": {
              "en": "It needs a mind to think with.",
              "fr": "Il a besoin d'un esprit pour penser."
            },
            "choices": [
              {
                "id": "claude",
                "label": {
                  "en": "Claude",
                  "fr": "Claude"
                },
                "hint": {
                  "en": "Thinks with the Claude subscription",
                  "fr": "Pense avec l'abonnement Claude"
                },
                "icon": "claude",
                "recommended": true
              },
              {
                "id": "codex",
                "label": {
                  "en": "ChatGPT",
                  "fr": "ChatGPT"
                },
                "hint": {
                  "en": "Thinks with the ChatGPT subscription",
                  "fr": "Pense avec l'abonnement ChatGPT"
                },
                "icon": "codex"
              },
              {
                "id": "gemini",
                "label": {
                  "en": "Gemini",
                  "fr": "Gemini"
                },
                "hint": {
                  "en": "Thinks with the Gemini API",
                  "fr": "Pense avec l'API Gemini"
                },
                "icon": "gemini"
              },
              {
                "id": "antigravity",
                "label": {
                  "en": "Antigravity",
                  "fr": "Antigravity"
                },
                "hint": {
                  "en": "Thinks with Antigravity, with the Google account",
                  "fr": "Pense avec Antigravity, avec le compte Google"
                },
                "icon": "antigravity"
              },
              {
                "id": "local",
                "label": {
                  "en": "A model on this machine",
                  "fr": "Un modèle sur cette machine"
                },
                "hint": {
                  "en": "Thinks with a model on this machine",
                  "fr": "Pense avec un modèle sur cette machine"
                },
                "icon": "local",
                "resources": {
                  "memory": "16Gi",
                  "disk": "10Gi"
                }
              }
            ],
            "check": {
              "type": "chart",
              "id": "my-agent",
              "need": "mind"
            },
            "selector": "need:mind"
          },
          {
            "id": "signin-need-claude",
            "kind": "action",
            "title": {
              "en": "Connect the Claude subscription.",
              "fr": "Connecter l'abonnement Claude."
            },
            "run": {
              "do": "signin.cli",
              "args": {
                "tool": "claude",
                "flow": "link-code",
                "hosts": "claude.ai,claude.com,platform.claude.com"
              }
            },
            "check": {
              "type": "signin",
              "tool": "claude"
            },
            "selector": "need:mind"
          },
          {
            "id": "part-bind-need-mind",
            "kind": "action",
            "title": {
              "en": "Connect OpenClaw to the Claude subscription",
              "fr": "Brancher OpenClaw sur l'abonnement Claude"
            },
            "run": {
              "do": "runtime.bind",
              "args": {
                "kind": "mind",
                "provider": "claude"
              }
            },
            "check": {
              "type": "model",
              "mind": "claude"
            },
            "selector": "need:mind"
          },
          {
            "id": "part-agent",
            "kind": "action",
            "title": {
              "en": "Create the agent my-agent",
              "fr": "Créer l'agent my-agent"
            },
            "run": {
              "do": "agent.create",
              "args": {
                "agent": "my-agent",
                "chart": "my-agent"
              }
            },
            "check": {
              "type": "agent",
              "id": "my-agent"
            },
            "selector": "part:agent"
          },
          {
            "id": "ready-1",
            "kind": "check",
            "title": {
              "en": "My Agent: proven",
              "fr": "My Agent : prouvé"
            },
            "check": {
              "type": "agent",
              "id": "my-agent"
            },
            "selector": "ready"
          }
        ]
      },
      {
        "id": "my-agent-remove",
        "uid": "core.my-agent.remove",
        "act": 2,
        "giver": "operator",
        "requires": [
          "core.my-agent.install"
        ],
        "title": {
          "en": "Uninstall My Agent",
          "fr": "Désinstaller My Agent"
        },
        "summary": {
          "en": "Each change is undone, the newest first. What an agent wrote is copied to the archive before the runtime deletes the agent; each card says what goes to the archive and what the runtime deletes.",
          "fr": "Chaque changement est défait, le plus récent d'abord. Ce qu'un agent a écrit est copié aux archives avant que le runtime efface l'agent ; chaque carte dit ce qui part aux archives et ce que le runtime efface."
        },
        "reward": {
          "xp": 0
        },
        "steps": [
          {
            "id": "undo-agent",
            "kind": "action",
            "title": {
              "en": "Put the agent my-agent away",
              "fr": "Ranger l'agent my-agent"
            },
            "run": {
              "do": "agent.archive",
              "args": {
                "agent": "my-agent",
                "chart": "my-agent"
              }
            },
            "check": {
              "type": "chart",
              "id": "my-agent",
              "undone": "undo-agent"
            }
          }
        ]
      }
    ]
  }
}
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta template](https://docs.altasystem.ai/fr/reference/cli/template)
- [Comment le jeu montre un chart](/fr/concepts/from-chart-to-quests)
