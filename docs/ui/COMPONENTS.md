# Alta UI: the catalogue

Architecture: `DESIGN.md`. Bound to `alta.chart/0.2`.

Conventions for every entry:

- **Tag** `<alta-…>`, light DOM (except `alta-secret-field`). The host carries `data-aui="<name>"` and `data-state`.
- **States** are closed lists. A state is one word on `data-state`; orthogonal facts are their own attributes.
- **Events** are `CustomEvent`s, bubbling, named `alta-…`; `detail` never holds a secret. *(c)* = cancelable.
- **Props**: `attr` = attribute and property; `prop` = property only (rich data). Every element also takes
  `client`, `lang`, `strings`, `classes`, `store` (a machine created by the page) from `AltaElement`.
- **Parts** are `data-part` names. **Slots** are children with `data-slot`.
- **MVP** = needed to replace the game's floating quest card by the rail.

| # | Component | Tag | Renders (chart) | MVP |
|---|---|---|---|---|
| 1 | QuestRail | `alta-quest-rail` | the install quest of a chart (`chartToQuests`) | yes |
| 2 | StepChain | `alta-step-chain` | consent, values, `signins`, `parts`, `proofs.ready` as steps | yes |
| 3 | PlanCard | `alta-plan-card` | a part's `plan` (the executor's `PlanCard`) | yes |
| 4 | Agreement | `alta-agreement` | the owner's yes on a plan; the consent step ("What this asks for") | yes |
| 5 | RunProgress | `alta-run-progress` | a part's `apply`, and its job | yes |
| 6 | ProofBadge | `alta-proof-badge` | `parts[].proof`, `proofs.installed`, `proofs.ready`, `proofs.alive`, `signins.*.proof` | yes |
| 7 | SignIn | `alta-signin` | `signins.<id>` (`use`, `args.tool`, `args.flow`) | yes |
| 8 | SecretField | `alta-secret-field` | a secret input of an executor; never a chart value | yes |
| 9 | ChoiceGroup + ResourceGate | `alta-choice-group`, `alta-resource-gate` | `values.<id>` of kind `choice`, `Choice.resources`, `Choice.off` | yes |
| 10 | ValuesForm | `alta-values-form` | `values` | yes (text, email, number, boolean, path, choice) |
| 11 | ConditionBadge | `alta-condition` | `Condition { state, reason }` of a part, sign-in, proof, release | yes |
| 12 | UnlockTags | `alta-unlock-tags` | what the chart gives: capabilities → skills, `requires` it satisfies for others | yes |
| 13 | NarratorLine | `alta-narrator-line` | a step's `why`, a sign-in's `why`, generated or overridden quest text | yes |
| 14 | AchievementToast | `alta-achievement-toast` | a proof that turned `Ready` | yes |
| 15 | RepairGrants | `alta-repair-grants` | `repairs` + `alta.grants/0.1` | no, not built |
| 24 | Setup | `alta-setup` | the `screens` of a guide (alta.onboarding/0.3) | no |
| 16 | Provider | `alta-provider` | nothing: gives `client`, `lang`, `host`, theme to its descendants | yes |

Renderers besides the game read the same components: a chart's page in the store, the docs' live examples, a future
web console. The game's vocabulary on top of them: part → quest step, proof → achievement, `requires` → talent tree,
capability → skill.

---

## 1. QuestRail `alta-quest-rail` (MVP)

**Purpose.** The shell of the right-side panel: it holds a header, a `StepChain` and `UnlockTags`, and manages its
own size. It knows nothing about runs.

**Renders.** One quest view (`QuestView` of `core/quests/standard.ts`; for a chart, the fragment `chartToQuests`
returns): eyebrow (the chart's `kind` or the quest's branch), progress (steps proven / steps), `title`.

**States** (`data-state`, the size): `collapsed | normal | wide | full`. Plus `data-layout="side" | "sheet"` (sheet
under 720 CSS px, or when its container is that narrow), `data-sheet="peek" | "half" | "full"` in sheet layout,
`data-dragging` while the handle moves, `data-empty` when there is no quest.

**Events.** `alta-rail-size` `{ size, width }` (after every change; the game moves its camera with it),
`alta-rail-toggle` `{ collapsed }`.

**Props.** `size` attr; `width` attr (px, the `normal` width, default 380, kept between 320 and 840; `wide` =
`min(720px, 50vw)`, `full` = the viewport); `persist` attr (a `localStorage` key for size and width; nothing else is
stored); `quest` prop (`QuestView`); `eyebrow`, `heading` attrs when used without a quest; `side` attr
(`end` default, `start`).

**Parts.** `root`, `handle` (the resize separator), `header`, `eyebrow`, `progress`, `progress-fill`,
`progress-text`, `title`, `sizes` (the size control: normal / wide / full), `size-button`, `collapse`, `body`
(scrolls), `footer`, `tab` (what is left when collapsed: a progress ring and the title, vertical), `sheet-grip`.
**Slots.** `header-extra`, `body` (default: the step chain), `footer` (default: unlock tags), `empty`.

**Accessibility.** `<aside>` with `aria-label` (the quest's title). `handle`: `role="separator"`,
`aria-orientation="vertical"`, `tabindex="0"`, `aria-valuemin|max|now` in px, `aria-valuetext` ("Normal, 380
pixels"); Left/Right 16 px, with Shift 64 px, Home/End min/max, Enter or double click resets to 380. `sizes` is a
`radiogroup`. `collapse` is a button with `aria-expanded` and `aria-controls`. `full` is a `dialog` with
`aria-modal="true"`, focus kept inside, Escape returns to the previous size and to the button that opened it.
Collapsed content is `inert`. Sheet: the grip is a button that cycles peek → half → full (dragging is an extra, never
the only way); the page behind is not inert at `peek` and `half`. Shortcut offered to the page, not bound by the
library: `rail.toggle()`, `rail.focusCurrent()`.

**Game.** Replaces `#guide`'s floating card and the quest window. `client/hud` listens to `alta-rail-size` and sets
`--rail-w` so the world's centre and the HUD move out from under it. Collapsed by default during a cutscene.

**On demand** (`mode="on-demand"`). The panel is closed while the guide talks and opens only when the step in front
needs the person: an agreement, a choice, something to type or open, a failure (`panelMachine` of
`@altasystem/ui-core`, the step's need given by the chain's `alta-step-need`). A step whose plan is being read asks
already (`agree`): the panel opens on its card, which says the plan is read, so the wait is never an empty page. While a run goes it closes and a chip
(`run-chip`: the step's title, the percentage, the part now, the minutes left) keeps the progress in sight; the chip
opens it again. Once the run ended the chip says its proof is being read ("Done. Checking it worked…", never
"Working…"); a proof that is late or cannot be read here asks the person (`need` `input`): the panel opens on the
step with "Check again" and the chip goes. A step proven shows the seal (`seal`: the mark, the title, and the unlocks when the quest is
complete) for `seal` ms (default 2500, `0`: until closed), then closes; what the next step asks opens after it. Data:
`data-mode`, `data-panel="closed | open | sealing"`, `data-need="none | agree | choose | input | failed | running |
done"`, `data-view="brief | chain"`. Header: the quest's name, one small square per step (`marks`, `mark` with
`data-state="done | current | next | skipped"`) and `close` (Escape too). Footer: `step-count` ("Step 2 of 6") and
`all-steps`, which shows every step (`data-view="chain"`, the only view with the size control). The step's `hint` is
not in the panel: the `alta-panel` event `{ state, need, step, view, hint }` gives it to the guide's bubble, and the
chain gets `voice="outside"`. `open()`, `close()`; `chainElement` hosts a chain from elsewhere (the journey).

**Brief density** (`density="brief"`, set by the panel on the chain, which passes it to what it hosts). The step to
do now only: its title, one sentence (the step's `lead`, else the card's), one primary action (its verb: the step's
`cta`, else the card's, else the executor's kind) with its size and duration beside it (`facts`), the card's
`notice` under it, the rest under "Details" (the items, the other way such as a Terminal window, what it changes, the
undo, the exact command in an `alta-terminal`). A run: a bar, the minutes left and the percentage, its parts (`parts`,
`part` with `data-state="done | running | todo"`), "Show log" folded; failed: one sentence, "Nothing was changed."
when the result says `changed: false`, Try again, and "What OpenClaw said" folded. A choice: one row each, the
recommended one said, one Continue. A sign-in: "Open …", the code and Done, "Waiting for you", and a QR code of the
link behind "Use your phone instead".

## 2. StepChain `alta-step-chain` (MVP)

**Purpose.** The vertical list of a quest's steps: done steps folded with a filled square, the current one open
with its content, the next ones outlined. It decides which step is open and hosts the right component in it.

**Renders.** Each step of the fragment: consent → `Agreement` (consent mode); value → `ChoiceGroup` or
`ValuesForm`; sign-in → `SignIn`; part → `PlanCard` + `Agreement` + `RunProgress` + `ProofBadge`; `proofs.ready` →
`ProofBadge` with its check button; "Install … first" (`requires.charts`) → a link row to that chart's quest. A part
that asks values first (`inputs`) has one button, the plan card's agreement: the form has none of its own
(`submit="none"`, given to the card as `form`); the plan follows the fields.

**States.** Host: `idle | active | complete`. Each `step` part: `data-state="done | current | next | locked |
skipped"`, `data-condition` (the step's chart condition, section 11), `data-kind="consent | value | signin | part |
proof | require"`, `data-open` on the one that is unfolded, `data-proof="machine | word"` (proven by a check, or by
the owner's word: the hollow mark of today).

**A chart's step.** A step a chart generates for a quest with `from` (RFC 0003; the chain reads its `selector` and its
`chart` check, never its words) sends its answer to the chart's release, not to the save, through its client:
`consent` shows what the chart asks for (its hint, as written) and an explicit yes (`AltaClient.chartConsent`, POST
/api/charts/consent); `need-<id>` is a `ChoiceGroup` of providers and `value-<id>` a `ChoiceGroup` or a `ValuesForm`
with its own button (`AltaClient.chartAnswer`, POST /api/charts/answer). The step is proven by its check; a refusal
(capability turned off, a value of a release already Ready) is said under it (`release-note`, `data-refused`) and
nothing is kept. A need of a Ready release answered with another provider (409 `Ready`) shows the plan of its new
revision under the choice (part `revision`: `AltaClient.chartChangePlan`, its line, the steps that run again, what
leaves the machine), with "Agree to this revision" (`revision-agree`, `AltaClient.chartChange`) and "Keep <provider>"
(`revision-keep`): nothing is kept before the yes; "Keep" puts the choice back.

**Change.** Done, a need with more than one provider or a value has a **Change** button beside its head (part `change`,
full density only; `aria-label` "Change: <title>"). It reopens the step with its answer picked (`ChainStep.answer`,
read by `releaseAnswerOf` on the step as the server renders it); the new answer goes to the release the same way,
while the release is not Ready (it rewrites revision 1), then the step folds with its new value and the chain emits
`alta-step-change`. `change(id)` does the same from the page. The words "· change" stay for text renderers only
(`alta template`): the game and the library draw the control.

**Events.** `alta-step-open` `{ step }`, `alta-step-done` `{ step, proof, release? }`, `alta-step-change`
`{ step, release, answer? }`, `alta-chain-complete` `{ quest }`,
`alta-step-need` `{ step, need, hint? }` (what the current step asks of the person), `alta-require-open` `{ quest }` (the
link to what must be installed first); everything the inner components emit bubbles through.

**Props.** `quest` prop (`QuestView`), `current` attr (step id; default: the first not proven), `open` attr (a done
step the person reopened to read), `answers` prop, `host` prop.

**Line.** The current step's line (`why`, else its `hint`) is the guide's: an `alta-narrator-line` (`step-why`) with
the guide's name, avatar and typing. `line="plain"` says it as a plain sentence instead (`p` part `step-why`, no
name, no avatar, no typing; `data-line="plain"` on the host), for an interface with no narrator. `voice="outside"`
leaves the hint out (a guide says it elsewhere).

**Parts.** `list`, `step`, `mark` (the square), `connector` (the line between marks), `step-headrow` (the head and its
Change button), `step-head`, `step-title`, `step-value` (the chosen answer, shown on a folded step), `step-seal`,
`change`, `step-body`, `step-why`, `consent-text`, `action`, `release-note`, `locked-reason`.
**Slots.** `step:<id>` replaces one step's body; `after`.

**Accessibility.** `<ol>`; the current step has `aria-current="step"`; each head is a button with `aria-expanded`
when the step can be reopened; Up/Down move between heads, Enter opens. A locked step says what must come first
(`condition.reason.PartFirst`, `condition.reason.SigninFirst`) as text. When a step is proven, focus goes to the next step's primary
action only if focus was in the chain; the live region says "Step 3 of 6 done: …".

**Game.** The quest step list of the rail (used by the guide and
the journal alike). A part is a quest step.

## 3. PlanCard `alta-plan-card` (MVP)

**Purpose.** Shows what a run would do before anything is written: title, the short list of what is installed or
changed, cost chips, and the details folded away. How to undo it is in the details, except for a removal that has no way
back (an executor `*.remove`, `*.archive` or `*.disconnect` with `undo: none`): it is said above the action.

**Renders.** `PlanCard` of `core/runs/card.ts` as returned by `POST /api/runs/plan` (a part's `plan` mode):
`title`, `items` (name, what, already there), `duration`, `size`, `body`, `command`, `writes`, `undo`, `blocked`,
`already`, `missing`, `ways`, `todo`. The cost row also shows the part's `resources` against the machine when short.

**States.** `idle | planning | planned | stale | blocked | already | missing | unavailable | off | error`.
`stale`: a value changed since the plan (the card must be seen again before a yes; with a step's `form`, the plan is
made again from the fields by itself and the card says nothing more). `missing`: a program must be
installed first (the card offers that plan). `unavailable`: the executor is not in this server's version (404).
`off`: the owner of this server turned the action off (403 `turned off`: started without its `--allow-*` flag); its
own words, "This action is turned off on this server. Its owner can turn it on.", never "this version cannot".
`error`: "This step could not be prepared", then why, when the server listed `problems` (the run flow's
`problems`, read with `planProblems()` of `@altasystem/ui-core`): a plain list (part `problems`, one `problem` each,
labelled "Why it could not be prepared"), the first line of each problem only (never a stack), cut past 200
characters, at most five, then "Try again".

`blocked` with a `todo`: what a person does in the service first (a group to create, a right to give). The steps are a
list, one of them open with its words and a link to the right place; the card plans again every 3 seconds and ticks each
one by itself, then goes on to the action. A step the service does not tell alone has "Done, next".

**Events.** `alta-plan` `{ planId, executor }`, `alta-plan-error` `{ code }`, `alta-details-toggle` `{ open }`,
`alta-install-first` `{ executor, args }` *(c)*.

**Props.** `quest` + `step` attrs, or `executor` attr + `args` prop; `values` prop; `plan` prop (give a plan
instead of asking for one); `details` attr (`closed` default, `open`); `max-items` attr (12); `form` prop (the step's
`alta-values-form`: its fields and the card's action are one button, drawn from the start, before any plan).

**Parts.** `root`, `title`, `rows`, `row`, `row-mark`, `row-name`, `row-what`, `cost`, `chip` (with
`data-chip="duration | size | resource"`), `details`, `details-toggle`, `body`, `command`, `writes`, `undo`,
`blocked`, `already`, `missing`, `error`, `problems`, `problem`, `todo`, `todo-item` (`data-state="done | now | later"`),
`todo-title`, `todo-text`, `todo-acts`, `todo-link`, `todo-next`, `todo-back`, `todo-look`. **Slots.** `before-rows`, `after-cost`, `actions` (default: an `Agreement`).

**Accessibility.** `role="group"` labelled by its title; rows are a list; "already there" is said in text, not only
by a tick; details is a real disclosure (`button[aria-expanded]`); the command is a `<code>` block reachable by
keyboard, with a copy button; `blocked` is announced when it appears.

**Game.** The body of the current step in the rail: the plan rows and the cost line of the approved mock.

## 4. Agreement `alta-agreement` (MVP)

**Purpose.** The owner's yes. Two modes. `plan`: the primary action under a plan card ("Install", "Sign in",
"Turn on"), which sends the agreement and nothing else. `consent`: the first step of an install, "What this asks
for", with a list to read and an explicit approval.

**Renders.** `plan` mode: the agreement of `POST /api/runs/run` for one `planId`. `consent` mode: the chart's
`capabilities`, each agent's `permissions`, `signins` (with `why`), `services`, and `repairs` (through
`RepairGrants`); on an update, only what `widens()` reports, marked "new".

**States.** `idle | ready | invalid | agreeing | queued | agreed | declined | refused | disabled`. `queued`: another action
holds what this one changes; it is named, this one starts by itself after it with the same agreement, and can be taken out
of the queue. `invalid`: a required
field or secret is missing (the button keeps the name of its action, and says what is missing to a screen reader: "Fill in the field first"); with a `form`, also before any plan
and while the plan follows the fields, and pressed it shows the form's problems and focuses the first. `refused`: the server said no (409 busy, capability off).
While its plan is still being read (`disabled`, the run flow `planning`), a `note` (`role="status"`) says so and the
action is `aria-busy`: never a silent greyed button.

**Events.** `alta-agree` *(c)* `{ planId, executor, way? }` (before sending), `alta-agreed` `{ runId }`,
`alta-decline`, `alta-refused` `{ code }`.

**Props.** `mode` attr (`plan` | `consent`), `plan` prop, `verb` attr (a string key; default from the executor),
`way` attr (`page` | `terminal`), `secrets` prop (a map of name → `alta-secret-field` element: handed to the client,
never read here), `form` prop (the step's `alta-values-form`, set by the plan card), `disabled` attr, `chart` prop and `previous` prop (consent mode; `previous` for an update),
`require-read` attr (consent: the action is enabled once the list was scrolled to its end or focused through).

**Parts.** `root`, `summary`, `asks`, `ask` (`data-ask="capability | permission | signin | service | repair"`,
`data-new`), `ask-name`, `ask-why`, `action` (primary), `decline`, `alternative` (the other way: "In a Terminal
window instead"), `note`. **Slots.** `before-action`, `legal`.

**Accessibility.** The action is a `<button>`; its name is the verb plus the object ("Install Ollama"), never "OK".
While `agreeing` it is `aria-disabled` with `aria-busy`, not removed. Enter in a field does not agree by itself
when a secret field is empty. Consent: the list is a `<dl>`-like list read before the button in DOM order; nothing
is pre-ticked.

**Game.** The primary button of the current step; the consent step of every chart install.

## 5. RunProgress `alta-run-progress` (MVP)

**Purpose.** Shows a run going, then how it ended: a progress line, the last activity in words, a stop button, the
log folded away, and on failure the FAIL lines.

**Renders.** `RunView` (`GET /api/runs/:id`): `state`, `progress { percent, label }`, `log`, `result` (`fails`,
`needs`, `job`, `window`), `undo`. A job (`job: true` executors) keeps the same view after the run answered:
`running | done | failed | unknown`.

**States.** `idle | starting | running | waiting | stopping | proving | done | failed | cancelled | lost | undoing |
undone`. `waiting`: the run waits on the person (a system dialog: `GET /api/runs/waiting`; a Terminal window).
`proving`: the run ended, the proof is being read (a run is never green by itself). `lost`: a job the server lost at
restart (`JobLost`): the proof decides. Plus `data-progress="known | unknown"`, `data-job` when a job goes on.

**Events.** `alta-run-state` `{ id, state }`, `alta-run-done` `{ id }`, `alta-run-failed` `{ id, reasons: string[] }`
(keys, not program output), `alta-cancel` *(c)*, `alta-undo` *(c)*, `alta-retry`, `alta-show-dialog`.

**Props.** `run` attr (an id to follow), `view` prop (a `RunView` given by the page), `log` attr (`closed` | `open`
| `none`), `poll` attr (ms, default 1000; 3000 for a job).

**Parts.** `root`, `bar`, `bar-fill`, `percent`, `line` (the activity sentence), `mark`, `stop`, `log`,
`log-toggle`, `log-line` (`data-mark="ok | warn | fail | todo | note"`), `fail`, `fail-line`, `needs`, `undo`,
`retry`, `waiting` (the system-dialog notice and its "Show it" button).

**Accessibility.** `bar` is `role="progressbar"` with `aria-valuenow` (absent when unknown) and `aria-valuetext`
(the sentence). `line` lives in a polite status region, throttled. A failure is `role="alert"` with the FAIL lines
as a list. "Stop" is always reachable and named ("Stop the install"). The log is a disclosure; it does not steal
scroll or focus as lines arrive.

**Game.** The progress of the current step; the world's entity shows the same store (`Running` → the entity
"working").

## 6. ProofBadge `alta-proof-badge` (MVP)

**Purpose.** Says whether a thing is proven, by what, and lets the person ask for the check again.

**Renders.** A `Check` result with its role: a part's `proof` (role `installed`), `proofs.ready`, `proofs.alive`
(with `every`, `grace`), a sign-in's `proof`.

**States.** `unread | checking | pass | fail | unverifiable | word | late`. `word`: declared by the owner, no check
(the hollow mark). `late`: the run is done and the proof has not turned green yet (it keeps looking, and says so).
`unverifiable` after a run: read again a few times (the program the run restarted may not answer yet), then said
with `recheck`.
Plus `data-role="installed | ready | alive"`.

**Events.** `alta-proof` `{ step, result }`, `alta-check` *(c)* (the person asked to check again).

**Props.** `result` attr, `role` attr, `label` attr (three words at most: "Signed in", "Service answers"),
`detail` prop (folded: the check's type and what it read, never a secret, an account or a model name),
`recheck` attr (shows the button).

**Parts.** `root`, `seal`, `mark`, `label`, `detail`, `recheck`. **Accessibility.** The result is text
("Proven by the machine", "On your word", "Not seen yet"), the mark is `aria-hidden`. A change to `pass` is
announced once.

**Game.** The seal of a step. A proof that turns `pass` is an achievement: the rail raises an `AchievementToast`.

## 7. SignIn `alta-signin` (MVP)

**Purpose.** Connects an account or a device, in the way its kind needs, and ends on a proof, never on "I am done".

**Renders.** `signins.<id>`: `use` (`signin.cli` and the other connection executors), `args.tool`, `args.flow`,
`args.hosts`, `why`, `optional`, `proof`. While it runs: `SigninLive` (`phase`, `url`, `host`, `code`, `problem`).

**Kinds** (`data-kind`, the closed list `SIGNIN_FLOWS`):

| Kind | What the component shows | Secret |
|---|---|---|
| `link-code` | the link (host shown in full, opens in a new tab), then a `SecretField` for the code to paste, sent with `POST /api/runs/input` | the code: page → server → program's stdin |
| `device-code` | a short code in large type with a copy button, and the link of the provider's page | none passes through |
| `email-link` | "Open the link in the e-mail you just received", the address domain if the tool gives it, a resend after the wait | none |
| `secret` | a `SecretField` for the key, collected with the agreement | the key: with `POST /api/runs/run` |
| `tool-browser` | "A Terminal window is open: follow the tool there", a button to bring it forward | stays in the tool |

**States.** `idle | planning | ready | starting | waiting | checking | proving | done | failed | expired |
cancelled | blocked | unavailable`. In `waiting`, `data-wait="link | code | device | email | tool"`. `blocked`:
`tool-browser` in a hosted world or without a screen (`FLOW_NEEDS`), the tool is not installed (offers its install
plan), a sign-in that must come first, or the owner turned signing in off on this server (`data-block="off"`). `expired`: the tool's `minutes` passed. A wrong code stays in `waiting` with
`data-problem` and the field emptied.

**Events.** `alta-signin-state` `{ id, state, wait? }`, `alta-open-link` *(c)* `{ host }` (never the full URL in the
event), `alta-signin-done` `{ id }`, `alta-signin-failed` `{ id, reason }`, `alta-signin-switch` `{ kind }`.

**Props.** `signin` attr (the id in the chart) with `quest` + `step`, or `tool` + `flow` + `hosts` attrs;
`kinds` prop (the flows this host can offer, the first being the default; a switcher appears when there are
several); `why` prop.

**Parts.** `root`, `why`, `tool` (name and product), `kind-switch`, `link`, `link-host`, `code` (the device code),
`copy`, `code-field` (the `alta-secret-field`), `submit`, `problem`, `timer`, `email`, `terminal`, `show-window`,
`alternative`, `progress`, `proof`. **Slots.** `help`, `after`.

**Accessibility.** The link is a real `<a target="_blank" rel="noopener noreferrer">` whose text names the host; it
is drawn only if `isAllowedLink()` accepts it. The device code is one `<output>` spelled character by character for
screen readers (`aria-label` with spaces), with a copy button that confirms in the live region. The remaining time
is text, updated each minute. A problem with a pasted code is `role="alert"` and focus returns to the field. The
kind switcher is a `radiogroup`.

**Game.** A sign-in step of the rail. An account connected is a
key item of the quest.

## 8. SecretField `alta-secret-field` (MVP)

**Purpose.** The only place a secret may be typed. `DESIGN.md` §7 lists what it guarantees and how it is tested.

**Renders.** A `SecretInput` (`core/runs/inputs.ts`): `label`, `hint`, `required`, length bounds. Never a chart
value (`chart.value-kind` refuses `secret`).

**States.** `empty | filled | invalid | sending | sent | unavailable`. `sent`: taken and cleared (shows "Sent,
nothing is kept here"). `unavailable`: this server does not take secrets typed in the page; the tool's own login is
offered.

**Events.** `alta-secret-change` `{ filled, lengthOk }`, `alta-secret-enter` (Enter pressed in the field; the flow
decides). Nothing carries the value. There is no `value` property.

**Props.** `label`, `hint` attrs; `required` attr; `min`, `max` attrs (default max `SECRET_MAX`); `reveal` attr
(allows the press-and-hold "show" button; off by default); `sink` attr (`agreement` | `input`), read by the flow.
Methods: `clear()`, `focus()`. (`takeSecret` is not a method: it is private to `@altasystem/ui-core`.)

**Parts** (shadow parts, `::part()`): `label`, `input`, `hint`, `error`, `reveal`. Host attributes for styling:
`data-state`, `data-focus`.

**Accessibility.** The label is inside the shadow root and tied to the input; the host forwards `focus()` and
`aria-describedby` text (hint, error) is rendered inside too. The error says what is wrong without repeating
anything typed ("This is required", "Too long"). No character count is announced.

**Game.** Inside `SignIn` (kinds `secret`, `link-code`) and inside the plan card of an executor with a secret
argument.

## 9. ChoiceGroup `alta-choice-group` and ResourceGate `alta-resource-gate` (MVP)

**Purpose.** One answer among a few, as cards. A choice this machine cannot take stays visible, greyed, with the
reason in a sentence.

**Renders.** A `values.<id>` of kind `choice` (and a quest's `choice` step): `Choice { id, label, hint,
recommended, resources, host, off }`. `ResourceGate` compares `resources` to the machine (`missing()`), and writes
`shortText()`: "Needs 16 GB of memory (this machine: 8 GB)." `Choice.off` gives its own `why`.

**States.** Group: `idle | picking | picked | locked`. Each `choice` part: `data-state="available | recommended |
picked | dimmed | off"`, and when off `data-off="resources | host | os | hosted"` with `data-short="memory disk"`
(the keys that are short). `ResourceGate` alone: `ok | short | unmeasured` (a resource that was not measured is
never refused).

A choice `soon` is off with the tag "Soon" (`data-off="soon"`), last, on one line. `data-even` on the group (two
options or more that are all ready): cards of the same size, side by side.

**Events.** `alta-pick` *(c)* `{ id }` (at the click), `alta-picked` `{ id }` (after the pick pause),
`alta-choice-off` `{ id, reason }` (the person tried a greyed one: the reason is read out).

**Props.** `choices` prop, `value` attr, `host` prop, `label` attr, `columns` attr (`auto` | 1 | 2 | 3), `locked`
attr. `ResourceGate`: `resources` prop, `machine` prop, `as` attr (`sentence` | `chips`).

**Parts.** `group`, `choice`, `medallion`, `choice-label`, `choice-hint`, `choice-why` (the greyed reason), `tag`
(recommended), `tick`; gate: `root`, `sentence`, `chip` (`data-key`, `data-short`).
**Slots.** `choice:<id>` adds content inside one card.

**Accessibility.** `radiogroup` labelled by the question; one tab stop, arrows move, Space or Enter picks. A greyed card is `aria-disabled="true"`, focusable, described by
its reason; it is never removed and never only lighter in colour: it carries a lock mark and the sentence. The
recommended one is first in DOM order and says "Recommended" in text.

**Game.** A choice step of the rail (the mind, the channel…). A choice with `resources` is a branch of the talent
tree the machine cannot reach yet.

## 10. ValuesForm `alta-values-form` (MVP for the kinds a first chart uses)

**Purpose.** Asks what the owner chooses at install, from the chart's `values` schema, with the core's own rules
said in plain words next to each field.

**Renders.** `values: { <id>: Value }`: kinds `text`, `choice` (delegates to `ChoiceGroup`, or a select past 6
choices), `email`, `path`, `number`, `boolean`; `label`, `hint`, `required`, `default`, `from` (prefilled from the
owner's answers), `min`, `max`, `pattern`; `when` hides a value whose condition does not hold. Also renders a quest
step's `inputs` (`Input[]`), where a `secret` input becomes an `alta-secret-field`.

**States.** `pristine | editing | invalid | valid | submitting | submitted`. Each `field` part: `data-kind`,
`data-state="empty | filled | invalid | prefilled"`, `data-required`.

**Events.** `alta-values-change` `{ values }` (plain values only), `alta-values-valid` `{ valid }`,
`alta-values-submit` `{ values }`. A value that looks like a secret (`looksSecret`) is refused in the field with
its sentence and never emitted.

**Props.** `schema` prop (the chart's `values`, or `Input[]`), `values` prop, `answers` prop (for `from`), `host`
prop, `show` attr (`all` | `required`), `submit` attr (`button` | `none`: none when a plan card's agreement is the
submit). `problems` (read only): how many shown fields still have a problem (the agreement says what to fill).

**Parts.** `form`, `field`, `label`, `control`, `hint`, `error`, `optional`, `prefilled-note`, `submit`.
**Slots.** `field:<id>` replaces one control (it must dispatch `alta-field-value`).

**Accessibility.** Real `<label>`s; errors tied with `aria-describedby` and `aria-invalid`, shown after the field
was left or on submit, not while typing the first character; on submit, focus goes to the first invalid field and
the status region says how many. `email` uses `type="email"`, `number` uses `inputmode="decimal"`; `path` explains
the `~/` rule in its hint. No field is cleared on an error.

**Game.** The form of a step that asks before it acts, and the "change a
value" quest of an installed chart.

## 11. ConditionBadge `alta-condition` (MVP)

**Purpose.** The single state word of a part, a sign-in, a proof or a release, with its reason.

**Renders.** `Condition { state, reason?, since, detail? }` (section 14 of the standard).

**States** (the standard's list, lower-cased on `data-state`): `unknown | unsupported | blocked | needs-input |
planned | running | ready | drifted | repairing | failed`. `data-reason` holds the reason's id (`ResourcesShort`,
`SigninFirst`, `CapabilityOff`, `ServiceOwned`, `JobLost`, `RepairGaveUp`, …: the closed list). Its words are the
standard's (`content/copy/<lang>/conditions.json`: `condition.state.<State>`, `condition.reason.<Reason>`), the same in
the game and in Company, addressing nobody; the library keeps no copy of its own (only the neutral word set's, for a
sentence of the standard that names the world).

**Events.** `alta-condition-action` `{ action: "open-repair" | "open-step" | "retry" }` when its optional button is
used.

**Props.** `state` attr, `reason` attr, `since` attr (ISO), `detail` attr, `subject` attr (what it is about, for
the label), `size` attr (`dot` | `tag` | `line`: a dot, a word, or the word with its reason sentence and "since").

**Parts.** `root`, `mark`, `word`, `reason`, `since`, `action`.

**Accessibility.** Always a word, never only a colour; `dot` size carries the word as its accessible name. `since`
is a `<time>`. `running` and `repairing` never use an alert role; `failed` and `drifted` are announced once when
they appear.

**Game.** The mark of each step in the chain, the tag on an installed chart's panel, the colour of an entity in the
world (grey, locked, amber "fixing", green, red).

## 12. UnlockTags `alta-unlock-tags` (MVP)

**Purpose.** "Unlocks": what finishing this gives, as tags at the bottom of the rail.

**Renders.** The skills and capabilities the chart brings (`skills`, the agents it creates, `automations`), the
charts that `require` it and become installable, the quest skills of `alta.game` it grants.

**States.** `locked | partial | unlocked`. Each `tag`: `data-state="locked | unlocked"`, `data-kind="skill | agent
| automation | chart | quest"`.

**Events.** `alta-unlock-open` `{ kind, id }` (a tag was activated).

**Props.** `items` prop (`{ kind, id, label, unlocked }[]`), `label` attr (default "Unlocks"), `max` attr (then
"+3").

**Parts.** `root`, `label`, `list`, `tag`, `tag-mark`, `more`. **Accessibility.** A list with a visible heading;
each tag is a link or a button only if it leads somewhere, otherwise plain text; locked is said in text ("after
this quest").

**Game.** The bottom of the rail. `requires` drawn as the talent tree's next nodes; a capability as a skill.

## 13. NarratorLine `alta-narrator-line` (MVP)

**Purpose.** One line said by the guide (the Daemon in the game, nobody in a plain console): why this step, what
just happened.

**Renders.** A step's or a sign-in's `why`, the quest text generated by `chartToQuests` or replaced by the chart's
`quests/` fragment, a repair's ledger sentence ("Ollama had stopped. I restarted it.").

**States.** `idle | typing | said`. `data-tone="plain | good | warn"`.

**Events.** `alta-said` (the line is fully shown).

**Props.** `text` prop (`Text`), `speaker` attr, `avatar` attr (an image URL of the page's own origin), `typing`
attr (`auto` | `off`; off under reduced motion), `vars` prop (`{name}` replacement).

**Parts.** `root`, `avatar`, `speaker`, `bubble`, `text`, `caret`. **Slots.** `avatar`, `actions`.

**Accessibility.** The whole sentence is in the DOM at once (the typing effect is visual, by clip), so a screen
reader reads it once; it is in the rail's polite region only when it is news (after a state change), not on every
redraw.

**Game.** The Daemon's bubble at the top of the current step (today's `gBubble`).

## 14. AchievementToast `alta-achievement-toast` (MVP)

**Purpose.** Marks a proof turning green: a short, non-blocking notice.

**Renders.** A proof (`installed`, `ready`) that passed: its label, the chart's title, what it unlocked.

**States.** `hidden | entering | shown | leaving`. `data-kind="proof | quest | chart"`.

**Events.** `alta-toast-shown`, `alta-toast-closed` `{ by: "timer" | "person" }`.

**Props.** `heading` attr, `text` attr, `icon` attr, `duration` attr (ms, default 5000; paused on hover and focus;
`0` = stays), `queue` (static: `AltaAchievementToast.show({…})` shows them one at a time).

**Parts.** `root`, `icon`, `heading`, `text`, `close`. **Accessibility.** `role="status"`, never `alert`, never
takes focus; has a close button; does not cover the rail's primary action (it sits at the top of the rail, or at
the bottom on a sheet); under reduced motion it appears and disappears without moving.

**Game.** A proof is an achievement: the toast, and the world's own effect (`client/fx.ts`) started from the same
`alta-step-done` event.

## 15. RepairGrants `alta-repair-grants` (after the chart work lands)

Designed, not built: the library has no such element.

**Purpose.** "Repairs I allow": one unticked box per repair the chart declares and that may be granted, with what
it does; the list of what is already allowed, when, and its last uses; one switch to pause everything.

**Renders.** `repairs[]` (`id`, `kind`, `title`, `suggest`) joined with `alta.grants/0.1` (`grants[]`, `paused`),
the kinds of `REPAIR_KINDS` with their "may be granted" column, and the ledger lines for "last used".

**States.** Host: `idle | loading | ready | saving | paused | off | error`. `off`: the machine was started without
the `repair` capability (everything is asked; said in one sentence). Each `repair` part: `data-state="unticked |
granted | void | never"`. `void`: a new chart version changed that repair, the box is unticked again and says so.
`never`: a kind that can never be granted (`part.reapply`, `signin.again`, `channel.pair`): listed, no box, "always
asked". `data-suggested` when the author suggests it (words only: the box stays unticked). `data-spends` when it
may cost a model call (`automation.rerun`).

**Events.** `alta-grant` *(c)* `{ chart, repair, on }`, `alta-granted` `{ chart, repair, on }`,
`alta-repairs-pause` `{ paused }`.

**Props.** `chart` prop, `grants` prop, `ledger` prop, `mode` attr (`consent`: boxes only, nothing sent until the
consent's yes; `panel`: each tick is sent at once), `capability` attr (`on` | `off`).

**Parts.** `root`, `heading`, `list`, `repair`, `box`, `repair-title`, `repair-does`, `suggested`, `warning`,
`granted-on`, `last-used`, `void-note`, `never-note`, `pause`, `off-note`. No "allow all" part exists.

**Accessibility.** Real checkboxes, each labelled by what the repair does and described by its warning; nothing is
ticked by default, and a tick is never made by a keyboard shortcut or by "select all". `pause` is a switch
(`role="switch"`). A box that became void is announced when the panel opens.

**Game.** Inside the consent step of an install, on an installed chart's panel, and on the Guardian's panel (with
its counter "3 repairs allowed"). The repair quest's two buttons ("Repair" / "Repair, and do it alone next time")
are an `Agreement` plus one box of this component.

## 16. Provider `alta-provider` (MVP)

Gives its descendants a `client`, a `lang`, the `host` (the machine: OS, hosted, `machine` measures), `strings`,
`classes`, and sets `data-aui-theme` / `data-aui-scheme` / `data-motion`. No look, no state, `display: contents`.
The game puts one around the rail; the docs put one, with a fake client, around every live example.
Two attributes set how the shipped words speak to everything inside it: `register="impersonal"` (addresses nobody,
no "you", "tu" or "vous"; default `informal`, "tu", the game's) and `words="neutral"` (no quest, world or game in the library's words; default
`game`). `configure({ register, words })` sets the same for the whole page.

## 17. Journey `alta-journey`

**Purpose.** The steps of a guide (`alta.onboarding`) for an interface that is not the game: no map, no xp, no
narrator. A sober vertical list of every step the guide shows, in order, each with its state; the step to do now
highlighted; "n of total" above. With `play`, the step to do now is played under the list in an `alta-step-chain`
(its plan card and run, sign-in, choice, values or proof), so the page has nothing to wire.

**Renders.** The `journey()` view of `@altasystem/ui-core`: the guide's quest beats (`only` says which steps of each
quest), GET /api/game (the quests, the checks, the host) and GET /api/save (the answers). A step's state comes from
the quest standard's own evaluation, never from the element. A guide's own words (`steps.<id>.title`, `hint`, `choices.<id>`, `inputs.<id>`) are
put in place of the quest's before the chain draws the step, so its choices and fields say them.

**States.** Host: `loading | ready | complete | error`. Each `step` part: `data-state="done | current | todo | locked |
skipped"` (`skipped`: its `when` does not hold, it is not played on this host or system; `locked`: its quest waits
for another quest of the guide or for a level, alta.onboarding/0.3 "Locks": never current, its note says what comes
first, "Comes after: …", in the guide's words), `data-kind` (what it hosts), `data-failing` (its check ran and does
not pass), `data-off` (not done, and its action is turned off on this server by its owner, from `caps` of GET
/api/game: the state word says "Turned off" and the note who can turn it on), `data-already` (done, proven by its
check before the person did anything in this session: the state word says "Already in place", in French "Déjà en
place, repris"), `data-step`, `data-quest`.

**Already in place.** The view's `already` (a `JourneyStep` field, from `journey(…, { already })`): the store
(`createJourneyStore`) keeps, at its first read of the server, the steps done by their own proof (a check that
passed on the machine, not a `seen` mark of a run, not an answer or a word), and only those still done after it
(`JourneyS.already`, keys `beat/step`). A step the person proves later in the session (a run, a choice) says "Done";
one undone since and proven again by the person is no longer "already". A store made again starts a new session.

**Events.** `alta-journey-change` `{ state, current: { beat, quest, step } | null, done, total }` when the step to do
changes; `alta-journey-complete` `{ done, total }` once.

**Props.** `onboarding` prop (the guide: the element reads the server through its client), or `journey` prop (a store
from `createJourneyStore`); `shipped` prop (chart ids: the charts the interface itself ships, named in code; their
consent step is not shown, each step keeps its plan card, and their release is written before the first step started);
`view` (read only); `refresh(fresh?)`. Attributes: `play`, `hide-skipped`, `heading`, `line` (passed to the chain).
Under the list only the step to do now is played (`density="brief"`: its title, its sentence, its button). A guide
of one step shows no list and no count: the step, with its hint, is the whole of it.
Inside, the chain's client is `journeyClient(client)`: proofs read GET /api/game?fresh=1, and the answers a step keeps
(a choice, a value) go to the save (POST /api/save/changes); a chart's consent, need or value goes to its release (StepChain,
"A chart's step"), then the journey is read again.

**Change.** With `play` (not `panel`), a done row whose answer can change (a chart's need with more than one provider,
or a value) has a **Change** button (part `change`): its beat is played in the chain with that step reopened; once the
release keeps the new answer the journey is read again (a sign-in may come or go).

**Parts.** `header`, `title`, `progress`, `progress-text`, `progress-bar`, `progress-fill`, `loading`, `error`,
`retry`, `list`, `step`, `mark`, `step-words`, `step-title`, `step-note`, `change`, `step-state`, `complete`, `status`,
`play`.

**Accessibility.** An ordered list labelled by its title; the current step has `aria-current="step"`; each state is a
word, never only a mark; the step to do now is said once in a polite region ("Now: …, step 3 of 10."); a read that
failed is an alert with "Try again".

**Panel.** With `play panel`, the step to do now is played in an `alta-quest-rail mode="on-demand"` (part `panel`)
instead of under the list; `seal` passes to it.

**An account already connected.** In an install that still has something to do, a sign-in step whose proof already passes
stays to do (`held` on the step): the chain shows whose account it is and whether it answers (`held`, `held-title`,
`held-account`, `held-note`), then `held-keep` ends the step and `held-other` opens its own sign-in in place. An install
already finished asks nothing.

---

## 18. Terminal `alta-terminal`

**Purpose.** What a run does, as a terminal shows it, for the person who wants to see it and for debugging: never
shown by default (under "Details", "Show log" or "What … said").

**Renders.** The exact command after a prompt, with Copy; then the run's output as it arrives (its log), one line
each, with its emphasis (`data-mark="ok | fail | warn | cmd | plain"`, coloured from the tokens), links underlined as
text (never followed from here). The end stays in view until the person scrolls up. At most 500 lines.

**Data.** `command` and `label` attributes, `lines` prop; else the nearest run store: the plan card's command (the
Terminal way's command when the run went there) and the run's log. Every line and the command pass `maskLine`: keys,
tokens, a password after `password=`, a bearer, a code in a link's query become `•••`. The server already scrubs what
was typed in the page; this is a second net for what a program prints.

**States.** `idle | live | ended`. **Parts.** `head`, `prompt`, `command`, `copy`, `output`, `line`, `link`, `empty`.

**Accessibility.** A group labelled "Terminal"; the output is a focusable list; it is not a live region while a run
goes (the progress says it).

---

## 19. System `alta-system-list` and `alta-system-drawer` (provisional)

**Purpose.** What runs on this machine, for an interface that is not the game (Alta Company's "System"): every chart,
and every agent, skill, automation, connection and proof they brought, with its two states. One list, filtered by kind
and grouped; one drawer on the right, the same for every kind.

**Reads.** `alta.system/1` ([the standard](../standards/alta-system-1.md), RFC 0004: releases with their objects,
`outside`, `todo`), served by GET /api/system, with the catalog of GET /api/charts for what is available. The shapes
are the core's (`core/system/document.ts`), re-exported by ui-core. The page gives a `SystemSource`:
`systemSource({ token })` reads the two routes; `liveOrDemo(systemSource(…), systemDemo(), said)` shows the demo while
the server has no GET /api/system yet (it answers 404) and the server as soon as it answers; any other failure stays an
error. When the route says the machine is not read yet (404 `NoTarget` or `NoDocument`), the list shows what is
available under a note (part `unread`), never the demo. An agent's grey line is its object's `summary`, else its chart's `agents[].summary`
from the catalog, else nothing (a system chart's main agent has none); a chart only available lists the agents it would bring from the
catalog's `agents: [{ id, name, summary? }]`. `systemDemo()` (in `@altasystem/ui-core/testing`) serves the demo world's
document as it is (`content/demo/system.demo.json`, the one `alta --demo` serves) and a catalog read from the charts'
own `chart.json`; a source says it is the demo (`mode()`), and the list says so. The view never computes a state,
never picks a repair and never guesses which object a todo is for.

**Renders.** `systemView(doc, catalog)` (`loadSystem` refuses a document `checkSystem` refuses): one item per chart (installed or only available), per object, and per thing
outside any chart. Each object carries the document's two axes, never computed here: **sync** (`synced | out-of-sync |
unknown`: does what is seen match what is wanted?) and **health** (`healthy | progressing | degraded | missing |
unknown`: does it work?); an alive or ready proof has health only. Groups: **to do** (it has a todo: a chart with a
todo of its own, an object whose todo step names it exactly, `todoObject()`: `part-<id>` the proof `part/<id>`,
`ready-<n>` the proof `ready/<n>`, `need-<id>` the connection `<id>`; any other todo stays with its chart),
**installed** (a broken object without a todo of its own too: its mark and words say it), **available** (the catalog
minus what is installed),
and **outside any chart** with the `outside` attribute (a company's console shows it; a game leaves it out). A row: the
mark of its health (an `alta-condition size="dot"` with the condition marks of alta-chart-extensions-0.2 §14; an outlined square
for a chart only available, dashed outside any chart), the name, a grey line (a chart: its kind and summary; an object:
its role, then "from <chart>"), and its states in words, sync then health ("As wanted · Works", "Not as wanted ·
Missing", "Not read" once when both axes are `unknown`). The words of a status and of every reason are the standard's
(`statusWords`, `reasonWords` of `core/system/titles.ts` over `content/copy/<lang>/system.json` and `conditions.json`,
the same as the game's and the command line's: `statusWord`, `systemReasonWords`); a reason the standard adds after
this library says the standard's words once it has them, never its id; the runtime's `message` is never shown. A mark is `aria-hidden`: the words beside it say the state. `unknown` is shown as such, never guessed. Above the rows, when
the document was computed (part `read`: "Read <date>"), with "demo" for the demo's and "out of date" past
`SYSTEM_STALE_MINUTES` (15: three rounds of the guard), `data-flag="demo | stale"`: an old document is never shown as
fresh. Then the alert channel (the document's `alert`, `alertWords` of the standard, `alertText`): nothing while it is
`ready`; a line (part `alert`, `role="note"`, `data-status="none | unusable"`) when there is none ("No alert channel:
…") or it cannot be used. No button: the channel is set where the alert need is.

**Drawer.** Opened only by a click on a row (or `open="<key>"`). The kind (a chart: its kind and where it comes from),
the name, its line, the two axes (a label, a mark, a word each), why (the reason in words and since
when, the date shown with or without a reason; never the state's `message`, a technical detail), the action (its todo's step), then sections: its todos (each its title,
then why and what it needs in words, part `row-note`: "A person must act", "It costs money", "It touches data"); a
chart's contents (each a link that opens that object here) and its version, the revision running when it is not the
installed one (`observedRevision`), pin and repair policy; an object's last repair (`lastRepair`, said by its kind and
result: "Service restart: it works again") and its details: "Comes from" (a link to its chart), wanted and seen
(present, absent, on, off or a version), an automation's last run, a proof's last read and how many repairs its chart
declares. Every value is a word of a closed list, never an id shown raw. Outside any chart: a note, no state, no
action. The page leaves the drawer its room while the list has `data-drawer="open"` (`--aui-system-drawer-width`).

**States.** List: `loading | ready | error`; `data-drawer="open | closed"`; each `tab` part `data-tab`,
`data-selected`; each `row` part `data-key`, `data-group`, `data-selected`; `row-word` `data-sync`, `data-health`,
`data-available`; `read` `data-flag`. Drawer: `closed | open`, `data-kind`, `data-group`; each `axis` part `data-axis`, `data-value`.

**Events.** `alta-system-open` `{ key, kind?, chart? }` (a row or a link opened an item), `alta-system-tab` `{ tab }`,
`alta-system-close`, `alta-system-action` `{ chart, do: "step" | "install", step?, space? }`: the page plays the step of the
chart's install quest (a todo) or opens the install plan. Nothing runs from here, and no repair is offered: what the
guard cannot do by itself is a todo of the document.

**Props.** List: `source` (a `SystemSource`) or `view` (a `SystemView`), `refresh()`, `open(key)`, `close()`;
attributes `tab`, `open`, `heading`, `outside`. Drawer: `view`, attribute `item`.

**Parts.** List: `tabs`, `tab`, `tab-word`, `tab-count`, `panel`, `loading`, `error`, `retry`, `empty`, `read`, `unread`, `group`,
`group-title`, `rows`, `row-item`, `row`, `mark`, `row-words`, `row-name`, `row-role`, `row-word`, `drawer`. Drawer:
`head`, `eyebrow`, `close`, `title`, `lead`, `axes`, `axis`, `axis-label`, `axis-value`, `axis-mark`, `axis-word`,
`condition`, `why`, `why-words`, `since`, `note`, `act`, `action`, `action-note`, `section`,
`section-title`, `section-rows`, `section-row`, `row-mark`, `row-label`, `row-value`, `row-note`, `link`, `row-word`.

**Accessibility.** Tabs with `role="tab"`, the arrows, Home and End move between them; the rows are buttons with
`aria-expanded`; the drawer is a labelled complementary region whose heading takes the focus when it opens; Escape and
the close button close it and the focus goes back to the row. Every state is a word, never only a mark.

### 19b. Connections `alta-connection-list` (provisional)

The connections of the machine of one kind (RFC 0031, `connections` of alta.system/1 §3b): its channels, its sources
or its accounts. Above the rows, what each direction means (a source: Read, Send; a channel and an account have
none). Then the rows grouped "connected" and "available" (an announced one is in "available", tagged "Soon"), in the
document's order. A connected row whose health is `missing` (chosen, never signed in) is listed with the available
ones. A row: its tile, its title and the server's `detail` on one line (whole in its title), its
directions (connected: `directions.uses`, solid; not connected: `directions.can`, dashed), its state (the health and its
reason in the standard's words, "Not connected" otherwise, and the todo about it when the document has one), who uses
it (`usedBy`: the one title, or a count), and its one action. The count is a button (`aria-expanded`): it unfolds,
under the row, who set the connection up (`from`: by hand, at setup, brought by a chart) and the list of those that
use it, by the titles of their charts. Nothing is computed
here: `connectionGroups` (`@altasystem/ui-core`) reads the document as it is.

**Actions.** Only the ones that exist: the step of the todo about the connection (`todo[].connection`); for a row a
connector chart backs, its page (connected) or the drawer that adds it (available); for a row the page names in
`pages` (a connection with a page of its own), that page: "Connect" until the connection is in place (not connected, or
its health `missing`), "Manage" after, and it comes before a todo's step. Another provider of the table and what is
announced have none.

**States.** `loading | ready | error`; `data-kind="channel | source | account"`; each `row` part `data-id`,
`data-group`, `data-status`; `dir` `data-dir`, `data-used`; `state-word` `data-health`; `row-action` `data-do`.

**Events.** `alta-connection-action` `{ id, do: "step" | "open" | "add", chart, step?, space? }`: the page opens the
step of a chart's install, the chart's page, or the drawer that adds it; `{ id, do: "page" }`: the page opens the
connection's own page.

**Props.** `source` (a `SystemSource`) or `view` (`{ doc, catalog }`), `refresh()`; `pages` (the ids of the connections
that have a page of their own); attribute `kind`.

**Parts.** `legend`, `legend-dir`, `legend-note`, `panel`, `loading`, `error`, `retry`, `empty`, `unread`, `group`,
`group-title`, `rows`, `row`, `icon`, `row-words`, `row-name`, `row-detail`, `dirs`, `dir`, `state`, `mark`,
`state-word`, `state-todo`, `who`, `more`, `from`, `used`, `user`, `act`, `row-action`, `tag`.

**Accessibility.** Each group is a section labelled by its title; a direction's pill carries its meaning in a title
(used here, or possible and not used); the action's label names the connection; the button that unfolds who uses a
connection says `aria-expanded` and names what it controls. Every state is a word.

---

## 20. Flows `alta-flow-list`, `alta-run-list`, `alta-flow-header`, `alta-run-header`, `alta-flow-step`, `alta-flow-start`

**Purpose.** The Flows console: the flows installed on a machine (each a sequence of steps done by an agent, a script
or a person), their runs, and what waits for a person. The library gives the pieces; the page composes them: a header,
its tabs (a flow: Runs / Schema) or its switch (a run: the engine's page / Schema), the graph drawn with React Flow
from `flowGraph()`, the step panel on the right, and an iframe of `RunDetail.dashboard` when the run's engine has one.

**Reads.** The routes of /api/flows through a `FlowsSource` (`packages/ui-core/src/flows/flows.ts`): `index()`,
`flow(id)`, `file(...)`, `runs(flow?)`, `run(id)`, `start`, `answer`, `cancel`, `upload`, `digests`, `approve`.
`flowsSource({ token })` reads the server; `flowsLiveOrDemo(live, flowsDemo(), said)` shows the demo while the server
answers a bare 404 on the index. `flowsDemo()` (in `@altasystem/ui-core/testing`) serves `content/demo/flows.demo.json`
as it is (the document `alta --demo` serves, built by `scripts/flows-demo.mjs` with the core's own run rules) and plays
the actions in memory with the same rules and the same refusals as the server. A refusal keeps what the server gave
beside its `error` (`FlowsRefusal`: `unapproved`, `engine`, `files`, `problems`). A run step shows what alta.run/0.1 has: its state, round,
tries against the step's retry, note, error, verdict, comments, and when it began and ended. No timeline, no log, no
attempt history here: each attempt and its log are on the engine's page (`RunDetail.dashboard`), named in the step
panel only when the run has one. The harness shows them over a real server with `?page=flows&live&token=<token>`
(the harness built and given to the server with `--ui`): `tests/flows-live/` drives a run from the list to done.

**The graph model.** `flowGraph(flow, run?)` gives `{ nodes, edges, width, height, layers }`, top to bottom: a start
node (`@start`, what the person gives), then one row per layer (the longest path over `after`), the flow's order inside
a row, at most three per row when an earlier row has room, rows centred. Forward edges go down; a loop back (a review's
`back`) is `kind: "back"` with its `max` and a `lane` on the left. With a run, each node carries the state of its
instances (`aggregateState`), their `items` and states; an instance running or asking in a run that ended is
`stopped` (`shownState`, alta-flow-0.1.md §6). `GRAPH` gives the sizes. The page draws it; the library has no
graph element.

**Elements.**
- `alta-flow-list`: what waits for an answer (a row per instance asking, with "Answer"), then the flows (name and
  summary, steps by kind, the last run's state and when, the runs going, "Start"). Attributes `heading`, `noheading`;
  props `source`, `index`, `now`. States `loading | ready | empty | error`; `data-readonly` when writes are off.
  Events `alta-flow-open { flow }`, `alta-run-open { run, key, flow }`, `alta-flow-start { flow }`.
- `alta-run-list`: a flow's runs, a row each: state, title and id, started, duration, steps done (a bar), waiting for
  someone, engine. Attributes `flow`, `selected`; props `source`, `runs`, `now`; reads again every 10 s while a run
  moves. States `loading | ready | empty | error`. Event `alta-run-open { run, flow }`.
- `alta-flow-header`: the way back (Flows / the flow), the title and version, the summary, "Start a run"; the flow's
  problems and its scripts not approved yet ("Read and approve"). Attribute `flow`; props `source`, `detail`,
  `canWrite`. States `loading | ready | error`. Events `alta-flows-home`, `alta-flow-start { flow, approve? }`.
- `alta-run-header`: the way back, the run's title and state, one line of facts (started, duration, items, engine,
  id), "Open in <engine>" and "Cancel the run", the steps done and how many wait for someone, the error that stopped
  it. Attribute `run`; props `source`, `detail`, `dashboard` (read-only: the engine's page, for the iframe),
  `canWrite`, `now`; reads again while the run moves. States `loading | ready | error`; `data-run-state`,
  `data-readonly`. Events `alta-run-update { run }` on each read, `alta-flow-open { flow }`, `alta-flows-home`.
- `alta-flow-step`: the panel of one step. Without a run: who does it, repeated for each item, after, reads, writes,
  on failure, time limit, service and cost, then its code or brief with line numbers and whether it is approved. With a
  run: a tab per item with its state, the facts above, the comments, the files read and written (a click shows one),
  and the answer form when it asks (yes/no with a note, a text, or files; a pick has a button that asks the page to
  open it where its items are shown). Attributes `flow`, `step` (`@start` for what
  the person gives), `run`, `item`; props `source`, `detail`, `runDetail`, `canWrite`, `close()`; Escape closes.
  States `closed | loading | ready | error`. Events `alta-flow-step-close`, `alta-flow-step-item { item }`,
  `alta-flow-answer { run, key, summary }`, `alta-flow-pick { run, key }`.
- `alta-flow-start`: the start form from the flow's `inputs` (files, text, choices), a title, the engine; the files to
  approve first, each readable. Files are sent first (`upload`: their paths are the inputs). A 409 is said in words and
  reads the flow again (what is approved is the folder as it was shown): not approved yet, the folder changed since it was shown (the new list, to read and approve
  again), the engine not available; a 400 lists the server's problems. Attribute `flow`; prop `source`. States `loading | ready |
  starting | blocked | readonly | error`. Events `alta-run-open { run, flow }`, `alta-flow-start-cancel`.

**Parts and data.** As listed in `packages/ui/src/manifest.ts`; marks carry `data-state` (`waiting | running | asking |
done | skipped | failed | cancelled | stopped`), a shape per state, ink for all but a failure (`stopped`, a step whose run
ended while it ran or asked, muted; never the answer form).

**Accessibility.** Rows are buttons; marks are `aria-hidden` beside their word; the step panel is a labelled region
whose heading takes the focus; the item tabs use `role="tab"`; the answer and start forms label every field and say
their errors with `role="alert"`.

---

## 24. Setup `alta-setup`

**Purpose.** The whole setup of a machine as a few screens, for an interface that ships its own charts: the questions,
one list of what is installed with the single agreement, the install, the end. Beside the drawer, a card of what is
being made fills in with each answer.

**Renders.** The `screens` of a guide (alta.onboarding/0.3, "Screens") over the same `journey()` as `alta-journey`:
the steps, their states and their proofs come from the server, never from the element.

**States.** Host: `loading | start | questions | review | install | done | error`. In `start` and `done` it draws
nothing: the page shows its own welcome and its own end. `drawer`: `data-screen="question | review | install |
signin"`; `row`: `data-state="done | now | ahead | todo | bad"` (`ahead`: it
downloads before its turn, RFC 0072). A line with a percentage has its own bar (`row-bar`).

**Events.** `alta-setup-change` `{ phase }`; `alta-setup-rest` `{ rest }` during the install, once only lines in the
background are left (`background`): `{ now?, doing?, percent?, minutes?, stopped?, waits }`, the one going, how far it is,
why it stopped, and whether it waits for the person. The page then opens the app and hides the element, left in the page: the install goes on.
`alta-setup-need` `{ kind, title }` when the person is needed (a sign-in,
a window of the system, a step that keeps failing): the page may send a notification.

**Props.** `onboarding` (the guide), `shipped` (the charts the interface ships), `uses` (what the charts use,
`setupUses()` of `@altasystem/ui-core`: said on the list before the agreement under "What it uses", each need under
its need step's title with its provider, connected or connected while adding; a need a question asks has "Change",
which goes back to that question), `begin()` (from `start` to the first
question), `rest` (read only: what the last `alta-setup-rest` said), `made` (read only: the name, the icon and the facts of the card). Attribute: `heading`. Slot `made`: the
page's own view in place of the card of what is being made (a chart's `alta-chart-preview`); it is given `answers`
(by step) and `host` at each draw.

**The agreement.** The Install button agrees to the steps of the charts in `shipped` only. Every plan is still asked
and kept in the details. A plan that asks for a secret, or a step of another chart, waits for its own card. An install agreed to
goes on by itself when the screen is opened again within a day, the app closed in between included. A step
that fails is tried again by itself after 8 seconds, 30 seconds and 2 minutes, then waits for "Try again".

**Sign-ins.** A sign-in or a key an answer brings comes right after that question, before the next one: its program is
installed first when it is missing, then `alta-signin` is drawn alone on the screen. What will be downloaded and opened
is written under the question (the `asks` of its install line), and its Continue button agrees to it. A sign-in that
cannot be made yet is left to the install.

An account already connected on the machine is shown before it is used, for every chart: whose it is, whether it
answers, "Keep this account" or "Change account" (one that is refused: why, "Change account" and "Try again"). It comes
right after the question that brings it; with no question, first in the install.

**Accessibility.** One heading per screen, focused when the screen changes; the drawer's handle is a `separator` moved
with the arrow keys (460 to 900 px, kept on this browser); the progress is a `progressbar` with its percentage in
words; the part to install is a list, each state a word.

## 27. Chart catalog `alta-chart-catalog`

**Purpose.** What the agent can do next: three tabs, Discover (the one chart put forward and the catalog by category,
RFC 0019), Added (the charts added on this machine, each with its state in a word) and Updates (those with a newer
version in the catalog), and a search that filters the tab shown.

**Renders.** `catalogView()` of `@altasystem/ui-core` over a `SystemSource`: the system document (alta.system/1) for
the state of each chart added, in a word; `GET /api/charts` for the cards (`title`, `summary`, `why`, `icon`,
`categories`, `status`, `off`, `uses`, `update`). The tabs say how many charts Added and Updates hold. The suggested
chart is the first listed, not added, addable chart with a `why`. A card of Discover says what the chart uses
(`useChips()`: one chip per need, named by the provider it goes with here, and per connector it requires; ticked when
already connected, dashed when connected while adding the chart), else in one grey line why this machine cannot take
it (`off`, the server's sentence), else what it connects, its size or the service it goes through; a legend under the
cards says what the chips mean. A card of Added says its state, one of Updates the versions and whether the update
waits for the next automatic one, waits for an agreement (it asks for more), was left by going back or its automatic updates are off. An announced chart (`status: "soon"`) is dashed and
cannot be added. Icons are read with the token (`SystemSource.file`) and shown from a blob.

**States.** Host: `loading | ready | error`, `data-tab`. `card`: `data-soon`, `data-off`; `line`: `data-line="off |
signins | size | service | local"`; `chip`: `data-connected`; `update`: `data-update="due | asks | pinned | left"`; `mac-word`:
`data-health`.

**Events.** `alta-chart-add` `{ chart }` (the big card's button, an addable card), `alta-chart-open` `{ chart }` (a
card of Added or Updates), `alta-chart-system` (the link to System, under Added), `alta-chart-tab` `{ tab }`,
`alta-chart-filter` `{ category }`.

**Props.** `source` (a `SystemSource`), `refresh()`, `view` (read only). Attributes: `tab` (`added`, `updates`; none: Discover), `category`.

**Accessibility.** The tabs are a `tablist` (arrow keys move between them); the filters are a group of toggle buttons
(`aria-pressed`); the search is a labelled search field; a card that cannot be added is `aria-disabled`; each chip
says in its title whether it is connected.

## 28. Chart preview `alta-chart-preview`

**Purpose.** What a chart makes, beside the questions that add it, in place of the agent's card.

**Renders.** The chart's `previews` whose `when` holds for the answers given so far (each value's default otherwise),
the first one shown with its caption and, when several hold, a button per preview. Without previews, under the title "What it adds": its agents (`agents`, each with its line), what it takes of
this machine (`resources` against `host.machine`, as bars), what goes online (`external.services`), what comes with
it (`requires.charts`). It runs nothing.

**States.** Host: `previews | takes | empty`. `gauge`: `data-resource="disk | memory"`, `data-short`.

**Props.** `chart` (a row of `GET /api/charts`), `source`, `answers` (by step, as `alta-setup` gives them), `catalog`
(for the names of what comes with it), `host`.

## 29. Chart page `alta-chart-detail`

**Purpose.** The page of a chart added: its state, its settings, what came with it, what it did lately, its version.

**Renders.** `chartDetailOf(row, doc, history, catalog)`: the state is the document's; the settings are the release's
values (each value's label and the chosen choice's label, with "Change", but a value filled from the owner's own
settings) and its needs (their provider, with "Change"); "Comes with"
names each required chart with its state; "Lately" lists the revisions (`GET /api/charts/history`) and the repairs
the guard made, newest first ("Updated by itself" for an upgrade the automatic updates made). "Version" has the
automatic-updates switch: on unless the release is pinned; while it is on, the server upgrades the chart when the
catalog has a newer version, with its values and bindings (`updateDueCharts`, every six hours with `--allow-install`, the catalog read first), except the version its owner went back from (`left`).
A newer version is a row of its own ("Available"): how it comes, and "Update", which updates now; a version that asks for
more than the one installed only comes this way. No button while the updates are off. While the server runs the steps of the update (`driven`), the state says so.

**States.** Host: `empty | ready`. `state`, `row-words`: `data-health`; `late`: `data-kind="install | upgrade |
change | rollback | repair"`; `row`: `data-update="due | asks | pinned | left"`.

**Events.** `alta-chart-change` `{ chart, need }` or `{ chart, value }`, `alta-chart-update` `{ chart }` (the page shows
what the new version asks for, `chartUpdatePlan`, then updates, `chartUpdate`), `alta-chart-updates` `{ chart, on }` (the
page unpins or pins the release, `chartUpdates`), `alta-chart-remove` `{ chart }`. The page plays
the change (the need's step; for a value, a new revision of the release with the value changed, `valueEditOf` and
`valuesWith`, then its install quest) and the removal (the chart's remove quest).

**Props.** `detail`, `source`. The way to remove the chart reads "Uninstall": a chart is installed on the machine or in a workspace, never in an agent.

---

## How the pieces sit in the rail

```
alta-provider (client, lang, host, theme = galaxy)
└─ alta-quest-rail            size: collapsed | normal | wide | full; sheet on a phone
   ├─ header                  eyebrow · progress · title · size control
   ├─ alta-step-chain
   │  ├─ step done            ■ title · chosen value · seal (alta-proof-badge)
   │  ├─ step current         ■ alta-narrator-line
   │  │                         alta-values-form | alta-choice-group | alta-signin
   │  │                         alta-plan-card  (rows, cost)
   │  │                           └─ alta-agreement (primary action)   [alta-secret-field]
   │  │                         alta-run-progress → alta-proof-badge
   │  └─ step next            □ title · alta-condition (locked, reason)
   ├─ alta-unlock-tags
   └─ alta-achievement-toast
```

One `runMachine` store per step is created by the chain and given to the plan card, the agreement, the progress and
the proof, so the four always agree on the state.
