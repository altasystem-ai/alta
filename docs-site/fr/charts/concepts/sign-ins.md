---
title: Connexions
type: concept
description: "Les comptes qu'un chart connecte : chacun est une action d'une liste fermée, prouvée par une vérification en lecture seule, et son secret ne va qu'au programme qui en a besoin."
---

# Connexions

Une connexion est un compte que le chart relie. Chacune nomme l'action qui la connecte et la vérification qui la prouve.

Les comptes d'un esprit ou d'un canal (Claude, ChatGPT, Telegram) ne s'écrivent pas dans un chart : ils viennent avec le fournisseur que le propriétaire lie à un [besoin](/fr/charts/concepts/needs), et le jeu n'ajoute leurs étapes que si ce fournisseur n'est pas encore connecté. `signins` sert aux comptes propres à ton chart. Ici, un chart qui nomme lui-même ses fournisseurs (la forme épinglée) :

```json [chart.json: signins]
{
  "claude": {
    "use": "signin.cli",
    "args": {
      "tool": "claude",
      "flow": "link-code",
      "hosts": "claude.ai"
    },
    "proof": {
      "type": "signin",
      "tool": "claude"
    },
    "why": {
      "en": "The agent thinks with the owner's Claude subscription.",
      "fr": "L'agent pense avec l'abonnement Claude du propriétaire."
    },
    "when": {
      "value": "mind",
      "is": [
        "claude"
      ]
    }
  },
  "telegram": {
    "use": "channel.connect",
    "args": {
      "channel": "telegram"
    },
    "proof": {
      "type": "channel",
      "id": "telegram"
    },
    "why": {
      "en": "The agent writes on Telegram.",
      "fr": "L'agent écrit sur Telegram."
    }
  },
  "telegram-pairing": {
    "use": "channel.pair-approve",
    "args": {
      "channel": "telegram"
    },
    "proof": {
      "type": "channel",
      "id": "telegram",
      "state": "paired"
    },
    "why": {
      "en": "Only the owner's phone may talk to the agent.",
      "fr": "Seul le téléphone du propriétaire peut parler à l'agent."
    },
    "requires": [
      "signin:telegram"
    ]
  }
}
```

## Ce que fait chaque champ

| Champ | Sens |
|---|---|
| `use` | L'action qui connecte le compte, dans la [liste fermée](/fr/reference/standards/executors) : `signin.cli`, `channel.connect`, `channel.pair-approve`… |
| `args` | Ses arguments : l'outil, le parcours (`link-code`, un code d'appareil, un jeton), les hôtes qu'il peut ouvrir |
| `proof` | La vérification qui montre que le compte est connecté |
| `why` | Une phrase que le propriétaire lit, en anglais et en français |
| `when` | Demandée seulement pour certaines réponses à une valeur |
| `requires` | Une autre connexion qui vient avant (l'appairage vient après le canal) |

## Où va le secret

Un jeton ou un code est demandé à sa propre étape, jamais comme valeur. Il va de la page au serveur du propriétaire, puis directement au programme (son entrée standard ou son propre coffre à secrets). Il n'est jamais écrit dans la release, un journal, une URL ou le chart, et n'est jamais réaffiché.

Les parcours par lien s'ouvrent dans le navigateur du propriétaire et marchent sur un serveur sans écran : le serveur montre le lien, le propriétaire recolle le code.

<NextSteps :items="[
  { title: 'Parties', text: 'Les changements qui attendent les connexions.', link: '/fr/charts/concepts/parts', kind: 'concept' },
  { title: 'Ajouter une connexion à une quête', text: 'Les mêmes parcours, dans un pack de quêtes.', link: 'https://world.altasystem.ai/docs/fr/guides/quests/sign-in-step', kind: 'guide' },
]" />
