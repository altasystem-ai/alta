---
title: Questions
type: concept
description: "Ce que le propriétaire choisit en installant un chart : les types de question, deux façons d'utiliser une réponse, et pourquoi un chart n'a pas de templates ni de secret."
---

# Questions

Une question est ce qu'un chart demande à son propriétaire : à quelle heure, quel dossier. Le chart déclare la question, la réponse est gardée avec la release, et un même chart convient à chaque propriétaire. Quel modèle ou quel canal n'est pas une question : c'est un [besoin](/fr/charts/concepts/needs), lié une fois pour tous les charts.

<!-- example: examples/chart-agent/morning-brief/chart.json#/questions -->
```json [chart.json : questions]
(drawn from the example)
```

Cette question a un `default` : l'installation y répond donc seule, son étape montre `07:30` et propose « changer ». Seule une question sans défaut et sans rien à lire est posée.

## De quoi une question est faite

| Champ | Règle |
|---|---|
| son id (la clé) | une minuscule, puis des minuscules, des chiffres ou `-` : 32 caractères au plus |
| `ask` | la question elle-même ; obligatoire |
| `type` | `text`, `number`, `boolean`, `time` ou `choice` ; obligatoire. Un `time` est une heure choisie, jamais tapée : `"07:30"` |
| `hint` | une phrase d'aide |
| `choices` | pour un `choice` : chaque id avec son texte, ou avec `{ "label", "hint" }`. `hint` est la phrase d'aide affichée sous ce choix |
| `default` | la réponse quand le propriétaire ne change rien |
| `optional` | `true` quand la question peut rester vide |
| `when` | posée seulement après cette réponse à une autre question |

Chaque champ est dans la [référence des champs](/fr/reference/standards/chart#value).

## Utiliser une réponse

Il y a deux endroits, et deux façons de l'écrire :

- **Dans un texte que l'agent lit**, ses instructions ou un prompt, `{{answers.city}}` devient la réponse. `{{owner}}`, `{{language}}` et `{{timezone}}` y marchent aussi.
- **Dans `chart.json`**, la chaîne entière `"$hour"` tient lieu de réponse : l'heure d'un horaire `daily`, et les arguments d'une étape, d'une connexion ou d'une preuve de l'extension du moteur. Ils sont résolus avant que le plan soit montré : le propriétaire lit toujours ce qui va tourner.

Un nom qui n'est pas une question du chart est refusé (<ErrorRef id="chart.core" />, <ErrorRef id="chart.ref-unknown" />), tout comme une réponse qui ne convient pas à l'endroit (<ErrorRef id="chart.ref-kind" />).

`when` utilise quelque chose seulement pour certaines réponses : une question, une automatisation, un plugin ou une vérification. Il a une question et la réponse voulue, ou une liste de réponses. Il n'y a ni *et*, ni *ou*, ni *non*.

```json
"questions": {
  "evening": { "ask": "A message in the evening too?", "type": "boolean", "default": false },
  "evening-time": { "ask": "At what time in the evening?", "type": "time", "default": "18:30", "when": { "evening": true } }
}
```

Avec une autre réponse, le chart tourne comme s'il ne posait pas la question.

## Aller plus loin, avec l'extension du moteur

`extensions["ai.altasystem.engine"].values` ajoute à une question, par son id. `kind` fait d'un texte un `email` ou un `path` ; `min`, `max` et `pattern` le bornent. Trois champs évitent de la saisie au propriétaire :

- `suggest` remplit le champ, et la question est toujours posée : le propriétaire garde la suggestion ou écrit autre chose. Seul un texte sans `default` peut en avoir un.
- `from` répond sans poser la question, avec ce que la machine sait déjà. La réponse est montrée avec « changer ».
- `ideas` propose des noms de la machine sous un texte : `{ "folders": "remarkable" }` donne les dossiers de la tablette. Un autre nom peut toujours être tapé.

Cette question du chart d'Alta OS lui-même utilise les deux premiers :

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/values/display-name -->
```json [chart.json : extensions → ai.altasystem.engine → values.display-name]
(drawn from the CLI)
```

| Source | Ce qu'elle lit | Où |
|---|---|---|
| `computer.first_name`, `computer.full_name` | Le nom du compte ouvert sur l'ordinateur, lu sur la machine et envoyé nulle part | `suggest` |
| `answers.<clé>` | Ce que le moteur sait déjà depuis la mise en place de la machine : `slug`, `language`, `timezone`, `display_name` | `suggest`, `from` |
| `owner.<clé>` | Le profil du propriétaire : `slug`, `display_name`, `language`, `timezone` | `suggest`, `from` |
| `values.<id>` | Une autre question du chart : sa réponse telle quelle quand elle convient, sinon son premier mot en minuscules et chiffres | `from` |

Dans une liste, la première source dont la réponse respecte les règles de la question gagne. Sans réponse, le champ commence vide.

## Des questions sur un même écran

`groups`, dans la même extension, réunit sur un écran, sous un seul titre, des questions posées ensemble. Une app montre le groupe à la place de sa première question ; `ask` les pose même quand elles ont un défaut.

```json [chart.json : extensions → ai.altasystem.engine]
"groups": [
  { "id": "when", "ask": true, "title": { "en": "At what time?", "fr": "À quelle heure ?" }, "values": ["morning-time", "evening", "evening-time"] }
]
```

## Donner les réponses

- Dans une app, chaque question est une étape de l'installation.
- Depuis un terminal, `alta install <chart> --values values.json`. `alta upgrade` garde les réponses de la release, sauf si `--values` les change.
- `alta template <chart> --values values.json` montre le résultat sans installer.

## Pourquoi pas de templates

Un template est un programme caché dans un texte : le propriétaire ne peut pas lire ce qu'il produira. Quand un chart semble en avoir besoin, ce qui manque est une action de la [liste fermée](/fr/reference/standards/executors) qui fait le travail, pour que le propriétaire la voie sur un plan.

## Jamais un secret, jamais un fournisseur

Une réponse est gardée dans la release et montrée sur les plans. Un mot de passe, un jeton ou une clé n'est jamais demandé par une question : un plugin demande les siens avec `asks`, une [connexion](/fr/charts/concepts/sign-ins) dans son étape, et le secret va directement au programme qui en a besoin. Un défaut qui ressemble à un secret est refusé (<ErrorRef id="chart.value-secret" />).

Une question ne choisit jamais un fournisseur non plus. Un choix « Claude ou local ? » est un besoin, et lint le dit (<ErrorRef id="chart.need-instead" />).

<NextSteps :items="[
  { title: 'Besoins', text: 'Ce que le propriétaire lie une fois, pour tous les charts.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Connexions', text: 'Où va un secret à la place.', link: '/fr/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parties', text: 'Comment les réponses arrivent aux actions.', link: '/fr/charts/concepts/parts', kind: 'concept' },
]" />
