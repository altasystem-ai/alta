---
title: "Cinématiques"
type: reference
outline: [2, 3]
description: "Le standard des cinématiques : la bande-annonce et les scènes d'un monde, et quand elles passent ; chaque champ, chaque règle, chaque version."
---

# Cinématiques {#top}

Un fichier de cinématiques contient la bande-annonce et les scènes d'un monde, et dit quand elles passent : quand une quête commence ou se termine, après chaque quête d'un type, ou quand un article du store est ajouté. Une scène passe sa vidéo si elle peut, sinon sa page, sinon ses plans, et a toujours un résumé pour le joueur qui la passe.

| | |
|---|---|
| **Standard** | `alta.cinematics/0.1` |
| **Fichier** | `cinematics.json` (dans un dossier d'univers) |
| **Le créer** | `alta world new cinematics my-scenes` |
| **Le vérifier** | `alta lint my-scenes` |
| **Schéma JSON** | [alta.cinematics.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.cinematics.schema.json) |

## Exemple minimal

Une bande-annonce de deux plans : un carton titre, puis la caméra va au centre de la carte.

<!-- example: examples/minimal/cinematics.json -->
```json [cinematics.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Cinématiques {#cinematics}

Le fichier lui-même.

<FieldTable schema="alta.cinematics" object="cinematics" />

### Scène {#scene}

Une scène dure 120 secondes au plus. « Passer » montre toujours son résumé, et une scène déjà vue ne repasse jamais d'elle-même.

<FieldTable schema="alta.cinematics" object="scene" />

### Plan {#shot}

`kind` dit ce qu'est le plan ; chaque sorte a ses propres champs.

<FieldTable schema="alta.cinematics" object="shot" />

## Règles et erreurs

Chaque règle que `alta lint` applique aux cinématiques, avec sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-cinematics).

<StandardRules standard="cinematics" />

## Exemple complet

<details class="alta-full-example">
<summary>Une bande-annonce, l'intro et la fin d'une quête, la fin d'un type et la scène d'un article</summary>

<!-- example: examples/cinematics/cinematics.json -->
```json [cinematics.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.cinematics/0.1` | Bande-annonce, scènes, plans, et quand ils passent | actuelle |

## Guides qui l'utilisent

- [Créer une cinématique](/fr/guides/cinematics/scene)
- [Créer un univers](/fr/guides/universes/create)
