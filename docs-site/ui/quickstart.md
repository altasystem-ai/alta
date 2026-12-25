---
title: "Quickstart: a plan card"
type: tutorial
description: "A page with a plan card, its agreement, the run and its proof, first with the fake client, then with the owner's server."
---

# Quickstart: a plan card

By the end of this page, a page in your browser shows what a run would install, asks for the agreement, follows the
run and says what the proof found. It first uses the fake client of the library, so nothing runs anywhere; the last
step points the same page at the owner's server.

<Prereqs time="5 minutes">

- A checkout of the [repository](https://github.com/altasystem-ai/alta), with Node 22.18 or later and `npm install` done.
- The packages are not on npm: the example imports them from the checkout.

</Prereqs>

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

At the root of the checkout:

```sh [Terminal]
npx vite examples/ui/plan-card
```

Open the address Vite prints. Look at three things:

- The card lists what it installs and what it costs.
- **Install** starts the fake run; the progress goes to **Done.**; the badge says **Proven by the machine**.
- The browser console shows four events, in order: `alta-plan`, `alta-agree`, `alta-run-done` and `alta-proof`.

With `lang="fr"` on the `<alta-provider>`, the same page speaks French. The library's words say "tu" by default;
`register="impersonal"` on the provider addresses nobody.

## 4. Against the owner's server

On a page served by the owner's own server, the client is `createAltaClient({ token })`: the server's run routes
(`/api/runs/plan`, `/api/runs/run`, `/api/runs/:id`), the token in the `X-Alta-Token` header. The target is an
executor with its arguments, as here. Build the example, then have the server serve it in place of its own page:

```sh [Terminal]
npx vite build examples/ui/plan-card --base ./ --outDir /tmp/plan-card
node server/server.mjs --ui /tmp/plan-card --allow-setup
```

The server prints an address that ends with `?t=<token>`: open it with `&server=1` added. The card is now the plan for
this machine, and **Install** really installs what it lists. Without `--allow-setup`, the card says the action is
turned off on this server.

The elements are the same, but the real client does not know which check proves an executor run on its own: the badge
stays on **Checking…** until the page says. Give `createRunStore` a `prove` function that answers `"pass"`, `"fail"` or
`"unverifiable"`.

<NextSteps :items="[
  { title: 'Theming', text: 'The same card in your own look: tokens, parts, classes.', link: '/ui/theming', kind: 'guide' },
  { title: 'Secrets', text: 'A step that needs a key: what the secret field guarantees.', link: '/ui/secrets', kind: 'concept' },
  { title: 'Every component', text: 'Each element, its attributes, states, parts and events.', link: '/ui/components/', kind: 'reference' },
]" />
