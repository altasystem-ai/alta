---
title: Installer la CLI
type: tutorial
description: Installer la commande alta depuis le dépôt, en une minute.
---

# Installer la CLI

`alta` crée, vérifie et prévisualise tes packs. Elle n'est pas encore sur npm : tu l'installes depuis le dépôt d'Alta OS, qui contient aussi le jeu que sert `alta dev`.

<Prereqs time="1 minute">

- Node 20 ou plus (`node --version`).
- git.

</Prereqs>

## Installer

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm install --global ./tools/cli
```

La dernière ligne ajoute une commande `alta` à ton chemin. Elle pointe vers ce dossier : garde-le, et fais `git pull` dedans pour mettre `alta` à jour.

## Vérifier que ça marche

```sh [Terminal]
alta help
```

Tu dois voir la liste des commandes : `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… Ensuite, va au [Quickstart](https://world.altasystem.ai/docs/fr/quickstart).

## Sans installation globale

Si tu ne peux pas installer globalement (pas de droits sur le dossier de npm, machine partagée), lance `alta` depuis le dossier du dépôt via npm. Chaque commande de cette doc marche pareil, avec `npm run alta --` devant :

```sh [Terminal]
npm run alta -- new quest-pack my-first-pack
npm run alta -- check my-first-pack
```

## Depuis npm

<Callout type="soon">

`npm install --global @altasystem/cli` marchera quand le paquet sera publié. D'ici là, passe par le dépôt.

</Callout>

## Désinstaller

```sh [Terminal]
npm uninstall --global @altasystem/cli
```

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Une quête dans ton jeu en cinq minutes.', link: 'https://world.altasystem.ai/docs/fr/quickstart', kind: 'tutorial' },
  { title: 'Ton premier chart en 5 minutes', text: 'Empaquette un agent et lis son plan d’installation.', link: '/fr/charts/quickstart', kind: 'tutorial' },
  { title: 'La commande alta', text: 'Chaque commande, ses options et ses sorties.', link: '/fr/reference/cli/', kind: 'reference' },
]" />
