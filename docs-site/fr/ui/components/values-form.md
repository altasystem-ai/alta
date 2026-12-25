---
title: "alta-values-form"
type: "reference"
description: "Les valeurs dont un run a besoin (un nom, un fuseau, une clé), vérifiées pendant la saisie."
---


# `<alta-values-form>`

Les valeurs dont un run a besoin (un nom, un fuseau, une clé), vérifiées pendant la saisie.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-pristine"></span>`pristine`
- <span id="state-editing"></span>`editing`
- <span id="state-invalid"></span>`invalid`
- <span id="state-valid"></span>`valid`
- <span id="state-submitting"></span>`submitting`
- <span id="state-submitted"></span>`submitted`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-kind` | `field` | `text`, `choice`, `email`, `path`, `number`, `boolean`, `secret` |
| `data-state` | `field` | `empty`, `filled`, `invalid`, `prefilled` |
| `data-required` | `field` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-values-change"></span>`alta-values-change`
- <span id="event-alta-values-valid"></span>`alta-values-valid`
- <span id="event-alta-values-submit"></span>`alta-values-submit`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`form` · `field` · `source` · `source-how` · `source-link` · `source-note` · `label` · `control` · `hint` · `error` · `optional` · `prefilled-note` · `submit`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`field:<id>`

## Dessine en lui-même

[`<alta-choice-group>`](/fr/ui/components/choice-group) · [`<alta-secret-field>`](/fr/ui/components/secret-field)

## Le styliser

```css
[data-aui="values-form"][data-state="submitted"] [data-part="form"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`values.` · `ui.optional` · `signin.link.open` · `signin.opensIn`

## Fichiers

`packages/ui/src/elements/values-form.ts` · `packages/ui/styles/components/forms.css`
