---
title: "A plan card in five minutes"
type: tutorial
description: "A page with a plan card, its agreement, the run and its proof, first with the fake client, then with the owner's server."
---

# A plan card in five minutes

A page that shows what a run would install, asks for the owner's yes, follows the run and says what the proof found.
First with the fake client of the library (nothing runs anywhere), then against the owner's server.

You need the repository and its dependencies (`npm install`). The packages are not published yet: the example imports
them from `packages/`.

## 1. The page

Three elements inside an `<alta-provider>`, which gives them a theme, a colour scheme and a language:

<!-- example: examples/ui/plan-card/index.html -->
```html [examples/ui/plan-card/index.html]
(drawn from the example)
```

## 2. One run, three views

The card, the progress and the badge draw the same run: one store, made by `createRunStore`, given to each with
`use(store)`. `auto: true` asks for the plan at once. The card draws its own agreement: nothing runs before the click.

<!-- example: examples/ui/plan-card/main.ts -->
```ts [examples/ui/plan-card/main.ts]
(drawn from the example)
```

## 3. Run it

```sh
npx vite examples/ui/plan-card
```

Open the address Vite prints. The card lists what it installs and what it costs; **Install** starts the fake run; the
progress goes to **Done.**; the badge says **Proven by the machine**. The console shows `alta-plan`, `alta-run-done`
and `alta-proof`.

## 4. Against the owner's server

On a page served by the owner's own server, the client is `createAltaClient({ token })`: the same routes the game
uses (`/api/runs/plan`, `/api/runs/run`, `/api/runs/:id`), the token in the `X-World-Token` header. Open the example
with `?server=1&t=<token>` from a page of that server. The target can be an executor with its arguments, as here, or
a quest step: `{ quest: "core.wake", step: "base" }`, and the server reads the step's arguments itself.

Nothing changes in the page: the same elements, the same events.

## Next

- [Theming](/ui/theming): the same card in your own look.
- [Secrets](/ui/secrets): a step that needs a key.
- [Every component](/ui/components/).
