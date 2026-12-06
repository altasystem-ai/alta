---
title: "alta-condition"
type: "reference"
description: "L'état d'un chart installé (prêt, dérivé, en réparation, en échec…), en point, en étiquette ou en ligne."
---


# `<alta-condition>`

L'état d'un chart installé (prêt, dérivé, en réparation, en échec…), en point, en étiquette ou en ligne.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-unknown"></span>`unknown`
- <span id="state-unsupported"></span>`unsupported`
- <span id="state-blocked"></span>`blocked`
- <span id="state-needs-input"></span>`needs-input`
- <span id="state-planned"></span>`planned`
- <span id="state-running"></span>`running`
- <span id="state-ready"></span>`ready`
- <span id="state-drifted"></span>`drifted`
- <span id="state-repairing"></span>`repairing`
- <span id="state-failed"></span>`failed`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-size` | l'élément | `dot`, `tag`, `line` |
| `data-reason` | l'élément | libre |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-condition-action"></span>`alta-condition-action`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`mark` · `word` · `reason` · `since` · `action`

## Le styliser

```css
[data-aui="condition"][data-state="failed"] [data-part="mark"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`condition.` · `reason.`

## Fichiers

`packages/ui/src/elements/condition.ts` · `packages/ui/styles/components/step.css`
