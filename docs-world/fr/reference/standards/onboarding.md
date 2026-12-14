---
title: "Onboarding"
type: reference
outline: [2, 3]
description: "Le standard de l'onboarding : le guide qu'un nouveau joueur suit sur les premières quêtes ; chaque champ, chaque règle, chaque version."
---

# Onboarding {#top}

Le fichier d'onboarding est le guide qu'un nouveau joueur suit : une liste de temps, chacun quelques répliques du narrateur, une quête que le guide accompagne, ou une visite de la carte. Un univers livre son propre guide, avec ses mots ; une variante du guide change le ton pour les gens à qui elle s'adresse.

| | |
|---|---|
| **Standard** | `alta.onboarding/0.3` |
| **Fichier** | `onboarding.json` (dans un dossier d'univers), ou `onboarding.<variante>.json` |
| **Le créer** | `alta world new onboarding my-guide` |
| **Le vérifier** | `alta lint my-guide` |
| **Schéma JSON** | [alta.onboarding.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.onboarding.schema.json) |

## Exemple minimal

Le plus petit guide qui passe `alta lint` : un temps, une réplique.

<!-- example: examples/minimal/onboarding.json -->
```json [onboarding.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Guide {#onboarding}

Le fichier lui-même.

<FieldTable schema="alta.onboarding" object="onboarding" />

### Temps {#beat}

`kind` dit ce qu'est le temps : `say` parle, `quest` accompagne une quête étape par étape (`steps` dit ce que le narrateur dit à chacune), `tour` fait visiter la carte (`stops`).

<FieldTable schema="alta.onboarding" object="beat" />

### Écrans {#screens}

Une app qui n'est pas le jeu peut montrer le guide en quelques écrans : les questions d'abord, puis une seule liste de ce qui est installé. C'est facultatif, et le jeu ne le lit pas.

<FieldTable schema="alta.onboarding" object="screens" />

## Règles et erreurs

Chaque règle que `alta lint` applique à un guide, avec sa section sur la [page des erreurs](/fr/reference/errors#standard-onboarding).

<StandardRules standard="onboarding" />

## Exemple complet

<details class="alta-full-example">
<summary>Le guide d'un univers : des répliques, une quête suivie pas à pas, une visite et une scène</summary>

<!-- example: examples/universe/onboarding.json -->
```json [onboarding.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.onboarding/0.3` | Sur un temps de quête : `only`, les étapes de la quête que ce guide montre ; le `title` et le `hint` propres à ce guide pour une étape, et les mots de ses choix et de ses champs (`choices`, `inputs`) | actuelle |
| `alta.onboarding/0.2` | Sur une étape : `setup` et `cutscene` ; sur un temps : `auto` (une preuve que le jeu donne seul), `wait` et `host` | oui, tel quel |
| `alta.onboarding/0.1` | Temps, répliques, quêtes et visites | oui, telle quelle |

Un champ 0.2 dans un fichier qui dit 0.1 est refusé (<ErrorRef id="onboarding.v2-field" />), et `only` dans un fichier qui dit 0.1 ou 0.2 (<ErrorRef id="onboarding.v3-field" />).

## Guides qui l'utilisent

- [Créer une variante d'onboarding](/fr/guides/onboarding/variant)
- [Créer un univers](/fr/guides/universes/create)
