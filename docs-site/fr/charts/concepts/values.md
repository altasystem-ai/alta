---
title: Valeurs
type: concept
description: "Ce que le propriétaire choisit en installant un chart : sortes, valeurs par défaut, références par nom, et pourquoi un chart n'a pas de templates ni de secret."
---

# Valeurs

Une valeur est ce que le propriétaire choisit pour un chart : à quelle heure, quel dossier. Les valeurs existent pour qu'un même chart convienne à chaque propriétaire sans template : le chart déclare la question, et la réponse est gardée avec la release. Quel esprit ou quel canal n'est pas une valeur : c'est un [besoin](/fr/charts/concepts/needs), lié une fois pour tous les charts.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

Cette valeur a un `default` : l'installation y répond donc sans poser de question, son étape montre `07:30` et propose « changer ». Seule une valeur sans défaut et sans rien à lire est demandée.

## De quoi une valeur est faite

| Champ | Règle |
|---|---|
| son id (la clé) | une minuscule, puis des minuscules, des chiffres ou `-` : 32 caractères au plus |
| `kind` | `text`, `choice`, `time`, `email`, `path`, `number` ou `boolean`. Un `time` est une heure choisie, jamais tapée : `"07:30"` |
| `label`, `hint` | ce que le propriétaire lit, en anglais et en français |
| `required` | `true`, sauf si le chart dit `false` |
| `default` | la réponse quand le propriétaire ne change rien |
| `min`, `max`, `pattern` | les limites d'un `text` (`pattern` est ancré) ou d'un `number` (`min`, `max`) |
| `choices` | les options d'un `choice`, chacune avec un `id` et un `label` |

Chaque champ est dans la [référence des champs](/fr/reference/standards/chart#value).

## Utiliser une valeur

Un chart fait référence à une valeur par son nom : la chaîne entière est `"$hour"`. Elle n'est jamais collée dans un autre texte, et il n'y a ni boucle ni expression. Les arguments d'une partie sont résolus en valeurs littérales avant que son plan soit montré : le propriétaire lit toujours ce qui va tourner.

- Une référence est permise dans les arguments d'une partie ou d'une connexion, dans l'horaire d'une automatisation et dans les paramètres d'une preuve. Un id inconnu est refusé (<ErrorRef id="chart.ref-unknown" />), tout comme une valeur dont la sorte ne convient pas à l'endroit (<ErrorRef id="chart.ref-kind" />).
- Tout `{{`, `${` ou `<%` dans `chart.json` est refusé (<ErrorRef id="chart.no-template" />).

`when` montre ou utilise quelque chose seulement pour certaines réponses : `"when": { "value": "voice", "is": [true] }`, ou pour un besoin, `"when": { "need": "mind", "is": ["local"] }`. Il prend une valeur et une liste : ni `and`, ni `or`, ni `not`.

Sur une valeur, `when` ne pose la question qu'après cette réponse à une autre : l'heure d'un message du soir, une fois ce message voulu. Avec une autre réponse, le chart tourne comme s'il ne déclarait pas la valeur.

## Des questions sur un même écran

`groups` réunit sur un écran, sous un seul titre, des valeurs demandées ensemble. Une app montre le groupe à la place de sa première valeur ; `ask` demande ses valeurs même quand elles ont un défaut.

```json
"groups": [
  { "id": "when", "ask": true, "title": { "en": "At what time?", "fr": "À quelle heure ?" }, "values": ["morning-time", "evening", "evening-time"] }
]
```

## Remplir une réponse depuis l'ordinateur

Trois champs évitent de la saisie au propriétaire :

- `suggest` remplit le champ, et la question est toujours posée : le propriétaire garde la suggestion ou écrit autre chose. Seule une valeur `text` sans `default` peut en avoir un.
- `from` répond sans poser la question, avec ce que la machine sait déjà. La réponse est montrée avec « changer ».

- `ideas` propose des noms de la machine sous un `text` : `{ "folders": "remarkable" }` donne les dossiers de la tablette. Un autre nom peut toujours être tapé.

Cette valeur du chart d'Alta OS lui-même utilise les deux :

<!-- example: docs-site/.generated/charts/alta-os.json#/values/display-name -->
```json [chart.json: values.display-name]
(drawn from the CLI)
```

| Source | Ce qu'elle lit | Où |
|---|---|---|
| `computer.first_name`, `computer.full_name` | Le nom du compte ouvert sur l'ordinateur, lu sur la machine et envoyé nulle part | `suggest` |
| `answers.<clé>` | Ce que le moteur sait déjà depuis la mise en place de la machine : `slug`, `language`, `timezone`, `display_name` | `suggest`, `from` |
| `owner.<clé>` | Le profil du propriétaire : `slug`, `display_name`, `language`, `timezone` | `suggest`, `from` |
| `values.<id>` | Une autre valeur du chart : telle quelle quand elle convient, sinon son premier mot en minuscules et chiffres | `from` |

Dans une liste, la première source dont la réponse respecte les règles de la valeur gagne. Sans réponse, le champ commence vide.

## Donner les valeurs

- Dans une app, chaque valeur est une étape de l'installation.
- Depuis un terminal, `alta install <chart> --values values.json`. `alta upgrade` garde les valeurs de la release, sauf si `--values` les change.
- `alta template <chart> --values values.json` montre le résultat sans installer.

## Pourquoi pas de templates

Un template est un programme caché dans un texte : le propriétaire ne peut pas lire ce qu'il produira. Quand un chart semble en avoir besoin, ce qui manque est une action de la [liste fermée](/fr/reference/standards/executors) qui fait le travail, pour que le propriétaire la voie sur un plan.

## Jamais un secret, jamais un fournisseur

Une valeur est gardée dans la release et montrée sur les plans. Un mot de passe, un jeton ou une clé n'est jamais une valeur : il est demandé à l'étape de [connexion](/fr/charts/concepts/sign-ins) et va directement au programme qui en a besoin. Un défaut qui ressemble à un secret est refusé (<ErrorRef id="chart.value-secret" />).

Une valeur ne choisit jamais un fournisseur non plus. Un choix « Claude ou local ? » est un besoin, et lint le dit (<ErrorRef id="chart.need-instead" />).

<NextSteps :items="[
  { title: 'Besoins', text: 'Ce que le propriétaire lie une fois, pour tous les charts.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Connexions', text: 'Où va un secret à la place.', link: '/fr/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parties', text: 'Comment les valeurs arrivent aux actions.', link: '/fr/charts/concepts/parts', kind: 'concept' },
]" />
