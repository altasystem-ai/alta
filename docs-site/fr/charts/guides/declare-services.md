---
title: Déclarer les services en ligne
type: guide
description: "Dire à quels services en ligne parle un chart quand le moteur ne peut pas les voir, laisser alta lint dire ce qui manque, puis lire ce que voit le propriétaire."
---

# Déclarer les services en ligne

À la fin de cette page, le chart dit à quels services en ligne il parle, `alta lint` est d'accord, et ce que le propriétaire voit avant d'installer a été lu.

La plupart des charts ne déclarent rien : le moteur lit seul les services du modèle, du canal et des serveurs MCP, et calcule à quel point le chart a besoin du réseau. Un service que seul l'auteur connaît s'écrit dans `external`, dans l'extension du moteur. `alta lint` dit alors ce qui manque.

<Prereqs time="10 minutes">

- Le chart `morning-brief` du [Démarrage rapide](/fr/start/quickstart), ou n'importe quel chart d'agent fait avec `alta chart new --kind agent`.
- [Les besoins](/fr/charts/concepts/needs), et les trois niveaux et les champs d'un service : [Localité et services en ligne](/fr/charts/concepts/locality).

</Prereqs>

<Steps>

<Step title="Essayer d'en dire moins que la vérité" id="floor">

Rien dans le squelette ne parle du réseau : le niveau est calculé. Un chart peut en promettre un, et lint l'y tient. Donner à l'agent un outil qui cherche sur le web, et promettre `local` :

```json [morning-brief/chart.json]
"agent": { "instructions": "AGENTS.md", "tools": ["web.search"] },
"requires": ["ai.altasystem.engine"],
"extensions": { "ai.altasystem.engine": { "locality": "local" } }
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

La ligne `detail` nomme ce qui va sur le réseau : ici l'outil `web.search` (<ErrorRef id="chart.locality-floor" />). Écrire un autre mot ne baisse pas ce plancher ; seul le retrait de ce qui va sur le réseau le baisse. Retirer `locality`, et l'outil.

</Step>

<Step title="Ajouter un compte du chart" id="channel">

Laisser l'agent travailler avec GitHub : le propriétaire se connecte avec la commande de GitHub.

<!-- example: docs-site/.generated/services/signin.json -->
```json [morning-brief/chart.json : requires, extensions]
(drawn from the CLI)
```

Cela passe : le moteur sait quelle adresse cette connexion contacte, et le dit au propriétaire avec des mots généraux.

</Step>

<Step title="Déclarer le service" id="declare">

Pour dire pourquoi, et ce qui sort de la machine, écrire le service à côté de `signins`. À partir de là, le chart répond de toute la liste. Ici il oublie `github.com`, où se fait la connexion :

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-signin.txt -->
```text [Sortie, avec "hosts": ["api.github.com"]]
(drawn from the CLI)
```

Avec les deux hôtes :

<!-- example: docs-site/.generated/services/external.json -->
```json [morning-brief/chart.json : extensions → ai.altasystem.engine]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-ok.txt -->
```text [Sortie]
(drawn from the CLI)
```

Chaque propriétaire de ce chart a besoin de GitHub. Pour un extra dont le chart peut se passer, ajouter `"required": false`.

</Step>

<Step title="Laisser le propriétaire choisir un canal" id="need">

Une messagerie ne se déclare jamais ici : c'est un besoin, et le propriétaire choisit la sienne. Annuler les changements plus haut et en ajouter un :

<!-- example: docs-site/.generated/services/needs.json -->
```json [morning-brief/chart.json : needs]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-need.txt -->
```text [Sortie]
(drawn from the CLI)
```

Le canal du propriétaire est Telegram, WhatsApp, Slack, Discord ou la boîte de réception locale, et le service, les connexions et les réparations viennent avec.

</Step>

<Step title="Lire ce que voit le propriétaire" id="consent">

La première étape de l'installation est l'étape d'accord. Elle dit à quel fournisseur chaque besoin est lié, puis le risque et les services. `alta template` affiche le même plan, sans rien installer :

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/services/template.txt -->
```text [Sortie]
(drawn from the CLI)
```

Sous `needs`, chaque ligne est un besoin avec son fournisseur. Sans choix encore, le moteur propose le premier fournisseur de chaque sorte, avec « change ». Un propriétaire qui a choisi « 100 % local » :

```sh [Terminal]
alta template morning-brief --local-only
```

<!-- example: docs-site/.generated/services/template-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

Claude et Telegram ont disparu, et leurs connexions aussi : le même chart, lié à un modèle sur la machine et à la boîte de réception locale. `--bind mind=local,channel=inbox` les choisit un par un.

</Step>

</Steps>

## Le niveau d'un chart

| Niveau | Quand |
|---|---|
| `local` | une fois installé, rien ne va sur le réseau |
| `local-first` | il marche hors ligne, et quelques extras sont en ligne : chacun de ces services a `"required": false` |
| `cloud` | il a besoin d'un service pour faire son travail |

Un téléchargement à l'installation seulement (un modèle, un paquet) a `"phase": ["install"]` et ne change pas le niveau. N'écrire `locality` que pour promettre un niveau : le moteur calcule le même.

Le store liste un chart avec des besoins au pire cas de ses fournisseurs, et dit « peut tourner 100 % en local » quand chaque besoin a un fournisseur local.

## Pièges

| À faire | À éviter |
|---|---|
| Un besoin pour un canal : `"needs": { "channel": {} }` | Une question qui demande « Claude ou local ? », ou Claude écrit dans `external` |
| Un service par entreprise ou produit, avec chaque hôte qu'il contacte | Un service par hôte |
| Une raison qui dit ce qui sort de la machine, sans s'adresser à personne : « La ville de la météo part au service météo. » | Une raison qui vend (« propulsé par la meilleure IA »), ou qui dit « tu » ou « vous » : <ErrorRef id="chart.texts-address" /> |
| Un compte dans `account`, et l'identifiant dans une connexion | Une clé, un jeton ou un mot de passe n'importe où dans le chart |

<NextSteps :items="[
  { title: 'Besoins', text: 'Un modèle, un canal : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Les niveaux, le plancher, et ce qui n’est pas vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Erreurs de alta lint', text: 'external.undeclared, chart.locality-floor et les autres.', link: '/fr/reference/errors#external-undeclared', kind: 'reference' },
]" />
