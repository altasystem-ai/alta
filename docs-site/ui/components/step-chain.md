---
title: "alta-step-chain"
type: "reference"
description: "The steps of a list in order (an install plan, a flow): the one to do now open, those done folded, those to come shown but closed."
---


# `<alta-step-chain>`

The steps of a list in order (an install plan, a flow): the one to do now open, those done folded, those to come shown but closed. The step's line is said by a speaker, with a name and a picture (`<alta-narrator-line>`); `line="plain"` says it as a plain sentence.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-idle"></span>`idle`
- <span id="state-active"></span>`active`
- <span id="state-complete"></span>`complete`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-state` | `step` | `done`, `current`, `next`, `locked`, `skipped` |
| `data-kind` | `step` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-proof` | `step` | `machine`, `word` |
| `data-open` | `step` | present or absent |
| `data-fresh` | `step` | present or absent |
| `data-refused` | `release-note` | present or absent |
| `data-refused` | `held-note` | present or absent |
| `data-density` | the element | `brief` |
| `data-line` | the element | `plain` |
| `data-step` | `brief` | any |
| `data-kind` | `brief` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-state` | `proof` | `unread`, `checking`, `pass`, `fail`, `unverifiable`, `word`, `late` |
| `data-state` | `progress` | `idle`, `starting`, `running`, `waiting`, `stopping`, `proving`, `done`, `failed`, `cancelled`, `lost`, `undoing`, `undone` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-step-open"></span>`alta-step-open`
- <span id="event-alta-step-done"></span>`alta-step-done`
- <span id="event-alta-step-change"></span>`alta-step-change`
- <span id="event-alta-chain-complete"></span>`alta-chain-complete`
- <span id="event-alta-require-open"></span>`alta-require-open`
- <span id="event-alta-step-need"></span>`alta-step-need`

## Parts

Every node you can style, as `[data-part="…"]`.

`list` · `step` · `track` · `mark` · `connector` · `step-main` · `step-headrow` · `step-head` · `step-words` · `step-title` · `step-value` · `step-seal` · `change` · `step-body` · `step-why` · `locked-reason` · `values` · `plan` · `progress` · `proof` · `signin` · `choices` · `consent` · `consent-text` · `action` · `release-note` · `revision` · `revision-title` · `revision-line` · `revision-lead` · `revision-steps` · `revision-step` · `revision-services` · `revision-service` · `revision-actions` · `revision-agree` · `revision-keep` · `held` · `held-title` · `held-account` · `held-note` · `held-actions` · `held-keep` · `held-other` · `held-try` · `require` · `confirm` · `check-row` · `check` · `check-note` · `brief` · `brief-title` · `brief-lead`

## Slots

Children with `data-slot="…"` replace or add to these places.

`step:<id>` · `after`

## Draws inside itself

[`<alta-narrator-line>`](/world/ui/components/narrator-line) · [`<alta-plan-card>`](/ui/components/plan-card) · [`<alta-agreement>`](/ui/components/agreement) · [`<alta-run-progress>`](/ui/components/run-progress) · [`<alta-proof-badge>`](/ui/components/proof-badge) · [`<alta-signin>`](/ui/components/signin) · [`<alta-choice-group>`](/ui/components/choice-group) · [`<alta-values-form>`](/ui/components/values-form) · [`<alta-secret-field>`](/ui/components/secret-field)

## Style it

```css
[data-aui="step-chain"][data-state="complete"] [data-part="list"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`chain.` · `setup.held.` · `setup.other` · `setup.again`

## Files

`packages/ui/src/elements/step-chain.ts` · `packages/ui/styles/components/chain.css`
