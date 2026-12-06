---
title: "Un univers renomme, il ne change pas le jeu"
type: concept
description: "Un univers est un habillage fait de données : les mêmes entités, quêtes et règles, sous d'autres noms, formes et couleurs."
---

# Un univers renomme, il ne change pas le jeu

Un univers, c'est l'allure du monde et le nom des choses. Dessous, chaque univers joue les mêmes entités, les mêmes quêtes et les mêmes règles : changer d'univers change l'image, jamais le jeu.

<svg class="alta-diagram" viewBox="0 0 480 236" role="img" aria-labelledby="un-title-fr">
  <title id="un-title-fr">Un monde, trois univers : les mêmes entités neutres (un agent, un module, une automatisation) dessinées côte à côte par l'univers de l'océan, de l'espace et de la fantasy.</title>
  <defs><marker id="un-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box player" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">Les mêmes entités</text><text class="dim" x="40" y="58">agent · module · automatisation · compte</text>
  <path class="line" d="M84 76V112" marker-end="url(#un-arrow-fr)"/>
  <path class="line" d="M240 76V112" marker-end="url(#un-arrow-fr)"/>
  <path class="line" d="M396 76V112" marker-end="url(#un-arrow-fr)"/>
  <rect class="box" x="20" y="116" width="134" height="112" rx="10"/>
  <text x="34" y="142">Océan</text><text class="dim" x="34" y="166">un récif</text><text class="dim" x="34" y="186">une créature</text><text class="dim" x="34" y="206">un courant</text>
  <rect class="box" x="173" y="116" width="134" height="112" rx="10"/>
  <text x="187" y="142">Espace</text><text class="dim" x="187" y="166">une galaxie</text><text class="dim" x="187" y="186">une planète</text><text class="dim" x="187" y="206">une orbite</text>
  <rect class="box" x="326" y="116" width="134" height="112" rx="10"/>
  <text x="340" y="142">Fantasy</text><text class="dim" x="340" y="166">un royaume</text><text class="dim" x="340" y="186">une salle</text><text class="dim" x="340" y="206">un rituel</text>
</svg>

## Trois habillages, un seul état

Le jeu arrive avec trois univers : un océan où le système est un récif, un univers de l'espace fait de planètes et d'orbites, et un royaume de fantasy original. Dans le jeu, le joueur passe de l'un à l'autre avec une touche, et tout reste en place : les mêmes agents, les mêmes quêtes, la même progression. Seuls les noms, les formes, les couleurs et les textes changent.

## Un univers, ce sont des données

Un univers est un dossier de données, jamais du code. Il donne un nom à chaque sorte et à chaque état neutres, ses propres textes dans chaque langue, et une direction artistique : un sol, des particules, une forme par sorte d'entité prise dans une liste fermée de formes, une palette et une police d'une courte liste. Il peut apporter son propre accueil et ses propres cinématiques, tant qu'ils suivent les mêmes temps que ceux du jeu neutre.

Il ne contient ni adresse ni script, et sa taille est limitée. Un univers publié par un inconnu peut donc changer l'allure du monde, et rien d'autre.

## Des mots à lui

Chaque univers déclare ses **mots distinctifs** : les noms qui n'appartiennent qu'à lui. `alta lint` refuse un univers dont un mot distinctif est un des mots neutres du jeu, ou un nom qu'un autre univers a déjà pris. La règle marche aussi dans l'autre sens : le contenu neutre, comme un pack de quêtes ou la doc, n'utilise jamais un mot qui appartient à un univers. C'est ce qui permet à chaque pack de se jouer dans chaque univers.

## Ce que ça implique pour toi

- Écris tes quêtes, articles et guides avec des mots neutres : ils se liront bien dans chaque univers.
- Pour donner au monde une nouvelle allure et de nouveaux noms, écris un univers, pas une quête.
- Donne à ton univers au moins quatre mots distinctifs à lui, et garde-les hors de tout le reste.

<NextSteps :items="[
  { title: 'Créer un univers', text: 'De nouveaux noms et un nouveau look, le même jeu.', link: '/fr/guides/universes/create', kind: 'guide' },
  { title: 'Le modèle du monde', text: 'Les entités et les états que lit chaque vérification.', link: '/fr/concepts/world-model', kind: 'concept' },
  { title: 'Standard des univers', text: 'Chaque champ d’un univers.', link: '/fr/reference/standards/universe', kind: 'reference' },
]" />
