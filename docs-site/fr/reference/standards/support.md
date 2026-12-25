---
title: "Support"
type: reference
outline: [2, 3]
description: "Le bloc support : où un chart peut être installé ; chaque champ et chaque règle."
---

# Support {#top}

Le bloc `support` dit où un chart peut être installé : sur quels systèmes, si c'est possible sur une machine hébergée, et ce qu'il faut à la machine. Sans lui, le chart s'installe partout ; avec lui, le moteur grise ce qui ne peut pas être installé ici et dit pourquoi.

| | |
|---|---|
| **Standard** | un bloc de `alta.chart/0.2`, défini par le [standard des plateformes](/reference/advanced/specs/platform) |
| **Où** | `support` d'un chart |
| **Le vérifier** | `alta lint` sur le chart |

## Exemple minimal

Un agent pour les Mac récents à puce Apple et pour Linux, `limited` sur une machine hébergée, avec une note qui dit ce qui change là.

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/support -->
```json [chart.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que l'éditeur affiche aussi.</p>

### Support {#support}

<FieldTable schema="alta.chart" object="support" />

Une machine hébergée tourne sous Linux et n'a ni écran, ni son, ni trousseau, ni appareil à elle : `hosted: "ok"` demande `linux` dans les systèmes, et un besoin de cette liste rend le chart local seulement.

Une partie qui change d'un système à l'autre le dit dans ses propres champs : une partie dont l'exécuteur ne tourne que sur certains systèmes est laissée de côté sur les autres, et `host` limite une partie à certains hôtes. Voir [Agent Chart](/fr/reference/standards/chart).

## Règles et erreurs

Chaque règle que `alta lint` applique à un bloc support, avec sa section sur la [page des erreurs](/fr/reference/errors#standard-support).

<StandardRules standard="support" />

## Exemple complet

<details class="alta-full-example">
<summary>Le chart autour</summary>

<!-- example: examples/chart-agent/teaser-editor/chart.json -->
```json [chart.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le moteur |
|---|---|---|
| `alta.chart/0.2` | Le bloc `support` | oui |

## Guides qui l'utilisent

- [Construire un agent métier](/fr/charts/guides/business-agent)
