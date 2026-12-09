---
title: "Univers"
type: reference
outline: [2, 3]
description: "Le standard des univers : les mots, couleurs, dessins et textes qui habillent le même jeu ; chaque champ, chaque règle, chaque version."
---

# Univers {#top}

Un univers habille le même jeu de ses propres mots, couleurs, dessins et textes : une quête reste la même quête, le monde autour change. Un univers n'est que des données : pas de code, pas d'adresse, rien qui tourne.

| | |
|---|---|
| **Standard** | `alta.universe/0.1` (ses dessins : `alta.art/0.1`) |
| **Fichier** | un dossier : `universe.json`, `vocabulary.json`, `palette.json`, `art.json`, `copy/en.json`, `copy/fr.json`, `onboarding.json`, `cinematics.json` |
| **Le créer** | `alta world new universe my-world` |
| **Le vérifier** | `alta lint my-world` |
| **Schéma JSON** | [alta.universe.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.universe.schema.json) |

Chaque fichier du dossier est un champ de l'univers ci-dessous : `universe.json` est son `manifest`, `vocabulary.json` son `vocabulary`, et ainsi de suite. Un article du store porte le même univers en un seul objet, dans son champ `universe`.

## Exemple minimal

Un univers a besoin de toutes ses parties pour être joué : un mot pour chaque chose de la carte, chaque couleur, un glyphe pour chaque sorte. Le dossier commence par son manifeste : qui est l'univers, et les mots qui sont à lui.

<!-- example: examples/universe/universe.json -->
```json [my-world/universe.json]
(tiré de l'exemple)
```

Le dossier entier, chaque fichier rempli, est dans [examples/universe](https://github.com/altasystem-ai/alta/tree/main/examples/universe) ; `alta world new universe` en écrit un que tu peux changer.

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Univers {#universe}

<FieldTable schema="alta.universe" object="universe" />

### Direction artistique {#art}

`art.json` : le sol, un glyphe pour le cœur, l'avatar, chaque agent et chaque sorte de chose, les liens et la lumière.

<FieldTable schema="alta.universe" object="art" />

### Glyphe {#glyph}

<FieldTable schema="alta.universe" object="glyph" />

### Calque {#layer}

<FieldTable schema="alta.universe" object="layer" />

### Lien {#link}

<FieldTable schema="alta.universe" object="link" />

Le guide d'un univers suit le [standard de l'onboarding](/fr/reference/standards/onboarding), et ses scènes celui des [cinématiques](/fr/reference/standards/cinematics).

## Règles et erreurs

Chaque règle que `alta lint` applique à un univers, avec sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-universe). Les plus fréquentes : un mot à lui qui est aussi un mot du jeu (<ErrorRef id="universe.purity" />), et une adresse dans un texte (<ErrorRef id="universe.no-address" />).

<StandardRules standard="universe" />

## Exemple complet

<details class="alta-full-example">
<summary>La direction artistique d'un univers</summary>

<!-- example: examples/universe/art.json -->
```json [my-world/art.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.universe/0.1`, `alta.art/0.1` | Manifeste, vocabulaire, palette, textes, dessins, guide et scènes | actuelle |

## Guides qui l'utilisent

- [Créer un univers](/fr/guides/universes/create)
- [Créer une variante d'onboarding](/fr/guides/onboarding/variant)
