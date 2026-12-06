---
title: "Badges"
type: concept
description: "Officiel, vérifié, communauté, retiré : ce que promet chaque badge d'un chart, ce qui le soutient, et pourquoi aucun ne dit jamais « sûr »."
---

# Badges

Un badge dit qui se tient derrière un chart et qui l'a vérifié. Il y en a peu, chacun soutenu par quelque chose que tout le monde peut vérifier, et aucun ne dit « sûr » : quel que soit le badge, un chart ne nomme que des actions qu'Alta OS connaît déjà, et rien ne change sur une machine avant le oui de son propriétaire.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<svg class="alta-diagram" viewBox="0 0 480 452" role="img" aria-labelledby="st-title-fr">
  <title id="st-title-fr">De l'éditeur au badge : un dépôt git, un commit épinglé, une empreinte, l'index et sa relecture, le badge, puis le oui du propriétaire.</title>
  <defs><marker id="st-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. Un dépôt git</text><text class="dim" x="40" y="54">celui de l'éditeur, en https</text>
  <path class="line" d="M240 68V82" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. Un commit épinglé</text><text class="dim" x="40" y="132">l'identifiant complet, jamais un nom de branche seul</text>
  <path class="line" d="M240 146V160" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. Une empreinte</text><text class="dim" x="40" y="210">le sha256 des fichiers, revérifié sur ta machine</text>
  <path class="line" d="M240 224V238" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. L'index</text><text class="dim" x="40" y="288">chaque version, son empreinte et son statut de relecture</text>
  <path class="line" d="M240 302V316" marker-end="url(#st-arrow-fr)"/>
  <rect class="box" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. Le badge</text><text class="dim" x="40" y="366">officiel, vérifié ou communauté</text>
  <path class="line" d="M240 380V394" marker-end="url(#st-arrow-fr)"/>
  <rect class="box player" x="20" y="398" width="440" height="50" rx="10"/>
  <text x="40" y="428">6. Le oui du propriétaire, sur le plan</text>
</svg>

## Les badges

| Badge | Veut dire | Soutenu par |
|---|---|---|
| **Officiel** | écrit et maintenu par Alta System | un dépôt officiel, dont Alta signe l'index |
| **Vérifié** | l'identité de l'éditeur a été vérifiée, et un mainteneur a relu cette version | le niveau `verified` de l'éditeur dans l'index, et une relecture de cette version |
| **Communauté** | a passé les vérifications automatiques ; personne chez Alta ne l'a lu | un commit épinglé, son empreinte, et le statut de relecture |
| **Retiré** | enlevé par le dépôt, avec une raison | le champ `withdrawn` de la version : on ne peut pas la récupérer |
| **Obsolète** | remplacé par un autre chart, ou plus maintenu | les champs `deprecated` et `replacedBy` |

Chaque badge vient d'un index que ta machine a vérifié avec la clé du dépôt : un badge vaut ce que vaut le dépôt que tu as choisi d'ajouter. À part, le plan d'installation montre un niveau de risque (faible, moyen, élevé) avec ses raisons, calculé d'après ce que le chart demande, jamais déclaré par quelqu'un.

Le niveau est celui de l'éditeur, pas du chart : un éditeur obtient `verified` une fois, et chaque chart qu'il publie l'affiche. `alta search --tier verified` ne liste que les siens, et `alta search --json` donne le niveau de chaque résultat.

## Un chart de la communauté ne dit jamais autre chose

Un chart venu d'un autre dépôt que celui d'Alta est `"origin": "community"`, et il ne peut jamais prétendre plus : `alta lint` refuse un chart de la communauté qui se dit vérifié. Seul l'index d'un dépôt dit qui a vérifié quoi.

## Exactement cette version

Un badge appartient à une version. Chaque version nomme sa source (une adresse https et le commit complet de 40 caractères) et l'empreinte de ses fichiers. Une branche ou un tag seul ne suffit jamais, parce qu'il peut bouger. `alta pull` recalcule l'empreinte de ce qu'il télécharge et refuse un seul octet différent : ce que tu installes est ce qui a été relu. Une nouvelle version, c'est une nouvelle empreinte et une nouvelle relecture.

## Ce qu'un badge ne change pas

Quel que soit son badge, un chart :

- nomme des actions d'une liste fermée livrée avec Alta OS, et n'apporte jamais de code qui tourne ;
- montre son plan, chaque changement et la façon de l'annuler, avant que rien ne se passe ;
- dit ce dont il a besoin en ligne, et redemande quand une nouvelle version demande plus.

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications derrière chaque badge.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Confiance', text: 'Pourquoi un chart d’un inconnu se lit et s’installe sans risque.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Quand un badge ou un chart est faux.', link: '/fr/marketplace/report', kind: 'guide' },
]" />
