---
title: Installer la CLI
type: tutorial
description: Installer la commande alta depuis npm, en une minute.
---

# Installer la CLI

`alta` crée, vérifie, empaquette et installe tes charts. Elle est publiée sur npm sous le nom `@altasystem/cli`.

<Prereqs time="1 minute">

- Node 20 ou plus (`node --version`).

</Prereqs>

## Installer

```sh [Terminal]
npm install --global @altasystem/cli
```

Cette ligne ajoute une commande `alta` à ton chemin. Pour la mettre à jour, relance la même ligne.

## Vérifier que ça marche

```sh [Terminal]
alta help
```

Tu dois voir la liste des commandes : `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… Ensuite, va à [Ton premier chart en 5 minutes](/fr/charts/quickstart).

## Pour installer des charts sur ton Mac

`alta chart new`, `alta lint`, `alta template` et `alta package` marchent seuls. `alta install`, `alta upgrade`, `alta status` et `alta uninstall` parlent au serveur de la machine : sur un Mac, c'est l'app Alta OS. Ouvre-la d'abord, et `alta` la trouve tout seul. Vois [Installer Alta OS](/fr/start/alta-os), puis tout le chemin dans [D'Alta OS à ton premier chart installé](/fr/start/developer).

## Sans installation globale

Si tu ne peux pas installer globalement (pas de droits sur le dossier de npm, machine partagée), lance `alta` via `npx`. Chaque commande de cette doc marche pareil, avec `npx @altasystem/cli` à la place de `alta` :

```sh [Terminal]
npx @altasystem/cli chart new morning-brief --kind agent
npx @altasystem/cli lint morning-brief
```

## Depuis le dépôt

Pour travailler sur `alta` lui-même, ou pour les commandes qui tournent depuis une copie du dépôt d'Alta OS, installe-la depuis ce dépôt. La commande pointe alors vers ce dossier : garde-le, et fais `git pull` dedans pour mettre `alta` à jour.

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
  { title: 'Ton premier chart en 5 minutes', text: 'Empaquette un agent et lis son plan d’installation.', link: '/fr/charts/quickstart', kind: 'tutorial' },
  { title: 'Installer Alta OS', text: 'L’app de bureau par laquelle alta installe les charts.', link: '/fr/start/alta-os', kind: 'tutorial' },
  { title: 'La commande alta', text: 'Chaque commande, ses options et ses sorties.', link: '/fr/reference/cli/', kind: 'reference' },
]" />
