---
title: "alta-step-chain"
type: "reference"
description: "Les étapes d'une liste dans l'ordre (un plan d'installation, un flow) : celle à faire ouverte, celles faites repliées, celles à venir visibles mais fermées."
---


# `<alta-step-chain>`

Les étapes d'une liste dans l'ordre (un plan d'installation, un flow) : celle à faire ouverte, celles faites repliées, celles à venir visibles mais fermées. La ligne de l'étape est dite par quelqu'un, avec un nom et une image (`<alta-narrator-line>`) ; `line="plain"` la dit en simple phrase.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-active"></span>`active`
- <span id="state-complete"></span>`complete`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-state` | `step` | `done`, `current`, `next`, `locked`, `skipped` |
| `data-kind` | `step` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-proof` | `step` | `machine`, `word` |
| `data-open` | `step` | présent ou absent |
| `data-fresh` | `step` | présent ou absent |
| `data-refused` | `release-note` | présent ou absent |
| `data-refused` | `held-note` | présent ou absent |
| `data-density` | l'élément | `brief` |
| `data-line` | l'élément | `plain` |
| `data-step` | `brief` | libre |
| `data-kind` | `brief` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-state` | `proof` | `unread`, `checking`, `pass`, `fail`, `unverifiable`, `word`, `late` |
| `data-state` | `progress` | `idle`, `starting`, `running`, `waiting`, `stopping`, `proving`, `done`, `failed`, `cancelled`, `lost`, `undoing`, `undone` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-step-open"></span>`alta-step-open`
- <span id="event-alta-step-done"></span>`alta-step-done`
- <span id="event-alta-step-change"></span>`alta-step-change`
- <span id="event-alta-chain-complete"></span>`alta-chain-complete`
- <span id="event-alta-require-open"></span>`alta-require-open`
- <span id="event-alta-step-need"></span>`alta-step-need`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`list` · `step` · `track` · `mark` · `connector` · `step-main` · `step-headrow` · `step-head` · `step-words` · `step-title` · `step-value` · `step-seal` · `change` · `step-body` · `step-why` · `locked-reason` · `values` · `plan` · `progress` · `proof` · `signin` · `choices` · `consent` · `consent-text` · `action` · `release-note` · `revision` · `revision-title` · `revision-line` · `revision-lead` · `revision-steps` · `revision-step` · `revision-services` · `revision-service` · `revision-actions` · `revision-agree` · `revision-keep` · `held` · `held-title` · `held-account` · `held-note` · `held-actions` · `held-keep` · `held-other` · `held-try` · `require` · `confirm` · `check-row` · `check` · `check-note` · `brief` · `brief-title` · `brief-lead`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`step:<id>` · `after`

## Dessine en lui-même

[`<alta-narrator-line>`](/world/fr/ui/components/narrator-line) · [`<alta-plan-card>`](/fr/ui/components/plan-card) · [`<alta-agreement>`](/fr/ui/components/agreement) · [`<alta-run-progress>`](/fr/ui/components/run-progress) · [`<alta-proof-badge>`](/fr/ui/components/proof-badge) · [`<alta-signin>`](/fr/ui/components/signin) · [`<alta-choice-group>`](/fr/ui/components/choice-group) · [`<alta-values-form>`](/fr/ui/components/values-form) · [`<alta-secret-field>`](/fr/ui/components/secret-field)

## Le styliser

```css
[data-aui="step-chain"][data-state="complete"] [data-part="list"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`chain.` · `setup.held.` · `setup.other` · `setup.again`

## Fichiers

`packages/ui/src/elements/step-chain.ts` · `packages/ui/styles/components/chain.css`
