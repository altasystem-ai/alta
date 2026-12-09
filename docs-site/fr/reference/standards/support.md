---
title: "Support"
type: reference
outline: [2, 3]
description: "Le bloc support : où une quête, une branche ou une chart peut être jouée ; chaque champ et chaque règle."
---

# Support {#top}

Le bloc `support` dit où quelque chose peut être joué : sur quels systèmes, si c'est possible dans un monde hébergé, et ce qu'il faut à la machine. Il va dans une quête, une branche ou une chart. Sans lui, le contenu est joué partout ; avec lui, le jeu cache ce qui ne peut pas être joué ici et dit pourquoi.

| | |
|---|---|
| **Standard** | un bloc de `alta.quests/0.3`, `alta.game/0.3` et `alta.chart/0.1` |
| **Où** | `support` d'une quête, d'une branche ou d'une chart |
| **Le vérifier** | `alta lint` sur le fichier qui le contient |

## Exemple minimal

Une quête qui a besoin d'un micro : macOS 14 ou plus récent, jamais dans un monde hébergé.

<!-- example: examples/minimal/support.fragment.json#/quests/0/support -->
```json [quests.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Support {#support}

<FieldTable schema="alta.quests" object="support" />

Un monde hébergé tourne sous Linux et n'a ni écran, ni son, ni trousseau, ni appareil à lui : `hosted: "ok"` demande `linux` dans les systèmes, et un besoin de cette liste rend le contenu local seulement.

Une étape qui change d'un système à l'autre le dit dans ses propres champs : `os` sur l'étape, ou une valeur par système pour `run`, `cmd` et `open`. Voir [Une étape par système](https://world.altasystem.ai/docs/fr/guides/quests/per-os).

## Règles et erreurs

Chaque règle que `alta lint` applique à un bloc support, avec sa section sur la [page des erreurs](/fr/reference/errors#standard-support).

<StandardRules standard="support" />

## Exemple complet

<details class="alta-full-example">
<summary>La quête autour</summary>

<!-- example: examples/minimal/support.fragment.json -->
```json [quests.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.game/0.2` | Le bloc `support` | oui, et en 0.3 et dans `alta.chart/0.1` |

## Guides qui l'utilisent

- [Une étape par système](https://world.altasystem.ai/docs/fr/guides/quests/per-os)
- [Créer une chart pour le store](https://world.altasystem.ai/docs/fr/guides/quest-pack)
