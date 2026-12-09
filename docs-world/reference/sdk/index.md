---
title: "World SDK"
type: "index"
---


# `@altasystem/sdk/world`

Alta World's formats in TypeScript: types and validators of quest files, onboarding guides, cinematics, universe packs, missions and the `alta.world` extension of a chart, their skeletons (`alta world new`), their rules and their JSON Schemas. An entry of the SDK, on top of the protocol (`@altasystem/sdk`).

```js
import "@altasystem/sdk/world";            // registers the game's kinds, rules and schemas
import { validate } from "@altasystem/sdk"; // now reads a quest pack, a guide, a universe pack…
```

Importing the entry registers its kinds, rules, schemas and the `alta.world` app of a chart with the protocol: `validate`, `SCHEMAS` and `RULES` then know them. Each rule says its space: the game's link to the [errors page of Alta World](/reference/errors).

| I want to… | |
|---|---|
| Start game content | [`scaffold`](/reference/sdk/scaffold) |
| Assemble a universe pack | [Universe packs](/reference/sdk/packs) |
| Check a document, read a problem | [`validate`](https://docs.altasystem.ai/reference/sdk/validate), [`explain`](https://docs.altasystem.ai/reference/sdk/explain) |
