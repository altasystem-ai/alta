---
title: Comment le jeu montre un chart
type: concept
description: "Le standard des charts ne connaît pas les quêtes. Le jeu est un rendu possible d'un chart : voici comment il fait d'une installation une quête que le propriétaire joue."
---

# Comment le jeu montre un chart

Un chart parle de releases, de parties et de preuves ; le terminal les montre comme un plan (`alta install`, `alta template`). Le jeu est un autre rendu du même chart : il fait d'une installation une quête. Seule cette page emploie les mots du jeu.

<!--@include: @/.generated/charts/game-rendering.fr.txt-->

## L'installation, telle que le propriétaire la joue

1. **Ce que ça demande.** La première étape liste les comptes, ce que chaque agent peut faire, ce que le serveur doit permettre, et les réparations que le propriétaire peut autoriser (décochées).
2. **Les choix.** Chaque valeur est une question ; un choix trop gros pour la machine est grisé, avec la raison.
3. **Les charts à installer d'abord**, chacun une étape qui passe au vert quand il est installé.
4. **Les connexions**, chacune avec son étape ; un secret ou un code y est demandé, jamais gardé.
5. **Les parties**, chacune une carte de plan et un oui.
6. **Les preuves**, qui mettent au vert les dernières étapes de la quête.

Désinstaller est une deuxième quête : l'annulation de chaque partie, dans l'ordre inverse.

## Le voir depuis un terminal

`alta template <chart> --renderer game` affiche les quêtes que le jeu construirait, sans jeu ni serveur. Pour le chart du [démarrage rapide](https://docs.altasystem.ai/fr/charts/quickstart) :

```sh [Terminal]
alta template morning-brief --renderer game
```

<!-- example: docs-site/.generated/chart-quickstart/template-game.txt -->
```text [Sortie]
(drawn from the CLI)
```

## Ce qu'un auteur écrit

Rien de propre au jeu. Tu écris un chart ; le jeu en tire la quête. Un chart qui passe `alta lint` est une quête que le jeu accepte.

<NextSteps :items="[
  { title: 'Ton premier chart en 5 minutes', text: 'Crée un chart et vois son plan.', link: 'https://docs.altasystem.ai/fr/charts/quickstart', kind: 'guide' },
  { title: 'Quêtes et preuves', text: 'Comment les quêtes prouvent une étape sur la machine.', link: '/fr/concepts/quests-and-proof', kind: 'concept' },
]" />
