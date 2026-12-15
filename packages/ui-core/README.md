# @altasystem/ui-core

The headless half of the Alta UI kit: the state machines of the flows an
[Agent Chart](https://docs.altasystem.ai/charts/) needs on a page (plan, agreement, run, proof, sign-in, choice,
values, step chain), the client of the owner's own server, and the words of every element in English and French.

No DOM and no runtime dependency: it runs in a page, in Node, or under any framework. `@altasystem/ui` draws these
machines as Custom Elements.

## Install

Not on npm yet: the manifest still says `"private": true`. Until the package is published, use it from a clone of the
repository, where it is the workspace `packages/ui-core`:

```sh
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm ci
```

Code in the clone imports the sources (`packages/ui-core/src/index`), as the example of the docs does
(`examples/ui/plan-card`). ES modules only. The package needs Node 20 or later; the scripts of the repository need
Node 22.18 or later.

## Example

<!-- This block is run as it is by the repository's tests. -->
```js
import { conditionWord, railMachine, railWidth, run, t, worst } from "@altasystem/ui-core";

// A flow is a pure machine: start it, send events, read the state.
const rail = run(railMachine, { size: "normal" });
rail.subscribe(s => console.log("the rail is now", s.state));
rail.send({ type: "size", size: "wide" });
console.log(railWidth(rail.get(), 1440)); // the width it takes in a 1440 px window
rail.stop();

// Of several conditions, the worst one is shown.
const shown = worst([{ state: "Ready" }, { state: "Drifted" }, { state: "Running" }]);
console.log(shown.state, conditionWord(shown.state)); // Drifted drifted

// Every word exists in English and French.
console.log(t("rail.size.wide", undefined, "en"), "/", t("rail.size.wide", undefined, "fr"));
```

It prints:

```text
the rail is now wide
720
Drifted drifted
Wide / Large
```

To run it by hand in the clone, build the package (`npm run build -w @altasystem/ui-core`), save the block as
`example.mjs` at the root of the clone, and run `node example.mjs`.

## What is in the package

| Import | What it holds |
|---|---|
| `@altasystem/ui-core` | `run(machine, input)` and the machines of each flow; `createRunStore`, `createSigninStore`; `createAltaClient({ baseUrl, token })`; the words (`t`, `configureStrings`, the tables `en` and `fr`); the conditions of a chart (`worst`, `conditionWord`) |
| `@altasystem/ui-core/testing` | `createFakeClient(scenario)`: a client that plays whole runs (plan, agreement, run, proof, sign-ins, expiry) for tests and demos; nothing runs anywhere |

Three rules hold in every flow:

- The client talks only to the routes of the owner's own server.
- A run starts after an agreement to the plan the server computed.
- A secret never enters a flow. `agree()` and `sendInput()` read a secret field once, clear it, and send the value
  only in the body of one request to the page's own origin.

### Words

By default the words address the reader ("you", French "tu") and come from the word set `game`, the words of the
Alta World app. An interface of any other kind sets both:

```js
configureStrings({ style: { register: "impersonal", words: "neutral" } });
```

`register: "impersonal"` addresses nobody, in English and in French. `words: "neutral"` names no word of that app.
`t(key, vars, lang, own, style)` takes a style too.

### A guide, step by step

`journey(onboarding, game, save)` lists the steps of a guide (`alta.onboarding`) with their state (`done`, `current`,
`todo`, `skipped`). `createJourneyStore({ client, onboarding })` reads the server and keeps the answers;
`proveFromGame(client, target)` proves a step from a fresh reading of the server.

## Links

- Guides and reference of the UI kit: https://docs.altasystem.ai/ui/
- The elements that draw these machines: `@altasystem/ui`
- The standard it follows: https://docs.altasystem.ai/reference/standards/
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Alpha, version 0.x, in step with `@altasystem/ui`, which asks for the same version as a peer. Names may change
between minor versions. Not published to npm yet.

Licence: Apache-2.0 (see `LICENSE`).
