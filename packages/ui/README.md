# @altasystem/ui

The elements of the Alta UI library: Custom Elements (light DOM, so your CSS reaches them) that render the Agent
Chart standard: plan cards, agreements, runs and their progress, proofs, conditions, secret fields, sign-ins,
choices, value forms, the step chain and the quest rail. Two themes (`alta`, `galaxy`), light and dark, Tailwind v3
and v4. The machines behind them come from `@altasystem/ui-core`, a peer dependency, so a page never loads two
copies.

## Install

```sh
npm install @altasystem/ui @altasystem/ui-core
```

Import the styles once (`@altasystem/ui/styles.css`, a theme from `@altasystem/ui/themes/*.css`, or
`@altasystem/ui/tailwind.css` with the preset `@altasystem/ui/tailwind-preset.cjs`).

## Example

<!-- This block is run as it is by the repository's tests (with a stand-in for the browser). -->
```js
import "@altasystem/ui/register"; // defines <alta-provider>, <alta-plan-card>, … once
import { configure } from "@altasystem/ui";
import { createAltaClient } from "@altasystem/ui-core";

// Every element reads its client and language from the nearest <alta-provider>, else from here.
configure({
  client: createAltaClient({ token: () => localStorage.getItem("alta.token") ?? "" }),
  lang: "fr",
});

document.body.insertAdjacentHTML("beforeend", `
  <alta-provider theme="alta" scheme="dark">
    <alta-plan-card quest="core.my-pack.hello" step="install"></alta-plan-card>
  </alta-provider>`);

console.log(customElements.get("alta-plan-card") !== undefined); // true
```

`<alta-journey play>` shows the steps of a guide and plays the current one (`el.onboarding = guide`), for an interface
that is not the game. Words: `configure({ register: "impersonal", words: "neutral" })`, or the `register` and `words`
attributes of `<alta-provider>`. The shipped default is still the game's French "tu": an interface that is not the
game sets `register: "impersonal"`, as the repository's rules ask.

An element never runs anything by itself: a plan card shows the plan the owner's server computed, and the run starts
only after the person agrees.

## Links

- Source and issues: https://github.com/altasystem-ai/alta
- The standard it renders: https://docs.altasystem.ai/reference/standards/
- The machines: `@altasystem/ui-core`

## Status

Version 0.x, in step with `@altasystem/ui-core`. Element names and attributes may change between minor versions.
Not on the registry yet.

## Develop

Docs: the "UI components" section of the developer docs (`docs-site/ui/`): a quickstart, theming, secrets, the quest
panel, and a generated page per component. Design and catalogue: `docs/ui/DESIGN.md`, `docs/ui/COMPONENTS.md`.

Add a component: its machine in `packages/ui-core/src/flows/`, its element in `src/elements/` (base `AltaElement`),
its entry in `src/manifest.ts` then `node packages/ui/gen.mjs`, its CSS in `styles/components/`, its words in English
and French, a section of the harness (`harness/kitchen.ts`), a vitest test and a `ui` spec, and `npm run docs:gen`.

Licence: Apache-2.0 (see `LICENSE`).
