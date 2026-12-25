---
title: "alta-signin"
type: "reference"
description: "Une connexion à un outil : un lien, un code d'appareil, un e-mail, un secret, ou la fenêtre de l'outil."
---


# `<alta-signin>`

Une connexion à un outil : un lien, un code d'appareil, un e-mail, un secret, ou la fenêtre de l'outil.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-planning"></span>`planning`
- <span id="state-ready"></span>`ready`
- <span id="state-starting"></span>`starting`
- <span id="state-waiting"></span>`waiting`
- <span id="state-checking"></span>`checking`
- <span id="state-proving"></span>`proving`
- <span id="state-done"></span>`done`
- <span id="state-failed"></span>`failed`
- <span id="state-expired"></span>`expired`
- <span id="state-cancelled"></span>`cancelled`
- <span id="state-blocked"></span>`blocked`
- <span id="state-unavailable"></span>`unavailable`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-kind` | l'élément | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` |
| `data-wait` | l'élément | `link`, `code`, `device`, `email`, `tool` |
| `data-problem` | l'élément | `refused`, `incomplete`, `local`, `address`, `verification` |
| `data-block` | l'élément | `screen`, `missing`, `first`, `card`, `off` |
| `data-state` | `kind` | `picked` |
| `data-index` | `kind` | libre |
| `data-density` | l'élément | `brief` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-signin-state"></span>`alta-signin-state`
- <span id="event-alta-open-link"></span>`alta-open-link`
- <span id="event-alta-signin-done"></span>`alta-signin-done`
- <span id="event-alta-signin-failed"></span>`alta-signin-failed`
- <span id="event-alta-signin-switch"></span>`alta-signin-switch`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`why` · `tool` · `title` · `product` · `kind-switch` · `kind` · `lead` · `link-row` · `link` · `link-host` · `link-more` · `link-copy` · `qr` · `device` · `code` · `copy` · `code-form` · `code-row` · `code-field` · `submit` · `problem` · `timer` · `foot` · `stop` · `email` · `terminal` · `show-window` · `alternative` · `progress` · `proof` · `plan` · `agreement` · `note` · `again` · `waiting-you` · `phone-toggle` · `phone` · `qr` · `phone-lead`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`help` · `after`

## Dessine en lui-même

[`<alta-plan-card>`](/fr/ui/components/plan-card) · [`<alta-agreement>`](/fr/ui/components/agreement) · [`<alta-proof-badge>`](/fr/ui/components/proof-badge) · [`<alta-secret-field>`](/fr/ui/components/secret-field)

## Le styliser

```css
[data-aui="signin"][data-state="unavailable"] [data-part="why"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`signin.` · `ui.copy` · `ui.copied`

## Fichiers

`packages/ui/src/elements/signin.ts` · `packages/ui/styles/components/signin.css`
