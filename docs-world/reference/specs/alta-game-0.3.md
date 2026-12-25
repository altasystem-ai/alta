---
title: "alta.game/0.3: steps that act, ask and say why"
type: "reference"
---

# alta.game/0.3: steps that act, ask and say why

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-game-0.3.md"><code>docs/standards/alta-game-0.3.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/steps/step.ts`](https://docs.altasystem.ai/reference/advanced/core-api/steps-step) and [`core/steps/checks.ts`](https://docs.altasystem.ai/reference/advanced/core-api/steps-checks) (fields), [`core/quests/standard.ts`](/reference/core-api/quests-standard) (`checkGame`, `evaluate`),
[`core/runs/inputs.ts`](https://docs.altasystem.ai/reference/advanced/core-api/runs-inputs) (inputs and arguments), [`core/runs/executors.ts`](https://docs.altasystem.ai/reference/advanced/core-api/runs-executors) (what each executor takes). Tests:
[`tests/inputs.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/inputs.test.ts), [`tests/standard.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/standard.test.ts), [`tests/sdk.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/sdk.test.ts). Everything of [alta.game/0.2](alta-game-0.2) still holds; this page says what 0.3 adds.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

Schemas: `alta.game/0.3` (a whole game) and `alta.quests/0.3` (a fragment). A 0.1 or 0.2 file is read as is
(`upgradeGame` keeps its version, 0.1 becomes 0.2) and evaluates the same as the same file declared 0.3: every 0.3
field is optional (tested on [`content/branches.json`](https://github.com/altasystem-ai/alta/blob/main/content/branches.json)). A fragment is checked by its own version, whatever the version
of the game it joins (`checkFragment`). A chart carries quests for the game in its World extension
(`extensions["alta.world"].quests`, [alta-world-extension-0.1](alta-world-extension-0.1)).

## What a step can say

| Field | Type | Meaning |
|---|---|---|
| `inputs` | `Input[]` | what the step asks before its `run`: a form in the plan card |
| `run.args` | `Record<string, ArgValue>` | literals, or `{ "input": "<id>" }` (a value of the form), or `{ "answer": "answers.<key>" }` (an answer already given, `Save.answers`). When the player changes that answer later ("Change" on the choice, also on a quest already done), a step whose `run` reads it and that has a check is played again: its earlier proof is set aside until its run succeeds with the new value (`Save.redo`); the same answer picked again changes nothing |
| `human` | `speak \| approve \| device \| external \| judge \| before` | why only the player can do this step |
| `provenBy` | step id | the step has no proof of its own: it is done as soon as that step of the same quest is proven |
| `saves` | `"answers.<key>"`, or `"values.<id>"` on a generated step only | where a choice step's answer is kept: `Save.answers`. `"values.<id>"` is written by the value steps a chart generates (`value-<id>`, alta-chart §15): the answer goes to the chart's release record (`POST /api/charts/answer`), never to the save; in a file it is refused (rule `step.saves`) |
| `selector` | on a generated step only | the selector the step comes with (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`; alta-chart §15), set by the game; a guide's `only` names it (alta-onboarding-0.3). In a file it is refused (rule `step.selector`) |
| `cta` | Text | the verb on the button that does the step's `run`, one to three words ("Start clean"), 32 characters at most in each language; else the executor's card's `cta`, else the verb of the executor's kind (Install, Sign in…) |
| `lead` | Text | the one sentence a brief view says under the step's title: what the step does for the player, 200 characters at most; else the executor's card's `lead`, else the card's title when it says more than the step's title, else the items still to install |

The step's words come first, the executor's after: an author says what this step means for the player, the
executor only knows what it does in general. `cta` needs a `run` (rule `step.words`).

```json
{ "id": "connect-your-google", "kind": "action",
  "title": { "en": "Connect your Google account", "fr": "Branche ton compte Google" },
  "inputs": [ { "id": "email", "kind": "email", "label": { "en": "Your Google address", "fr": "Ton adresse Google" } } ],
  "run": { "do": "connector.connect", "args": { "id": "google", "email": { "input": "email" } } },
  "check": { "type": "account", "service": "google" } }
```

### Inputs

`Input { id, kind, label, hint?, required? (default true), default?, from?, saves?, choices?, max?, min?, pattern?, not?, must?, get? }`

| Kind | Field | Accepted value (core first, then the server again) |
|---|---|---|
| `text` | text field | 1 to `max` characters (default 200, at most 2000), no control character, `pattern` (anchored `^…$`, 200 characters at most), none of `not.values` (compared without case) |
| `choice` | buttons or list | one of `choices` (same shape as `Step.choices`) |
| `email` | e-mail field | a plain address (`x@y.z`, 254 characters at most) |
| `path` | text field | starts with `~/` or `/Volumes/`, no `..`; the server resolves it, refuses it outside those roots and checks `must` (`exist`, `dir`, `file`) |
| `time` | time field | a time of the day, `HH:MM`, two digits for the hour (`07:00`) |
| `number` | number field | a finite number between `min` and `max` |
| `boolean` | box | true or false |
| `secret` | password field | not empty, 4096 characters at most; nothing else is read |

- `get: { url, how }`: where the value is made when another site or app makes it (a bot token from BotFather, a group
  id from Telegram Web, a key from a provider's console). `url` is an `https://` address with no user or port (300
  characters at most), `how` a `Text` that says what to do there and what to bring back. The page draws `how` above the
  field and the page as a button that opens in a new tab; the screen alone is enough (rule `step.input-get`).
- `from: "answers.<key>"` prefills from an answer; `saves: "answers.<key>"` keeps the value in `Save.answers`.
- `not: { values, why }` (text only): values the field refuses although they fit, such as names kept for something
  else (1 to 64 texts, compared without case), and the sentence the field says then (`why`, a `Text`: why, and what to
  type instead). The page, the server and `alta lint` refuse them alike, before anything runs (rule `step.input-not`).
  The owner's short name of the Alta install refuses the engine's reserved names
  (`engine/scripts/install/alta-bootstrap` `RESERVED_SLUGS`; a test keeps the content and the examples equal to it).
- `inputProblems(input, value)`, `resolveArgs(step, os, values, answers)` → `{ args, secretIds, secretParams, saves,
  problems }` and `paramProblems(executor, args)` (0.2's `runArgsProblems` is its alias) are the same pure functions
  in the page, the server and `alta lint`. No problem message repeats a value.

### Inputs and executor arguments

An executor declares what a step may give it (`ExecutorInfo.args`, see [runs, routes, checks](https://docs.altasystem.ai/reference/advanced/specs/runs-routes-checks)):
a closed list of values, or the kind of a value (`{ kind, values?, max?, min?, pattern?, required? }`). `checkGame`
checks every reference: the input exists, its kind fits the argument (the same kind; a `choice`, `email`, `path`
or `time` into a `text`; a `choice` whose choices are all in a closed list), and every input feeds an argument or is saved.

### Secrets

A `secret` input is a password, a token, a key or a one-time code (AGENTS.md §2). The standard makes it impossible to
keep one by mistake:

- it has no `default`, `from`, `saves` or `pattern`, and is never prefilled (types: `SecretInput`; rule `step.input-secret`);
- it only feeds an argument the executor declares `kind: "secret"`, and such an argument only takes a secret input
  (never a literal, never an answer); such an executor offers the way `page` (`ExecutorInfo.secret.via`);
- `resolveArgs` never puts it in `args`: it says which argument it feeds (`secretParams`), and the page sends the value
  once, in the body of the agreement (`POST /api/runs/run`, `secrets`), never in the plan, a URL or the save;
- a literal of `run.args`, or a value given to an argument, that looks like a credential is refused (`paramProblems`).

The value is typed in the game page in a local world and in a hosted world alike: the page is served by the player's
own server, and in a hosted world HTTPS ends on the player's own machine, so no service of Alta sees it in clear.

### Steps that stay with the player

- In 0.3 a `manual` step **must** say why (`human`, rule `step.manual-reason`): "I did it" never stays on a step the
  machine could do. `human` may sit on any kind of step (an `action` that needs the player to speak, for example).
- A manual step may carry a helper `run` only if it changes nothing (an executor with `card: "none"`, such as
  `mac.open-pane`; rule `step.run-card`). With a `check`, the proof decides.
- `provenBy` names a step of the same quest that has a `check` (or is a [`mission`](#world-step-kinds), whose kind comes
  with its proof), directly or through other
  `provenBy`; never a loop, never a step without a proof, never on a step with its own `check` (rule `step.proven-by`).
  `evaluate` counts the step done when that proof passes (a ticked target proves nothing).

### A step proven by its own action

A `seen { key }` check whose key is not a scene (a scene is `trailer`, `trailer:<world>`, `intro:<uid>`,
`outro:<uid>`, `scene:<id>`; `isSceneKey` in [`core/quests/standard.ts`](/reference/core-api/quests-standard)) is marked by the game itself, never by a
"Watch" or "I did it" button:

- on a step with `run`: once the run succeeded, unless its result says `pass: false` (`voice.hear` heard nothing);
  for `voice.say`, once the page has played the line;
- on a step with `ask` (a message to its agent): once the agent answered;
- on a step a guide's tour stop ticks (`stops[].tick`): when the stop is visited.

Keys used by the built-in quests: `heard:<uid>.<step>`, `played:<uid>.<step>`, `read:<uid>.<step>`,
`ran:<uid>.<step>`, `asked:<uid>.<step>`, `tour:<agent>`. Use it only where no read-only check of the machine can see
the result (what the player heard, read or was told); a state of the machine has its own check.

```json
{ "id": "see-your-first", "kind": "action", "title": { "en": "See your first check", "fr": "Vois ta première vérification" },
  "run": { "do": "runtime.read", "args": { "what": "update" } },
  "check": { "type": "seen", "key": "read:core.updates.see-your-first" } }
```

## A quest that renders a chart: `from`

A quest may take its action steps from a chart's generated install steps (RFC 0003 §4; the steps and their ids:
[alta-chart §15](https://docs.altasystem.ai/reference/advanced/specs/alta-chart-extensions-0.2#_15-the-install-plan-and-how-a-renderer-shows-it); how the game words them:
[alta-world-extension-0.1](alta-world-extension-0.1)):

```
from?: { chart: string, parts?: string[], signins?: string[], needs?: string[], values?: string[], ready?: true }
```

| Field | Meaning |
|---|---|
| `chart` | the id of a chart the game knows: one of the build's catalog, or a chart of the same pack |
| `parts` | part ids of the chart: each comes with `part-<id>` |
| `signins` | ids of the chart's own `signins`: each comes with `signin-<id>` |
| `needs` | need ids: each comes with `need-<id>`, the sign-ins its provider generates (`signin-need-<provider>…`), its site steps and `part-bind-need-<id>` |
| `values` | value ids: each comes with `value-<id>`, and `part-main` when the main agent's name references that value (a name that is a Text, referencing no value: `part-main` goes with the quest that carries the consent) |
| `ready` | `true`: the quest ends with the chart's `ready-<n>` steps |

The quest keeps its own `uid`, `id`, `act`, `giver`, `main`, `title`, `summary`, `quote`, `why`, `ask`, `requires`,
`reward`, `support` and `type` (a quest of any type may have `from`), and a `steps` list, which may be empty. The
generated-id prefixes are reserved in a `from` quest: an own step cannot use them. Its steps, in this order (`renderFrom`, [`core/quests/from-chart.ts`](/reference/core-api/quests-from-chart), from the chart's install plan; the game: `expandFrom`,
[`core/quests/from.ts`](/reference/core-api/quests-from)):

1. its **own steps**: the entries of `steps` whose id is not a generated id (`isGeneratedStepId`: `consent`,
   `ready-<n>`, and `requires-`, `need-`, `value-`, `signin-`, `part-` followed by an id). They act on nothing: no
   `run`, `inputs`, `choices` or `saves` (a `seen` check, a `manual` moment, a link);
2. the **generated steps** of what it names, in the chart's install order (alta-chart §15); the quest that carries the
   consent also gets `consent` and the `requires-<chart>` steps. That quest is the one `from` quest of the chart that
   requires no other (`quest.from-order`).

An entry of `steps` whose id is a generated id gives **words only**, and needs no `kind`: `title`, `hint`, `ask`,
`choices: [{ id, label?, hint? }]` (ids of the generated step's choices; for a need step, provider ids) and
`inputs: [{ id, label?, hint? }]`. It may name a step that does not exist on this machine (`signin-need-codex` when
the mind is bound to Claude): it then changes nothing. It may not name a step its `from` renders on no machine (a
typo): for a need, that is `need-<id>`, `part-bind-need-<id>`, the sign-ins of every candidate provider of the need
(its kind, inside its `accept`) and its site steps; for a value, `value-<id>` and `part-main` as above; `consent` and
`requires-<chart>` only on the quest that carries the consent. A need step's choice ids are those candidate
providers; a value step's, the value's choices (`true`, `false` for a boolean); its input id, the value id. The
consent keeps its hint (its title may change). What runs,
what proves it, its plan card, its choices' ids, `resources` and `off` stay the chart's.

When the chart cannot be installed here (alta-chart §14: an unsupported host, an unmet need) or the server has no chart
of that id, the quest has no generated step: it is shown unavailable with the chart's reason, never done. The server
sets `fromBlocked: { reason, detail }` on the quest it serves (`reason`: `OsNotListed`, `ArchNotListed`, `HostedNo`,
`NeedsMissing`, `ResourcesShort`, `NeedUnmet`, or `Unknown` for a chart it does not have); it is never written in a
file and the schemas do not list it. A chart that
a `from` quest names is installed by those quests: the game adds no generated install quest
(`<branch>.<chart>.install`) for it unless that quest is asked (`GET /api/game?install=<chart>`; a plan of one of its
steps asks for it by its uid). An instance of a space other than `default` ([alta-spaces-0.1](https://docs.altasystem.ai/reference/advanced/specs/alta-spaces-0.1))
has quests whose uid names its space, `<branch>.<space>.<chart>.install` (and `.remove`, `.rollback`;
`chartQuestUid`, core/quests/from-chart.ts), asked with `install=<space>/<chart>`, and always served (a `from` quest
plays the machine scope's or `default`'s instance only); a part step of such a quest writes its condition into that
instance's record. The generated install quest stays the plan of the chart's release: an upgrade, the CLI
and a todo of the system view ask for it and drive every part of it, whatever installed the chart. Its `consent` writes the chart's release record (revision 1, `POST /api/charts/consent`), so
the chart is one of the `releases` of the machine's document ([alta-system-1](https://docs.altasystem.ai/reference/advanced/specs/alta-system-1)) and the objects it
wants are its own, not `outside`. A chart with no part of its own, whose objects a part of another chart creates (the
core agents, `agents/chart.json`, made by the part `agents` of `alta-os`), is installed the same way: its quest names
`ready` (and its needs), the consent records it, its ready proofs show the objects are there. The game's own:
`core.wake` and `core.settle` render `alta-os`, `core.team` renders `core-agents`, `core.hear` renders
`local-transcription`.

A generated `choice` step that carries a server check (`consent` with `chart { id }`, `need-<id>` with
`chart { id, need }`, a choice `value-<id>` with `chart { id, value }`) is done when that check passes, not when an
answer is in the save: its answer is the release's. The served step says it: a need answered lists the provider it
goes with first and recommends none; a typed value's field carries the answer as its `default`; a choice value, or a yes
or no, lists the answer it has first once the step is done.

```json
{ "id": "wake", "uid": "core.wake", "act": 1, "giver": "daemon", "main": true, "reward": { "xp": 60 },
  "title": { "en": "Wake it up", "fr": "Réveille-le" },
  "from": { "chart": "alta-os", "parts": ["base", "machine", "mind"], "needs": ["mind"] },
  "steps": [
    { "id": "film", "kind": "check", "host": "local", "check": { "type": "seen", "key": "trailer" },
      "title": { "en": "Watch the film", "fr": "Regarde le film" } },
    { "id": "need-mind", "title": { "en": "Choose its mind", "fr": "Choisis son esprit" } } ] }
```

Rules (`alta lint`; the shape in `checkGame`, what needs the chart in `fromProblems`, kept apart because
[`core/charts/chart.ts`](https://docs.altasystem.ai/reference/advanced/core-api/charts-chart) imports `standard.ts`. The charts lint knows: the build's catalog, that is the chart folders of
`modules/`, `agents/` and `engine/`, and the charts checked in the same run, these first; without any, the rules that
need the chart are not run and a warning `env.charts` says so):

- `quest.from`: `from` that is not an object, with an unknown key, naming nothing, a `chart` the game does not know,
  an id that is not a part, sign-in, need or value of that chart, an id twice; `from` in a file below 0.3
  (`game.v3-field`).
- `quest.from-step`: an own step with `run`, `inputs`, `choices` or `saves`; an entry for a generated step that gives
  anything but words, a hint on `consent`, a step this quest does not render (on any machine), or a choice or input id
  the generated step does not have.
- `quest.from-cover` (with the whole game): once a quest names a chart, each part (the `mcp-<server>` part of each MCP
  server it gives included), sign-in, need and value of it, and `ready`, is named by exactly one quest.
- `quest.from-order` (with the whole game): more than one `from` quest of a chart that requires no other; a quest
  whose generated steps come after a step of another `from` quest of the same chart (in the install order the chart
  renders with no machine given: no host, no player's bindings; `consent` and `requires-<chart>` left out) without
  requiring it, directly or through `requires`.

## Check types added

| Check | Passes when (read only) | Answered by |
|---|---|---|
| `bin { name }` | the program is found ([`server/lib/bins.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/bins.mjs)) | server |
| `permission { name }` | the OpenClaw app of this Mac has the permission: `microphone`, `speech`, `accessibility`, `screen`, `notifications`, `camera`, `location` | server |
| `channel { id, state?, live? }` | the channel has an account (`configured`, the default), and no pairing request waits (`paired`); with `live: true`, it answers now | server |
| `account { service, scope?, live? }` | the account is connected (`google`, scope `gmail` or `calendar`); with `live: true`, the service answers a real read-only call now | server |
| `backup { maxAgeHours?, restoreTested? }` | a backup younger than that exists; its restore test passed | server |
| `host { mode }` | the world runs `local` or `hosted` | the core when it knows the host, else the server |
| `part { id }` | a part of the Alta install is applied: `machine`, `mind`, `memory`, `agents`, `map`, `modules` (the engine's own marker) | server |
| `fresh {}` | this machine has the fresh start's marker: written by `setup.fresh-start` after a previous OpenClaw or Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none (engine/STEPS.md §7). Unmarked: fails over a previous install, `unverifiable` on a clean machine | server |

Each is declared in [`server/checks/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/index.mjs); until its file exists the server answers it `unverifiable` ("not in
this version"). A result never carries an address, a token or an account name.

A result that does not pass, as `/api/game` serves it, also carries `fix { en, fr }`: what to do, in one impersonal
sentence per language (`checkFix`, [`core/steps/checks.ts`](https://docs.altasystem.ai/reference/advanced/core-api/steps-checks)), from the check's type and fields and never from a value read
on the machine. For `all` it is the sentence of the entry that failed. A screen shows it under the step in place of a
bare "not yet", before any click when the step is already read as failing, so the screen alone says what to do.

## The game's own check types {#world-check-types}

These check types are not the protocol's: the game registers them in code ([`core/world/checks.ts`](/reference/core-api/world-checks), app `alta.world`)
with `registerCheckType` ([runs-routes-checks](https://docs.altasystem.ai/reference/advanced/specs/runs-routes-checks#app-check-types),
RFC 0008 (`rfcs/0008-app-check-types.md`)). The server and the client have them through [`core/quests/standard.ts`](/reference/core-api/quests-standard);
a script has them when it imports `@altasystem/sdk/world`. A quest pack may declare them; a chart's proof may not.

| Check | Passes when | Answered by | Since |
|---|---|---|---|
| `entity { id, state[] }` | that entity of the map is in one of these states | the client | 0.1 |
| `world { kind, state?, min?, max? }` | the map has between `min` (default 1) and `max` entities of that kind, in those states | the client | 0.1 |
| `mission {}` | the agent sent by this mission step came back with an answer | the client | 0.2 |
| `seen { key }` | the player watched or skipped that scene (`trailer`, or a key such as `intro:core.wake`), or the step's own action succeeded ([above](#a-step-proven-by-its-own-action)) | the client | 0.2 |
| `item { id }` | that store item is installed | the client when it knows, else the server (no file yet: `unverifiable`) | 0.2 |

Their field rules are World's (`check.entity`, `check.world`, `check.seen`, on World's errors page).

## The game's own step kinds {#world-step-kinds}

The step kinds of a quest are the protocol's (`manual`, `choice`, `check`, `action`, `command`, `link`), and the game's
own, which are not the protocol's: the game registers them in code ([`core/world/steps.ts`](/reference/core-api/world-steps), app `alta.world`) with
`registerStepKind` ([runs-routes-checks](https://docs.altasystem.ai/reference/advanced/specs/runs-routes-checks#app-step-kinds), RFC 0009
(`rfcs/0009-app-step-kinds.md`)), next to its check types. The server and the client have them through
[`core/quests/standard.ts`](/reference/core-api/quests-standard); a script has them when it imports `@altasystem/sdk/world`. A quest pack may use them; a
chart's install plan never builds one.

| Kind | Its field | What the player sees | Proven by | Since |
|---|---|---|---|---|
| `mission` | `mission { agent?, brief, editable?, target? }` ([missions](missions)) | one of the player's agents leaves with written instructions (`brief`, in each language, 1 to 4000 characters; the player may rewrite them when `editable`, true by default), towards `target` (an entity of the map); `agent` is `daemon`, `architect`, `operator`, `reviewer` or `guardian`, by default the quest's giver | the check `mission`, when the step has no `check` of its own | 0.2 |

Its rules are World's, on World's errors page: `step.mission-brief` (a mission step needs `mission.brief`),
`step.mission-kind` (`mission` only on a step of kind `mission`), `mission.agent` and `mission.text`. `checkGame` holds
them (the kind's `problems`), so the server refuses them too.

## Validator

`checkGame` adds, for a file that declares 0.3: `quest.from`, `quest.from-step` (the shape; the rest with the
charts, above), `step.manual-reason`, `step.human`, `step.proven-by`,
`step.run-card`, `step.inputs`, `step.input-kind`, `step.input-ref`, `step.input-secret`, `step.words`. For a file that
declares 0.1 or 0.2 it refuses `inputs`, `human`, `provenBy`, `cta`, `lead` and any reference in `run.args`
(`game.v3-field`), and `from`. In every version it
checks the fields of the check types above (`check.bin`, `check.permission`, `check.channel`, `check.account`,
`check.backup`, `check.host`, `check.part`), refuses a check whose `type` is neither in `CHECK_TYPE_IDS` nor registered by an app (`check.type`: such a step could never be proven), and refuses a literal of `run.args` that looks like a credential.
