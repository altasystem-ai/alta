---
title: "alta-agreement"
type: "reference"
description: "Le oui de la personne à un plan, avec ce qu'il demande (une capacité, une permission, une connexion). Rien ne tourne avant."
---


# `<alta-agreement>`

Le oui de la personne à un plan, avec ce qu'il demande (une capacité, une permission, une connexion). Rien ne tourne avant.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-ready"></span>`ready`
- <span id="state-invalid"></span>`invalid`
- <span id="state-agreeing"></span>`agreeing`
- <span id="state-queued"></span>`queued`
- <span id="state-agreed"></span>`agreed`
- <span id="state-declined"></span>`declined`
- <span id="state-refused"></span>`refused`
- <span id="state-disabled"></span>`disabled`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-density` | l'élément | `brief` |
| `data-ask` | `ask` | `capability`, `permission`, `signin`, `service`, `repair` |
| `data-new` | `ask` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-agree"></span>`alta-agree`
- <span id="event-alta-agreed"></span>`alta-agreed`
- <span id="event-alta-decline"></span>`alta-decline`
- <span id="event-alta-refused"></span>`alta-refused`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`action` · `again` · `alternative` · `decline` · `note` · `summary` · `title` · `lead` · `asks` · `ask` · `ask-kind` · `ask-name` · `ask-why` · `actions`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`before-action` · `legal`

## Le styliser

```css
[data-aui="agreement"][data-state="disabled"] [data-part="action"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`agree.` · `secret.unavailable` · `run.retry`

## Fichiers

`packages/ui/src/elements/agreement.ts` · `packages/ui/styles/components/step.css`
