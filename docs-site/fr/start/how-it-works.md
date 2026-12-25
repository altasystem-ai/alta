---
title: "Comment marche Alta"
type: concept
description: "D'un dossier à un agent sur la machine d'un propriétaire : ce qu'écrit un auteur, ce que vérifie le moteur, ce qui se passe à l'installation et après."
---

# Comment marche Alta

Un auteur écrit un Agent Chart : un dossier dont le `chart.json` dit ce dont un agent a besoin. `alta lint` le vérifie avec les règles du moteur, `alta package` et `alta publish` l'épinglent à un commit et à une empreinte, et toute machine avec Alta OS l'installe depuis ce seul dossier. Ensuite, le moteur prouve que chaque partie marche et répare ce qui casse, dans la limite de ce qu'il a le droit de faire.

<svg class="alta-diagram" viewBox="0 0 480 300" role="img" aria-labelledby="hw-title-fr">
  <title id="hw-title-fr">Du dossier à la machine : un chart est vérifié par alta lint, son installation est prévue avec alta template, ou il est empaqueté et publié, et un propriétaire l'installe après avoir lu le plan.</title>
  <defs><marker id="hw-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">Le chart</text><text class="dim" x="40" y="54">un dossier : chart.json et les fichiers de l'agent</text>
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

## Le moteur installe, vérifie et répare

Alta OS est le moteur qui tourne sur la machine du propriétaire. Sur un Mac, c'est une seule app de bureau, Alta OS, avec son serveur dedans : voir [Installer Alta OS](/fr/start/alta-os). Son serveur connaît la machine : ses runtimes, ses agents, ses modules et ses automatisations. Un chart est une donnée : il nomme des exécuteurs, des vérifications et des sortes de réparation pris dans des listes fermées, écrites dans le code du moteur. Installer un chart ne lance aucun de ses fichiers : le moteur exécute le plan qu'il a affiché, puis vérifie chaque partie et répare ce qui s'arrête. Ce qu'un chart apporte et qui tourne ensuite (les scripts d'un flow, un serveur MCP qu'il nomme) figure sur ce plan. C'est pourquoi le chart d'un inconnu peut se lire, se vérifier et se prévoir sans risque.

## Ce qu'écrit l'auteur

Un chart a une sorte, prise dans une liste fermée de neuf. `alta chart new` en crée cinq : `agent`, `team`, `module`, `skill` et `content`. Son `chart.json` dit qui sont ses agents, ce qu'il demande au propriétaire (les questions), ce dont il a besoin (un modèle, un canal), ce qu'il fait tout seul (les automatisations) et quoi surveiller (les vérifications). Le moteur déduit le reste : les étapes de l'installation, comment chacune s'annule et se prouve, et ce qui peut être réparé sans redemander. Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy).

## La boucle de l'auteur

1. `alta chart new` écrit un chart qui passe déjà.
2. Le chart se modifie dans n'importe quel éditeur ; les JSON Schemas qu'écrit `alta schemas` donnent la complétion à l'éditeur.
3. `alta lint` applique les mêmes règles que le moteur, et relie chaque problème à sa réparation.
4. `alta template` affiche ce que ferait une installation : le runtime, les questions, les connexions, chaque partie avec son annulation, les preuves et les réparations. Il n'a besoin d'aucun serveur et n'écrit rien.
5. `alta package` écrit une archive déterministe et affiche son empreinte d'arbre ; `alta publish` vérifie que le dossier est commité et poussé, et affiche le pointeur qui épingle le chart à ce commit.

Un agent de code peut faire la même boucle avec le MCP auteur : il crée, écrit et vérifie dans un seul dossier, et rien d'autre.

## Sur la machine du propriétaire

1. `alta install <chart>` demande le plan au serveur de la machine et l'affiche. Rien ne change.
2. Avec `--yes`, ou depuis la carte de plan d'une app construite sur Alta OS, chaque partie s'exécute dans l'ordre, comme prévu, et rien d'autre.
3. Chaque partie est ensuite prouvée par une vérification en lecture seule. `alta status` montre chaque release, synchronisée ou non, qui marche ou non.
4. Quand une preuve échoue plus tard, le moteur répare ce qui est sûr et le signale ; tout le reste est demandé. `alta repairs` montre et change cette règle.
5. `alta uninstall` exécute l'annulation de chaque partie, dans l'ordre inverse.

## Ce que cela implique

- Commencer par le [Démarrage rapide](/fr/start/quickstart) : un premier chart en 5 minutes, avec la CLI seule. Puis [l'installer sur un Mac](/fr/start/first-install).
- Lire [Preuves](/fr/charts/concepts/proofs) et [Réparations](/fr/charts/concepts/repairs) avant un premier vrai chart.
- Garder `alta lint` au vert : ce qu'il accepte, le moteur l'installe.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Un premier chart en 5 minutes, sur n’importe quelle machine.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'En venant de Kubernetes', text: 'Nœuds, sondes, opérateurs, Helm : ce que chacun est ici.', link: '/fr/start/kubernetes', kind: 'concept' },
  { title: 'Utiliser avec un agent IA', text: 'Donner la doc et les outils à un agent de code.', link: '/fr/start/agents', kind: 'guide' },
]" />
