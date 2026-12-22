---
title: Déclarer les services en ligne
type: guide
description: "Déclarer la localité d'un chart, ses besoins et ses services en ligne, laisser alta lint dire ce qui manque, puis lire ce que voit le propriétaire."
---

# Déclarer les services en ligne

À la fin de cette page, le chart dit à quel point il a besoin du réseau et à quels services en ligne il parle, `alta lint` est d'accord, et ce que le propriétaire voit avant d'installer a été lu.

Un esprit ou un canal est un **besoin** : le propriétaire choisit le fournisseur, et le chart n'écrit rien à son sujet. Un service que le chart utilise toujours se déclare dans `external`. `alta lint` voit chaque usage du réseau que le chart nomme et dit ce qui manque.

<Prereqs time="10 minutes">

- Le chart `morning-brief` du [Démarrage rapide](/fr/start/quickstart), ou n'importe quel chart d'agent fait avec `alta chart new --kind agent`.
- [Les besoins](/fr/charts/concepts/needs), les trois niveaux et les champs d'un service : [Localité et services en ligne](/fr/charts/concepts/locality).

</Prereqs>

<Steps>

<Step title="Lire ce que le squelette déclare" id="read">

`alta chart new` a déjà écrit le niveau de l'agent et son unique besoin, un esprit :

<!-- example: docs-site/.generated/chart-quickstart/chart.json#/needs -->
```json [morning-brief/chart.json : needs]
(drawn from the CLI)
```

L'agent pense avec `"model": "need:mind"`. À côté, `"locality": "local-first"` : l'esprit peut être un modèle sur la machine, et l'agent peut utiliser l'outil `channel.send`, qui va sur le réseau où l'agent le choisit. Il n'y a pas de service Claude à écrire : si le propriétaire lie Claude, le moteur l'ajoute.

</Step>

<Step title="Essayer d'en dire moins que la vérité" id="floor">

Changer `"locality": "local-first"` en `"locality": "local"` et vérifier :

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

La ligne `detail` nomme ce qui va sur le réseau : ici l'outil `channel.send` (<ErrorRef id="chart.locality-floor" />). Écrire un autre mot ne baisse pas ce plancher ; seul le retrait de ce qui va sur le réseau le baisse. Remettre `"local-first"`.

</Step>

<Step title="Nommer un canal" id="channel">

Laisser l'agent écrire à son propriétaire sur Telegram, par son nom : ajouter un canal à l'agent dans `agents[0]`.

<!-- example: docs-site/.generated/services/channel.json -->
```json [morning-brief/chart.json : agents[0]]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-channel.txt -->
```text [Sortie]
(drawn from the CLI)
```

Deux erreurs. La première nomme la phase (`run`) et l'hôte (`api.telegram.org`) à déclarer (<ErrorRef id="external.undeclared" />) ; la seconde nomme le niveau qu'a maintenant le chart, `cloud`.

</Step>

<Step title="Déclarer le service" id="declare">

Ajouter le service à `external.services`. Écrire la raison pour le propriétaire, dans les deux langues ; dire qu'il faut un compte, et ce qui sort de la machine. Mettre `"locality": "cloud"` : le chart ne marche pas sans ce service.

<!-- example: docs-site/.generated/services/telegram.json -->
```json [morning-brief/chart.json : external.services[0]]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-ok.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne commence par `ok`. L'avertissement qui reste concerne la source provisoire, remplie à la [publication](/fr/marketplace/publish).

C'est la forme **épinglée** : chaque propriétaire a besoin de Telegram. Elle convient à un service dont le chart ne peut pas se passer (un service météo, l'API de son auteur).

</Step>

<Step title="Ou laisser le propriétaire choisir" id="need">

Un canal est un besoin, comme un esprit. Retirer le service, remettre `"locality"` à `"local-first"`, ajouter un besoin de canal, et y faire pointer l'agent :

<!-- example: docs-site/.generated/services/needs.json -->
```json [morning-brief/chart.json : needs, agents[0].channel]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-need.txt -->
```text [Sortie]
(drawn from the CLI)
```

Rien à déclarer : le canal du propriétaire est Telegram, WhatsApp, Slack, Discord ou la boîte de réception locale, et le service, les connexions et les réparations viennent avec.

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

## Quel niveau déclarer

- Tout marche hors ligne, rien ne va sur le réseau au fonctionnement : `local`.
- Le chart marche hors ligne et quelques extras sont en ligne : `local-first`, avec `"required": false` sur chacun de ces services. Un besoin dont les fournisseurs comptent un fournisseur local reste ici.
- Il a besoin d'un service pour faire son travail : `cloud`.
- Un téléchargement à l'installation seulement (un modèle, un paquet) : `"phase": ["install"]`, qui ne change pas le niveau.

Le store liste un chart avec des besoins au pire cas de ses fournisseurs, et dit « peut tourner 100 % en local » quand chaque besoin a un fournisseur local.

## Pièges

| À faire | À éviter |
|---|---|
| Un besoin pour un esprit ou un canal : `"needs": { "mind": {} }` | Une valeur qui demande « Claude ou local ? », ou Claude écrit dans `external` |
| Un service par entreprise ou produit, avec chaque hôte qu'il contacte | Un service par hôte |
| Une raison qui dit ce qui sort de la machine, sans s'adresser à personne : « La ville de la météo part au service météo. » | Une raison qui vend (« propulsé par la meilleure IA »), ou qui dit « tu » ou « vous » : <ErrorRef id="chart.texts-address" /> |
| Un compte dans `account`, et l'identifiant dans une connexion | Une clé, un jeton ou un mot de passe n'importe où dans le chart |

<NextSteps :items="[
  { title: 'Besoins', text: 'Un esprit, un canal : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Les niveaux, le plancher, et ce qui n’est pas vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Erreurs de alta lint', text: 'external.undeclared, chart.locality-floor et les autres.', link: '/fr/reference/errors#external-undeclared', kind: 'reference' },
]" />
