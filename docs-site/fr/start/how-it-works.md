---
title: "Comment marche Alta"
type: concept
description: "D'un fichier sur ton disque à une quête dans le monde d'un joueur : écrire, vérifier, essayer, publier, et le joueur accepte."
---

# Comment marche Alta

Tu écris du contenu en fichiers JSON : des quêtes, un univers, un article du store. `alta lint` les vérifie, `alta dev` les montre dans le jeu, et une fois publiés ils arrivent dans le monde des joueurs, où chaque action attend toujours le oui du joueur.

<svg class="alta-diagram" viewBox="0 0 480 300" role="img" aria-labelledby="hw-title-fr">
  <title id="hw-title-fr">Du fichier au jeu : un fichier est vérifié par alta lint, essayé avec alta dev, ou empaqueté et publié dans le store, et arrive dans le monde du joueur.</title>
  <defs><marker id="hw-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">Tes fichiers</text><text class="dim" x="40" y="54">du JSON, chacun avec sa ligne "schema"</text>
  <path class="line" d="M240 68V84" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box" x="20" y="88" width="440" height="60" rx="10"/>
  <text x="40" y="114">alta lint</text><text class="dim" x="40" y="134">les règles du jeu, et comment réparer chaque problème</text>
  <path class="line" d="M125 148V168" marker-end="url(#hw-arrow-fr)"/>
  <path class="line" d="M355 148V168" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box" x="20" y="172" width="210" height="60" rx="10"/>
  <text x="36" y="198">alta dev</text><text class="dim" x="36" y="218">ton contenu dans le jeu</text>
  <rect class="box" x="250" y="172" width="210" height="60" rx="10"/>
  <text x="266" y="198">pack, publish</text><text class="dim" x="266" y="218">épinglé, avec empreinte</text>
  <path class="line" d="M355 232V248" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box player" x="250" y="252" width="210" height="44" rx="10"/>
  <text x="266" y="279">Le monde d'un joueur</text>
</svg>

## Le jeu lit, le joueur décide

Le jeu d'Alta est un monde dessiné à partir de la vraie machine du joueur : ses agents, ses modules et ses automatisations deviennent des lieux et des personnages. Les quêtes sont de vraies étapes sur cette machine, et une quête n'est finie que quand la machine le prouve. Rien dans le jeu n'agit avant que le joueur accepte une carte de plan.

## Ce que tu écris

Tout ce qu'un auteur fait est un fichier de données avec un standard : un **pack de quêtes** ajoute des quêtes, une variante d'**onboarding** change l'accueil, des **cinématiques** sont des scènes, un **univers** est une toute nouvelle allure, un **article du store** installe quelque chose, une **mission** envoie un agent. Aucun ne contient de code. Ils nomment des actions et des vérifications de listes fermées que le jeu connaît : c'est pourquoi le pack d'un inconnu peut s'ouvrir sans risque.

## La boucle

1. `alta new` écrit un squelette qui passe déjà.
2. Tu le modifies, dans n'importe quel éditeur ; les JSON Schemas qu'écrit `alta schemas` peuvent donner la complétion à ton éditeur.
3. `alta lint` applique les mêmes règles que le jeu, et relie chaque problème à sa réparation.
4. `alta dev` ouvre le jeu avec ton contenu, dans une copie temporaire, sans toucher à aucun vrai monde.
5. `alta package` et `alta publish` le préparent pour le store, épinglé à un commit exact.

Ton agent de code peut faire la même boucle avec le MCP auteur : il crée, écrit et vérifie dans un seul dossier, et rien d'autre.

## Ce que ça implique pour toi

- Commence par le [démarrage rapide](https://world.altasystem.ai/docs/fr/quickstart) : une quête dans ton jeu en cinq minutes.
- Lis [Une quête est finie quand la machine le prouve](https://world.altasystem.ai/docs/fr/concepts/quests-and-proof) avant ta première vraie quête.
- Garde `alta lint` au vert : ce qu'il accepte, le jeu le joue.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Une quête dans ton jeu en cinq minutes.', link: 'https://world.altasystem.ai/docs/fr/quickstart', kind: 'tutorial' },
  { title: 'Ton premier chart en 5 minutes', text: 'Empaquette un agent et lis son plan d’installation.', link: '/fr/charts/quickstart', kind: 'tutorial' },
  { title: 'Avec ton agent', text: 'Donne la doc et les outils à ton agent de code.', link: '/fr/start/agents', kind: 'guide' },
]" />
