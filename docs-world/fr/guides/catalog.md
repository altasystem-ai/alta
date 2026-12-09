---
title: Le catalogue dans le jeu
type: guide
description: "Parcours les charts de tes dépôts depuis le jeu : la fenêtre Catalogue (touche H), ses filtres, la page d'un chart, et quand Installer est proposé."
---

# Le catalogue dans le jeu

Le jeu a une fenêtre **Catalogue** : les charts des dépôts ajoutés sur cette machine, avec leur usage du réseau, leur éditeur, leur risque et leur relecture. Appuie sur **H**, ou ouvre l'onglet Catalogue de la grande fenêtre. Rien n'est téléchargé depuis la fenêtre : récupérer un chart est une commande que tu lances, et l'installer est une quête que tu acceptes étape par étape.

<Prereqs>

- Un dépôt ajouté et récupéré sur cette machine : [Trouver et installer un chart](https://docs.altasystem.ai/fr/marketplace/find-and-install) montre `alta repo add` et `alta repo update`. Sans dépôt, la fenêtre le dit et montre ces deux commandes.
- Pour installer depuis la fenêtre : le jeu lancé avec `--allow-install` (vois [ce que le propriétaire permet](/fr/guides/quests/run-actions#caps)).

</Prereqs>

<Steps>

<Step title="Ouvre le catalogue" id="open">

Appuie sur **H**. La liste montre une carte par chart : son usage du réseau (Local, Local d'abord, En ligne), son prix, son niveau de risque, sa relecture, et s'il est déjà **Sur cette machine** ou **Installé**.

</Step>

<Step title="Resserre la liste" id="filter">

Tape des mots d'un nom ou d'un résumé dans **Chercher** ; la liste suit pendant que tu tapes. Puis les filtres :

| Filtre | Garde |
|---|---|
| **Réseau** | les charts `local`, `local-first` ou `cloud` (affiché En ligne) ; vois [Localité](https://docs.altasystem.ai/fr/charts/concepts/locality) |
| **Éditeur** | Officiel, Vérifié ou Communauté ; vois [Badges](https://docs.altasystem.ai/fr/marketplace/badges) |
| **Va sur ma machine** | les charts qui prennent en charge le système de cette machine |
| **Gratuit** | les charts gratuits seulement |

</Step>

<Step title="Lis la page d'un chart" id="page">

Clique sur une carte. La page dit comment son usage du réseau a été vérifié (dit par son auteur, vérifié d'après ses fichiers, ou testé réseau coupé), ce qu'il demande (capacités, connexions, charts nécessaires avant lui), chaque service en ligne avec ses hôtes et son compte, le niveau de risque avec ses raisons, la relecture, ses fichiers et ses versions. **Signaler un problème à ce dépôt** ouvre l'adresse de signalement du dépôt.

Tant qu'un chart n'est pas sur cette machine, les raisons du risque viennent seulement de la liste du catalogue ; toutes les raisons s'affichent une fois le chart récupéré.

</Step>

<Step title="Récupère-le, s'il n'est pas sur cette machine" id="pull">

Un chart qui n'est pas encore sur cette machine montre la commande qui le télécharge, avec un bouton **Copier**. Lance-la dans un terminal, puis appuie sur **Vérifier de nouveau** :

```text [Dans la fenêtre]
alta pull sky-notes@0.1.0 --repo community
```

`alta pull` vérifie l'archive et l'empreinte contre l'index signé, puis lance les vérifications de `alta lint`. Vois [alta pull](https://docs.altasystem.ai/fr/reference/cli/pull).

</Step>

<Step title="Installe" id="install">

**Installer** n'est actif que si tout ceci tient :

- la version est relue (`pass`, ou `review` et `warn` avec une note) ;
- le chart est sur cette machine (récupéré) ;
- ses fichiers passent la vérification du jeu et il va sur cette machine ;
- le jeu a été lancé avec `--allow-install`.

Sinon le bouton est grisé et sa phrase dit ce qui manque. Installer lance la quête d'installation du chart et l'ouvre dans le journal : chaque changement sur la machine reste une étape avec sa carte de plan et ton oui.

</Step>

</Steps>

<NextSteps :items="[
  { title: 'Trouver et installer un chart', text: 'Le même parcours depuis un terminal.', link: 'https://docs.altasystem.ai/fr/marketplace/find-and-install', kind: 'guide' },
  { title: 'Badges', text: 'Ce que promettent Officiel, Vérifié et Communauté.', link: 'https://docs.altasystem.ai/fr/marketplace/badges', kind: 'concept' },
  { title: 'Localité', text: 'Local, local d\'abord, en ligne : ce que chacun veut dire.', link: 'https://docs.altasystem.ai/fr/charts/concepts/locality', kind: 'concept' },
]" />
