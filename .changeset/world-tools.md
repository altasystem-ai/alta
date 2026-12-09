---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

Breaking: the tools say which product they serve. `@altasystem/sdk` exports only the protocol (charts, steps, catalogs, repositories, runtimes, flows, the machine's document): `validate`, `explain`, `chartScaffold`, `CHART_SCAFFOLD_KINDS`, the registries (`registerKind`, `registerRules`, `registerSchemas`, …) and the protocol's rules and schemas. Alta World's formats move to `@altasystem/sdk/world`, which registers its kinds, rules, schemas, descriptions and explanations on import: `scaffold`, `GENRES`, `assemblePack`, `splitPack`, `signinPack`, `WORLD_RULES`, `WORLD_SCHEMAS`, `withFragments`, … Every rule carries its space (`RuleInfo.space`: `protocol` or `world`) and `ruleUrl` points to the errors page of that space. The protocol's texts name owners, steps and install plans, not the game.

In `@altasystem/cli`, the World commands move under their app: `alta new` becomes `alta world new`, `alta dev` becomes `alta world dev`, and `alta template --renderer game` becomes `alta world template`; the old forms are gone. `alta chart new --kind` takes only the protocol's kinds (agent, team, module, skill, content). `alta lint` stays one command and links each problem to the errors page of its rule's space; its `--game` option is listed by `alta world help`. In the author MCP server, `genres` becomes `world_genres`, the World `scaffold` becomes `world_scaffold`, and `scaffold` now writes a chart.
