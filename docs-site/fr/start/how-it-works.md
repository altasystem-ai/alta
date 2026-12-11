---
title: "Comment marche Alta"
type: concept
description: "D'un dossier sur ton disque à un agent qui tourne sur la machine d'un propriétaire : écrire un chart, le vérifier, l'empaqueter et le publier ; le propriétaire accepte un plan, et le moteur prouve et répare ce qu'il a installé."
---

# Comment marche Alta

Tu écris un Agent Chart : un dossier dont le `chart.json` dit ce dont un agent a besoin. `alta lint` le vérifie avec les règles du moteur, `alta package` et `alta publish` l'épinglent à un commit et à une empreinte, et un propriétaire l'installe en acceptant un plan. Ensuite, le moteur prouve que chaque partie marche et répare ce qu'il a le droit de réparer.

<svg class="alta-diagram" viewBox="0 0 480 300" role="img" aria-labelledby="hw-title-fr">
  <title id="hw-title-fr">Du dossier à la machine : un chart est vérifié par alta lint, son installation est prévue avec alta template, ou il est empaqueté et publié, et un propriétaire l'installe après avoir accepté le plan.</title>
  <defs><marker id="hw-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">Ton chart</text><text class="dim" x="40" y="54">un dossier : chart.json et les fichiers de l'agent</text>
  <path class="line" d="M240 68V84" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box" x="20" y="88" width="440" height="60" rx="10"/>
  <text x="40" y="114">alta lint</text><text class="dim" x="40" y="134">les mêmes règles que le moteur, avec comment réparer chaque problème</text>
  <path class="line" d="M125 148V168" marker-end="url(#hw-arrow-fr)"/>
  <path class="line" d="M355 148V168" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box" x="20" y="172" width="210" height="60" rx="10"/>
  <text x="36" y="198">alta template</text><text class="dim" x="36" y="218">le plan d'installation, en lecture</text>
  <rect class="box" x="250" y="172" width="210" height="60" rx="10"/>
  <text x="266" y="198">empaqueter, publier</text><text class="dim" x="266" y="218">épinglé, avec une empreinte</text>
  <path class="line" d="M355 232V248" marker-end="url(#hw-arrow-fr)"/>
  <rect class="box owner" x="250" y="252" width="210" height="44" rx="10"/>
  <text x="266" y="279">La machine d'un propriétaire</text>
</svg>

## Le moteur vérifie, le propriétaire décide

Alta OS est le moteur qui tourne sur la machine du propriétaire. Sur un Mac, c'est une seule app de bureau, Alta OS, avec son serveur dedans : vois [Installer Alta OS](/fr/start/alta-os). Son serveur connaît la machine : ses runtimes, ses agents, ses modules et ses automatisations. Un chart est une donnée : il nomme des exécuteurs, des vérifications et des types de réparation pris dans des listes fermées, écrites dans le code du moteur. Rien dans un chart ne s'exécute comme du code, et rien ne change sur la machine avant que le propriétaire accepte le plan. C'est pourquoi le chart d'un inconnu peut se lire, se vérifier et se prévoir sans risque.

## Ce que tu écris

Un chart a un type : `agent`, `team`, `module`, `skill` ou `content`. Son `chart.json` dit ce que le propriétaire choisit (les valeurs), ce dont il a besoin (un esprit, un canal, un service en ligne), quels comptes il connecte (les connexions), les changements qu'il fait dans l'ordre (les parties, chacune avec son annulation), comment chacun est prouvé (les preuves) et ce qui peut être réparé sans redemander (les réparations). Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy).

## La boucle de l'auteur

1. `alta chart new` écrit un chart qui passe déjà.
2. Tu le modifies dans n'importe quel éditeur ; les JSON Schemas qu'écrit `alta schemas` donnent la complétion à ton éditeur.
3. `alta lint` applique les mêmes règles que le moteur, et relie chaque problème à sa réparation.
4. `alta template` affiche ce que ferait une installation : le runtime, les valeurs, les connexions, chaque partie avec son annulation, les preuves et les réparations. Il n'a besoin d'aucun serveur et n'écrit rien.
5. `alta package` écrit une archive déterministe et affiche son empreinte d'arbre ; `alta publish` vérifie que le dossier est commité et poussé, et affiche le bloc `source` qui épingle le chart à ce commit.

Ton agent de code peut faire la même boucle avec le MCP auteur : il crée, écrit et vérifie dans un seul dossier, et rien d'autre.

## Sur la machine du propriétaire

1. `alta install <chart>` demande le plan au serveur de la machine et l'affiche. Rien ne change.
2. Avec `--yes`, ou un oui sur la carte de plan d'une app construite sur Alta OS, chaque partie s'exécute dans l'ordre, comme prévu, et rien d'autre.
3. Chaque partie est ensuite prouvée par une vérification en lecture seule. `alta status` montre chaque release, synchronisée ou non, qui marche ou non.
4. Quand une preuve échoue plus tard, le moteur répare ce qui est sûr et le signale ; tout le reste est demandé. `alta repairs` montre et change cette règle.
5. `alta uninstall` exécute l'annulation de chaque partie, dans l'ordre inverse.

## Ce que ça implique pour toi

- Commence par [Ton premier chart en 5 minutes](/fr/charts/quickstart), ou prends tout le chemin, de l'app à un chart installé sur ton Mac : [D'Alta OS à ton premier chart installé](/fr/start/developer).
- Lis [Preuves](/fr/charts/concepts/proofs) et [Réparations](/fr/charts/concepts/repairs) avant ton premier vrai chart.
- Garde `alta lint` au vert : ce qu'il accepte, le moteur l'installe.

<NextSteps :items="[
  { title: 'Ton premier chart en 5 minutes', text: 'Empaquette un agent et lis son plan d’installation.', link: '/fr/charts/quickstart', kind: 'tutorial' },
  { title: 'Si tu connais Kubernetes', text: 'Nœuds, sondes, opérateurs, Helm : ce que chacun est ici.', link: '/fr/start/kubernetes', kind: 'concept' },
  { title: 'Avec ton agent', text: 'Donne la doc et les outils à ton agent de code.', link: '/fr/start/agents', kind: 'guide' },
]" />
