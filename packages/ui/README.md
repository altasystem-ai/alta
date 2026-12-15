# @altasystem/ui

The elements of the Alta UI kit: Custom Elements that draw what an [Agent Chart](https://docs.altasystem.ai/charts/)
does on a machine. A plan card shows what an install would change, an agreement asks, a run shows its progress, a
proof says whether it worked; there are elements for sign-ins, secret fields, choices and value forms too.

The elements live in the light DOM, so the page's CSS reaches them. Two themes (`alta`, `galaxy`), light and dark,
and a Tailwind preset. The state machines behind them come from `@altasystem/ui-core`, a peer dependency, so a page
never loads two copies.

## Install

Not on npm yet: the manifest still says `"private": true`. Until the package is published, use it from a clone of the
repository, where it is the workspace `packages/ui` (with `packages/ui-core` beside it):

```sh
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm ci
npx vite examples/ui/plan-card   # a plan card on a page, with a fake client: nothing runs anywhere
```

Open the address Vite prints. The card lists what it would install, **Install** starts the fake run, and the badge
ends on **Proven by the machine**. The scripts of the repository need Node 22.18 or later.

The styles are imported once: `@altasystem/ui/styles.css`, a theme from `@altasystem/ui/themes/*.css`, or
`@altasystem/ui/tailwind.css` with the preset `@altasystem/ui/tailwind-preset.cjs`.

## Example

<!-- This block is run as it is by the repository's tests (with a stand-in for the browser). -->
```js
import "@altasystem/ui/register"; // defines <alta-provider>, <alta-plan-card>, … once
import { configure } from "@altasystem/ui";
import { createAltaClient } from "@altasystem/ui-core";

// Every element reads its client and language from the nearest <alta-provider>, else from here.
configure({
  client: createAltaClient({ token: () => localStorage.getItem("alta.token") ?? "" }),
  lang: "en",
  register: "impersonal",
  words: "neutral",
});

document.body.insertAdjacentHTML("beforeend", `
  <alta-provider theme="alta" scheme="dark">
    <alta-plan-card executor="setup.base"></alta-plan-card>
  </alta-provider>`);

console.log(customElements.get("alta-plan-card") !== undefined); // true
```

On a page served by the owner's own server, the card asks that server for the plan of the executor `setup.base` and
draws it. The run starts when the person agrees on the card, and not before.

`register: "impersonal"` and `words: "neutral"` are the words of an interface that addresses nobody. Without them the
elements speak as the Alta World app does: to the reader, French "tu", with that app's words. The same two settings
exist as attributes of `<alta-provider>`.

## The elements

`@altasystem/ui/register` defines every element of the kit. Those most pages use:

| Element | What it draws |
|---|---|
| `<alta-provider>` | nothing: it gives the elements inside it a client, a language, a theme and a colour scheme |
| `<alta-plan-card>` | what a run would do, before anything is written |
| `<alta-agreement>` | the owner's yes to a plan, with what it asks for |
| `<alta-run-progress>` | a run going, then how it ended |
| `<alta-proof-badge>` | what the machine proves about a step: checking, passed, failed, or taken on the owner's word |
| `<alta-signin>` | a sign-in with a tool: a link, a device code, an e-mail, a secret, or the tool's own window |
| `<alta-secret-field>` | a password field the page cannot read: the value goes once to the owner's server and is cleared |
| `<alta-values-form>` | the values a run needs, checked as they are typed |
| `<alta-choice-group>` | one answer among a few; an option the machine cannot take is greyed with its reason |

Every element, with its states, events, parts and slots: https://docs.altasystem.ai/ui/components/

## Links

- Guides and reference of the UI kit: https://docs.altasystem.ai/ui/
- A plan card on a page, step by step: https://docs.altasystem.ai/ui/quickstart
- The machines behind the elements: `@altasystem/ui-core`
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Alpha, version 0.x, in step with `@altasystem/ui-core`. Element names and attributes may change between minor
versions. Not published to npm yet.

## Develop

Design and list of the components: `docs/ui/DESIGN.md`, `docs/ui/COMPONENTS.md`.

To add a component: its machine in `packages/ui-core/src/flows/`, its element in `src/elements/` (base
`AltaElement`), its entry in `src/manifest.ts` then `node packages/ui/gen.mjs`, its CSS in `styles/components/`, its
words in English and French, a section of the harness (`harness/kitchen.ts`), a vitest test and a `ui` spec, and
`npm run docs:gen`.

Licence: Apache-2.0 (see `LICENSE`).
