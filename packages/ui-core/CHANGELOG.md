# @altasystem/ui-core

## 0.3.1

### Patch Changes

- 1c3e996: The note beside the action of the system drawer says what the button opens: the plan, which lists every change.

## 0.3.0

No changes in this release.

## 0.2.0

### Minor Changes

- 031fdaf: Breaking: the server's HTTP headers are named after Alta, not after the game. The token header `X-World-Token` is now `X-Alta-Token` (`alta` and `createAltaClient` send it), the signed header of hosted mode `X-World-Auth` is now `X-Alta-Auth` (same value, same signed string), and the page keeps its token in `sessionStorage["alta.token"]` instead of `"world.token"`. The old names are no longer read.
- a93b34a: A need's provider changes after the release is Ready by a new revision, by plan then agreement: `AltaClient.chartChangePlan`
  (POST /api/charts/change/plan, read only) and `chartChange` (POST /api/charts/change). `<alta-step-chain>` keeps the
  **Change** button of a need step after Ready; another provider picked there shows the plan of the new revision under
  the choice (the new binding, the steps that run again, what leaves the machine), then "Agree to this revision" or
  "Keep". A release history record keeps its revision's `bindings`, and `alta status --history` shows the reason
  `change`.
- f3e2408: A step a chart generates for a quest with `from` sends its answer to the chart's release: `AltaClient.chartConsent`
  and `chartAnswer` (POST /api/charts/consent, /api/charts/answer); `releaseOf`, `releaseAnswerOf` and `changeable`
  read it from the served step's id, `selector` and `chart` check. `<alta-step-chain>` shows a chart's consent (what it
  asks for, then an explicit yes), posts a need's provider or a value, says a refusal under the step, and, once done,
  draws a **Change** button on a need with more than one provider or a value (`alta-step-change`, `change(id)`).
  `<alta-journey>` has the same button on a done row and plays that step's beat to change it. `alta world dev` stages the
  engine's chart, so the quests rendered from it are there in its demo.
- 725c587: Breaking: `alta.chart/0.1` no longer carries the game (RFC 0007). The kinds `quest-pack`, `universe` and `cosmetic`, the fields `spawn`, `branch`, `universe` and `scene`, the folders `quests/` and `universe/`, the category `game` and `requires.skills` are gone, with the rules `chart.spawn`, `chart.quest-uid` and `chart.quest-override`. A chart carries an app's data in `extensions: { "<app id>": { … } }` (files under `extensions/<app id>/`): the protocol checks only the envelope (rule `chart.extension`), an app registers a validator for what is inside (`registerExtension`), and an extension no app here reads is left out with the warning `chart.extension-unknown`, never failing an install. Extensions never change a chart's risk or locality. New kind `content` (data only, at least one extension; `alta chart new --kind content`, and `--kind quest-pack|universe` now writes a content chart). Alta World's data moves to `extensions["alta.world"]` (`spawn`, `quests`, `universe`, `scene`, `requires.skills`, and `words`, the game's words for the steps of the install plan), checked by the rules `world.*`. Its JSON Schema is a schema of its own, `alta.world-extension.schema.json` (`SCHEMAS["alta.world-extension"]`, `alta schemas`): the schema of `alta.chart` checks the envelope of `extensions` and names no app. `ENTITY_KINDS` and `AGENT_ROLES` are exported from `core/platform/entities`. In `@altasystem/ui-core`, the strings `system.chartKind.quest-pack|universe|cosmetic` become `system.chartKind.content` ("Content pack" / « Pack de contenu »).
- f793a59: A guide plays the install of any chart of the catalog: `client.game(fresh, install)` asks GET /api/game?install=<chart>, the journey store asks for the charts its beats play (`guideInstalls`).
- 7a4ed86: `journey()` lists the needs a guide does not show (`binds`): its store sends each one's recommended answer once the beat's quest is open (alta-onboarding 0.3).
- 3606d7f: The register `impersonal` replaces `formal`: the library's words address nobody (no "you", "tu" or "vous", no "I";
  French instructions in the infinitive), for an interface that is not the game, as the server's own words do. "tu"
  stays the default, for the game. `REGISTERS` is `["informal", "impersonal"]`; `frFormal` and `frFormalNeutral` become
  `enImpersonal`, `frImpersonal` and `frImpersonalNeutral`.
- bb86c82: A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and
  `steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()`
  puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's
  line as a plain sentence, without the guide's name, avatar or typing.
- a019abc: The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level)
  is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off
  on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and
  `<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this
  version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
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
- 5ecac0f: The journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in `@altasystem/ui-core`,
  and the element `<alta-journey>` in `@altasystem/ui`, for an interface that plays a guide's steps without the game.
  French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`) as options; "tu" stays the default.
- 7a492c1: Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
  `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
  server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
  message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
  is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
  condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
  `seen`) is described by `@altasystem/sdk/world`.
- 0b2e5df: A plan card that could not be prepared says why: the problems the server listed, the first line of each
  (`planProblems`). A step of a journey proven before the person did anything in this session says "Already in place"
  ("Déjà en place, repris"): `JourneyStep.already`, decided by the journey store at its first read.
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
- 27f39d0: The panel on demand: `panelMachine`, `runNeed`, `signinNeed`, `subSteps`, `minutesLeftOf`, `runGlance`, `maskLine`,
  `terminalMark`, `terminalPieces` and `qrMatrix` in `@altasystem/ui-core`; `<alta-quest-rail mode="on-demand">` (closed
  while the guide talks, opens when a step needs the person, a chip while a run goes, the seal), the brief density of
  the step chain and what it hosts, and the new `<alta-terminal>` in `@altasystem/ui`. A plan card may carry `notice`,
  a run's result `changed`.
- e78779a: The System view, provisional: `<alta-system-list>` (tabs by kind with their counts, rows grouped to do, installed,
  available and, with `outside`, outside any chart) and `<alta-system-drawer>` (one drawer for every kind: the two states
  sync and health, why and since when, its todos with why and what they need, the last repair in words, and "Comes from"
  and the contents that navigate), over `systemView()` of ui-core and the `alta.system/1` document (its shapes
  re-exported from the core): "to do" is "has a todo", a todo goes to the object its step names exactly, no repair is
  picked; when the document was read, "demo" or "out of date". `systemSource()` reads GET /api/system and GET
  /api/charts, `liveOrDemo()` shows the demo until the route answers; `systemDemo()` in `@altasystem/ui-core/testing`
  serves the demo world's document as it is. ui-core's conditions are
  now the core's: `REASONS` gains `NeedUnmet`, `RuntimeMissing`, `RuntimeLacks` and `RuntimeDegraded`, with their words,
  and the words of the reasons RFC 0004 adds (`ObjectMissing`, `ObjectModified`, `ObjectExtra`, `PartDrift`, `NotObserved`).

### Patch Changes

- 2dc4a45: New rule `beat.consent-hint`: a guide gives a chart's `consent` a title only, never a `hint` (the list of what the chart asks for). `journey()` shows the consent's hint as the server serves it, whatever the guide says.
- 82307b7: The flows client sends a file with the token header `X-Alta-Token`: it still sent `X-World-Token`, which the server no longer reads, so a file given to a flow from a page was refused.
- b92401b: Flows: an engine of `GET /api/flows` may be marked `default` (the engine a run starts on when the page asks for none: Inngest where the module `flows-inngest` is installed and answers, else the local engine).
- 607e921: A chart's install is computed as an install plan made of steps (`installPlan`, `core/charts/plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `core/quests/from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `core/charts/plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- 7278aef: `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done.
  The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current
  (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the
  parts that this host applies (a hosted world never sees `base`).
- 1b3fb32: The panel on demand no longer closes while the person types in a step's form: the step planned again (its values
  changed) keeps open the panel that asked.
- aa661d1: A run that ended no longer says "Working…": the chip says its proof is being read. A proof that cannot be read yet (a program the run restarted) is read again, then said with "Check again", and the panel on demand opens for it. A step with a field has one button, the plan card's: before the fields are right it says what to fill and shows the form's problems when pressed.
- 235ff68: System view: the alert channel. `SystemView.alert` is the document's `alert`; `alta-system-list` says it in a line above the list (part `alert`, `data-status="none | unusable"`) with the standard's words (`alertText`), and nothing while it is `ready`. `syncReasonWords` becomes `systemReasonWords`: every reason says the standard's words; one the standard adds after this library says nothing rather than its id.
  
  The condition words are the standard's: `alta-condition` and the system drawer read `condition.state.<State>` and `condition.reason.<Reason>` from content/copy/<lang>/conditions.json, which address nobody; the library's own `condition.<word>` and `reason.<Reason>` strings, and their "vous" variants, are gone.
- b21f549: The System view says a status and a reason of `alta.system/1` in the standard's words (`content/copy/<lang>/system.json`
  through the core's `statusWords` and `reasonWords`: "As wanted", "Not as wanted", "Not read"), the same as the game
  and the command line (`statusWord`, `syncReasonWords` in ui-core); its marks are hidden from screen readers, the words
  beside them say the state. Checked against the document the server writes once a runtime is observed: modified,
  missing, extra, wanted and seen, the revision the objects carry, what is outside any chart.

## 0.1.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
