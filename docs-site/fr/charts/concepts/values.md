---
title: Valeurs
type: concept
description: "Ce que le propriétaire choisit en installant un chart : genres, valeurs par défaut, références par nom, et pourquoi un chart n'a pas de templates et ne contient jamais de secret."
---

# Valeurs

Les valeurs sont ce que le propriétaire choisit : à quelle heure, quel dossier. Elles sont demandées une fois, à l'installation, et gardées avec la release. Quel esprit ou quel canal n'est pas une valeur : c'est un [besoin](/fr/charts/concepts/needs), lié une fois pour tous les charts.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

## Utiliser une valeur

Un chart fait référence à une valeur par son nom : la chaîne entière est `"$hour"`. Elle n'est jamais collée dans un autre texte, et il n'y a ni boucle ni condition. Les arguments d'une partie sont résolus en valeurs littérales avant que son plan soit montré : le propriétaire lit toujours ce qui va tourner.

`when` montre ou utilise quelque chose seulement pour certaines réponses : `"when": { "value": "voice", "is": [true] }`, ou pour un besoin, `"when": { "need": "mind", "is": ["local"] }`.

## Remplir une réponse depuis l'ordinateur

Deux champs évitent de la saisie au propriétaire :

- `suggest` remplit le champ, et la question est toujours posée : le propriétaire garde la suggestion ou écrit autre chose.
- `from` répond sans poser la question, avec ce que la machine sait déjà. La réponse est montrée avec « changer ».

```json
"values": {
  "display-name": { "kind": "text", "label": { "en": "My name is", "fr": "Je m'appelle" }, "suggest": "computer.first_name" },
  "timezone": { "kind": "text", "label": { "en": "Time zone", "fr": "Fuseau horaire" }, "from": "owner.timezone" }
}
```

| Source | Ce qu'elle lit | Où |
|---|---|---|
| `computer.first_name`, `computer.full_name` | Le nom du compte ouvert sur l'ordinateur | `suggest` |
| `owner.language`, `owner.timezone` | La langue et le fuseau horaire du propriétaire, sinon de l'ordinateur | `suggest`, `from` |
| `owner.display_name` | Le nom déjà donné à un autre chart | `suggest`, `from` |

Dans une liste, la première source qui a une réponse gagne. Sans réponse, le champ commence vide. Toutes les sources sont dans la [référence](/fr/charts/reference).

## Donner les valeurs

- Dans une app, chaque valeur est une question de l'installation.
- Depuis un terminal, `alta install <chart> --values values.json`. `alta upgrade` garde les valeurs de la release, sauf si `--values` les change.
- `alta template <chart> --values values.json` montre le résultat sans installer.

## Pourquoi pas de templates

Un template est un programme caché dans un texte. Quand tu crois en avoir besoin, la réponse est une action qui le fait, dans la liste fermée, pour que le propriétaire la voie sur un plan. Demande-la.

## Jamais un secret

Une valeur est gardée dans la release et montrée sur les plans. Un mot de passe, un jeton ou une clé n'est jamais une valeur : il est demandé à l'étape de [connexion](/fr/charts/concepts/sign-ins) et va directement au programme qui en a besoin.

<NextSteps :items="[
  { title: 'Connexions', text: 'Où va un secret à la place.', link: '/fr/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parties', text: 'Comment les valeurs arrivent aux actions.', link: '/fr/charts/concepts/parts', kind: 'concept' },
]" />
