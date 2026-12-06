---
title: Comment marche la marketplace
type: concept
description: "Les charts qui ne sont pas sur ta machine viennent de dépôts : chacun publie un index, ta machine le cherche hors ligne, ne télécharge un chart que quand tu le demandes, le vérifie, et l'installe avec ton oui."
---

# Comment marche la marketplace

Un chart qui n'est pas sur ta machine vient d'un **dépôt** : un endroit qui publie un **index** de charts, avec chaque version, son empreinte et ce dont elle a besoin en ligne. Ta machine ajoute les dépôts que tu choisis, cherche dans leurs index hors ligne, ne télécharge un chart que quand tu le demandes, le vérifie octet par octet, et l'installe comme n'importe quel chart : un plan, puis ton oui.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<svg class="alta-diagram" viewBox="0 0 480 384" role="img" aria-labelledby="mk-title-fr">
  <title id="mk-title-fr">Le dépôt git d'un éditeur, un dépôt de charts et son index, puis ta machine : ajouter, mettre à jour, chercher, récupérer, installer avec ton oui.</title>
  <defs><marker id="mk-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. Le dépôt git de l'éditeur</text><text class="dim" x="40" y="54">un chart, épinglé sur un commit et son empreinte</text>
  <path class="line" d="M240 68V82" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. Un dépôt de charts</text><text class="dim" x="40" y="132">une pull request ajoute le chart ; une relecture fixe son statut</text>
  <path class="line" d="M240 146V160" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. Son index</text><text class="dim" x="40" y="210">chaque version, empreinte, localité, services, statut</text>
  <path class="line" d="M240 224V238" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. Ta machine</text><text class="dim" x="40" y="288">alta repo update, alta search (hors ligne), alta pull (vérifié)</text>
  <path class="line" d="M240 302V316" marker-end="url(#mk-arrow-fr)"/>
  <rect class="box player" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. alta install</text><text class="dim" x="40" y="366">le plan, puis ton oui : rien ne tourne avant</text>
</svg>

## Ce que tu fais ici

| Tu veux | Commence par |
|---|---|
| Installer un chart publié par quelqu'un d'autre | [Trouver et installer un chart](/fr/marketplace/find-and-install) |
| Utiliser un autre dépôt que ceux que tu as | [Ajouter un dépôt](/fr/marketplace/add-a-repository) |
| Partager ton chart avec tout le monde | [Publier un chart](/fr/marketplace/publish), puis [Comment les charts sont relus](/fr/marketplace/review) |
| Héberger une liste de charts pour ton équipe ou ta communauté | [Tenir un dépôt de charts](/fr/marketplace/run-a-repository) |
| Savoir ce que promet un badge | [Badges](/fr/marketplace/badges) |
| Dire à un dépôt qu'un chart est faux ou dangereux | [Signaler un chart](/fr/marketplace/report) |

## Trois règles qui ne plient jamais

- **Ta machine ne parle à un dépôt que quand tu le demandes.** `alta repo update` récupère un index, `alta pull` récupère un chart. Chercher lit ce qui a été récupéré, hors ligne. Rien ne compte les installations et rien ne cherche de mise à jour en arrière-plan.
- **Ce que tu télécharges est ce qui a été relu.** L'index épingle chaque version sur une empreinte de ses fichiers. `alta pull` la recalcule et refuse la moindre différence, puis passe les mêmes vérifications que `alta lint`.
- **Un chart, ce sont des données.** Il nomme des actions d'une liste fermée livrée avec Alta OS ; il n'apporte jamais de code qui tourne. L'installer montre quand même chaque changement d'abord et attend ton oui.

## Où on en est

- Les commandes marchent aujourd'hui : `alta repo`, `alta search`, `alta pull`, `alta publish`, `alta repo index`.
- Le dépôt public de charts n'est pas encore ouvert. D'ici là, une équipe peut [tenir le sien](/fr/marketplace/run-a-repository).
- Un dépôt signe son index, et ta machine vérifie la signature avec la clé que tu as donnée en l'ajoutant. [`alta verify`](/fr/reference/cli/verify) vérifie qui a signé les fichiers d'un chart.
- Les charts payants ne sont pas ouverts : un dépôt communautaire ne peut pas en lister.

<NextSteps :items="[
  { title: 'Trouver et installer un chart', text: 'Ajouter un dépôt, chercher dedans, récupérer un chart, l’installer.', link: '/fr/marketplace/find-and-install', kind: 'guide' },
  { title: 'Publier un chart', text: 'De ton dépôt git à un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Badges', text: 'Officiel, vérifié, communauté : ce que promet chacun.', link: '/fr/marketplace/badges', kind: 'concept' },
]" />
