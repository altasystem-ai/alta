---
title: Comment marche le store
type: concept
description: "Le store liste les charts publics sur registry.altasystem.ai. Une machine cherche dans son index hors ligne, récupère un chart, vérifie son empreinte."
---

# Comment marche le store

Le **store** est la liste publique des charts, en service sur [registry.altasystem.ai](https://registry.altasystem.ai). À la fin de cette page, l'origine d'un chart qui n'est pas sur la machine est claire, ainsi que ce qu'`alta` vérifie avant d'en garder un, et la page qui couvre chaque tâche.

`alta` connaît le store dès le départ, sous le nom de dépôt `alta`. Deux commandes montrent ce qu'il liste :

```sh [Terminal]
alta repo update alta
alta search notes
```

La première récupère l'index du store et affiche le nombre de charts, suivi de `signature verified with the key of alta`. La seconde cherche dans cet index hors ligne. Les deux ne demandent que la commande `alta` : [installer la CLI](/fr/start/install).

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

## Quatre mots

| Mot | Veut dire |
|---|---|
| **Store** | La liste publique des charts sur `registry.altasystem.ai`. Sur une machine, c'est le dépôt nommé `alta`. |
| **Dépôt de charts** | Un endroit qui sert un index de charts en https. Chacun peut en héberger un ; le store en est un. |
| **Le registre communautaire** | Le dépôt GitHub [`altasystem-ai/registry`](https://github.com/altasystem-ai/registry) qui alimente le store. Un chart y est listé par une pull request. |
| **Index** | Le fichier qu'un dépôt de charts sert, `index.json` : chaque version de chaque chart, avec son empreinte, ce dont elle a besoin en ligne et son statut de relecture. |

Tous les autres termes sont dans le [glossaire](/fr/reference/glossary).

## D'un éditeur à la machine

<svg class="alta-diagram" viewBox="0 0 480 384" role="img" aria-labelledby="mk-title-fr">
  <title id="mk-title-fr">Le dépôt git d'un éditeur, le registre communautaire, l'index du store, puis la machine : mettre à jour, chercher, récupérer, installer.</title>
  <defs><marker id="mk-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. Le dépôt git de l'éditeur</text><text class="dim" x="40" y="54">un chart, épinglé sur un commit et son empreinte</text>
  <path class="line" d="M240 68V82" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. Le registre communautaire</text><text class="dim" x="40" y="132">une pull request liste le chart ; son statut est fixé</text>
  <path class="line" d="M240 146V160" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. L'index du store, signé</text><text class="dim" x="40" y="210">chaque version : empreinte, localité, services, statut</text>
  <path class="line" d="M240 224V238" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. La machine</text><text class="dim" x="40" y="288">alta repo update, alta search (hors ligne), alta pull (vérifié)</text>
  <path class="line" d="M240 302V316" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box owner" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. alta install</text><text class="dim" x="40" y="366">affiche le plan ; avec --yes, chaque partie s'exécute</text>
</svg>

Tout autre dépôt de charts marche de la même façon à partir de l'étape 3 : il sert un index signé, et une machine qui l'a ajouté lit cet index.

## Ce qui se fait ici

| Pour | Commencer par |
|---|---|
| Installer un chart publié par quelqu'un d'autre | [Trouver et installer un chart](/fr/marketplace/find-and-install) |
| Installer un Agent Plugin : des skills et des serveurs MCP | [Installer un plugin](/fr/marketplace/install-a-plugin) |
| Partager des skills et des serveurs MCP avec plusieurs logiciels | [Publier un plugin](/fr/marketplace/publish-a-plugin) |
| Utiliser un autre dépôt de charts que le store | [Ajouter un dépôt](/fr/marketplace/add-a-repository) |
| Lister un chart dans le store | [Publier un chart](/fr/marketplace/publish), puis [Comment les charts sont relus](/fr/marketplace/review) |
| Héberger des charts pour une équipe ou une communauté | [Tenir un dépôt de charts](/fr/marketplace/run-a-repository) |
| Savoir ce que dit un badge | [Badges](/fr/marketplace/badges) |
| Dire au store qu'un chart est faux ou dangereux | [Signaler un chart](/fr/marketplace/report) |

## Trois règles de tout dépôt de charts

- **Une machine ne contacte un dépôt de charts qu'à la demande.** `alta repo update` récupère un index et sa signature ; `alta pull` récupère un chart. `alta search` lit ce qui a été récupéré, hors ligne. Rien ne compte les installations et rien ne cherche de mise à jour en arrière-plan.
- **Ce qui est téléchargé est ce qui a été relu.** L'index épingle chaque version sur une empreinte de ses fichiers. `alta pull` la recalcule, refuse la moindre différence, puis applique les vérifications de `alta lint`.
- **Un chart, ce sont des données.** Il nomme des actions de listes fermées livrées avec Alta OS ; l'installer ne lance aucun de ses fichiers. `alta install` affiche le plan ; avec `--yes`, chaque partie s'exécute.

## Où en est le store

- **Le store est ouvert.** `alta` le connaît sous le nom de dépôt `alta`, avec la clé publique de son index intégrée. `alta repo update` refuse un index que cette clé n'a pas signé.
- **Tous les charts du store sont gratuits.** Les charts payants ne sont pas ouverts : un dépôt de charts de niveau `community` ne peut pas en lister.
- **Publier, c'est une pull request** sur le registre communautaire. `alta publish` la prépare et n'envoie rien.
- **Installer demande Alta OS.** `alta search`, `alta pull` et `alta chart inspect` tournent sur toute machine avec Node 20 ou plus récent ; `alta install` passe par le serveur d'Alta OS ([Installer un chart sur un Mac](/fr/start/first-install)).
- **Aucun chart du store ne porte aujourd'hui la signature de son éditeur.** [`alta verify`](/fr/reference/cli/verify) vérifie qui a signé un index, ou un chart livré avec une attestation.

<NextSteps :items="[
  { title: 'Trouver et installer un chart', text: 'Récupérer un index, y chercher, récupérer un chart, lire son plan.', link: '/fr/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'Publier un chart', text: 'D’un dépôt git au store, par une pull request.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Badges', text: 'Officiel, vérifié, communauté : ce que dit chacun.', link: '/fr/marketplace/badges', kind: 'concept' },
]" />
