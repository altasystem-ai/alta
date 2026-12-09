---
title: Dire ce que ton chart utilise en ligne
type: guide
description: "Déclare la localité de ton chart, ses besoins et chaque service en ligne qu'il utilise, avec alta lint qui te dit exactement ce qui manque, puis lis ce que le propriétaire voit avant d'installer."
---

# Dire ce que ton chart utilise en ligne

Tu dis à ceux qui installent ton chart à quel point il a besoin du réseau, et à quoi il parle. Un esprit ou un canal est un **besoin** : le joueur choisit le fournisseur, et tu n'écris rien à son sujet. Un service que ton chart utilise toujours se déclare dans `external`. `alta lint` voit chaque usage du réseau que ton chart nomme et te dit ce qui manque ; le propriétaire lit le résultat à la première étape de l'installation.

<Prereqs time="10 minutes">

- Le chart `morning-brief` de [ton premier chart](/fr/charts/quickstart), ou n'importe quel chart d'agent fait avec `alta chart new --kind agent`.
- [Les besoins](/fr/charts/concepts/needs), les trois niveaux et les champs d'un service : [Localité et services en ligne](/fr/charts/concepts/locality).

</Prereqs>

<Steps>

<Step title="Lis ce que le squelette déclare" id="read">

`alta chart new` a déjà écrit le niveau de l'agent et son unique besoin, un esprit :

<!-- example: docs-site/.generated/chart-quickstart/chart.json#/needs -->
```json [morning-brief/chart.json : needs]
(drawn from the CLI)
```

L'agent pense avec `"model": "need:mind"`. À côté, `"locality": "local-first"` : l'esprit peut être un modèle sur la machine, et l'agent peut utiliser l'outil `message`, qui va sur le réseau où il veut. Il n'y a pas de service Claude à écrire : si le joueur lie Claude, le jeu l'ajoute.

</Step>

<Step title="Essaie d'en dire moins que la vérité" id="floor">

Change `"locality": "local-first"` en `"locality": "local"` et vérifie :

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

Lint liste chaque champ qui contacte le réseau. Tu ne peux pas baisser ce plancher en écrivant un autre mot ; seulement en retirant ce qui contacte le réseau. Remets `"local-first"`.

</Step>

<Step title="Nomme un canal" id="channel">

Laisse l'agent écrire à son propriétaire sur Telegram, par son nom : ajoute un canal à l'agent dans `agents[0]`.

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

Le message nomme la phase (`run`) et l'hôte (`api.telegram.org`) à déclarer, et le niveau qu'a maintenant le chart.

</Step>

<Step title="Déclare le service" id="declare">

Ajoute le service à `external.services`. Écris la raison pour le propriétaire, dans les deux langues ; dis qu'il faut un compte, et ce qui sort de la machine. Mets `"locality": "cloud"` : le chart ne marche pas sans lui.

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

L'avertissement qui reste concerne la source provisoire, remplie quand tu [publies](/fr/marketplace/publish). C'est la forme **épinglée** : chaque propriétaire a besoin de Telegram. Garde-la pour un service dont ton chart ne peut pas se passer (un service météo, ta propre API).

</Step>

<Step title="Ou laisse le joueur choisir" id="need">

Un canal est un besoin, comme un esprit. Retire le service, remets `"locality"` à `"local-first"`, ajoute un besoin de canal, et fais-y pointer l'agent :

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

Rien à déclarer : le canal du joueur est Telegram ou la boîte de réception locale, et le service, les connexions et les réparations viennent avec.

</Step>

<Step title="Lis ce que voit le propriétaire" id="consent">

La première étape de l'installation est le oui du propriétaire. Elle dit à quel fournisseur chaque besoin est lié, puis les services. `--renderer game --json` affiche l'installation telle que le jeu la montre ; l'étape d'accord est la première étape de la première quête :

```sh [Terminal]
alta template morning-brief --renderer game --json
```

<!-- example: docs-site/.generated/services/consent.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

Sans choix encore, le jeu propose le premier fournisseur de chaque sorte, avec « changer ». Un propriétaire qui a choisi « 100 % local » :

```sh [Terminal]
alta template morning-brief --renderer game --json --local-only
```

<!-- example: docs-site/.generated/services/consent-local.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

Claude et Telegram ont disparu, et leurs connexions aussi : le même chart, lié à un modèle sur la machine et à la boîte de réception locale. `--bind mind=local,channel=inbox` les choisit un par un.

</Step>

</Steps>

## Choisir le niveau

- Tout marche hors ligne, rien ne contacte le réseau en tournant : `local`.
- Le chart marche hors ligne et quelques extras sont en ligne : `local-first`, et marque chacun de ces services `"required": false`. Un besoin dont les fournisseurs comptent un local reste ici.
- Il a besoin d'un service pour faire son travail : `cloud`.
- Un téléchargement à l'installation seulement (un modèle, un paquet) : `"phase": ["install"]`, qui ne change pas le niveau.

La boutique liste un chart avec des besoins au pire cas de ses fournisseurs, et dit « peut tourner 100 % en local » quand chaque besoin a un fournisseur local.

## Pièges

| Fais | Évite |
|---|---|
| Un besoin pour un esprit ou un canal : `"needs": { "mind": {} }` | Une valeur qui demande « Claude ou local ? », ou Claude écrit dans `external` |
| Un service par entreprise ou produit, avec chaque hôte qu'il contacte | Un service par hôte |
| Une raison qui dit ce que le propriétaire donne : « ce que tu demandes part au service météo » | Une raison qui vend : « propulsé par la meilleure IA » |
| Un compte dans `account`, et l'identifiant dans une connexion | Une clé, un jeton ou un mot de passe n'importe où dans le chart |

<NextSteps :items="[
  { title: 'Besoins', text: 'Un esprit, un canal : ce que le joueur lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Les niveaux, le plancher, et ce qui n’est pas vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Erreurs de alta lint', text: 'external.undeclared, chart.locality-floor et les autres.', link: '/fr/reference/errors#external-undeclared', kind: 'reference' },
]" />
