---
title: "Changelog"
type: "reference"
description: "What changed in Alta World's formats, commands and docs."
---

# Changelog

What changed in Alta World's formats, commands and docs, newest first. Each entry is **Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of the protocol and the engine are on the [changelog of the Alta docs](https://docs.altasystem.ai/changelog).

## 0.18.0

### Added and changed

- `alta lint` warns about what a quest file got wrong without a word until now: a `requires` that names no quest and no skill (`quest.requires`), a field of a quest or a step the format does not know (`quest.unknown-field`), a `giver`, an `act` or a skill that does not exist (`quest.unknown-name`). The JSON Schemas of the steps have the field `host`.

### Fixed

- `alta world dev` stages the quests and the universe a chart folder carries. `alta world new onboarding` writes `alta.onboarding/0.3`. Every rule the World's errors cite has its line in the errors page. `alta rollback` shows the needs of the release and only the sign-ins of its providers. `alta runtime test <id> --live` registers each instance's own Alta server before it checks that the agents are kept apart.

## 0.14.0

### Added and changed

- `@altasystem/sdk/world` no longer exports `UniverseError`: nothing ever threw it. Remove it from your imports; `checkUniverse` returns the list of problems.

## 0.9.0

### Fixed

- `alta upgrade <chart> --yes` drives every part of the new revision of a chart the setup installed (one a quest of the game plays with `from`): it asks the server for the chart's install plan by name instead of stopping at "the server does not hold the release plan". `alta uninstall` stops before archiving a record whose undo plan the server does not serve. The server records no revision whose plan it would not serve (`PlanNotServed`).

## 0.4.0

### Added and changed

- Breaking: the environment variables are named after Alta, not after the game. Every `WORLD_*` variable is now `ALTA_*`: `alta` reads `ALTA_TOKEN` and `ALTA_PORT` to reach a machine's server, `ALTA_CHARTS` for more chart folders, and `ALTA_SANDBOX`, `ALTA_BIN_PATH` and `ALTA_OPENCLAW` in the sandbox. `WORLD_HOME`, the home folder used in place of yours, becomes `ALTA_USER_HOME` (`ALTA_HOME` keeps its meaning). The old names are no longer read.
- Breaking: the server's HTTP headers are named after Alta, not after the game. The token header `X-World-Token` is now `X-Alta-Token` (`alta` and `createAltaClient` send it), the signed header of hosted mode `X-World-Auth` is now `X-Alta-Auth` (same value, same signed string), and the page keeps its token in `sessionStorage["alta.token"]` instead of `"world.token"`. The old names are no longer read.
- Breaking: the protocol's check types are its own (RFC 0008). `entity`, `world`, `mission`, `seen` and `item` are Alta World's: `@altasystem/sdk/world` registers them on import, with their rules (`check.entity`, `check.world`, `check.seen`, now on World's errors page) and their descriptions; `@altasystem/sdk` alone refuses them with the entry to import (`check.type`). An app adds its own check types in code with `registerCheckType(def, info?)` (`AppCheckType`: `type`, `app`, `entry`, `answeredBy`, `problems`, …); nothing from a file adds one, and a chart's proof never uses one. `CHECK_TYPES` lists the protocol's types and the registered ones, each with its `space`. The executor `item.data`, which never ran, is removed.
   In `@altasystem/cli`, `alta template` shows the consent of a chart's install as the protocol gives it: `--consent` prints its words, and `--json` carries `consent` (title, text, asks, risk, needs, online services, repairs). The page of `alta lint` in the protocol's reference no longer lists World's `--game` option.
- The channel provider `world` is now `inbox`: the local inbox, the messages a renderer on the machine shows, with no account and nothing leaving the machine. Its words no longer name a game ("The local inbox" / « La boîte de réception locale », "will send its messages to the local inbox"). A chart writes `"prefer": ["inbox"]`, `"accept": ["inbox"]`, `--bind channel=inbox`; the JSON schema, the fix of `chart.need-accept` and the provider table say `inbox`. The told journal's line for an inbox the owner saw says `where: "inbox"`. The engine's word stays `none`. `world` is no longer a provider: there is no alias.
- Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts` is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type `seen`) is described by `@altasystem/sdk/world`.
- A quest may render a chart's install with `from` (`alta.game/0.3`, RFC 0003 §4): its steps are the chart's generated steps for the parts, sign-ins, needs, values and ready proofs it names, after its own steps, with its own words. New rules `quest.from`, `quest.from-step`, `quest.from-cover`, `quest.from-order` and the warning `env.charts`; `alta lint` checks `from` against the charts of the build's catalog and of the files checked.
- Breaking: the tools say which product they serve. `@altasystem/sdk` exports only the protocol (charts, steps, catalogs, repositories, runtimes, flows, the machine's document): `validate`, `explain`, `chartScaffold`, `CHART_SCAFFOLD_KINDS`, the registries (`registerKind`, `registerRules`, `registerSchemas`, …) and the protocol's rules and schemas. Alta World's formats move to `@altasystem/sdk/world`, which registers its kinds, rules, schemas, descriptions and explanations on import: `scaffold`, `GENRES`, `assemblePack`, `splitPack`, `signinPack`, `WORLD_RULES`, `WORLD_SCHEMAS`, `withFragments`, … Every rule carries its space (`RuleInfo.space`: `protocol` or `world`) and `ruleUrl` points to the errors page of that space. The protocol's texts name owners, steps and install plans, not the game.
   In `@altasystem/cli`, the World commands move under their app: `alta new` becomes `alta world new`, `alta dev` becomes `alta world dev`, and `alta template --renderer game` becomes `alta world template`; the old forms are gone. `alta chart new --kind` takes only the protocol's kinds (agent, team, module, skill, content). `alta lint` stays one command and links each problem to the errors page of its rule's space; its `--game` option is listed by `alta world help`. In the author MCP server, `genres` becomes `world_genres`, the World `scaffold` becomes `world_scaffold`, and `scaffold` now writes a chart.
- `all { of }` is a standard check type an author can declare: 1 to 16 checks that must all pass, in one list (none of them `all`, rule `check.all`), each validated as a proof of its own (its `"need:<id>"` arguments included). It fails with the first check that fails, named `of[<i>] <type>`, with that check's reason and message. A chart's proof may be an `all` (`chart.proof-check` no longer refuses it); what the game builds for the step of a part is an `all` a chart could have written.
- Breaking: the protocol's step kinds are its own (RFC 0009): `manual`, `choice`, `check`, `action`, `command` and `link`. `mission` is Alta World's: `@altasystem/sdk/world` registers it on import, with its field (`mission`, no longer on the protocol's `Step` nor in its step schema), its rules (`step.mission-brief`, `step.mission-kind`, now on World's errors page with `mission.agent` and `mission.text`, checked by the validator itself) and its proof (the check `mission`); `@altasystem/sdk` alone refuses a `mission` step with the entry to import (`step.kind`). An app adds its own step kinds in code with `registerStepKind(def, info?)` (`AppStepKind`: `kind`, `app`, `entry`, `field`, `problems`, `proof`); nothing from a file adds one. `STEP_KIND_INFO` is now a list of `{ kind, means, space, field? }`, with the protocol's kinds and the registered ones; `stepProof(step)` says what proves a step; `MissionSpec` moves to the World entry.
- Breaking: `alta.chart/0.1` no longer carries the game (RFC 0007). The kinds `quest-pack`, `universe` and `cosmetic`, the fields `spawn`, `branch`, `universe` and `scene`, the folders `quests/` and `universe/`, the category `game` and `requires.skills` are gone, with the rules `chart.spawn`, `chart.quest-uid` and `chart.quest-override`. A chart carries an app's data in `extensions: { "<app id>": { … } }` (files under `extensions/<app id>/`): the protocol checks only the envelope (rule `chart.extension`), an app registers a validator for what is inside (`registerExtension`), and an extension no app here reads is left out with the warning `chart.extension-unknown`, never failing an install. Extensions never change a chart's risk or locality. New kind `content` (data only, at least one extension; `alta chart new --kind content`, and `--kind quest-pack|universe` now writes a content chart). Alta World's data moves to `extensions["alta.world"]` (`spawn`, `quests`, `universe`, `scene`, `requires.skills`, and `words`, the game's words for the steps of the install plan), checked by the rules `world.*`. Its JSON Schema is a schema of its own, `alta.world-extension.schema.json` (`SCHEMAS["alta.world-extension"]`, `alta schemas`): the schema of `alta.chart` checks the envelope of `extensions` and names no app. `ENTITY_KINDS` and `AGENT_ROLES` are exported from `entities`. In `@altasystem/ui-core`, the strings `system.chartKind.quest-pack|universe|cosmetic` become `system.chartKind.content` ("Content pack" / « Pack de contenu »).
- A chart's generated install has a step per need (`need-<id>`, a choice of provider ids, answered with no question when the player's own pick, default or only candidate fits) and per value (`value-<id>`, kept in the release), in the install order of RFC 0003 (each part preceded by what it waits for). A part may carry `host` (rule `chart.part-host`); `chart.part-os` is a warning when the executor runs on some of the chart's systems only. The check `chart` takes `value` or `need` (rule `check.chart`); `saves: "values.<id>"` is refused in a file (rule `step.saves`).
- A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and `steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()` puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's line as a plain sentence, without the guide's name, avatar or typing.
- A guide (`alta.onboarding/0.3`) names what a quest with `from` renders of a chart instead of its generated step ids: each step the game generates from a chart carries the selector it comes with (`selector`, computed with the install order from the chart and its bindings; refused in a file, rule `step.selector`), and `only` takes the selectors `part:<id>`, `need:<id>` (the need step, its provider's sign-ins and sites, the bind), `value:<id>` (with `part-main` when the main agent's name references it), `signin:<id>` and `ready`; `consent` is shown with any generated step. `journey()` and the core's `beatShown` match them against the steps' `selector`. `alta lint` (`beat.only`, `beat.step-choice`) refuses an ill-formed selector, a selector on a quest without `from` or naming what its `from` does not, a required value with neither `from` nor `default` left out, and, on a need step, a choice that is not a provider of the need's kind.
- A guide (`alta.onboarding/0.3`) may give a step its own `lead`, the sentence that opens the step's card, in place of the quest step's: an interface that is not the game says it without addressing anyone.
- A mind need bound to Claude or ChatGPT now also binds it into the runtime: the new executor `runtime.bind { kind: "mind", provider }` (the runtime's verb `bind`) is generated after the provider's sign-in, proven by `model { mind }`. Breaking, before 1.0: the executors `setup.claude-signin` and `setup.openai-signin` are removed; a quest step names `runtime.bind { kind: "mind", provider: "claude" | "codex" }` instead.
- Changing a need's provider runs again what depends on it. A chart's proof may name a need in its arguments (`{ "type": "model", "mind": "need:mind" }`): it reads the provider the need is bound to, so after a change the proof fails by itself and its step is to do again (`chart.ref-unknown` for an unknown need, `chart.need-kind` for an argument that would refuse one of the need's providers). Every mind is bound into the runtime, the local one included (`runtime.bind { kind: "mind", provider: "local" }`), proven by `model { mind: "need:<id>" }`. The step of a part is proven by its first proof and by each proof that names a need: the new check type `all { of }`, generated by the game, never declared.
- `alta lint` reads `alta.onboarding/0.3`: `only` on a quest beat and the guide's own `title` and `hint` for a step (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`).
- The plan card says its verb, its sentence, what is kept, and its phases. A quest step (alta.game/0.3) and an executor's card may say the verb of the button that agrees (`cta`) and the one sentence of a brief view (`lead`); the step's come first (SDK rule `step.words`). A card may list what stays as it is (`kept`, shown under "Kept as it is") and the milestones of its run (`phases`). A run going reports `{ phase, percent }`: `runNow` gives the one state the quest, the panel, the chip and `<alta-run-progress>` say (the phase's title and the percent of the whole run), and `subSteps` lists the card's phases; the guess from log lines is only a fallback before the first phase. Breaking: the card's `progress` flag and the run's `progress.label` are gone.

### Fixed

- A step a chart generates for a quest with `from` sends its answer to the chart's release: `AltaClient.chartConsent` and `chartAnswer` (POST /api/charts/consent, /api/charts/answer); `releaseOf`, `releaseAnswerOf` and `changeable` read it from the served step's id, `selector` and `chart` check. `<alta-step-chain>` shows a chart's consent (what it asks for, then an explicit yes), posts a need's provider or a value, says a refusal under the step, and, once done, draws a **Change** button on a need with more than one provider or a value (`alta-step-change`, `change(id)`). `<alta-journey>` has the same button on a done row and plays that step's beat to change it. `alta world dev` stages the engine's chart, so the quests rendered from it are there in its demo.
- A chart's install is computed as an install plan made of steps (`installPlan`, `plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done. The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the parts that this host applies (a hosted world never sees `base`).
- The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level) is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and `<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
- The types and validators of steps and checks (`Step`, `Choice`, `Check`, `checkProblems`, `STEP_KINDS`, the check type lists, …) now live in `steps/`, below the quest standard; the package exports the same names as before.

## 0.3.0

- **Added** `alta.onboarding/0.3`: `only` on a quest beat shows some steps of its quest, and a step's `title` and
  `hint` give the guide's own words for it (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`; RFC 0002).
  A 0.2 file reads the same. See [Onboarding](/reference/standards/onboarding).
- **Added** the journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in
  `@altasystem/ui-core`, the element `<alta-journey>` in `@altasystem/ui`. An interface that is not the game plays a
  guide's steps (plan, sign-in, choice, values, proof) over the same quests, with no film and no map.

## 0.2.0

- **Added** `alta world template`: a chart's install plan as the game shows it (it was `alta template --renderer
  game`).
- **Added** the quest panel of the game, built with `@altasystem/ui`, and its page in the docs.

## 0.1.0

- **Added** `alta.game/0.3` and `alta.quests/0.3`, steps that do it: a step asks for what it needs (`inputs`, seven
  kinds, `secret` among them), runs an executor of the closed list after the player agrees (`run`, with arguments
  from an input or an earlier answer), and is completed by a read-only check. A manual step says why only the player
  can do it (`human`), and may be proven by another step (`provenBy`). See
  [Make a step that does it](/guides/quests/do-it-step).
- **Added** `alta.onboarding/0.2`: a guide that plays the player's setup (on a Mac or hosted), a setup plan and a
  scene on a step, beats proven by the app being open or by running hosted. 0.1 guides are still read.
- **Added** `alta.cinematics/0.1` (scenes: trailer, recap, quest intro) and `alta.universe/0.1` (universe packs,
  with their art).
- **Added** quest types to `alta.game/0.2`: `daily` (with `reset`), `repeatable` (with `repeat`), `instant`,
  `repair`, `system` and `personal`, each with its reward rules.
- **Breaking** In `alta.quests/0.3`, every `manual` step needs `human` (`step.manual-reason`). Files that say
  `alta.quests/0.2` are read as before; when you move one to 0.3, add the reason or give the step a `run` and a
  `check`.
- **Changed** `alta world new quest-pack` and `alta world new mission` write `alta.quests/0.3`, with a step that
  does it.
- **Added** [Let an agent write a pack](/recipes/agent-writes-pack): the author MCP
  server writes a quest pack.
