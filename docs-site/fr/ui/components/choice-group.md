---
title: "alta-choice-group"
type: "reference"
description: "Une réponse parmi quelques-unes, chacune avec ce qu'elle demande à la machine ; une option impossible est grisée avec sa raison."
---


# `<alta-choice-group>`

Une réponse parmi quelques-unes, chacune avec ce qu'elle demande à la machine ; une option impossible est grisée avec sa raison.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-picking"></span>`picking`
- <span id="state-picked"></span>`picked`
- <span id="state-locked"></span>`locked`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-columns` | l'élément | `1`, `2`, `3` |
| `data-density` | l'élément | `brief` |
| `data-many` | l'élément | `true` |
| `data-state` | `choice` | `available`, `recommended`, `picked`, `dimmed`, `off` |
| `data-off` | `choice` | `resources`, `host`, `os`, `hosted` |
| `data-short` | `choice` | libre |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-pick"></span>`alta-pick`
- <span id="event-alta-picked"></span>`alta-picked`
- <span id="event-alta-choice-off"></span>`alta-choice-off`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`group` · `choice` · `medallion` · `choice-text` · `choice-label` · `choice-hint` · `choice-why` · `tag` · `tick` · `note` · `continue`

## Emplacements

Des enfants avec `slot="…"` remplacent ou complètent ces endroits.

`choice:<id>`

## Le styliser

```css
[data-aui="choice-group"][data-state="locked"] [data-part="group"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`choice.` · `panel.continue`

## Fichiers

`packages/ui/src/elements/choice-group.ts` · `packages/ui/styles/components/forms.css`
