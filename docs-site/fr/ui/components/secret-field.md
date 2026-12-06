---
title: "alta-secret-field"
type: "reference"
description: "Un champ mot de passe que la page ne peut pas lire : la valeur ne va qu'au serveur de la personne, une fois, puis s'efface."
---


# `<alta-secret-field>`

Un champ mot de passe que la page ne peut pas lire : la valeur ne va qu'au serveur de la personne, une fois, puis s'efface.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-empty"></span>`empty`
- <span id="state-filled"></span>`filled`
- <span id="state-invalid"></span>`invalid`
- <span id="state-sending"></span>`sending`
- <span id="state-sent"></span>`sent`
- <span id="state-unavailable"></span>`unavailable`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-focus` | l'élément | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-secret-change"></span>`alta-secret-change`
- <span id="event-alta-secret-enter"></span>`alta-secret-enter`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`label` · `input` · `hint` · `error` · `reveal`

## Le styliser

```css
[data-aui="secret-field"][data-state="unavailable"] [data-part="label"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`secret.`

## Fichiers

`packages/ui/src/elements/secret-field.ts`
