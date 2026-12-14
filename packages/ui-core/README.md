# @altasystem/ui-core

The headless half of the Alta UI library: pure state machines of the flows the Agent Chart standard needs (plan,
agreement, run, proof, sign-in, choice, values, step chain, rail sizes), the client of the owner's own server, and the
words of every element in English and French. No DOM, no runtime dependency: it runs in a page, in Node, or under
any framework. `@altasystem/ui` draws these machines as Custom Elements.

## Install

```sh
npm install @altasystem/ui-core
```

ES modules only. `@altasystem/ui-core/testing` gives a fake client and its scenarios, for tests and demos.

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

The client talks to the routes of the owner's server only (`createAltaClient({ baseUrl, token })`); a secret typed
in a field goes from the page to that server, never anywhere else.

### A journey without the game

`journey(onboarding, game, save)` lists the steps of a guide (`alta.onboarding`, `only` from 0.3) with their state
(`done`, `current`, `todo`, `skipped`), from the quest standard's own evaluation of `GET /api/game`.
`createJourneyStore({ client, onboarding })` reads the server and keeps answers in the save; `journeyClient(client)`
keeps what a run's plan saves; `shipped` (chart ids, for both) leaves out the consent step of the charts the interface itself ships; `proveFromGame(client, target)` proves a step from a fresh `GET /api/game?fresh=1`.

### Words

The shipped default is the game's French "tu"; an interface that is not the game addresses nobody:
`configureStrings({ style: { register: "impersonal" } })` addresses nobody
(no "you", "tu" or "vous", no "I"); 
`words: "neutral"` never names a quest, a world or the game. `t(key, vars, lang, own, style)` takes a style too.

## Links

- Source and issues: https://github.com/altasystem-ai/alta
- The standard it follows: https://docs.altasystem.ai/reference/standards/
- The elements: `@altasystem/ui`

## Status

Version 0.x: `0.MINOR` follows the chart standard's `0.MINOR`; `@altasystem/ui` asks for the same `0.MINOR` as a peer.
Not on the registry yet.

## Develop

`@altasystem/ui-core/testing` holds `createFakeClient(scenario)`, which plays whole runs (plan, agree, run, proof,
sign-ins, expiry) for tests and demos: nothing runs anywhere. A secret never enters a flow: `agree()` and
`sendInput()` read secret fields once, clear them, and send the value only in the body of one request to the page's
own origin. Docs: the "UI components" section of the developer docs (`docs-site/ui/`).

Licence: Apache-2.0 (see `LICENSE`).
