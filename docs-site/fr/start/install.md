---
title: Installer la CLI
type: tutorial
description: "Installer la commande alta depuis npm en une minute, et vérifier qu'elle marche."
---

# Installer la CLI

À la fin de cette page, la commande `alta` est dans le chemin et `alta help` liste ses commandes. `alta` crée, vérifie, empaquette et installe des charts ; elle est publiée sur npm sous le nom `@altasystem/cli`.

<Prereqs time="1 minute">

- Node 20 ou plus (`node --version`).

</Prereqs>

## Installer

```sh [Terminal]
npm install --global @altasystem/cli
```

Cette ligne ajoute une commande `alta` au chemin. Pour la mettre à jour, relancer la même ligne.

## Vérifier que ça marche

```sh [Terminal]
alta help
```

La commande affiche la version, puis les commandes : `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… La suite est le [Démarrage rapide](/fr/start/quickstart) : un premier chart en 5 minutes.

## Pour installer des charts sur un Mac

`alta chart new`, `alta lint`, `alta template` et `alta package` marchent seuls. `alta install`, `alta upgrade`, `alta status` et `alta uninstall` parlent au serveur de la machine : sur un Mac, c'est l'app Alta OS. Une fois l'app ouverte, `alta` la trouve tout seul. Voir [Installer Alta OS](/fr/start/alta-os), puis [Installer un chart sur un Mac](/fr/start/first-install).

## Sans installation globale

Quand une installation globale n'est pas possible (pas de droits sur le dossier de npm, machine partagée), lancer `alta` via `npx`. Chaque commande de cette documentation marche pareil, avec `npx @altasystem/cli` à la place de `alta` :

```sh [Terminal]
npx @altasystem/cli chart new morning-brief --kind agent
npx @altasystem/cli lint morning-brief
```

## Depuis le dépôt

Pour travailler sur `alta` lui-même, ou pour les commandes qui tournent depuis une copie du dépôt d'Alta OS, l'installer depuis ce dépôt. La commande pointe alors vers ce dossier : le garder, et faire `git pull` dedans pour mettre `alta` à jour.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm install --global ./tools/cli
```

## Désinstaller

```sh [Terminal]
npm uninstall --global @altasystem/cli
```

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Un premier chart en 5 minutes, sur n’importe quelle machine.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Installer un chart sur un Mac', text: 'Installer Alta OS, puis le chart du démarrage rapide.', link: '/fr/start/first-install', kind: 'tutorial' },
  { title: 'La commande alta', text: 'Chaque commande, ses options et ses sorties.', link: '/fr/reference/cli/', kind: 'reference' },
]" />
