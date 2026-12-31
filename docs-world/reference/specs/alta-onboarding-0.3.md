---
title: "alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words"
type: "reference"
---

# alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-onboarding-0.3.md"><code>docs/standards/alta-onboarding-0.3.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/onboarding/onboarding.ts`](/reference/core-api/onboarding-onboarding) (`checkOnboarding`, `beatShown`, `beatShows`, `beatDone`, `selectorSteps`), `packages/ui-core/src/flows/journey.ts`
(`journey`: the locks below). Tests: [`tests/onboarding.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/onboarding.test.ts), [`tests/ui-journey.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/ui-journey.test.ts). Everything of [alta.onboarding/0.2](alta-onboarding-0.2) still holds; this page says
what 0.3 adds. RFCs: 0002 (`rfcs/0002-onboarding-only.md`), 0003 §6 for the selectors
(`rfcs/0003-onboarding-is-the-chart-install.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A 0.1 or 0.2 file is read as is, and a 0.2 file declared 0.3 reads the same (tested on [`content/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/content/onboarding.json)).

## 0.3 adds `only` on a quest beat

| Field | Type | Meaning |
|---|---|---|
| `only` | `string[]`, at least one | the steps of the beat's quest this guide shows, by step id or by selector (below), in the quest's order |

A beat plays a whole quest. With `only`, the guide shows and waits for those steps alone: the others are neither
shown nor waited for by this guide. They stay steps of the quest: the quest itself is done only when its own steps
are (`evaluate` does not change), so a guide that leaves a step out moves on while the quest may still be open.

- A step named in `only` that is not shown on this host (`host`, `os`) or whose `when` does not hold with the answers
  given is skipped, as it would be without `only`.
- The beat is over (`beatDone`) when the quest is done, or when every required step it shows and that is present here
  is done or declared.
- An interface that is not the game, with no film and no map, writes its own guide over the same quests and leaves
  out the steps it has no use for (example: [`examples/journey/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/examples/journey/onboarding.json), which plays the setup steps of
  `core.wake`, `core.settle` and `core.hear` without the film). `journey()` of `@altasystem/ui-core` reads it.

```json
{ "id": "wake", "kind": "quest", "quest": "core.wake", "only": ["base", "machine", "mind", "name"] }
```

### Selectors: what a `from` quest renders of a chart

A quest with `from` (alta-game-0.3) gets its action steps from a chart's install, with generated ids (`part-<id>`,
`need-<id>`, `signin-need-<provider>`, `value-<id>`, `ready-<n>`, …; alta-chart-extensions-0.2 §15). Which of them exist depends on
the machine and on the provider each need is bound to. Each generated step, as the game serves it, carries the
selector it comes with (`selector`, computed from the chart and its bindings: `"need:mind"` on `need-mind`,
`signin-need-claude` and `part-bind-need-mind`, `"value:name"` on `part-main`, `"ready"` on every `ready-<n>`). An entry
of `only` may name that selector instead of the ids; it shows the steps of the quest whose `selector` it is:

| Entry of `only` | Shows |
|---|---|
| `"<step id>"` | that step |
| `"part:<id>"` | `part-<id>` |
| `"need:<id>"` | `need-<id>`, the sign-ins its provider generates (`signin-need-claude`, `signin-need-telegram-pair`), its site steps (`signin-need-<id>-site-<n>`), `part-bind-need-<id>` |
| `"value:<id>"` | `value-<id>`, and `part-main` when the main agent's name references that value (`main.name: "$<id>"`) |
| `"signin:<id>"` | `signin-<id>` (a sign-in of the chart's own `signins`) |
| `"ready"` | every `ready-<n>` |

- A selector is allowed only on a beat whose quest has `from`, and only for something its `from` names. `ready` is
  always the selector, never a step id.
- What the selectors expand to is shown in the quest's order, which the entries of `only` follow: the quest's own
  steps first, then the generated steps in the chart's install order (a selector stands where its first step is).
- When `only` shows a generated step of a quest that carries `consent`, `consent` is shown too, listed or not: a guide
  never skips what the chart asks for. Nor does it hide it: the chart's `consent` keeps its hint, the list of what the
  chart asks for (its sign-ins, services, risk, online services and repairs, alta-chart §8 and §15); a guide gives it
  a title only (`steps.consent.title`). A `steps.consent.hint` next to a selector is refused, and `journey()` shows
  the hint the server serves whatever the guide says. One exception, which no file can ask for: the charts an interface
  ships itself. Installing the interface is the agreement to them; it names them in code (`shipped`, an option of
  `journey()`'s store and a property of `<alta-journey>`), their `consent` is not shown, and their release is written
  right before the first step the person starts or answers (or at once when every step shown is already in place).
  Each step keeps its own plan card. A chart installed from a catalog always shows its `consent`.
- A need step the guide does not show keeps the binding the chart's rules give with no pick (the recommended candidate
  when nothing is connected). Answered with no question (rules 0, 3, 4 of `bind`), the release already holds it. Else
  (rules 5 and 6) the interface that shows the guide sends the step's `recommended` choice as its answer
  (POST /api/charts/answer, as a shown step would), once, when the beat's quest is open (not locked: the chart's
  release exists); `journey()` lists these answers (`binds`) and its store sends them. A value step it does not show
  keeps its `from` or its `default`; a required value with neither cannot be left out.
- A key of `steps` is a step id `only` names, or a generated step id one of its selectors can show on some machine:
  `steps.signin-need-codex.title` is valid next to `need:mind` even where the mind is bound to Claude.
- `steps.need-<id>.choices.<provider id>` rewords one provider; the ids are the providers of the need's kind inside its
  `accept`, on any machine. `steps.value-<id>.choices.<choice id>` and `steps.value-<id>.inputs.<value id>` reword a
  value's choices or its field. A provider added later shows with its own words in every guide.
- The answer of `consent`, `need-<id>` and `value-<id>` goes to the chart's release (POST /api/charts/consent,
  POST /api/charts/answer), never to the save; the step is done when its `chart` check passes. Done, a need with more
  than one provider, or a value, shows a **Change** control (the game's rail, `<alta-step-chain>`, `<alta-journey>`):
  it reopens the choice or the field and sends the new answer the same way, which rewrites revision 1 of the release
  while it is not Ready. After, a value changes with an upgrade, and a need's provider by a new revision whose plan
  the control shows before anything is written (POST /api/charts/change/plan, then the owner's yes, POST
  /api/charts/change; alta-chart §14). The words "· change" belong to the text renderers (`alta template`).
- The game and `journey()` match the selectors against the `selector` of the quest's steps as the server serves them
  (`beatShown`); nothing is inferred from a step id. `alta lint`, with the chart, reads the same install
  (`installPlan` of [`core/charts/plan.ts`](https://docs.altasystem.ai/reference/advanced/core-api/charts-plan), `renderable` of [`core/quests/from.ts`](/reference/core-api/quests-from)).

```json
{ "id": "wake", "kind": "quest", "quest": "core.wake",
  "only": ["part:base", "part:machine", "need:mind", "part:mind", "value:name"],
  "steps": {
    "need-mind": { "choices": { "claude": { "label": { "en": "A Claude subscription", "fr": "Un abonnement Claude" } } } },
    "value-name": { "title": { "en": "Name your assistant", "fr": "Nomme ton assistant" } } } }
```

The same keys apply to the `steps` of a beat of 0.2 (`say`, `scene`, `chapter`, `beat`): they name generated step ids.

### Locks

`only` chooses steps; it never passes over a quest's lock. A quest of the guide whose `requires` or act level is not
met is locked, and so are the steps the guide shows of it (`journey()`: state `locked`). A locked step is never the
current one, it counts in the steps still to do, and it says what comes first: the guide's title of the first step
still to do in each quest it waits for (`after`). The guide's path decides which requirements count:

- a quest it requires that a beat of this guide plays, or a skill such a quest gives, holds the lock until that beat
  is over (`beatDone`: the quest done, or every required step the beat shows done). A guide that leaves a step out
  (the film of `core.wake`) does not hold the next quest for ever;
- a quest it requires that no beat of this guide plays is not on its path and does not lock it: the interface that
  shows the guide stands for it (the game's own install and first launch, for an app that is already open);
- the act's or quest's `level` always holds (`after` is then empty: the step says it opens later).

In [`examples/journey/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/examples/journey/onboarding.json), `core.settle` and `core.hear` require `core.wake`: their steps are locked
until the guide's `wake` steps are done. `core.wake` requires `core.launch`, which this guide does not play: it is
open from the start.

### Already in place

A step the guide shows that is done by its own proof before the person did anything (Claude already connected when
the guide opens: its check passes on the first read) says so: `journey()` marks it `already`, and `<alta-journey>`
says "Already in place" ("Déjà en place, repris") in place of "Done". The interface's journey store decides it at its
first read of the server and keeps it while the step stays done. Never for a choice or a value (the person's own
answer), a step declared on the person's word, or a step proven by the mark of its own run (`seen`). Nothing in the
guide file changes: it is a word of the journey's state, not a field.

### A chart's install

A quest beat may play the generated install quest of any chart of the server's catalog, installed or not:
`"quest": "core.<chart>.install"` (the branch the server renders installs in; alta-chart §15), or
`"core.<space>.<chart>.install"` for its instance in a space other than `default` ([alta-spaces-0.1](https://docs.altasystem.ai/reference/advanced/specs/alta-spaces-0.1)
§5). Such a quest is not in the game file: the client asks for it with the game (`GET /api/game?install=<chart>,…`, or
`<space>/<chart>` for an instance of another space, at most 8, ids the catalog does not have left out), and the server serves it (`catalogInstall`, [`server/lib/releases.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/releases.mjs), rendered by [`server/game.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/game.mjs)): before the chart
has a release, rendered from the catalog for this machine, its `consent` first; the consent writes revision 1
(`POST /api/charts/consent`, as a `from` quest's does), and from then on the quest is the release's (`installedCharts`),
asked or not. A screen that asks its questions before one agreement sends that consent with `adding: true` first
(alta-chart §14, "Before the agreement"): the answers are kept and the chart is not installed until it is agreed to. A chart a `from` quest renders is installed by that quest instead: the game file shows no install quest for it,
but asked, the server serves it all the same, installed or not (the plan of its release: an upgrade drives it). `journey()`'s store asks for the charts its beats play (`guideInstalls`), and its proofs ask for the quest's chart
(`installQuestChart`, [`core/quests/from-chart.ts`](/reference/core-api/quests-from-chart)). An interface uses it to show "the plan" of a chart its system view
lists as available (alta-system-1, the row's action `{ chart, do: "install" }`): a guide of one beat over that quest.

```json
{ "schema": "alta.onboarding/0.3", "beats": [{ "id": "briefing", "kind": "quest", "quest": "core.briefing.install" }] }
```

The lint accepts the uid when it knows the chart (the build's catalog, or the charts checked in the same run) and the
file is 0.3; otherwise it stays an unknown quest, as in 0.2.

## 0.3 adds a step's own words

A line of `steps` (0.2: `scene`, `chapter`, `beat`) may also give the guide's own words for that step:

| Field | Type | Meaning |
|---|---|---|
| `title` | text (`{ "en": …, "fr": … }`, English required) | the step's title in this guide, in place of the quest's |
| `hint` | text | the step's hint in this guide, in place of the quest's |
| `lead` | text, English required | the sentence that opens the step's card in this guide, in place of the quest step's `lead` |

The quest is not changed: its own title, hint and lead stay for any other guide, and its checks, inputs and runs are the
same. An interface that is not the game uses this to say a step in neutral words.

```json
{ "id": "wake", "kind": "quest", "quest": "core.wake", "only": ["base", "name"],
  "steps": { "name": { "title": { "en": "Name your assistant", "fr": "Nomme ton assistant" } } } }
```

The same line may reword what the step offers and asks:

| Field | Type | Meaning |
|---|---|---|
| `choices` | object: choice id → `{ label?, hint? }` (texts, at least one of the two) | the words of the step's choices in this guide, in place of the quest's `label` and `hint` |
| `inputs` | object: input id → `{ label?, hint? }` (texts, at least one of the two) | the words of the fields the step asks (its `inputs`) in this guide, in place of the quest's `label` and `hint` |

Only words change. A choice keeps its id, its `host`, `off`, `resources` and `recommended`; a field keeps its kind, its
rules (`pattern`, `max`, `not`, …) and where it is saved. A choice or a field the guide does not name keeps the quest's
words. The answer saved is the same whatever words were shown.

```json
"steps": {
  "mind": { "choices": { "claude": { "label": { "en": "A Claude subscription", "fr": "Un abonnement Claude" } } } },
  "agents": { "inputs": { "slug": { "label": { "en": "Short name of the owner", "fr": "Nom court du propriétaire" } } } }
}
```

## Screens

`screens` (optional, RFC 0018) says how an interface draws the guide as a few screens instead of a list of steps: the
questions first, then one list of everything that is installed, agreed to once, then the install, which goes on by
itself and stops only where the person is needed. `<alta-setup>` of `@altasystem/ui` plays it.

```
Screens {
  questions: { id, title: Text, lead?: Text,
               when?: { step: StepRef, is: string[] },  asked only for these answers (RFC 0058)
               asks: { step: StepRef, heading?: Text, ideas?: string[],
                       machineIdeas?: true,                   the names its chart value proposes (RFC 0060)
                       when?: { step: StepRef, is: string[] },  asked on this screen only for these answers (RFC 0059)
                       switch?: { on, off },                  drawn as a switch under the question before it (RFC 0066)
                       downloads?: { choice, mb, here?: true }[],  what a choice downloads (RFC 0060)
                       off?: { choice, when: { step, is }, why: Text }[] }[] }[]  what an earlier answer rules out (RFC 0065)
  install:   { id, icon?: string, title: Text, why?: Text, steps: StepRef[],
               when?: { step: StepRef, is: string[] },  shown only for these answers
               asks?: Text,                             what it asks of the person, said beforehand
               optional?: { on: boolean, answer?: StepRef },
               size?: number (MB), disk?: number (MB), minutes?: number,
               saves?: { has: string, size: number }[],  what of `size` a machine that has it does not download
               models?: { has: string, size: number, memory?: number (GB) }[],  the AI it downloads, by memory (RFC 0067)
               there?: { title: Text, why?: Text },      its words when nothing is left to download (RFC 0067)
               background?: boolean,                      nothing waits for it (RFC 0051)
               ahead?: { after: StepRef, do: string, args: object } }[]   downloaded before its turn (RFC 0072)
  card?:     { icon?: StepRef, name: StepRef, kind?: StepRef, facts: { label: Text, steps: StepRef[] }[] }
  answers?:  { step: StepRef, is?: string, as?: StepRef }[]
  time?:     Text
}
StepRef = "<beat id>/<step id>"
```

- A question screen asks one step or a few that go together. A step whose answer leaves nothing to choose (a database
  when none is found on the machine) is not shown.
- A question with `when` waits for the answer of a question asked before it. With another answer, or when that one is not
  asked itself, its steps are neither asked nor done, and what its own answer would bring is left out.
- One of the questions of a screen may have its own `when` (RFC 0059): the hour of what a switch of the same screen turns
  on. `machineIdeas` proposes, under a text, the names the chart's value reads on this machine; `downloads` says on a
  choice what it downloads, or that it is there already (`here`) (RFC 0060).
- `switch` draws a question of two choices as one switch, with the words of its step: `on` is the choice a yes gives,
  `off` the other one, which is what is proposed. It goes with `when`: the option appears under the answer that brings it,
  and nothing is asked, kept nor sent for another one.
- `off` greys a choice while an earlier answer is one of `is`, with its reason (RFC 0065): it is neither picked nor
  proposed, and an answer given before no longer counts.
- An install line names the programs it installs. Its steps run in the guide's order; `size` and `minutes` are
  estimates, used for the total and the progress. `size` is what is downloaded; `disk` (optional, RFC 0099) the room it
  takes on the disk once installed, when it is more. Both totals are said before the install.
- `optional` draws a switch: `on` is what is proposed, `answer` the boolean step that gets the yes or no. Without
  `answer`, a no leaves the line's steps out.
- `card` is what is being made, drawn beside the questions and filled in by the answers.
- `answers` gives an answer with no question: a fixed one (`is`), or the one given to another question (`as`). A
  question that no screen shows and that has no such answer is asked when the install reaches it.
- `saves` (optional) names the programs and local AI models of a line that the machine may have already (`HOLDS` of
  [`core/platform`](https://github.com/altasystem-ai/alta/tree/main/core/platform), read as `host.holds`): their share of `size` is left out of the total and of the time left.
- `models` (optional, RFC 0067) is the local AI model a line downloads when it depends on the memory of the machine: from
  the most memory to the least, the first whose `memory` the machine has, the last one without `memory`. It says the size
  and what the machine may have already, so it goes without `size` and `saves`.
- What a line brings, a later line that `saves` the same does not download again. When all of what a line `saves` is there
  already or comes with a line before it, it says the words of `there` (optional, RFC 0067) in place of its own.
- The line a run belongs to says what it does and how far it is. A download the install waits for stands on the line of
  what waits for it, never on one in the background.
- `background` (optional, RFC 0051) marks a line nothing waits for, such as a large model that only sorts the memory. An
  interface stays on the install until every other line is done, then opens the app; the lines in the background go on
  behind, under the same agreement, and the person is told when one needs them. They are the last lines of the guide.
- `ahead` (optional, RFC 0072) is what a line downloads before its turn, beside the lines being installed: `do`, an
  executor that only downloads (`model.pull`, `module.download`), and its `args`, once the step `after` of a line before
  it is done. It starts under the agreement given for the whole install. One thing is installed at a time, always: the line's own
  steps run in their turn and find the files there. An interface starts nothing ahead on a slow network (under 180 MB a
  minute, as seen so far), since what comes first would wait longer. Each line shows its own progress. A download that
  fails is tried again, then left to the line's own steps; it never stops the install. The server keeps it going when the
  page is closed, and the page opened again follows it.
- An install agreed to is kept in the server's save until it ends (`answers.going.<chart>`: when, then the charts it
  installs), so it goes on by itself when the app is opened again. Once only the lines in the background are left it says
  so (`behind`): the machine's document says it too (`setup.behind`, [alta-system-1](https://docs.altasystem.ai/reference/advanced/specs/alta-system-1) §3c), and the
  interface carries on with them and shows how far they are. An install left for seven days before that is agreed to again.
  What it saw of the network is kept beside it (`answers.network.<chart>`: MB downloaded, minutes it took), so the time
  left starts from the speed seen when the app is opened again. The page keeps what it showed last (its percentage, and
  a step stopped on a choice only the person can make): opened again, the percentage does not go back, and the choice is
  asked at once, without running the step again to ask the same.
- `screens.beats` (optional), `{ id, when: { step, is } }`: a beat one answer brings (a chart required for that answer
  only). With another answer, none of its questions, lines or steps is asked, listed or done.
- `screens` names steps the guide plays; it runs nothing and grants nothing. The single agreement holds for the charts
  the interface ships itself (`shipped`): any other chart's `consent` is shown first, with everything it asks for.
- A sign-in or a key that an answer brings (a `signin-…` step of an install line whose `when` names that question) is
  asked right after that question, on its own screen, so the install has nothing left to wait for but a window of the
  system. The question says so before it is answered, in the words of the line's `asks`: what is downloaded, what opens.
  Its program is installed first when it is missing. One that cannot be made yet (its program comes with the install)
  is asked when the install reaches it.

## Validation

`checkOnboarding` refuses, in addition to the rules of 0.2 (rule ids of `alta lint` in brackets):

1. `only`, or a step's `title`, `hint`, `lead`, `choices` or `inputs`, in a file that declares 0.1 or 0.2
   (`onboarding.v3-field`);
2. `only` on a beat that is not a `quest` beat, empty, with a value that is neither a step id nor a selector (an
   unknown kind such as `step:x`, an ill-formed id such as `part:Base`), or naming a step twice (`beat.only`);
3. a key of `steps` that is not in `only` and that none of its selectors can show: a line for a step the guide never
   shows (`beat.only`);
4. with `opts.game`: a step id that is not a step of the beat's quest (for a quest with `from`: one of its own steps,
   or a generated step of what its `from` names), or steps out of the quest's order (`beat.only`);
5. with `opts.game`: a selector on a beat whose quest has no `from`, or naming something its `from` does not name;
   with the chart (`opts.charts`), a required value of the `from` with neither `from` nor `default` that `only` leaves
   out, and a `steps` key for a generated step the beat's selectors cannot show on any machine (`beat.only`);
6. a step's `title` or `lead` that is not a text with English (`beat.step-title`).
7. a step's `choices` that is not an object of choice ids, a choice with neither `label` nor `hint`, a key other than
   those two, or a value that is not a text; with `opts.game`, an id that is not a choice of that step of the beat's
   quest; with the chart, on a need step, an id that is not a provider of the need's kind inside its `accept`
   (`beat.step-choice`);
8. the same for `inputs`, against the step's `inputs` (on a value step, the value's id) (`beat.step-input`);
9. on a beat whose `only` names a selector or a generated step, a `hint` in `steps.consent`: the chart's consent keeps
   its own, the list of what the chart asks for (`beat.consent-hint`);
10. `screens` in a file that declares 0.1 or 0.2, with no install line, an id missing or repeated, a question asked
   twice, a line in the background before one that is not, an `ahead` whose executor does more than download, or naming something that is not a step of a quest beat of the guide
   (`onboarding.screens`).
