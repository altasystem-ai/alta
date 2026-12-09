---
title: "La carte de plan et l'accord du joueur"
type: concept
description: "Rien n'agit sur la machine d'un joueur avant qu'il dise oui sur une carte de plan, et aucun agent ni pack ne peut le dire à sa place."
---

# La carte de plan et l'accord du joueur

Rien ne change sur la machine d'un joueur avant qu'il dise oui. Chaque action montre d'abord une carte de plan, et seul le joueur peut l'accepter : ni un pack de quêtes, ni un article du store, ni un agent.

<svg class="alta-diagram" viewBox="0 0 480 360" role="img" aria-labelledby="ct-title-fr">
  <title id="ct-title-fr">La carte de plan : une action est proposée, la carte montre le plan, le joueur accepte, l'action tourne, une vérification la prouve. Un agent peut proposer, mais s'arrête avant le oui du joueur.</title>
  <defs><marker id="ct-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="300" height="60" rx="10"/>
  <text x="40" y="34">Proposée</text><text class="dim" x="40" y="54">par une quête, un article ou un agent</text>
  <path class="line" d="M170 68V84" marker-end="url(#ct-arrow-fr)"/>
  <rect class="box" x="20" y="88" width="300" height="60" rx="10"/>
  <text x="40" y="114">La carte de plan</text><text class="dim" x="40" y="134">ce qui tourne, ce qui change, l'annuler</text>
  <path class="line" d="M170 148V164" marker-end="url(#ct-arrow-fr)"/>
  <rect class="box player" x="20" y="168" width="300" height="60" rx="10"/>
  <text x="40" y="194">Le joueur dit oui</text><text class="dim" x="40" y="214">dans le jeu, nulle part ailleurs</text>
  <path class="line" d="M170 228V244" marker-end="url(#ct-arrow-fr)"/>
  <rect class="box" x="20" y="248" width="300" height="48" rx="10"/>
  <text x="40" y="277">Elle tourne</text>
  <path class="line" d="M170 296V308" marker-end="url(#ct-arrow-fr)"/>
  <rect class="box" x="20" y="312" width="300" height="44" rx="10"/>
  <text x="40" y="339">Une vérification la prouve</text>
  <path class="line" d="M20 158H460" stroke-dasharray="4 4"/>
  <text class="dim" x="340" y="148">un agent s'arrête ici</text>
</svg>

## Ce que dit la carte

Avant que rien ne tourne, la carte dit en mots simples ce qui va tourner, ce que ça va changer, si on peut l'annuler et comment, et ce qu'il faut au joueur : un nom, un choix, parfois un jeton tapé dans un champ mot de passe. Une étape qui ne change rien, comme ouvrir un panneau des réglages du système, se fait en un clic, sans carte.

## Qui peut agir, et quand

Une action ne tourne que si trois choses sont vraies. L'étape nomme une action de la liste fermée du jeu : un pack ne contient jamais de commande. Le propriétaire de la machine a lancé le jeu avec cette capacité : installer, configurer, envoyer un agent ; chacune est coupée tant qu'il ne l'ouvre pas. Et le joueur accepte la carte. Si une capacité est coupée, la carte le dit, avec l'option qui l'ouvrirait.

Prends un article du store qui installe un workflow. L'article liste l'action ; le jeu montre la carte avec le workflow exact, sa version et comment le retirer ; le joueur accepte ; le jeu le lance, puis vérifie que le workflow est là.

## Les agents proposent, le joueur décide

Les agents du joueur peuvent partir en mission, et un agent de code peut écrire du contenu avec les outils d'auteur. Aucun ne peut accepter une carte de plan. Un agent peut proposer une action ; la carte attend dans le jeu que le joueur réponde. Un secret tapé dans une carte ne va qu'à la machine du joueur, et directement au programme qui en a besoin.

## Annuler, jamais supprimer

Chaque action qui écrit dit comment l'annuler. Une annulation éteint ou archive : elle ne supprime jamais et n'installe jamais rien de nouveau.

## Ce que ça implique pour toi

- Décris tes actions avec la liste fermée des exécuteurs ; la carte est écrite pour toi à partir d'elle.
- Attends-toi à ce que chaque action attende un oui, et fais une étape qui a du sens pour le joueur avant de tourner.
- Ne demande jamais un secret ailleurs que dans un champ `secret`.

<NextSteps :items="[
  { title: 'Le jeu le fait, le joueur accepte', text: 'Pourquoi une étape ne tourne qu’après un oui.', link: '/fr/concepts/do-it', kind: 'concept' },
  { title: 'Faire une étape qui le fait', text: 'Un exécuteur, une vérification et le oui du joueur.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Exécuteurs', text: 'La liste fermée de ce qu’une étape peut lancer.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
]" />
