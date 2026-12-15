# @altasystem/ui

## 0.5.0

### Minor Changes

- bc87e68: A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- a63c91c: `<alta-connection-list>`: the connections of a machine of one kind (its channels, sources or accounts, alta.system/1
  `connections`), connected then available, each with what it is used for, its state, who set it up, who uses it and its
  one action (`alta-connection-action`). ui-core reads them with `connectionGroups`, `connectionRow`, `connectionById`
  and `loadConnections`, and has their words (`connection.*`) in English and French.
- 84a711d: The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).

### Patch Changes

- Updated dependencies [d8b47a0]
- Updated dependencies [bc87e68]
- Updated dependencies [bd7d92d]
- Updated dependencies [8db91dd]
- Updated dependencies [a63c91c]
- Updated dependencies [84a711d]
  - @altasystem/ui-core@0.5.0

## 0.4.0

### Minor Changes

- 55e79d3: A chart's page has an automatic-updates switch (`alta-chart-updates`, `chartUpdates`): off pins the release at its
  version. "Lately" says when an update was made by itself (`DetailLately.auto`).
- 629477f: The Charts view: `<alta-chart-catalog>` (the charts added on this machine, the one put forward, the catalog by category, greyed with the reason when this machine cannot take one, announced charts dashed), `<alta-chart-preview>` (what a chart makes, beside the questions that add it, following the answers; else what it takes of the machine) and `<alta-chart-detail>` (the page of a chart added). `catalogView`, `chartGuideOf` (the guide that adds a chart as screens) and `chartDetailOf` in ui-core. `<alta-setup>` takes the page's own view on the left (`data-slot="made"`). New line icons: sun, paper, wave, mail, people, tablet, drive, loop, search, key.
- 7ea63ce: A chart's page changes its values, not only its needs: `valueEditOf` and `valuesWith` (ui-core), the client's `chartInstall`, and `alta-chart-change` with `{ chart, value }` (ui). A new revision with the same version is listed as a settings change.
- dfb0d3c: A whole setup as a few screens: `<alta-setup>` plays the `screens` of a guide (`alta.onboarding/0.3`, RFC 0018), the questions first, then one list of what is installed, then the install and the end, beside a card of what is being made. A choice has an `icon` and can be announced (`soon`); a value reads several sources (`from`), another value included; a provider the machine is too small for stays in the question, greyed with what is missing.
  
  A sign-in or a key an answer brings is asked right after its question; a done choice of a chart says the answer it has, so a setup opened again keeps it; a pasted code is sent with "Validate".
  
  A value that can be made from another one is asked after it, so it has its answer by then.
- dfb0d3c: An interface names the charts it ships itself (`shipped`, in code): `journey()` and `<alta-journey>` leave out their consent step, and their release is written right before the first step the person starts.

### Patch Changes

- 05fbbef: An install goes on when its page goes away: `AltaClient.chartDrive(id)` asks the server to run the steps left of an
  install the owner agreed to (`POST /api/charts/drive`), and `<alta-setup>` calls it when it leaves its install phase
  before the end.
- b721e2b: What nothing has checked yet says "Not checked yet" and why, instead of "Not read".
  
  A step whose plan needs the release of a chart the interface ships (an MCP server) writes that release first.
- 5a64331: The guide that adds a chart shows the sign-in of each provider a need's question offers, once that provider is picked.
  `<alta-journey change="<step id>">` reopens that step once it is done (a page opened to change it).
- Updated dependencies [0139745]
- Updated dependencies [31c917a]
- Updated dependencies [55e79d3]
- Updated dependencies [629477f]
- Updated dependencies [7ea63ce]
- Updated dependencies [8e6d756]
- Updated dependencies [f21db1c]
- Updated dependencies [0139745]
- Updated dependencies [7eeeefa]
- Updated dependencies [05fbbef]
- Updated dependencies [323679c]
- Updated dependencies [0744e82]
- Updated dependencies [d65637b]
- Updated dependencies [b721e2b]
- Updated dependencies [2190db5]
- Updated dependencies [5a64331]
- Updated dependencies [610e3e8]
- Updated dependencies [dfb0d3c]
- Updated dependencies [dfb0d3c]
- Updated dependencies [8e6d756]
- Updated dependencies [f21db1c]
- Updated dependencies [8e6d756]
  - @altasystem/ui-core@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [1c3e996]
  - @altasystem/ui-core@0.3.1

## 0.3.0

### Minor Changes

- 2e98ec4: A `part` check may name the input `database` (`own`, `existing`, or `need:<id>`), next to `model`, `channel` and `embeddings`. A sign-in whose secret is a password says so: the secret field of `<alta-signin>` reads "password" in place of "key" when the card's sign-in carries `secret: "password"` (new strings `signin.password.label`, `signin.password.phrase`, `signin.ready.secret-password`).

### Patch Changes

- @altasystem/ui-core@0.3.0

## 0.2.0

### Minor Changes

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
- 5ecac0f: The journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in `@altasystem/ui-core`,
  and the element `<alta-journey>` in `@altasystem/ui`, for an interface that plays a guide's steps without the game.
  French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`) as options; "tu" stays the default.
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

- 725d3e1: A clean start on a machine that already has an install: the executor `setup.fresh-start` and the check type `fresh`
  are in the SDK's executor guide and check catalogue (and the JSON schemas). The agreement of `setup.fresh-start` says
  "Go ahead", not "Install": it installs nothing, it sets the previous install aside.
- 887a751: <alta-journey panel>: the current row opens the panel again after it was closed (click or Enter).
- 7278aef: `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done.
  The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current
  (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the
  parts that this host applies (a hosted world never sees `base`).
- aa661d1: A run that ended no longer says "Working…": the chip says its proof is being read. A proof that cannot be read yet (a program the run restarted) is read again, then said with "Check again", and the panel on demand opens for it. A step with a field has one button, the plan card's: before the fields are right it says what to fill and shows the form's problems when pressed.
- 235ff68: System view: the alert channel. `SystemView.alert` is the document's `alert`; `alta-system-list` says it in a line above the list (part `alert`, `data-status="none | unusable"`) with the standard's words (`alertText`), and nothing while it is `ready`. `syncReasonWords` becomes `systemReasonWords`: every reason says the standard's words; one the standard adds after this library says nothing rather than its id.
  
  The condition words are the standard's: `alta-condition` and the system drawer read `condition.state.<State>` and `condition.reason.<Reason>` from content/copy/<lang>/conditions.json, which address nobody; the library's own `condition.<word>` and `reason.<Reason>` strings, and their "vous" variants, are gone.
- b21f549: The System view says a status and a reason of `alta.system/1` in the standard's words (`content/copy/<lang>/system.json`
  through the core's `statusWords` and `reasonWords`: "As wanted", "Not as wanted", "Not read"), the same as the game
  and the command line (`statusWord`, `syncReasonWords` in ui-core); its marks are hidden from screen readers, the words
  beside them say the state. Checked against the document the server writes once a runtime is observed: modified,
  missing, extra, wanted and seen, the revision the objects carry, what is outside any chart.
- a2d8a7c: An element moved elsewhere in the page (disconnected, then connected again) takes the page's children once: what it
  drew itself is no longer taken for the page's extra children, so a part it stops drawing goes away.
- Updated dependencies [031fdaf]
- Updated dependencies [a93b34a]
- Updated dependencies [f3e2408]
- Updated dependencies [725c587]
- Updated dependencies [2dc4a45]
- Updated dependencies [82307b7]
- Updated dependencies [b92401b]
- Updated dependencies [f793a59]
- Updated dependencies [7a4ed86]
- Updated dependencies [3606d7f]
- Updated dependencies [bb86c82]
- Updated dependencies [a019abc]
- Updated dependencies [e45828c]
- Updated dependencies [3838f05]
- Updated dependencies [5ecac0f]
- Updated dependencies [7a492c1]
- Updated dependencies [607e921]
- Updated dependencies [7278aef]
- Updated dependencies [1b3fb32]
- Updated dependencies [0b2e5df]
- Updated dependencies [7ab322c]
- Updated dependencies [82bc988]
- Updated dependencies [27f39d0]
- Updated dependencies [aa661d1]
- Updated dependencies [235ff68]
- Updated dependencies [b21f549]
- Updated dependencies [e78779a]
  - @altasystem/ui-core@0.2.0

## 0.1.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
