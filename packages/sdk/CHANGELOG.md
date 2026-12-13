# @altasystem/sdk

## 0.9.1

### Patch Changes

- f2db1a6: `alta flow retry <run>`: a failed run goes on from the step that failed; what was done stays done.
- 44ed86e: `alta lint` says when an agent step of a shipped flow needs a tool its agent's `permissions.tools` refuses (`chart.flows`).

## 0.9.0

### Patch Changes

- 7c83467: An installed chart no longer shows "Not read" because of a part that was already there when it was installed: the guard
  reads it. An automation whose last run failed shows as broken (`LastRunFailed`). A new chart's summary says that its
  author has not described it yet, instead of an instruction.

## 0.8.0

### Minor Changes

- a8adab9: A chart service declares how it answers on its port, `"protocol": "http" | "tcp"` (default `http`): `alta lint` refuses another value or a protocol without a port, and the check `service { id }` proves a `tcp` service with a plain connection that sends nothing.

### Patch Changes

- 032358d: An agent, an automation or an MCP server belongs to one installed chart: `alta install` refuses a chart that declares one another installed chart owns (naming the owner and what to rename) instead of saying "already there", and `alta uninstall` never puts away what another chart declares too. `alta chart new --kind agent` names the agent after the chart, its "next:" line says `alta lint ./<folder>` then `alta install ./<folder>`, and the proofs after `--yes` name the need a check proves instead of printing the chart's check twice.

## 0.7.0

### Minor Changes

- 55266de: The executor `database.create { name, database, feature? }`: a chart creates its own database in the Postgres the owner's need `database` is bound to.

### Patch Changes

- c5b0542: `alta lint` warns (`chart.render-engine`) when an agent file of a community chart holds an engine render mark
  (`agents`, `engine`, `os_repo`, `model_primary`, `template_ref`, `telegram_group`, `telegram_topic`): only a machine the
  engine set up fills it. The owner marks (`owner_slug`, `owner_display`, `language`, `timezone`, `home`) are now filled
  on every machine when a revision is installed, upgraded or rolled back, and kept in its release record.

## 0.6.0

### Minor Changes

- 2e98ec4: A `part` check may name the input `database` (`own`, `existing`, or `need:<id>`), next to `model`, `channel` and `embeddings`. A sign-in whose secret is a password says so: the secret field of `<alta-signin>` reads "password" in place of "key" when the card's sign-in carries `secret: "password"` (new strings `signin.password.label`, `signin.password.phrase`, `signin.ready.secret-password`).

## 0.5.0

### Minor Changes

- d90bc7f: A new kind of document, `alta.app/0.1`: the manifest of an app for Alta OS (`alta-app.json`: its id, name, summary, version, page, icon, the entries of its left bar, its register, its docs). The SDK validates it (`checkApp`, rules `app.schema`, `app.unknown-key`, `app.id`, `app.text`, `app.version`, `app.view`, `app.icon`, `app.nav`, `app.register`, `app.docs`, `app.duplicate`) and `alta lint` checks it with its folder; a page that is not built yet is a warning there. RFC 0017, `docs/standards/alta-app-0.1.md`.
- 76b20b8: A chart can say it needs a database (RFC 0015): the need kind `database` with the feature `vector`, bound by the owner to `postgres-own` (a Postgres that is Alta's own) or `postgres-existing` (the one already on the machine), and the check `database { provider, feature?, name? }`. The schemas, the rule `check.database` and the reference pages know them.

### Patch Changes

- aa8d371: The READMEs no longer say the packages are not on the registry.

## 0.4.0

### Minor Changes

- 5121ef8: `all { of }` is a standard check type an author can declare: 1 to 16 checks that must all pass, in one list (none of
  them `all`, rule `check.all`), each validated as a proof of its own (its `"need:<id>"` arguments included). It fails
  with the first check that fails, named `of[<i>] <type>`, with that check's reason and message. A chart's proof may be
  an `all` (`chart.proof-check` no longer refuses it); what the game builds for the step of a part is an `all` a chart
  could have written.
- 127a69c: Breaking: the protocol's check types are its own (RFC 0008). `entity`, `world`, `mission`, `seen` and `item` are Alta World's: `@altasystem/sdk/world` registers them on import, with their rules (`check.entity`, `check.world`, `check.seen`, now on World's errors page) and their descriptions; `@altasystem/sdk` alone refuses them with the entry to import (`check.type`). An app adds its own check types in code with `registerCheckType(def, info?)` (`AppCheckType`: `type`, `app`, `entry`, `answeredBy`, `problems`, …); nothing from a file adds one, and a chart's proof never uses one. `CHECK_TYPES` lists the protocol's types and the registered ones, each with its `space`. The executor `item.data`, which never ran, is removed.
  
  In `@altasystem/cli`, `alta template` shows the consent of a chart's install as the protocol gives it: `--consent` prints its words, and `--json` carries `consent` (title, text, asks, risk, needs, online services, repairs). The page of `alta lint` in the protocol's reference no longer lists World's `--game` option.
- ed8dad6: Breaking: the protocol's step kinds are its own (RFC 0009): `manual`, `choice`, `check`, `action`, `command` and `link`. `mission` is Alta World's: `@altasystem/sdk/world` registers it on import, with its field (`mission`, no longer on the protocol's `Step` nor in its step schema), its rules (`step.mission-brief`, `step.mission-kind`, now on World's errors page with `mission.agent` and `mission.text`, checked by the validator itself) and its proof (the check `mission`); `@altasystem/sdk` alone refuses a `mission` step with the entry to import (`step.kind`). An app adds its own step kinds in code with `registerStepKind(def, info?)` (`AppStepKind`: `kind`, `app`, `entry`, `field`, `problems`, `proof`); nothing from a file adds one. `STEP_KIND_INFO` is now a list of `{ kind, means, space, field? }`, with the protocol's kinds and the registered ones; `stepProof(step)` says what proves a step; `MissionSpec` moves to the World entry.
- 0a814ca: The channel provider `world` is now `inbox`: the local inbox, the messages a renderer on the machine shows, with no
  account and nothing leaving the machine. Its words no longer name a game ("The local inbox" / « La boîte de réception
  locale », "will send its messages to the local inbox"). A chart writes `"prefer": ["inbox"]`, `"accept": ["inbox"]`,
  `--bind channel=inbox`; the JSON schema, the fix of `chart.need-accept` and the provider table say `inbox`. The told
  journal's line for an inbox the owner saw says `where: "inbox"`. The engine's word stays `none`. `world` is no longer
  a provider: there is no alias.
- c412ca0: A chart declares the events its agents and programs say: `events: [{ name, title, needs?, may? }]` (rule `chart.events`). On the machine the event is `chart.<chart id>.<name>`; it is accepted only while a chart that declares it is installed, with the facts that chart lists, and a flow may start on it (`on`).
- 725c587: Breaking: `alta.chart/0.1` no longer carries the game (RFC 0007). The kinds `quest-pack`, `universe` and `cosmetic`, the fields `spawn`, `branch`, `universe` and `scene`, the folders `quests/` and `universe/`, the category `game` and `requires.skills` are gone, with the rules `chart.spawn`, `chart.quest-uid` and `chart.quest-override`. A chart carries an app's data in `extensions: { "<app id>": { … } }` (files under `extensions/<app id>/`): the protocol checks only the envelope (rule `chart.extension`), an app registers a validator for what is inside (`registerExtension`), and an extension no app here reads is left out with the warning `chart.extension-unknown`, never failing an install. Extensions never change a chart's risk or locality. New kind `content` (data only, at least one extension; `alta chart new --kind content`, and `--kind quest-pack|universe` now writes a content chart). Alta World's data moves to `extensions["alta.world"]` (`spawn`, `quests`, `universe`, `scene`, `requires.skills`, and `words`, the game's words for the steps of the install plan), checked by the rules `world.*`. Its JSON Schema is a schema of its own, `alta.world-extension.schema.json` (`SCHEMAS["alta.world-extension"]`, `alta schemas`): the schema of `alta.chart` checks the envelope of `extensions` and names no app. `ENTITY_KINDS` and `AGENT_ROLES` are exported from `core/platform/entities`. In `@altasystem/ui-core`, the strings `system.chartKind.quest-pack|universe|cosmetic` become `system.chartKind.content` ("Content pack" / « Pack de contenu »).
- d398d7c: A chart ships its flows: `flows: ["flows/<flow id>"]` (rule `chart.flows`), each added to the machine by a part of the new executor `flow.add { flow }`, whose plan card lists the flow's files with their sha256 and what starts it; the owner's agreement is the approval of those files. New check type `flow { id }`: the flow is on the machine, valid and approved as it is now.
- 6f6985a: A chart declares its MCP servers in `mcp` (npm, PyPI, an online address, or a server of Alta). Each one installs, proves, repairs and uninstalls as a part; `alta lint` checks the servers, their secrets and the `mcp.<server>.<tool>` tools.
- 3d72246: Charts: a part may say `"repair": "ask"` (never less careful than the machine's policy), an `alive` proof names the part it watches with `part`; new rules `chart.part-repair` and `chart.alive-part`.
- 31df40c: A chart's generated install has a step per need (`need-<id>`, a choice of provider ids, answered with no question
  when the player's own pick, default or only candidate fits) and per value (`value-<id>`, kept in the release), in the
  install order of RFC 0003 (each part preceded by what it waits for). A part may carry `host` (rule `chart.part-host`);
  `chart.part-os` is a warning when the executor runs on some of the chart's systems only. The check `chart` takes
  `value` or `need` (rule `check.chart`); `saves: "values.<id>"` is refused in a file (rule `step.saves`).
- ab62271: A chart's texts address nobody: new rule `chart.texts-address`, an error for tu or vous in French (tu, te, t', ton, ta, tes, toi, vous, votre, vos), a warning for you or your in English. The tone belongs to the journey that shows the chart. New helpers `chartTexts` (every Text of a chart, with its field) and `addressWords`.
- 479d5ff: Agent Charts may give a skill a `title`, an agent a `summary` and an `alive` proof a `title`, each in English and French (`chart.texts`), so an interface shows words, not ids.
- 2dc4a45: New rule `beat.consent-hint`: a guide gives a chart's `consent` a title only, never a `hint` (the list of what the chart asks for). `journey()` shows the consent's hint as the server serves it, whatever the guide says.
- 93dadf5: A check type `embeddings { provider: "ollama" }`: the embeddings model the memory indexes with is on the machine (not
  the runtime's mind, which `model { mind }` reads). In the check catalogue, the rule `check.embeddings` with its fix,
  and the JSON schemas.
- 035d2be: `emit(name, data?, { chart?, id?, source? })` in `@altasystem/sdk/node`: a program of a chart says an event on the owner's machine, through the new route `POST /api/events` of its server. No client or key of the flows engine in the chart's code; the machine checks that an installed chart declares the event, keeps it and passes it on. It never throws.
- 8b05539: Events of the machine (`alta.event/0.1`, schema `alta.event`): a closed catalog (`agent.asked`, `agent.answered`, `agent.failed`, `agent.refused`, `person.asked`, `person.answered`, `flow.run.*`, `flow.step.*`, `audio.received`, `audio.transcribed`) and `custom.<name>`. A flow may start on an event: `on: [{ event, when?, inputs?, batch? }]` (rule `flow.on`; `batch: { max, wait }` gives one run for several events). A step that will not do its work ends with `{"refused":"why"}`: it fails at once and is never tried again. Engine capability `start.event`.
- f6cdb3b: Flows: a service may set `limit: { atOnce }` (1 to 64), how many steps may call it at the same time over every run of the flow. New rule `flow.service-limit`; both engines hold the limit.
- 7a239ad: A flow's trigger says how its starts are paced: `quiet` (one run once no such event came for that long), `limit` (`{ runs, per, over?: "wait" | "drop" }`), `key` (one count per value of a fact), and a trigger may be a `schedule` (five cron fields, with `tz`) instead of an event. Rules `flow.on-pace` and `flow.on-schedule`.
- aff4f92: New format `alta.flow/0.1` (flows of work: steps done by agents, scripts and people, loops back and retries) and
  `alta.run/0.1`: `alta lint` checks a `flow.json` with the rules `flow.*`; `alta schemas` writes `alta.flow.schema.json`.
- 725d3e1: A clean start on a machine that already has an install: the executor `setup.fresh-start` and the check type `fresh`
  are in the SDK's executor guide and check catalogue (and the JSON schemas). The agreement of `setup.fresh-start` says
  "Go ahead", not "Install": it installs nothing, it sets the previous install aside.
- bb86c82: A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and
  `steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()`
  puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's
  line as a plain sentence, without the guide's name, avatar or typing.
- e45828c: A guide (`alta.onboarding/0.3`) names what a quest with `from` renders of a chart instead of its generated step ids:
  each step the game generates from a chart carries the selector it comes with (`selector`, computed with the
  install order from the chart and its bindings; refused in a file, rule `step.selector`), and `only` takes the selectors `part:<id>`, `need:<id>` (the need step, its provider's sign-ins and sites, the bind),
  `value:<id>` (with `part-main` when the main agent's name references it), `signin:<id>` and `ready`; `consent` is shown
  with any generated step. `journey()` and the core's `beatShown` match them against the steps' `selector`. `alta lint`
  (`beat.only`, `beat.step-choice`) refuses an ill-formed selector, a selector on a quest without `from` or naming what
  its `from` does not, a required value with neither `from` nor `default` left out, and, on a need step, a choice that is
  not a provider of the need's kind.
- 3838f05: A guide (`alta.onboarding/0.3`) may give a step its own `lead`, the sentence that opens the step's card, in place of
  the quest step's: an interface that is not the game says it without addressing anyone.
- 6168343: Voice notes transcribed on the machine: the executor `transcription.connect` and the check type
  `transcription { local: true }` are in the SDK's executor guide and check catalogue (and the JSON schemas).
- 7a492c1: Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
  `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
  server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
  message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
  is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
  condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
  `seen`) is described by `@altasystem/sdk/world`.
- 266000e: A mind need bound to Claude or ChatGPT now also binds it into the runtime: the new executor `runtime.bind { kind:
  "mind", provider }` (the runtime's verb `bind`) is generated after the provider's sign-in, proven by `model { mind }`.
  Breaking, before 1.0: the executors `setup.claude-signin` and `setup.openai-signin` are removed; a quest step names
  `runtime.bind { kind: "mind", provider: "claude" | "codex" }` instead.
- b995ec3: Changing a need's provider runs again what depends on it. A chart's proof may name a need in its arguments
  (`{ "type": "model", "mind": "need:mind" }`): it reads the provider the need is bound to, so after a change the proof
  fails by itself and its step is to do again (`chart.ref-unknown` for an unknown need, `chart.need-kind` for an argument
  that would refuse one of the need's providers). Every mind is bound into the runtime, the local one included
  (`runtime.bind { kind: "mind", provider: "local" }`), proven by `model { mind: "need:<id>" }`. The step of a part is
  proven by its first proof and by each proof that names a need: the new check type `all { of }`, generated by the game,
  never declared.
- fa9b0d5: Published on npm from the repository's CI, with a provenance statement: `npm install --global @altasystem/cli`, `npm install @altasystem/sdk`.
- 5ecac0f: `alta lint` reads `alta.onboarding/0.3`: `only` on a quest beat and the guide's own `title` and `hint` for a step
  (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`).
- 1cc1963: A part is applied with inputs; when they change, it is no longer up to date. `part { id, inputs }`: `inputs` lists
  the needs a part is applied with (`{ "channel": "need:channel" }`, under the name of the argument that passes each),
  and the check passes only when the engine's marker kept those inputs as they are bound now (in the engine's words,
  `inbox` is `none`). The engine's marker keeps `inputs` (`--model`, `--channel`). The list is checked both ways:
  `chart.part-inputs-missing`, `chart.part-inputs-unused`, `chart.part-inputs`. alta-os 0.7.0: the parts `agents`
  and `mind` name their inputs.
- 7ab322c: The plan card says its verb, its sentence, what is kept, and its phases. A quest step (alta.game/0.3) and an
  executor's card may say the verb of the button that agrees (`cta`) and the one sentence of a brief view (`lead`); the
  step's come first (SDK rule `step.words`). A card may list what stays as it is (`kept`, shown under "Kept as it is")
  and the milestones of its run (`phases`). A run going reports `{ phase, percent }`: `runNow` gives the one state the
  quest, the panel, the chip and `<alta-run-progress>` say (the phase's title and the percent of the whole run), and
  `subSteps` lists the card's phases; the guess from log lines is only a fallback before the first phase. Breaking: the
  card's `progress` flag and the run's `progress.label` are gone.
- 82bc988: A new condition reason, `Unreadable`: an alive proof that has read `unverifiable` at every reading for 24 hours is
  `unknown` with this reason and a message that says since when, in `alta.system/1` and its JSON Schema. `REASONS`
  gains it, with its words in English and French.
  
  `<alta-system-drawer>` no longer shows a state's `message` (a technical detail, alta-system-1 §1): it shows the
  reason's words and the date. The part `why-message` and the item's `message` are removed.
- 92dea67: A quest may render a chart's install with `from` (`alta.game/0.3`, RFC 0003 §4): its steps are the chart's generated steps for the parts, sign-ins, needs, values and ready proofs it names, after its own steps, with its own words. New rules `quest.from`, `quest.from-step`, `quest.from-cover`, `quest.from-order` and the warning `env.charts`; `alta lint` checks `from` against the charts of the build's catalog and of the files checked.
- 2b107d4: Each repair kind has a class (`safe`, `person`, `money`, `data`), and `decideRepair` takes the machine's policy
  (`auto` or `ask`): under `auto` only a `safe` repair runs by itself. New rule `repair.class` on the tables in code.
- 6a24f81: A runtime manifest says where the runtime keeps its state: `home` (required, such as `~/.openclaw`) and, for a runtime
  that can keep a named second install on the same account, `profile` (`{ "home": "~/.openclaw-{profile}", "env":
  "OPENCLAW_PROFILE" }`). New rule `runtime.home`; the JSON schema has both fields. Breaking before 1.0: a manifest
  without `home` no longer passes. `alta runtime new` writes `home`, and its skeleton's `locate` answers
  `{ runtime: { home, profile? } }`.
- 17bdda0: A step of a flow says events when it is done: `emits: [{ event, data? }]` (rule `flow.emits`), a chart's event or a `custom.` one, with facts written in the flow or taken from a text or choice input. The schemas of a flow's `on` and of an event now accept a chart's event name (`chart.<chart id>.<name>`), as the validator already did.
- d49dbc2: `alta lint` checks the state of a machine, `alta.system/1` (named by its `format` field): every problem of the
  document's own check gets its rule (`system.format`, `system.key`, `system.status`, `system.id`, `system.todo-step`,
  `system.diff`), its fix and its section on the errors page. The JSON Schema `alta.system.schema.json` describes its
  fields; the standard page is `docs/standards/alta-system-1.md`, with an example in `examples/system/`.
- ceb3cf9: A chart of kind `system` describes the runtime's own main agent with `main: { "name": "$name" }` (rules
  `chart.main-kind`, `chart.main-name`); it generates the part `main`, the executor `agent.render-main { name }` (the
  bound runtime's `agent.render` of its main agent), proven by `identity`. The executor `setup.daemon-name` is removed:
  use `agent.render-main`.
- 6b762c3: An object of `alta.system/1` may carry a `summary` in English and French: an agent's, from its chart's `agents[].summary`. The JSON Schema and `checkSystem` accept it.
- 66a709c: Breaking: the tools say which product they serve. `@altasystem/sdk` exports only the protocol (charts, steps, catalogs, repositories, runtimes, flows, the machine's document): `validate`, `explain`, `chartScaffold`, `CHART_SCAFFOLD_KINDS`, the registries (`registerKind`, `registerRules`, `registerSchemas`, …) and the protocol's rules and schemas. Alta World's formats move to `@altasystem/sdk/world`, which registers its kinds, rules, schemas, descriptions and explanations on import: `scaffold`, `GENRES`, `assemblePack`, `splitPack`, `signinPack`, `WORLD_RULES`, `WORLD_SCHEMAS`, `withFragments`, … Every rule carries its space (`RuleInfo.space`: `protocol` or `world`) and `ruleUrl` points to the errors page of that space. The protocol's texts name owners, steps and install plans, not the game.
  
  In `@altasystem/cli`, the World commands move under their app: `alta new` becomes `alta world new`, `alta dev` becomes `alta world dev`, and `alta template --renderer game` becomes `alta world template`; the old forms are gone. `alta chart new --kind` takes only the protocol's kinds (agent, team, module, skill, content). `alta lint` stays one command and links each problem to the errors page of its rule's space; its `--game` option is listed by `alta world help`. In the author MCP server, `genres` becomes `world_genres`, the World `scaffold` becomes `world_scaffold`, and `scaffold` now writes a chart.

### Patch Changes

- 9c96f25: The alert channel is a need: an optional need never asks for a connection of its own (bound only to a provider already connected, or one another need of the chart goes with; else left out), and an optional need left unbound does not lower a chart's declared locality floor. A `when` on a need without `is` holds whenever the need is bound. New check `alert { provider? }` (rule `check.alert`), executor `alert.connect { provider }` (any provider id; one with no alert form makes the card `unsupported`, a new plan card field), a provider's `alert` word (`ALERT_PROVIDERS`), and the field `alert: { status, provider? }` of the `alta.system/1` document (`ready`, `none`, `unusable`; `provider` an open list) with its words (`alertWords`, `system.alert.<status>`).
- 20ba3c4: The check `automation`: `key` is the automation's key in the runtime (read from the verb `observe`), or a word of it; unverifiable when the runtime cannot tell.
- 0f9caaf: `runtime.bind { kind: "mind", provider: "claude" }` no longer opens a Terminal window on a Mac: the runtime's own
  login asks nothing, so the server runs it itself under a pseudo-terminal (Gateway stopped, then started again), with
  progress. The Terminal window stays as the fallback, and for `codex`.
- 43b55b0: alta-os 0.8.0 needs `embeddings` (`default: "ollama"`): the part `memory` is applied with `need:embeddings` and names
  it in its proof's inputs; the alive proof and repair of the embeddings model come from the provider's row
  (`need-ollama`, `need-ollama-pull`). The executor `setup.alta-apply` takes `embeddings` as `ollama`, `openai` or
  `voyage`, and no longer takes `embeddings_key` or `embeddings_provider` (a cloud key is the provider's sign-in). The
  check `part { id, inputs }` takes `embeddings` among its inputs. `chart.capabilities` accepts the capability of a
  repair a need's provider carries. The engine's answers key `embeddings` is the owner's default of the kind.
- cbf9332: Flows: the warning about agents that are not checked names the flow's chart instead of saying no chart was given.
- 84a4c8c: Flows: a human step may say who is asked (`to`, a text; rule `flow.to`), in the `alta.flow` schema and its field descriptions. A run may carry a `title` of a few words (`alta.run/0.1`).
- 8715a0d: Repairs: `decideRepair` applies a part's `"repair": "ask"` to the proof that names it (`proofPolicy`), and `stopReason` gives the reason a stop of the guard sets on the proof's object (`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`).
- a019abc: The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level)
  is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off
  on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and
  `<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this
  version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
- 38a622c: A fourth need kind, `embeddings` (how the memory indexes its pages for search), with three providers: `ollama` (on the machine), `openai` and `voyage` (cloud, a key signed in with the `secret` flow, sign-in tools `openai` and `voyage`). A need's optional `default` names a candidate bound with no question when the owner has no default of the kind (rule 4b of the binding). New rule `chart.need-default-provider`; `chart.need-kind` takes `embeddings`; the check `embeddings { provider }` takes `openai` and `voyage`. Schemas: a need's `default`, the kind `embeddings`.
- 607e921: A chart's install is computed as an install plan made of steps (`installPlan`, `core/charts/plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `core/quests/from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `core/charts/plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- 044a548: Repairs at install: `repairPlan` and `repairLines` say, under the machine's policy, what a chart repairs by itself and reports (`safe` under `auto`) and what is always asked, with why. The consent step shows that block in English and French; `alta template` prints it, and `--json` gives `repairPolicy` and `repairs` (`class`, `alone`, `asked`).
  
  The risk reason `risk.repair-grant` now says what runs without asking, then is reported, and what stays asked, in words (no longer "if you allow it").
- 4276895: The words the library writes around a chart address nobody, like a chart's own texts: the steps `chartToQuests` generates (need titles, sign-ins, sites, the main agent, inputs, the consent), the provider table, the risk, locality and data words, and the copy of states and reasons. "How it sends its messages", not "How it writes to you"; "Name the main agent", not "Name your main agent".
- 05a59dd: The types and validators of steps and checks (`Step`, `Choice`, `Check`, `checkProblems`, `STEP_KINDS`, the check type lists, …) now live in `core/steps/`, below the quest standard; the package exports the same names as before.
- 837b70e: The system chart is found by its kind `system`, never by its id: `ROOT_CHARTS` is replaced by `rootFolder(chart)`, which lets an Alta chart of kind `system` live in the folder `engine/` whatever its id.

## 0.3.0

Not published yet. What changed since 0.2.0:

- `locality` and `external.services` on a chart (what it needs of the network), marketplace metadata (`publisher`,
  `homepage`, `keywords`, `categories`, `icon`, `changes`) and their lint rules.
- The index of a charts repository (`alta.index/0.1`) and the repositories file (`alta.repos/0.1`): rules `index.*` and
  `repos.*`, JSON schemas, read by `alta lint`.
- Attestations (`alta.attestation/0.1`) and their rules `attest.*`; the risk level computed from a chart.

## 0.2.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
