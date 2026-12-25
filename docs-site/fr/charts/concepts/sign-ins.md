---
title: Connexions
type: concept
description: "Les comptes qu'un chart connecte : chacun est une action d'une liste fermée, prouvée par une vérification en lecture seule ; son secret ne va qu'au programme."
---

# Connexions

Une connexion est un compte ou un appareil que le chart relie. Elle existe pour que le propriétaire voie, avant toute chose, quels comptes un chart demande, et pour que « connecté » soit une vérification que la machine lit, jamais une case que le propriétaire coche. Chaque connexion nomme l'action qui relie le compte et la vérification qui le prouve.

Les comptes d'un esprit ou d'un canal (Claude, ChatGPT, Telegram) ne s'écrivent pas dans un chart : ils viennent avec le fournisseur que le propriétaire lie à un [besoin](/fr/charts/concepts/needs), et le moteur n'ajoute leurs étapes que si ce fournisseur n'est pas encore connecté. `signins` sert aux comptes propres au chart : un agenda, un dépôt. Ici, un agent qui lit les tickets GitHub de son propriétaire :

```json [chart.json : signins]
"signins": {
  "github": {
    "use": "signin.cli",
    "args": { "tool": "gh", "flow": "device-code", "hosts": "github.com" },
    "proof": { "type": "signin", "tool": "gh" },
    "why": {
      "en": "The agent reads the issues of the repositories of its owner.",
      "fr": "L'agent lit les tickets des dépôts de son propriétaire."
    }
  }
}
```

Une partie qui a besoin du compte l'attend : `"requires": ["signin:github"]`.

## Ce que fait chaque champ

| Champ | Sens |
|---|---|
| `use` | L'action qui relie le compte. Une liste fermée de sept : `signin.cli`, `setup.other-signin`, `channel.connect`, `channel.pair-approve`, `connector.connect`, `tablet.pair`, `flow.secret` (un mot de passe ou une clé dont un script du flow du chart a besoin) |
| `args` | Ses arguments, jamais un secret. Pour `signin.cli` : le `tool`, le `flow` et les `hosts` vers lesquels un lien peut pointer |
| `proof` | La vérification en lecture seule qui montre que le compte est connecté. Pour `signin.cli`, toujours `{ "type": "signin", "tool": "<le même outil>" }` ; pour `flow.secret`, `{ "type": "flow-secret", "name": "<le même nom>" }` |
| `why` | Une phrase que le propriétaire lit, en anglais et en français |
| `optional` | `true` quand le chart marche sans ce compte |
| `when` | Demandée seulement pour certaines réponses à une valeur, ou certains fournisseurs d'un besoin |
| `requires` | Une autre connexion qui passe avant (`"signin:<id>"` : l'appairage vient après le canal) |

Les outils de `signin.cli`, avec les flux et les hôtes de chacun, forment une [table fermée](/fr/reference/standards/executors#signin-tools).

## Les flux de `signin.cli`

| `flow` | Ce que fait le propriétaire | Marche sans écran |
|---|---|---|
| `link-code` | ouvre le lien dans son propre navigateur, colle le code dans la page | oui |
| `page-code` | ouvre la page du fournisseur, s'y connecte, colle le code à usage unique qu'elle affiche | oui |
| `device-code` | tape un code court sur la page du fournisseur | oui |
| `email-link` | clique sur le lien reçu | oui |
| `secret` | colle une clé dans un champ de mot de passe | oui |
| `tool-browser` | suit le parcours propre à l'outil dans une fenêtre de Terminal | non |

`hosts` est obligatoire pour les quatre flux qui montrent un lien. Un flux qui marche sans écran marche aussi sur un serveur : le serveur montre le lien, le propriétaire l'ouvre dans son propre navigateur.

## Ce qu'une connexion oblige le chart à déclarer

Chaque connexion demande la capacité `setup`. Celle qui touche un compte en ligne doit aussi figurer dans deux autres sections ; `flow.secret` et `channel.pair-approve` n'en touchent aucun. Sinon, `alta lint` refuse le chart.

| Le chart doit | Sinon |
|---|---|
| lister la capacité `setup` dans `capabilities` | <ErrorRef id="chart.capabilities" /> |
| déclarer un service en ligne qui couvre les hôtes de la connexion, avec `"signin": "<id>"` | <ErrorRef id="external.signin" /> |
| dire une localité `cloud`, ou `local-first` quand la connexion est optionnelle | <ErrorRef id="chart.locality-floor" /> |

Un chart ne donne jamais d'argument secret (`token`, `key`, `code`, `password`) : l'étape ajoute elle-même le champ secret (<ErrorRef id="chart.signin-secret" />).

## Où va le secret

Un jeton ou un code est demandé à sa propre étape, jamais comme une valeur. Il va de la page au serveur du propriétaire, puis directement au programme (son entrée standard ou son propre coffre de secrets). Il n'est jamais écrit dans la release, un journal, une URL ou le chart, et jamais montré de nouveau.

Avec `device-code`, `email-link` et `tool-browser`, rien de secret ne passe par Alta OS : le propriétaire se connecte sur la page du fournisseur ou dans l'outil.

<NextSteps :items="[
  { title: 'Parties', text: 'Les changements qui attendent les connexions.', link: '/fr/charts/concepts/parts', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Déclarer le service qu\'une connexion touche.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Connecter un agent à un site', text: 'Un besoin de navigateur, pour un site sans outil à lui.', link: '/fr/charts/guides/browser-signin', kind: 'guide' },
]" />
