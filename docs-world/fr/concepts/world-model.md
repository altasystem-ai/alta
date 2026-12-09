---
title: "Le modèle du monde"
type: concept
description: "Tout ce qui est dans le monde d'un joueur est une chose réelle de sa machine, nommée par des mots neutres que chaque univers dessine et renomme."
---

# Le modèle du monde

Tout ce que le joueur voit dans son monde est une chose réelle de sa machine : un agent, un module, une automatisation, un compte relié. Le jeu la lit, lui donne une sorte neutre et un état, et laisse l'univers décider de son allure et de son nom.

<svg class="alta-diagram" viewBox="0 0 480 360" role="img" aria-labelledby="wm-title-fr">
  <title id="wm-title-fr">De la machine à l'écran : la machine est lue dans une carte, la carte devient des entités neutres, et un univers les dessine et les nomme.</title>
  <defs><marker id="wm-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">1. La machine</text><text class="dim" x="40" y="58">agents, modules, automatisations, comptes, appareils</text>
  <path class="line" d="M240 76V96" marker-end="url(#wm-arrow-fr)"/>
  <rect class="box" x="20" y="100" width="440" height="68" rx="10"/>
  <text x="40" y="128">2. La carte du système</text><text class="dim" x="40" y="150">lue seulement : ce qui existe, son état, d'où ça vient</text>
  <path class="line" d="M240 168V188" marker-end="url(#wm-arrow-fr)"/>
  <rect class="box player" x="20" y="192" width="440" height="68" rx="10"/>
  <text x="40" y="220">3. Des entités neutres</text><text class="dim" x="40" y="242">une sorte (module, automatisation…) et un état</text>
  <path class="line" d="M240 260V280" marker-end="url(#wm-arrow-fr)"/>
  <rect class="box" x="20" y="284" width="440" height="68" rx="10"/>
  <text x="40" y="312">4. Un univers les dessine</text><text class="dim" x="40" y="334">ses noms, ses formes, ses couleurs ; mêmes entités</text>
</svg>

## Lu, jamais inventé

Le jeu part d'une carte du système : un fichier qui liste ce qui est installé et ce qui tourne sur la machine, avec l'endroit où chaque fait a été lu. Chaque entité garde son vrai nom (l'identifiant d'un module, le nom d'une automatisation), son état et sa provenance : mesurée, ancienne, déclarée ou exemple. Ce qui n'a pas de source est dessiné comme une maquette, et marqué comme tel : le joueur ne prend jamais une image pour sa machine.

## Des sortes neutres

Les entités ont un petit nombre de sortes, en liste fermée : `core` (l'agent principal, celui à qui tu parles), `agent` (les agents autour de lui), `module`, `proposed`, `automation`, `device`, `account`, `interface` (une façon de parler au système, comme la voix ou une messagerie), `market` et `peer`. Leurs états sont aussi simples : en marche, en pause, dégradé, absent, et quelques autres.

Prends une automatisation qui envoie un brief du matin. Sur la machine, c'est une tâche planifiée. Dans le modèle du monde, c'est une entité de sorte `automation`, état `running`, avec sa période. Dans l'univers de l'océan, ce sera peut-être un courant ; dans l'univers de l'espace, une orbite. La quête qui demande au joueur de l'activer ne s'en soucie pas : elle vérifie l'entité, pas l'image.

## Pourquoi des mots neutres

Pour que le même contenu marche dans chaque univers. Un pack de quêtes, un article du store ou un guide écrit avec des mots neutres se joue pareil sous n'importe quel habillage, et on peut ajouter un univers sans toucher à une seule quête. C'est aussi pourquoi les mots d'un univers n'apparaissent jamais dans le contenu neutre : la doc et `alta lint` les tiennent à part.

## Ce que ça implique pour toi

- Écris tes quêtes et tes vérifications sur les entités et leurs états, jamais sur le nom qu'un univers leur donne.
- Utilise les sortes de la [liste fermée](https://docs.altasystem.ai/fr/reference/standards/closed-lists#entity-kinds) ; un pack ne peut pas en ajouter.
- Pour changer l'allure du monde ou le nom des choses, écris un univers, pas une quête.

<NextSteps :items="[
  { title: 'Univers', text: 'Un univers renomme, il ne change pas le jeu.', link: '/fr/concepts/universes', kind: 'concept' },
  { title: 'Prouver une étape par la machine', text: 'La vérification qui termine une étape.', link: '/fr/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Les types de vérification du jeu', text: 'Ce que seul le jeu prouve : les entités, le modèle du monde, les missions.', link: '/fr/reference/standards/checks', kind: 'reference' },
]" />
