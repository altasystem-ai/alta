---
title: "Badges"
type: concept
description: "Officiel, vérifié, communauté, retiré : ce que promet chaque badge d'un chart, ce qui le soutient, et pourquoi aucun ne dit jamais « sûr »."
---

# Badges

À la fin de cette page, chaque badge d'un chart se comprend : ce qu'il promet, ce qui le soutient, et lesquels le store affiche aujourd'hui. Un badge dit qui se tient derrière un chart et qui l'a vérifié. Il y en a peu, chacun soutenu par quelque chose que chacun peut vérifier, et aucun ne dit « sûr ».

Quel que soit le badge, un chart ne nomme que des actions qu'Alta OS connaît déjà, et son plan d'installation liste chaque changement avec son annulation.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<svg class="alta-diagram" viewBox="0 0 480 452" role="img" aria-labelledby="st-title-fr">
  <title id="st-title-fr">De l'éditeur au badge : un dépôt git, un commit épinglé, une empreinte, l'index et sa relecture, le badge, puis le plan d'installation.</title>
  <defs><marker id="st-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. Un dépôt git</text><text class="dim" x="40" y="54">celui de l'éditeur, en https</text>
  <path class="line" d="M240 68V82" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. Un commit épinglé</text><text class="dim" x="40" y="132">l'identifiant complet, jamais un nom de branche seul</text>
  <path class="line" d="M240 146V160" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. Une empreinte</text><text class="dim" x="40" y="210">le sha256 des fichiers, revérifié sur la machine</text>
  <path class="line" d="M240 224V238" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. L'index</text><text class="dim" x="40" y="288">chaque version, son empreinte et son statut de relecture</text>
  <path class="line" d="M240 302V316" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. Le badge</text><text class="dim" x="40" y="366">officiel, vérifié ou communauté</text>
  <path class="line" d="M240 380V394" marker-end="url(#st-arrow-fr)"/>
  <rect class="box owner" x="20" y="398" width="440" height="50" rx="10"/>
  <text x="40" y="428">6. Le plan d'installation, chaque changement listé</text>
</svg>

## Les badges

| Badge | Veut dire | Soutenu par |
|---|---|---|
| **Officiel** | Écrit et maintenu par Alta System | Un chart livré avec Alta OS, ou un dépôt de charts officiel, dont Alta signe l'index |
| **Vérifié** | L'identité de l'éditeur a été vérifiée, et un modérateur a lu cette version | Le niveau `verified` de l'éditeur dans l'index, et une relecture de cette version |
| **Communauté** | A passé les vérifications automatiques ; personne chez Alta ne l'a lu | Un commit épinglé, son empreinte, et le statut de relecture |
| **Retiré** | Enlevé par le dépôt, avec une raison | Le champ `withdrawn` de la version : elle ne peut pas être récupérée |
| **Obsolète** | Remplacé par un autre chart, ou plus maintenu | Les champs `deprecated` et `replacedBy` |

Chaque badge vient d'un index que la machine a vérifié avec la clé du dépôt : un badge vaut ce que vaut le dépôt derrière lui. À part, le plan d'installation montre un niveau de risque (faible, moyen, élevé) avec ses raisons, calculé d'après ce que le chart demande, jamais déclaré par quelqu'un.

Le niveau est celui de l'éditeur, pas du chart : un éditeur obtient `verified` une fois, et chacune de ses versions a encore besoin de la lecture d'un modérateur pour afficher le badge. `alta search --tier verified` ne liste que ses charts, et `alta search --json` donne le niveau de chaque résultat.

## Dans le store aujourd'hui

| Badge | Dans le store |
|---|---|
| Officiel | Les charts d'Alta. Ils sont livrés avec Alta OS, et le store les liste aussi : une nouvelle version de l'un d'eux arrive ainsi sur une machine sans nouvelle version d'Alta OS. |
| Vérifié | Affiché sur aucune version : l'index ne porte aucune relecture signée. Un éditeur demande le niveau `verified` dans une issue du registre communautaire, et un modérateur vérifie qui il est. |
| Communauté | Tous les autres charts listés. |
| Retiré, Obsolète | Fixés par un modérateur, avec la raison. |

Les règles sont dans le [MODERATION.md](https://github.com/altasystem-ai/registry/blob/main/MODERATION.md) du registre (en anglais).

## Un chart de la communauté ne dit jamais autre chose

Un chart venu d'un autre dépôt que celui d'Alta est `"origin": "community"`, et il ne peut jamais prétendre plus : `alta lint` refuse un chart de la communauté qui se dit vérifié. Seul l'index d'un dépôt de charts dit qui a vérifié quoi.

## Exactement cette version

Un badge appartient à une version. Chaque version nomme sa source (une adresse https et le commit complet de 40 caractères) et l'empreinte de ses fichiers. Une branche ou un tag seul ne suffit jamais, parce qu'il peut bouger. `alta pull` recalcule l'empreinte de ce qu'il télécharge et refuse un seul octet différent : ce qui s'installe est ce qui a été relu. Une nouvelle version, c'est une nouvelle empreinte et une nouvelle relecture.

## Ce qu'un badge ne change pas

Quel que soit son badge, un chart :

- nomme des actions d'une liste fermée livrée avec Alta OS, et n'apporte jamais de code qui tourne ;
- montre son plan, chaque changement et la façon de l'annuler, avant que rien ne se passe ;
- dit ce dont il a besoin en ligne, et redemande quand une nouvelle version demande plus.

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications derrière chaque badge.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Confiance', text: 'Un chart, ce sont des données : ce qu’il peut nommer, et ce que le propriétaire voit d’abord.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Quand un badge ou un chart est faux.', link: '/fr/marketplace/report', kind: 'guide' },
]" />
