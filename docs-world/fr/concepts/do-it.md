---
title: "Le jeu le fait, le joueur accepte"
type: concept
description: Pourquoi une étape d'Alta fait le travail à la place du joueur, demande avant d'agir, et prouve le résultat au lieu de croire un clic.
---

# Le jeu le fait, le joueur accepte

Une étape que la machine peut faire est faite par le jeu, pas par le joueur : il demande ce qu'il lui faut, montre ce qui va tourner, et ne lance rien avant que le joueur dise oui. Ensuite il prouve le résultat en lisant la machine : une quête ne se termine jamais sur un simple clic.

<svg class="alta-diagram" viewBox="0 0 480 452" role="img" aria-labelledby="do-it-title-fr">
  <title id="do-it-title-fr">Du formulaire à la preuve : l'étape demande, la carte montre le plan, le joueur accepte, l'exécuteur tourne, la vérification prouve.</title>
  <defs><marker id="do-it-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">1. L'étape demande</text><text class="dim" x="40" y="58">un petit formulaire, vérifié dans la page et sur la machine</text>
  <path class="line" d="M240 76V96" marker-end="url(#do-it-arrow-fr)"/>
  <rect class="box" x="20" y="100" width="440" height="68" rx="10"/>
  <text x="40" y="128">2. La carte montre le plan</text><text class="dim" x="40" y="150">ce qui tourne, ce que ça change, comment l'annuler</text>
  <path class="line" d="M240 168V188" marker-end="url(#do-it-arrow-fr)"/>
  <rect class="box player" x="20" y="192" width="440" height="68" rx="10"/>
  <text x="40" y="220">3. Le joueur accepte</text><text class="dim" x="40" y="242">rien ne tourne avant ; un secret ne va qu'à sa machine</text>
  <path class="line" d="M240 260V280" marker-end="url(#do-it-arrow-fr)"/>
  <rect class="box" x="20" y="284" width="440" height="68" rx="10"/>
  <text x="40" y="312">4. L'exécuteur tourne</text><text class="dim" x="40" y="334">une commande connue d'avance, permise par le propriétaire</text>
  <path class="line" d="M240 352V372" marker-end="url(#do-it-arrow-fr)"/>
  <rect class="box" x="20" y="376" width="440" height="68" rx="10"/>
  <text x="40" y="404">5. La vérification prouve</text><text class="dim" x="40" y="426">elle ne fait que lire ; l'étape est faite quand elle passe</text>
</svg>

## Trois sortes d'étapes

Chaque étape d'une quête est l'une de trois choses. **Le jeu le fait** : installer un programme, changer un réglage, brancher un canal. L'étape montre sa carte de plan, avec un bouton qui nomme l'action. **Tu choisis** : une préférence que seul le joueur a, comme l'heure d'un brief du matin ; le choix nourrit une étape suivante. **C'est à toi** : parler, accepter une fenêtre du système, prendre ton téléphone, créer un compte sur un autre site. Seules celles-là gardent un bouton « J'ai fait », et seulement quand rien sur la machine ne peut le montrer.

Prends « Brancher Telegram ». Créer le bot se passe dans Telegram : cette étape est au joueur. Coller le jeton du bot, brancher le canal et accepter le téléphone sont au jeu : l'étape demande le jeton dans un champ mot de passe, la carte dit qu'elle va lancer `openclaw channels add`, et une fois que le joueur accepte, le jeu le lance puis vérifie que le canal a un compte.

## Pourquoi le fichier ne peut pas dire quoi lancer

Un pack nomme une action d'une **liste fermée** d'exécuteurs ; il ne contient jamais de commande. Le jeu connaît la commande exacte de chaque exécuteur, ce qu'elle écrit et comment l'annuler, et il n'en lance une que si le propriétaire de la machine a démarré le jeu avec cette capacité. Un pack d'un inconnu peut donc proposer des actions, jamais en inventer. Pareil pour les preuves : un type de vérification ne fait que lire, et ne renvoie jamais une valeur lue sur la machine.

## Un secret ne reste jamais

Un jeton, une clé ou un code à usage unique est tapé par le joueur dans la carte, dans un champ mot de passe. Il va une fois à la machine du joueur, puis directement au programme, par son entrée standard ou son propre magasin de secrets. Le jeu ne le garde pas, ne le remontre jamais, ne l'écrit ni dans la sauvegarde ni dans un journal, et ton pack ne peut ni le préremplir ni le garder.

## Ce que ça implique pour toi

- Donne à chaque étape que la machine peut faire un exécuteur et une vérification : c'est la vérification, pas l'exécution, qui termine l'étape.
- Marque le reste avec la raison pour laquelle seul le joueur peut le faire, et aide quand même : ouvre le bon réglage, puis prouve.
- Demande les secrets avec un champ `secret` ; n'en écris jamais dans un fichier.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Un exécuteur, ses champs et une vérification.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Exécuteurs', text: 'La liste fermée de ce qu’une étape peut lancer.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
  { title: 'Types de vérification', text: 'Ce que le protocole prouve sur la machine ; le jeu ajoute les siens.', link: 'https://docs.altasystem.ai/fr/reference/standards/checks', kind: 'reference' },
]" />
