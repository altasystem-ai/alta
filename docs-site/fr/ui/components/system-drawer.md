---
title: "alta-system-drawer"
type: "reference"
description: "Le tiroir unique de la vue Système (provisoire) : un chart ou un objet, sa conformité et sa santé avec la raison, sa dernière réparation, son action, et des liens vers d'où il vient et ce qu'il contient."
---


# `<alta-system-drawer>`

Le tiroir unique de la vue Système (provisoire) : un chart ou un objet, sa conformité et sa santé avec la raison, sa dernière réparation, son action, et des liens vers d'où il vient et ce qu'il contient.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-closed"></span>`closed`
- <span id="state-open"></span>`open`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-kind` | l'élément | `chart`, `agent`, `skill`, `automation`, `connection`, `proof` |
| `data-group` | l'élément | `todo`, `installed`, `available`, `outside` |
| `data-axis` | `axis` | `sync`, `health` |
| `data-value` | `axis` | `synced`, `out-of-sync`, `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-do` | `action` | `step`, `install` |
| `data-section` | `section` | `todo`, `contents`, `details`, `repaired` |
| `data-key` | `link` | libre |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-system-open"></span>`alta-system-open`
- <span id="event-alta-system-close"></span>`alta-system-close`
- <span id="event-alta-system-action"></span>`alta-system-action`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`head` · `eyebrow` · `close` · `title` · `lead` · `axes` · `axis` · `axis-label` · `axis-value` · `axis-mark` · `axis-word` · `condition` · `why` · `why-words` · `why-message` · `since` · `note` · `act` · `action-note` · `section` · `section-title` · `section-rows` · `section-row` · `row-mark` · `row-label` · `row-value` · `row-note` · `link` · `row-word`

## Dessine en lui-même

[`<alta-condition>`](/fr/ui/components/condition)

## Le styliser

```css
[data-aui="system-drawer"][data-state="open"] [data-part="head"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`system.` · `condition.` · `reason.`

## Fichiers

`packages/ui/src/elements/system-drawer.ts` · `packages/ui/styles/components/system.css`
