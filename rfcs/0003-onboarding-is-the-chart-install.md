# RFC 0003: The onboarding is the install of the chart `alta-os`

| | |
|---|---|
| State | accepted (decided by the owner on 2026-12-07) |
| Format | `alta.chart/0.1`, `alta.quests/0.3` and `alta.game/0.3`, `alta.onboarding/0.3`, the check `chart` (all unreleased: changed in place) |
| Issue | none (accepted by the owner's rule for this phase: no human review of format changes) |
| Authors | the maintainers |

## Problem

The first chart of every world, `alta-os` (`engine/chart.json`), declares its parts, its needs (`mind`, `channel`),
its proofs and its repairs, and `chartToQuests` (`core/charts/quests.ts`) turns any chart into an install quest:
consent, sign-ins, parts, proofs. The onboarding does not use it. The quests `core.wake` and `core.settle` of
`content/branches.json` are written by hand: they redo the choice of the mind (three choices copied from the
provider table), the sign-ins (`signin-claude`, `signin-codex`), the bind into the runtime (`connect-claude`,
`connect-codex`), the local model (`local-model`), and one action step per part (`setup.alta-apply { part }`).

So the most important install of the product goes by a path no other chart uses, and the two copies already
disagree:

| Subject | The chart and the provider table | The hand-written quest |
|---|---|---|
| disk for a local mind | the provider row | `10Gi` written in the choice and in `local-model` |
| the agents' channel | `need:channel` (the player's binding) | `"channel": "none"` at one time, then the bound word |
| where the choice is kept | `owner.mind`, read by `bind` | `answers.wake.mind`, a key of the game's save |
| the name of the main agent | nothing in the chart | `answers.wake.name` and the executor `setup.daemon-name` |
| the memory's embeddings | the part's own `args` | repeated in the step |

A journey (`alta.onboarding/0.3`, RFC 0002) that shows these steps must list hand-written step ids
(`signin-codex`, `connect-codex`, `local-model`, …): a new mind provider means editing the quest and every journey.

## Proposal

### 1. What changes, in one paragraph

The action steps of `core.wake` and `core.settle` come from `chartToQuests(alta-os)`: its consent, its needs, its
values, its sign-ins, its parts, the bind of its mind, its ready proofs, its main agent. The two quests keep only
words (titles, hints, the guide's lines, the film) through the text replacement of alta-chart §15: same step ids,
words only, never a step removed. A quest says which share of the chart it renders with a new field `from`. A journey
names parts, needs and values (`part:machine`, `need:mind`, `value:name`) instead of hand-written steps, so a new
provider needs no quest and no journey edit. The install writes the release of `alta-os` (values, bindings) like any
chart install; the onboarding keeps no copy: `answers.wake.*` goes away, and the player's choice of mind lives in one
place, `owner.mind`.

### 2. The generated steps and their ids

`chartToQuests(chart, o)` renders every chart, `alta-os` included. Its step ids are a contract: a fragment of words
(alta-chart §15, `quests/*.json`), a `from` quest (section 4) and a journey (section 6) name them. The ids are:

| Step id | Kind | One per | What it is |
|---|---|---|---|
| `consent` | `choice` | chart | "What this asks for": capabilities, risk, locality and services, one line per need binding; choice `agree` |
| `requires-<chart id>` | `check` | missing entry of `requires.charts` | `chart { id, version? }`: that chart is installed first |
| `need-<need id>` | `choice` | need of the chart (new) | the provider the need is bound to (below) |
| `value-<value id>` | `choice` or `action` | value of the chart (new) | what the owner chooses for that value (below) |
| `signin-<sign-in id>` | `action` | sign-in of the chart whose `when` holds | runs its `use`, proven by its `proof` |
| `signin-need-<provider>[-<suffix>]` | `action` | sign-in of a bound provider not connected yet | the sign-ins of the provider's row: `signin-need-claude`, `signin-need-codex`, `signin-need-telegram`, `signin-need-telegram-pair` |
| `signin-need-<need id>-site-<n>` | `manual` (`human: external`) | site of a browser need | sign in to that site in the bound browser (alta-chart §4a) |
| `part-<part id>` | `action` | part whose `when` holds | its executor, its plan card, its `proof` |
| `part-bind-need-<need id>` | `action` | mind need bound to a provider signed in to (`claude`, `codex`) | `runtime.bind { kind: "mind", provider: "need:<id>" }`, proven by `model { mind }` |
| `part-main` | `action` | chart of kind `system` with `main` (new) | `agent.render` of the runtime's main agent with its name (section 8), proven by `identity`, undone by the adapter |
| `ready-<n>` | `check` | proof of `proofs.ready` whose `when` holds, from 1 | the chart works; a chart with none: one `chart { id }` |

The sign-in ids of a provider are the ids of its row (`need-claude`, `need-telegram-pair`), so they are per
provider, not per need: two needs bound to the same provider share its sign-in steps. A step id is the same on every
machine; which steps exist depends on the machine and the bindings.

**The need step** `need-<id>` (new). A `choice` whose choices are the candidates of the need on this machine (rule 1
of `bind`, alta-chart §4a), recommended first (`prefer`, then the table's order). Each choice id is a **provider
id** (`claude`, `codex`, `local`, `telegram`, `world`, …); its words are the provider's (`phrase`, a hint from the
row), its `resources` and `off` come from the row, never from a quest. How it shows follows the rule of `bind`:

| Rule of `bind` | The need step |
|---|---|
| 0 (the player's own pick), 4 (the player's default of the kind) | answered with no question; it shows the binding line ("will think with your Claude subscription") and "change" when there is more than one candidate |
| 3 (one candidate) | answered with no question; the line, no "change" (an opt-in provider that is not the default is asked instead) |
| 5 (another candidate connected) | asked, that candidate preselected |
| 6 (nothing connected) | asked, the recommended candidate preselected |
| 2 (none) | no need step: the chart is greyed with its reason (`Blocked`, `NeedUnmet`) |

An optional need with no candidate has no step. Answering the step (or "change") renders the fragment again with the
new binding: the sign-ins and the bind part of the new provider replace those of the old one, with the same ids rule.
The step is proven by `chart { id: "<chart id>", need: "<need id>" }` (section 7).

**The value step** `value-<id>` (new). One per value whose `when` holds, in the order of `values`:

- a value of kind `choice` is a step of kind `choice` with the value's choices (ids, words, `recommended`,
  `resources`, `host`, `off`); a `boolean` value is a `choice` with the choices `true` and `false` (words "Yes" /
  « Oui », "No" / « Non »);
- any other kind (`text`, `email`, `path`, `number`) is a step of kind `action` with **no `run`** and one input whose
  id is the value id, with the value's kind and rules (`min`, `max`, `pattern`), its `label` and `hint`;
- the step's title is the value's `label`, its hint the value's `hint`;
- the answer goes to the chart's release (section 7), never to `Save.answers`: the step and its input carry
  `saves: "values.<id>"`, a form of `saves` that only a generated step has;
- a value whose `from` (`answers.<key>`, `owner.<key>`) gives an answer that passes the value's rules is written at
  the consent: its step is answered with no question, shows the value, and offers "change" (the same rule as a need).
  This is how a name, a language and a timezone the engine detected from the Mac are confirmed, never asked again;
- the step is proven by `chart { id: "<chart id>", value: "<value id>" }`.

A secret is never a value (alta-chart §4): a secret the install needs stays an input of the step that uses it.

### 3. The order of the generated steps

`chartToQuests` gives one order, used by the generated quest and by every `from` quest:

1. `consent`, then the `requires-<chart>` steps;
2. the parts in install order (`requires` first, then the order of `parts`); right before a part, the steps it waits
   for that are not placed yet, in this order:
   - the need step of each need the part requires (`need:<id>`) or names in its `args`, then the sign-ins its
     provider generates (`signin-need-…`, the site steps), then `part-bind-need-<id>`; the generated sign-ins and the
     bind part also wait for the other requirements of that part (so a mind is bound into the runtime only once the
     part that installs the runtime is done);
   - the chart's own sign-ins the part requires (`signin:<id>`);
   - the value step of each value the part's `args` reference (`"$<id>"`);
   - `part-main` is placed like a part that requires what `main.requires` names (for `alta-os`, `mind`): right
     after that part, preceded by the value step of the value `main.name` references;
3. the need, sign-in and value steps not placed yet, in the chart's order;
4. the `ready-<n>` steps.

Today the sign-ins all come before the parts; this order replaces it (no chart is released). For `alta-os` it gives
`consent`, `part-base`, `part-machine`, `need-mind`, `signin-need-claude` (or codex), `part-bind-need-mind`,
`part-mind`, `value-name`, `part-main`, `part-memory`, `need-channel` (bound to `world` by `prefer`, section 7), the
channel's sign-ins when another provider is picked, `value-slug`, `part-agents`, `part-map`, `part-modules`,
`value-display-name`, `value-language`, `value-timezone`, `ready-1`, `ready-2`, `ready-3`, given that the part `mind` requires `need:mind` and `agents` references `$slug` (section 9).

### 4. A hand-written quest that renders a chart: `from`

A new optional field of a quest (`alta.quests/0.3`, `alta.game/0.3`):

```
from?: {
  chart: string          the id of a chart the game knows: one of the build's catalog, or a chart of the same pack
  parts?: string[]       part ids of the chart
  signins?: string[]     sign-in ids of the chart (its own `signins`)
  needs?: string[]       need ids of the chart
  values?: string[]      value ids of the chart
  ready?: true           this quest ends with the chart's ready proofs
}
```

With `from`, the quest keeps its own `uid`, `id`, `act`, `giver`, `main`, `title`, `summary`, `quote`, `why`, `ask`,
`requires`, `reward`, `support` and `type` (a quest of any type may have `from`); **its action steps come from the
chart**. It still has a `steps` list, which may be empty (`[]`) when it has no own step and gives no words.

**A generated id** is `consent`, `ready-<n>` (`n` from 1), or one of the prefixes `requires-`, `need-`, `value-`,
`signin-`, `part-` followed by an id (`isGeneratedStepId`, `core/quests/standard.ts`). In a `from` quest these
prefixes are reserved: an own step cannot use them, and an entry that uses them is a text replacement (below).

Its steps are, in this order:

1. its **own steps**: the entries of `steps` whose id is not a generated id. They act on nothing: no `run`, no
   `inputs`, no `choices`, no `saves` (a `check` such as `seen { key: "trailer" }`, or a `manual` moment). They come
   first, in their order;
2. the **generated steps** of what it names, in the order of section 3:
   - a part: `part-<id>`;
   - a need: `need-<id>`, the sign-ins its provider generates, its site steps, `part-bind-need-<id>`;
   - a value: `value-<id>`, and `part-main` when `main.name` references that value (section 8); when `main.name` is
     a Text and references no value, `part-main` goes with the quest that carries the consent;
   - a sign-in: `signin-<id>`;
   - `ready: true`: the `ready-<n>` steps;
   - the quest that carries the consent (rule `quest.from-order` below): `consent` and the `requires-<chart>` steps.

An entry of `steps` whose id is a generated id (`need-mind`, `part-machine`, `signin-need-claude`) is a **text
replacement**, as a fragment in a chart's `quests/` is (alta-chart §15): it gives words only, and needs no `kind`.
The words it may give: the step's `title`, `hint`, `ask`; `choices: [{ id, label?, hint? }]` with ids of the
generated step's choices (for a need step, provider ids); `inputs: [{ id, label?, hint? }]` with ids of its inputs.
It may name a step that does not exist on this machine (`signin-need-codex` when the mind is bound to Claude): it then
changes nothing. It may not name a step that its `from` renders on no machine (`part-memory` in a quest whose `from`
does not name `memory`): that is a typo, refused by `quest.from-step`. "On some machine" covers:

- for a need it names: `need-<id>`, `part-bind-need-<id>`, `signin-<sign-in id>` for every sign-in of every
  candidate provider of the need (its kind, inside its `accept`, opt-in providers included), and
  `signin-need-<id>-site-<n>` for each site of a browser need;
- for a value it names: `value-<id>`, and `part-main` as above;
- for a part or a sign-in it names: `part-<id>`, `signin-<id>`; for `ready`: `ready-1` up to the number of ready
  proofs (at least one);
- on the quest that carries the consent: `consent`, and `requires-<chart>` for each chart of `requires.charts`.

The choice ids a replacement may reword are the step's: for a need step, the candidate providers above; for a value
step, the value's choices (`true` and `false` for a boolean); for `consent`, `agree`. Its input ids: the value id on
the step of a value of another kind; on any other step, those of the step as the chart renders with no machine given.

**What "cannot remove a step" means.** Whatever words a quest gives:

- every step generated for what `from` names is in the quest: a part comes with its step, a need with all the
  sign-ins and the bind its provider brings, `ready` with every ready proof;
- every part, sign-in, need and value of the chart is named by exactly one quest of the game whose `from` names that
  chart, and `ready` by exactly one, once any quest names the chart: the quests together install the whole chart;
- a replacement changes words only: never the `kind`, the `run`, the `check`, the `when`, the `host`, an input's kind
  or rules, a choice's id, `resources` or `off`;
- the `consent` step keeps its hint (what the chart asks for, its risk, its network lines, its binding lines): a
  replacement may change its title only;
- the plan card of each part is the executor's (`core/runs/card.ts`), never the quest's: what runs is shown in the
  executor's words whatever the step's title says.

A quest without `from` is unchanged. A chart that no quest names is installed by its generated quest
(`<branch>.<chart id>.install`), as today.

**When the chart cannot be installed here** (alta-chart §15: unsupported host, unmet need), a `from` quest has no
generated step: it is shown with the chart's condition and reason (`Unsupported`, `Blocked`), never as done. The
renderer (`expandFrom`, `core/quests/from.ts`) keeps the quest's own steps and sets `fromBlocked: { reason, detail }`
on the quest it serves: `reason` is the condition reason `installability` gives (`OsNotListed`, `ArchNotListed`,
`HostedNo`, `NeedsMissing`, `ResourcesShort`, `NeedUnmet`), or `Unknown` when the server has no chart of that id;
`evaluate` shows the quest unavailable with it. `fromBlocked` belongs to the game the server serves, never to a file:
an author does not write it, and the schemas do not list it.

### 5. Example: `core.wake` and `core.settle`

```json
{ "id": "wake", "uid": "core.wake", "act": 1, "giver": "…", "main": true,
  "title": { "en": "…", "fr": "…" }, "reward": { "xp": 60 },
  "from": { "chart": "alta-os", "parts": ["base", "machine", "mind"], "needs": ["mind"], "values": ["name"] },
  "steps": [
    { "id": "film", "kind": "check", "host": "local", "check": { "type": "seen", "key": "trailer" },
      "title": { "en": "…", "fr": "…" } },
    { "id": "need-mind", "title": { "en": "Choose its mind", "fr": "Choisis son esprit" } },
    { "id": "value-name", "title": { "en": "…", "fr": "…" } }
  ] }

{ "id": "settle", "uid": "core.settle", "requires": ["core.wake"],
  "from": { "chart": "alta-os", "parts": ["memory", "agents", "map", "modules"], "needs": ["channel"],
            "values": ["slug", "display-name", "language", "timezone"], "ready": true },
  "steps": [ { "id": "part-memory", "hint": { "en": "…", "fr": "…" } } ] }
```

`core.wake` plays `film`, `consent`, `part-base`, `part-machine`, `need-mind`, `signin-need-claude` (or codex),
`part-bind-need-mind`, `part-mind`, `value-name`, `part-main`: it carries the consent (no other `from` quest of
`alta-os` comes before it), and the main agent has its name at the end of it. The step ids of the content
change as follows; the implementation renames them in `content/`, the universes and `examples/journey`:

| Before (hand-written) | After (generated) |
|---|---|
| `base`, `machine` | `part-base`, `part-machine` |
| `mind` (choice saved in `answers.wake.mind`) | `need-mind` (choices: provider ids; kept in `owner.mind`) |
| `signin-claude`, `signin-codex` | `signin-need-claude`, `signin-need-codex` |
| `connect-claude`, `connect-codex` | `part-bind-need-mind` (one id; its title names the runtime and the provider) |
| `local-model`, `mind-ready` | `part-mind` (the engine's part pulls the local model; see Known limit) |
| `name` (`setup.daemon-name`, `answers.wake.name`) | `value-name` then `part-main` (the release's value, rendered into the main agent, section 8) |
| `memory`, `agents`, `map`, `modules` | `part-memory`, `part-agents`, `part-map`, `part-modules` |
| the input `slug` of `agents` (`answers.settle.slug`) | `value-slug` |
| (none) | `consent`, `need-channel`, `value-display-name`, `value-language`, `value-timezone`, `ready-<n>` |

A guide line that differed per provider (`connect-claude`, `connect-codex`) becomes one line for
`part-bind-need-mind`; the step's own title names the provider.

### 6. What a journey names: parts, needs and values

`only` of a quest beat (`alta.onboarding/0.3`, RFC 0002) takes, besides step ids, **selectors** of what a `from`
quest renders:

| Entry of `only` | Shows |
|---|---|
| `"<step id>"` | that step (as in RFC 0002) |
| `"part:<id>"` | `part-<id>` |
| `"need:<id>"` | `need-<id>`, the sign-ins its provider generates, its site steps, `part-bind-need-<id>` |
| `"value:<id>"` | `value-<id>`, and `part-main` when `main.name` references that value |
| `"signin:<id>"` | `signin-<id>` |
| `"ready"` | every `ready-<n>` |

- A selector is allowed only on a beat whose quest has `from`, and only for something its `from` names. `ready` is
  always the selector, never a step id; the id after `part:`, `need:`, `value:` or `signin:` follows the chart's id
  grammar (`[a-z][a-z0-9-]{0,31}`); any other entry with a `:` is ill-formed (`beat.only`).
- **What a selector shows is the chart's to say.** Each step `chartToQuests` generates carries `selector`, one string:
  the selector it comes with (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`), computed with
  the order of section 3 from the chart and its bindings. A selector of `only` shows the steps of the quest whose
  `selector` it is; nothing is read from a step id. A sign-in that two needs share (section 2) comes with the need that
  places it, and shows under that need's selector. Only a generated step has `selector` (rule `step.selector`).
- The order rule of RFC 0002 holds on what the selectors expand to: in the quest's order.
- When `only` shows a generated step of the quest that carries `consent`, `consent` is shown too, listed or not: a
  guide never skips what the chart asks for. This holds for a quest with `from`, once `only` shows another generated
  step; the `requires-<chart>` steps are not added with it.
- A need step a guide does not show keeps the binding `bind` gives with no pick: rules 0, 3, 4 and 5 as they are, and
  rule 6 binds the recommended candidate. A value step a guide does not show keeps its `from` or its `default`; a
  required value with neither cannot be left out (`beat.only`).
- A key of `steps.<id>` is a generated step id the selectors can show on some machine:
  `steps.signin-need-codex.title` is valid next to `need:mind` even where the mind is bound to Claude.
- `steps.need-<id>.choices.<provider id>` rewords one provider; the ids are the providers of the need's kind (inside
  its `accept`), on any machine. `steps.value-<id>.choices.<choice id>` and `steps.value-<id>.inputs.<value id>`
  reword a value's choices or its field. A provider added to the table later shows with its own words in every
  journey; nothing is edited.

```json
{ "id": "wake", "kind": "quest", "quest": "core.wake",
  "only": ["part:base", "part:machine", "need:mind", "part:mind", "value:name"],
  "steps": {
    "need-mind": { "choices": { "claude": { "label": { "en": "A Claude subscription", "fr": "Un abonnement Claude" } } } },
    "value-name": { "title": { "en": "Name your assistant", "fr": "Nomme ton assistant" } } } }
```

The same selectors and keys apply to the `steps` of a 0.2 beat (`say`, `scene`, `chapter`, `beat`): its keys name
generated step ids.

### 7. One place for each answer

- **The release.** The install of `alta-os` writes its release record like any chart install (alta-chart §14):
  `values` and `bindings`, with no copy in the game's save. The record is written at the `consent` step (revision 1,
  reason `install`), before any part runs; each value step and need step writes its answer into it; its condition is
  the worst of its parts and proofs (so `NeedsInput`, then `Planned` and `Running`, then `Ready`). Until the release is
  `Ready`, "change" rewrites revision 1; after, a value changes with an upgrade and a need's provider with a new
  revision of reason `change`, by plan then agreement (alta-chart §14, "A provider changed after Ready").
  Either way, a part is applied with inputs and is up to date only while they hold: its `part` proof lists the needs
  it is applied with (`inputs`, alta-chart §11), the engine's marker keeps what it was applied with, and a part whose
  inputs differ from the release's bindings fails its proof. So the plan of a change (before Ready, and the replan of
  a new revision after) runs again exactly the parts whose inputs differ, with this one comparison.
  A part reads its `"$<id>"` arguments and its `need:` words from the release.
- **The player's choice of a provider.** For a chart of kind `system`, the answer of `need-<id>` is the player's
  default of that kind: it is kept in the owner profile (`owner.mind`, `owner.channel`), the place `bind` reads by
  rule 4 and `from: "owner.<key>"` reads. The owner profile stays the engine's answers file
  (`~/.config/alta/onboarding.json`): `owner.mind` is its key `model` (`local`, `claude`, `codex`; read back from `default_model` when `model` is absent),
  `owner.channel` its key `channel` (`telegram`, `none`; an answer the engine's answers check accepts), read
  through `ownerFromAnswers`; one place, no second file, and the release records the binding it was installed with (§14). For any
  other chart, it is that chart's own pick (`picked`, the "change" of the consent step), kept in its release's
  `bindings`.
- **The channel.** `alta-os` says `"needs": { "channel": { "prefer": ["world"] } }`: during the onboarding the
  channel is the game's own inbox, recommended and preselected; the Telegram quest "changes" it later.
- **Gone.** `answers.wake.mind`, `answers.wake.name`, `answers.settle.slug` and every `{ "answer": "answers.wake.*" }`
  in a step's `when` or `run.args`. Nothing reads them, nothing writes them.
- **The check `chart`** gains two parameters, read only, from the release record only:
  `chart { id, value }` passes when the record holds a value for that value id that passes its rules;
  `chart { id, need }` passes when the record holds a binding for that need (for a `system` chart, the owner profile's
  default of its kind counts). With neither, `chart { id, version? }` is unchanged. They return no value, only
  pass or fail.

### 8. The main agent

A runtime already has its main agent (OpenClaw's `main`): a chart never creates nor removes it. Only a chart of kind
`system` describes it, with a new field:

```
main?: { name: Text | "$<value id>", requires?: string[] }      only on kind system; a closed object
```

- `name` is the main agent's name: a Text, or a reference to **one** value of kind `text` (`"$name"`). The object is
  closed and has `name` and `requires` only for now; it is written so that it can later take `model: "need:mind"` without a break.
- `main` generates one part, `main` (step `part-main`), as a bound need generates `part-bind-need-<id>`: the bound
  runtime's `agent.render` of the main agent with its name (RenderInput `name`, alta-runtime §3), proven by
  `identity`, undone by the adapter (the name it had before). It requires what `main.requires` names: the chart says
  which of its parts creates the main agent (for `alta-os`, `mind`: the runtime's main agent exists once a mind is
  set), with the shape and rules of a part's `requires` (`chart.part-requires`, `chart.part-cycle`); the engine knows
  no part id of a chart. It comes right after the value step of the
  value `name` references. The name never waits for the part `agents`: `core.wake` names `values: ["name"]` and gets
  `value-name` then `part-main`. The OpenClaw adapter writes the name where the runtime keeps it (its identity, and
  the Name field of `IDENTITY.md`). The part id `main` is reserved in a `system` chart (`chart.main-kind`).
- The executor `setup.daemon-name` is removed everywhere (executors table, registry, quests, adapter, copy, SDK, MCP
  tools, examples, docs, tests). No `agent.rename` executor and no reduced `agents[]` entry replace it.
- `alta-os` declares `values.name` (kind `text`, `max` 40, label "Its name" / « Son nom »), and `slug`,
  `display-name`, `language`, `timezone` with `from: "answers.<key>"` (`answers.display_name` for `display-name`):
  the engine detects them from the Mac (`os_full_name`, `os_language`, `os_timezone` of
  `engine/scripts/install/alta-bootstrap`). It writes `"main": { "name": "$name", "requires": ["mind"] }`.

Rules: `chart.main-kind` (error): `main` on a chart that is not of kind `system`, or a part of its own with the id
`main`; fix: remove it, or describe the
agent in `agents[]`. `chart.main-name` (error): `name` that is neither a Text with English nor a reference to one
value of kind `text`; fix: `"name": "$<value id>"` with `"kind": "text"`.

### 9. The local voice

Transcribing voice notes on the machine is a **module chart**, `modules/local-transcription`, not a hidden step of
the engine (decided; implemented in another pull request):

- the chart requires `alta-os` (never the reverse); its part `model` downloads the speech-to-text model (pinned
  revision, checked against its sha256), its part `connect` runs `transcription.connect { provider: "local" }`;
- `transcription.connect` goes to the bound runtime's verb `bind { kind: "transcription", provider: "local" }` (ARI,
  alta-runtime §3): the adapter writes its own settings; Alta reads no runtime config path;
- the proof is the check `transcription { local: true }`: a local provider transcribes, and no online provider goes
  first;
- the runtime capability `transcription` says which runtimes can carry it (OpenClaw native; Hermes none, its `bind`
  refuses the kind with a reason);
- the quest `core.voice` starts with the step `local-transcription-ready` (run `transcription.connect`, check
  `transcription { local: true }`); when the model is missing, its plan card offers "Install it first", the module's
  install. No content file names an engine step or a runtime config path.

`core.voice` is not a `from` quest: what follows the install (talk mode, the microphone, a first word) acts, and a
`from` quest's own steps never act.

### 10. Known limits

**The local mind.** 
A mind bound to `claude` or `codex` is bound into the runtime by the generated part `part-bind-need-<id>`
(`runtime.bind`). A **local** mind has no such part: the runtime is set to the local model by the engine's part
`mind` (`setup.alta-apply { part: "mind", model: "local" }`) when it pulls the model, not by `runtime.bind`. On a
runtime other than OpenClaw the local mind therefore depends on that part, not on the adapter. A later change can move
it to `bind { kind: "mind", provider: "local" }` without changing any step id. Done since: every mind goes through
`part-bind-need-<id>` (`runtime.bind`), the local one included, proven by `model { mind: "need:<id>" }`; a new provider
makes the bind and the part `mind` steps to do again (alta-chart §4a, "What a binding adds").

**The runtime chart.** `alta-os` requires the chart `runtime-openclaw` (`requires.charts`). In this round the
behaviour stays: the part `machine` installs the runtime and writes the runtime chart's release, so the step
`requires-runtime-openclaw` is met once `part-machine` is done and never asks for a separate install. The lead for
later: a `requires-<chart>` step placed right before the first part that depends on that chart, instead of after the
consent.

### 10a. A hosted world

A hosted world loses nothing of `core.wake`:

- `alta-os` declares Linux next to macOS in `support.platforms` and `hosted: "ok"` in `support`;
- a part may carry `host?: HostCond` (the type of a step's and a choice's `host`, alta-game-0.3): it exists only on
  those hosts. The part `base` is `"host": "local"`;
- a part not shown on this host counts as satisfied for `requires`, like a part whose `when` does not hold;
- in a hosted world `core.wake` keeps `consent`, `need-mind`, the sign-ins, `part-bind-need-mind`, `part-mind`,
  `value-name` and `part-main`; the parts already in the hosted image are green by their proof.

Rule `chart.part-host` (error): a part's `host` that is not a `HostCond`, or a part whose `host` excludes every host
the chart's `support` lists. Fix: a host condition the chart supports. The tests run the generated quests on the
reference host `hosted-free` and `hosted-paid` of `REF_HOSTS` (`core/platform/platform.ts`); the check on a real
hosted world is done when World reopens.

### 11. What the old install window did, filed under the standard

The install window of the earlier Alta OS (`install/onboarding/app.html` and `server.py`) did ten things the
onboarding lost. Each is filed under the construct of the standard that says it. "Engine" says whether the engine
already does the work. "Here" is done by the implementation of this RFC. The other rows were decided by the owner on
2026-12-07 (17:42 and 17:54 UTC, the timing at 17:56 UTC): what is not required leaves the onboarding. "Before the
release" and "after the release" say when; [RFC 0005](0005-onboarding-options.md) writes the embeddings need, the
step "Options" and the two module charts. "Proposal" still waits for the owner and is not coded.

| # | What was lost | Construct | Engine | Status |
|---|---|---|---|---|
| 1 | Import a memory from a ChatGPT or Claude export (guide to `~/Downloads`); sources `notes` and `ai` of `core.memory` have no step | a part of a memory module chart (a value for the source, a `path` value for the export, an import executor) | no (only a read-only import of an Obsidian vault) | decided: a module chart `memory-import`, offered in the step "Options" at the end of the onboarding, with its own consent; after the release (RFC 0005) |
| 2 | Embeddings: local or cloud, with an OpenAI or Voyage key | a need `embeddings` of `alta-os` (a new need kind), its providers in the table, the part `memory` reading `need:embeddings` (RFC 0005; filed first as a value `embeddings`) | yes (`embeddings`, `embeddings_key`, `embeddings_provider` of `setup.alta-apply`) | decided: a need of `alta-os` of a new kind `embeddings`, local by default with no question, "change" for a cloud provider; before the release (RFC 0005) |
| 3 | The morning brief: its time and its contents read by nobody | a module chart: values `time` (`daily: "$time"`) and `topics`, an automation, a `need:mind` and a `need:channel` | partly (`workflow.install` gets the id only) | decided: a registry chart, outside the onboarding |
| 4 | Claude: a sign-in in the browser without a code, a proof by a real answer, "choose another mind" | a `ready` proof: `part { id: "mind" }` in `proofs.ready` (the engine's part `mind` succeeds only after one live turn answered, `oc_answers`); "choose another mind": the need step's "change"; the sign-in flow: a provider row | the live turn: yes; the browser flow without a code: no | here (the ready proof, "change"); proposal (the browser flow: not covered by the decision of 2026-12-07) |
| 5 | Name, language, timezone detected from the Mac and confirmed | values with `from: "answers.<key>"`, answered at consent with "change" (section 2) | yes (`os_full_name`, `os_language`, `os_timezone`) | here |
| 6 | 1Password for the keys (`core.backup/your-keys` has no effect) | a module chart with its sign-in, likely a provider of a new need kind (a secret store); RFC 0005 sketches it | no | decided: a module chart `secrets-1password`, offered in the step "Options" with its own consent; after the release (RFC 0005) |
| 7 | The block "This Mac" of the agents' `TOOLS.md` | a render name of agent text files (alta-chart §9, closed list), filled by the part `agents` | no | decided: in the System view, not in the onboarding |
| 8 | The update rule (`core.updates/your-rule` has no run) | a value of `alta-os` (`ask`, `auto`) read by a part, or a runtime setting through the adapter | partly (the answer `updates` exists, nothing applies it) | decided: a policy of the machine, `auto` or `ask`, after the release |
| 9 | Speaking an answer, and "step N of TOTAL" with tips | the voice: the module chart `local-transcription` (section 9); the position and the tips: the renderer (`<alta-journey>`, the guide's `steps.<id>.hint`), not a format | the voice: yes (with the module) | here (the voice); the position is a renderer matter |
| 10 | Google: the address prefilled, an expired access named, the connectors of Claude found | a module chart with a `signins` entry (the `account` check, its repair `signin.again`) and a value `from: "owner.<key>"` | partly (`account { service }` reads the state) | decided: outside the onboarding |

## Rules

New or changed rules of `alta lint` (SDK `rules.ts`, each with its fix and its errors-page anchor):

- `quest.from` (error): `from` that is not an object, with an unknown key, naming no part, sign-in, need, value or
  `ready`; a `chart` the game does not know; an id that is not a part, sign-in, need or value of that chart; an id
  twice. Fix: name ids of the chart, as in its `chart.json`.
- `quest.from-step` (error): an own step of a `from` quest with `run`, `inputs`, `choices` or `saves`; a replacement
  that gives anything but words (`kind`, `run`, `check`, `when`, `host`, an input's kind or rules, a choice's id,
  `resources`, `off`), a choice or input id the generated step does not have, or a hint on `consent`. Fix: keep the
  words, move an action into the chart.
- `quest.from-cover` (error, with the whole game): a part, sign-in, need or value of a chart named by no `from` quest
  or by two, or `ready` named by none or by two, once a quest names the chart. Fix: name it in exactly one quest.
- `quest.from-order` (error, with the whole game): a `from` quest whose steps wait for a step of another `from` quest
  of the same chart that it does not require (directly or through `requires`); more than one `from` quest of a chart
  that requires no other (the one that carries `consent`). Fix: add the quest to `requires`, or move the id.
  "Waits for" is read on the order of section 3 as the chart renders with no machine given (no host, no player's
  bindings): quest A waits for quest B when one of A's generated steps comes after one of B's. `consent` and the
  `requires-<chart>` steps are left out of the comparison: they follow the quest that requires no other.
- `env.charts` (warning): a quest has `from` and `alta lint` knows no chart. The charts it knows are those of the
  build's catalog (the chart folders of `modules/`, `agents/` and `engine/` of the repository, as the server offers
  them) and the charts checked in the same run, the latter first. With none, the rules that need the chart (the ids
  of `quest.from`, the steps of `quest.from-step`, `quest.from-cover`, `quest.from-order`) are not run, and this
  warning says so.
- Where these rules live: the shape of `from` and of its entries is checked by `checkGame` (`core/quests/standard.ts`);
  what needs the chart by `fromProblems` (`core/quests/from.ts`), which the SDK runs next to `checkGame`.
  `standard.ts` cannot import the chart renderer: `core/charts/chart.ts` imports `standard.ts`, and a module of the
  renderer reads `chart.ts` when it loads, so the import would make a cycle.
- `beat.only` (error, widened): a selector (`part:`, `need:`, `value:`, `signin:`, `ready`) on a beat whose quest has no
  `from`, or naming something the quest's `from` does not name; a required value with neither `from` nor `default`
  left out. Fix: name what the quest renders. Without the chart, `alta lint` checks the selectors' syntax and what
  `from` names only; which generated steps a selector shows, the keys of `steps` and their words are checked with the
  chart.
- `step.selector` (error): `selector` on a step of a file. Fix: remove it; the game sets it on the steps it generates.
- `beat.step-choice` (error, widened): on a need step, a choice id that is not a provider of the need's kind inside
  its `accept`. Fix: use a provider id.
- `step.saves` (error, widened): `saves: "values.<id>"` outside a step generated from a chart. Fix: an answer of the
  game is `answers.<key>`.
- `check.chart` (error, widened): `chart { id, value }` naming no value of that chart, `chart { id, need }` naming no
  need, or both. Fix: one of them, an id of the chart.
- `chart.main-kind`, `chart.main-name` (section 8), `chart.part-host` (section 10a).

## Compatibility

Nothing of these formats is released. There is **no migration** and no compatibility: no alias for the old step ids,
no reader of `answers.wake.*`, no fallback to the executor `setup.daemon-name`. The content, the universes, the
journeys, the examples, the tests and the docs move to the new ids in the implementation's pull requests. The schema
strings do not change.

## Security and privacy

- `from` adds no executor, no check that writes, no route: a quest renders a chart's own install and gives words. A
  pack cannot make a step act differently, hide the consent's hint, or skip a step of the chart (`quest.from-step`,
  `quest.from-cover`). Each part still shows the executor's own plan card before it runs.
- The release record holds values, never a secret (alta-chart §4). `chart { id, value | need }` returns pass or fail,
  never the value.
- Reuse is never invisible: a need or a value answered without a question shows its line and "change".
- The owner profile keeps provider ids only (`claude`, `world`), never an account or a model name.

## How it is shown

- The game plays `core.wake` and `core.settle` as before, with the generated steps in place of the hand-written
  ones: the plan cards are those of the parts, the mind choice lists the providers this machine can carry with their
  words, the bind step is titled "Connect OpenClaw to your Claude subscription" / « Brancher OpenClaw sur ton
  abonnement Claude ».
- A need or value answered with no question reads, for example, "Thinks with your Claude subscription · change" /
  « Pense avec ton abonnement Claude · changer », or "Timezone: Europe/Paris · change" / « Fuseau horaire :
  Europe/Paris · changer ».
- `<alta-journey>` and the game's guide show what the selectors expand to, in the journey's words.
- `alta template alta-os` prints the steps with their ids.

## Alternatives

- **Do nothing**: keep the hand-written quests and fix the copies one by one. The copies already diverge; every new
  provider means a quest and journey edit. Refused.
- **Generate `core.wake` whole** (the quest `core.alta-os.install`) and drop the hand-written quests: loses the film,
  the narrator, the split into two acts and the quest uids saves and journeys name. `from` keeps all of it as words.
- **One quest per chart, split by the journey**: a journey cannot carry the acts and rewards of the game. Refused.
- **Selectors as step ids** (`only: ["need-mind"]` meaning the need and its sign-ins): implicit, and a step id would
  mean two things. The selectors use the chart's own notation (`need:`, `signin:`).
- **Keep the mind choice in the save** (`answers.wake.mind`) and copy it into the owner profile: two places for one
  decision; refused by the owner.
- **A new step kind for a value**: the existing `choice` and an `action` with one input and no `run` say it.
- **A new check type for an answer of the install**: the check `chart` already reads the release record; two
  parameters say it.

## Implementation and examples

In the pull requests that follow this one (point 1 of the review, after the main agent and the local voice):

- `core/charts/quests.ts`: the need and value steps, the order of section 3, the release written at consent, `from`
  rendering and the text replacement (`withWords`), shared with a chart's `quests/` fragments;
- `core/quests/standard.ts` and `core/onboarding/onboarding.ts`: `from`, the selectors, the rules above;
- `server/`: the release written at consent, `values.<id>` answers, the owner profile written by a `system` chart's
  need step, the check `chart { value | need }`;
- `engine/chart.json`: the values and `main` (section 8), `requires: ["machine", "need:mind"]` on the part `mind`, the
  ready proof `part { id: "mind" }`, `needs.channel.prefer: ["world"]`, Linux and `hosted: "ok"` in `support`,
  `host: "local"` on the part `base`;
- `content/branches.json` (`core.wake`, `core.settle`), `content/onboarding.json`, `universes/*/onboarding.json`,
  `examples/journey/onboarding.json`: the new ids and the selectors;
- the SDK (`rules.ts`, `explain.ts`, `schemas.ts`), the JSON schemas (`npm run alta -- schemas`), the generated
  reference (`npm run docs:gen`), the pages `alta-chart-0.1`, `alta-game-0.3`, `alta-onboarding-0.3`,
  `runs-routes-checks`;
- tests: `tests/charts*.test.ts` (ids, order, need and value steps), `tests/onboarding.test.ts` and
  `tests/ui-journey.test.ts` (selectors), the e2e guide flows.

## Open questions

None.

## Changes during comment

- The rows of section 11 (2026-12-07, after acceptance): the owner decided what is not required leaves the
  onboarding (17:42 and 17:54 UTC) and the timing (17:56 UTC); each row that was "proposal" says its decision. The
  sign-in in the browser without a code (row 4) is not covered and stays a proposal.

- Implementation of the selectors (2026-12-07, after acceptance): the choices where this RFC was silent are written into
  section 6 and Rules: `ready` is always a selector and a selector id follows the chart's id grammar; each generated
  step carries `selector`, one string, and a sign-in two needs share shows under the need that places it; `consent`
  is added only in a `from` quest and only with another generated step, never the `requires-<chart>` steps; without
  the chart, lint checks the selectors' syntax and what `from` names only; the rule `step.selector`.

- Implementation of `from` (2026-12-07, after acceptance): the choices where this RFC was silent are written into
  section 4 and Rules: the generated-id prefixes are reserved in a `from` quest; a `from` quest keeps a `steps` list
  and may be of any type; a replacement may not name a step its `from` renders on no machine, and what "on some
  machine" covers; `part-main` with a Text name goes with the consent; `fromBlocked` and its reasons; how "waits for"
  is read; the charts `alta lint` knows and the warning `env.charts`; where the rules live.

- Review of the first draft (2026-12-07): the main agent's name no longer waits for the part `agents`: `main`
  generates `part-main`, right after `value-name` (sections 2, 3, 5, 8). The open questions are answered: the owner
  profile stays the engine's answers file (section 7); the channel prefers `world` (section 7); the runtime chart is a
  known limit (section 10); a hosted world keeps `core.wake` with a part's `host` (section 10a).
