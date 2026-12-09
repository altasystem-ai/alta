---
title: "Les composants du jeu"
type: "reference"
description: "Les éléments de @altasystem/ui qui dessinent les parties propres au jeu : la ligne du guide, le panneau de quête, le parcours, ce qu'une quête débloque. Générés depuis le manifeste de la bibliothèque, comme ses autres composants."
---

# Les composants du jeu

Les éléments de `@altasystem/ui` qui dessinent les parties propres au jeu : la ligne du guide, le panneau de quête, le parcours, ce qu'une quête débloque. Générés depuis le manifeste de la bibliothèque, comme ses autres composants.

| Composant | Balise | Ce que c'est |
|---|---|---|
| [narrator-line](/fr/ui/components/narrator-line) | `<alta-narrator-line>` | Une ligne dite par le guide, tapée lettre à lettre, avec un ton. |
| [unlock-tags](/fr/ui/components/unlock-tags) | `<alta-unlock-tags>` | Ce que finir une quête ouvre : compétences, agents, automatisations, charts, quêtes. |
| [achievement-toast](/fr/ui/components/achievement-toast) | `<alta-achievement-toast>` | Un court message quand quelque chose est prouvé ou fini. |
| [quest-rail](/fr/ui/components/quest-rail) | `<alta-quest-rail>` | Le panneau qui tient une quête à côté de la page : normal, large, plein écran ou replié ; une feuille du bas sur téléphone ; à la demande, il ne s'ouvre que quand une étape a besoin de toi. |
| [journey](/fr/ui/components/journey) | `<alta-journey>` | Les étapes d'un guide hors du jeu, dans l'ordre : faites, maintenant, à faire, ou pas utiles ici ; avec `play`, l'étape à faire se joue sous la liste (`line="plain"` passe à sa chaîne). |
