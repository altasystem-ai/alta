---
title: "Traduire un pack"
type: guide
description: "Ajouter le français à un pack écrit en anglais, et trouver les textes oubliés."
---

# Traduire un pack

Ton pack est en anglais et tu veux que les joueurs francophones le lisent en français.

## Solution

Chaque texte d'un pack est un objet avec une clé par langue. Ajoute `fr` à côté de chaque `en` :

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/title -->
```json [quests.json]
(tiré de l'exemple)
```

Pour trouver les textes oubliés, enregistre ce script sous `missing-fr.mjs` (il ne demande que Node) et lance-le sur chaque fichier :

<!-- example: examples/recipes/missing-fr.mjs -->
```js [missing-fr.mjs]
(tiré de l'exemple)
```

```sh [Terminal]
node missing-fr.mjs my-pack/quests.json
```

```text [Sortie, premières lignes]
quests[0].title: "My Pack: first steps"
quests[0].summary: "Replace this text: what the player learns here."
quests[0].steps[0].title: "Read what this pack is about"
quests[0].steps[1].title: "Pick a pace"
```

Chaque ligne est un texte sans français, et où il est. Quand chaque texte a son français, le script le dit et sort avec 0.

## Comment ça marche

Le jeu parle anglais et français. Il montre chaque texte dans la langue du joueur, et l'anglais quand cette langue manque : un pack à moitié traduit marche quand même. `alta lint` ne signale pas une traduction manquante ; le script, si, avec le chemin de chaque texte dans le fichier. En français, tutoie le joueur, comme le jeu.

## Variantes

- **En CI.** Ajoute `node missing-fr.mjs <fichier>` après `alta lint` dans ton workflow : il fait échouer le job quand un texte n'a pas de français. Vois [Vérifier un dépôt dans GitHub Actions](https://docs.altasystem.ai/fr/recipes/ci-github-actions).
- **D'autres langues.** Le jeu ne parle pour l'instant qu'anglais et français ; une autre clé reste dans le fichier mais n'est jamais affichée.
- **Avec un agent.** Le [MCP auteur](/fr/recipes/agent-writes-pack) lit et écrit les mêmes fichiers : demande à ton agent d'ajouter le français et de lancer la vérification.

<NextSteps :items="[
  { title: 'Créer un pack de quêtes', text: 'Ton premier pack, vérifié et joué.', link: '/fr/guides/quests/create-pack', kind: 'guide' },
  { title: 'Vérifier un dépôt dans GitHub Actions', text: 'alta lint à chaque pull request.', link: 'https://docs.altasystem.ai/fr/recipes/ci-github-actions', kind: 'guide' },
  { title: 'Faire écrire un pack par un agent', text: 'Ton agent écrit, alta lint vérifie.', link: '/fr/recipes/agent-writes-pack', kind: 'guide' },
]" />
