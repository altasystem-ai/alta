---
title: "Une quête est finie quand la machine le prouve"
type: concept
description: "Une quête est faite d'étapes ; une étape est faite quand une vérification lit la machine et passe, pas quand le joueur clique."
---

# Une quête est finie quand la machine le prouve

Une quête est un but sur la vraie machine du joueur, découpé en étapes. Une étape est faite quand sa vérification lit la machine et passe : la parole du joueur, ou la fin d'une commande, n'est jamais la preuve.

<svg class="alta-diagram" viewBox="0 0 480 250" role="img" aria-labelledby="qp-title-fr">
  <title id="qp-title-fr">Anatomie d'une quête : une branche contient des actes, un acte des quêtes, une quête des étapes. Une étape peut lancer une action, après l'accord du joueur, et elle est prouvée par une vérification qui ne fait que lire.</title>
  <defs><marker id="qp-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="101" height="64" rx="10"/><text x="34" y="34">Branche</text><text class="dim" x="34" y="56">une histoire</text>
  <path class="line" d="M121 40H131" marker-end="url(#qp-arrow-fr)"/>
  <rect class="box" x="133" y="8" width="101" height="64" rx="10"/><text x="147" y="34">Acte</text><text class="dim" x="147" y="56">un chapitre</text>
  <path class="line" d="M234 40H244" marker-end="url(#qp-arrow-fr)"/>
  <rect class="box" x="246" y="8" width="101" height="64" rx="10"/><text x="260" y="34">Quête</text><text class="dim" x="260" y="56">un but</text>
  <path class="line" d="M347 40H357" marker-end="url(#qp-arrow-fr)"/>
  <rect class="box player" x="359" y="8" width="101" height="64" rx="10"/><text x="373" y="34">Étape</text><text class="dim" x="373" y="56">une chose</text>
  <path class="line" d="M409 72V100H125V128" marker-end="url(#qp-arrow-fr)"/>
  <path class="line" d="M355 100V128" marker-end="url(#qp-arrow-fr)"/>
  <rect class="box" x="20" y="132" width="210" height="104" rx="10"/>
  <text x="36" y="160">run (facultatif)</text><text class="dim" x="36" y="184">agit sur la machine,</text><text class="dim" x="36" y="204">seulement après le oui</text><text class="dim" x="36" y="224">du joueur</text>
  <rect class="box player" x="250" y="132" width="210" height="104" rx="10"/>
  <text x="266" y="160">check</text><text class="dim" x="266" y="184">ne fait que lire ;</text><text class="dim" x="266" y="204">l'étape est faite</text><text class="dim" x="266" y="224">quand elle passe</text>
</svg>

## Branches, actes, quêtes, étapes

Une **branche** est une histoire, comme celle qui donne vie à une nouvelle machine. Elle est découpée en **actes**, et chaque acte contient des **quêtes** : « Donne un nom à ton agent », « Parle-lui depuis ton téléphone ». Une quête a quelques **étapes**, chacune une petite chose : choisir un nom, brancher un canal, dire bonjour. Ton pack de quêtes ajoute des quêtes à une branche, ou apporte sa propre branche.

## La vérification est la preuve

Chaque étape que la machine peut voir porte une vérification (`check`) : ce programme est-il installé, l'agent a-t-il un nom, le canal est-il branché. Une vérification ne fait que lire, et ne renvoie jamais ce qu'elle a lu. Quand elle passe, l'étape est faite ; si la chose vérifiée disparaît plus tard, la quête se montre rouverte, et les points d'expérience restent.

L'étape peut aussi porter un `run` : une action d'une liste fermée que le jeu fait pour le joueur, après son accord sur une carte de plan. Le `run` est la façon de faire l'étape ; la vérification est la façon de le savoir. Prends « Donne un nom à ton agent » : l'étape demande le nom, lance l'action qui nomme l'agent quand le joueur dit oui, et elle est prouvée quand la machine montre un agent qui a un nom.

## Types et cycles

La plupart des quêtes se font une fois (`campaign`). Certaines reviennent : une quête `daily` repart à une heure du jour, sans série ni pénalité ; une `repeatable` se rend et peut se refaire après un temps de pause. D'autres sont faites par le jeu lui-même : une quête `repair` apparaît quand quelque chose casse sur la machine, et disparaît une fois réparée.

## Quand seul le joueur peut le faire

Parler à voix haute, accepter une fenêtre du système ou créer un compte sur un autre site, la machine ne peut pas le faire. Une telle étape est `manual` et dit pourquoi (`human`). Même là, le jeu aide en ouvrant le bon réglage, et il prouve le résultat quand il peut : « J'ai fait » reste le dernier recours.

## Ce que ça implique pour toi

- Donne une vérification à chaque étape que la machine peut voir : c'est elle qui termine l'étape.
- Ajoute un `run` quand le jeu peut faire le travail, et ne laisse au joueur que ce qui est à lui.
- Choisis le type de quête pour le rythme que tu veux ; le jeu gère l'horloge et les récompenses.

<NextSteps :items="[
  { title: 'Prouver une étape par la machine', text: 'La vérification qui termine une étape.', link: '/fr/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Faire une étape qui le fait', text: 'Un exécuteur, une vérification et le oui du joueur.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Quêtes quotidiennes et répétables', text: 'Une quête qui revient à heure fixe.', link: '/fr/guides/quests/daily-repeatable', kind: 'guide' },
]" />
