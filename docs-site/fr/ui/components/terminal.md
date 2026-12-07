---
title: "alta-terminal"
type: "reference"
description: "Ce que fait un run, comme un terminal le montre : la commande exacte avec Copier, puis sa sortie au fil de l'eau, secrets masqués. Replié par défaut."
---


# `<alta-terminal>`

Ce que fait un run, comme un terminal le montre : la commande exacte avec Copier, puis sa sortie au fil de l'eau, secrets masqués. Replié par défaut.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-live"></span>`live`
- <span id="state-ended"></span>`ended`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-mark` | `line` | `ok`, `fail`, `warn`, `cmd`, `plain` |

## Événements

Aucun événement.

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`head` · `prompt` · `command` · `copy` · `output` · `line` · `link` · `empty`

## Le styliser

```css
[data-aui="terminal"][data-state="ended"] [data-part="head"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`terminal.` · `ui.copy` · `ui.copied`

## Fichiers

`packages/ui/src/elements/terminal.ts` · `packages/ui/styles/components/panel.css`
