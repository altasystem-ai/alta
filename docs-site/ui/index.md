---
title: "UI components"
type: index
description: "The pieces an app uses to show a step that acts on a machine: plan card, agreement, run, proof, sign-in, secret field."
---

# UI components

`@altasystem/ui` is the set of pieces an app built on Alta OS uses to show a step that does something on a machine:
the plan card ("here is what will be installed"), the owner's agreement, the run going, the proof, a sign-in, and a
secret typed safely. Any page served by the owner's own server can use them: a dashboard, the page of a chart, a
settings page.

Two packages:

| Package | What it holds |
|---|---|
| `@altasystem/ui-core` | The flows without any DOM (plan → agree → run → prove, sign-ins, choices, values), the client of the owner's server (`createAltaClient`), the words in English and French, and a fake client for tests (`@altasystem/ui-core/testing`). |
| `@altasystem/ui` | The elements: Custom Elements in the light DOM, styled through tokens, with two themes (`galaxy`, dark with a warm accent, and `alta`, light and dark) and a Tailwind preset. |

Both share one version, 0.7.0 today, under the Apache-2.0 licence. Neither is on npm today: a page uses them from a checkout of
the repository, where they are `packages/ui-core` and `packages/ui`.

## Three ways to use them

1. **As they are.** Import the elements and a theme, put `<alta-plan-card executor="…">` in the page. The
   card plans, the agreement asks, the run shows its progress, the proof says if it worked.
   [Quickstart](/ui/quickstart).
2. **In your own look.** Change the tokens, style the parts and states with CSS or Tailwind, give classes per part.
   [Theming](/ui/theming).
3. **Around your own markup.** Use the flows of `@altasystem/ui-core` alone and draw them yourself: the rules (nothing
   runs before the owner agrees, a secret goes only to the owner's server) stay those of the flows.

## What never changes

- Nothing runs on the machine before the owner agrees to a plan card.
- A secret is typed in `<alta-secret-field>`, which the page cannot read; it goes only to the owner's server, in the
  body of a request, and is cleared once agreed to. [Secrets](/ui/secrets).
- A step is green only when its proof passes (or, when it has no proof, on the owner's word, said as such).

## Where to go next

- [Quickstart](/ui/quickstart): a plan card on a page, with a fake client.
- [Theming](/ui/theming): tokens, parts and states, classes, Tailwind.
- [Secrets](/ui/secrets): the guarantees of the secret field, and their limits.
- [Every component](/ui/components/) and [every token](/ui/tokens).
