# RFC 0005: Onboarding options: an `embeddings` need, a step "Options", two optional charts

| | |
|---|---|
| State | accepted (the owner's decisions D1 to D5 of 2026-12-07; the review of the draft, R1 to R8, on 2026-12-08) |
| Format | `alta.chart/0.1` (§4a a need kind and its providers, a field `suggests`, §15), `alta.game/0.3` (a generated step's `many`), `alta.quests/0.3` (`from.options`), `alta.onboarding/0.3` (the selector `options`), a check `embeddings`, the check `chart` (all unreleased: changed in place) |
| Issue | none (asked by the owner on 2026-12-07, after RFC 0003 §11) |
| Authors | the maintainers |

## Decided and proposed

The owner decided the points D1 to D5 below on 2026-12-07 (times in UTC, his words quoted). The review of the draft
(the coordinator, 2026-12-08) settled R1 to R8: they are not the owner's decisions, and each can be reopened.
**Everything else in this RFC is a proposal of its authors**. Each section title says which it is.

| | What | Status |
|---|---|---|
| D1 | **What is not required leaves the onboarding.** « les embeddings Cloud, le one password, la page mémoire… ça devait devenir des options de l'onboarding. One password, c'est pas obligatoire. L'import de la mémoire, c'est pas obligatoire. » (17:42 UTC) | **Decided** |
| D2 | **The embeddings are a need of `alta-os`**, of a kind to define: local by default with no question, "change" to switch to a cloud provider. « Et oui le découpage me va » (17:54 UTC, on the split put to him) | **Decided** |
| D3 | **1Password and the memory import are two separate module charts**, offered at the end of the onboarding in a step "Options" that can be skipped, each with its own consent. (17:54 UTC, same answer) | **Decided** |
| D4 | **Outside the onboarding**: the morning brief is a registry chart (« Le brief, pour moi, c'est pas dedans, c'est autre chose en dehors. C'est un chart », 17:42 UTC); the block "This Mac" goes to the System view; the update rule is a policy of the machine, `auto` or `ask`, after the release; the Google help is outside the onboarding (17:54 UTC). Not in this RFC | **Decided** |
| D5 | **The mechanism before the release, the charts after.** « Mécanisme avant, charts après » (17:56 UTC, decision card). Before: the need `embeddings` with its choice of provider (section 1) and the step "Options" (`suggests`, section 2). After: the charts `secrets-1password` and `memory-import` (section 3) | **Decided** |
| R1 | The kind's name is `embeddings`; its cloud providers are `openai` and `voyage` | **Decided (review)** |
| R2 | `many` is a field of a step, not a step kind | **Decided (review)** |
| R3 | `suggests` is for charts of kind `system` only | **Decided (review)** |
| R4 | The kind `secrets` stays out of this RFC: section 3 only sketches it | **Decided (review)** |
| R5 | A cloud key is a sign-in carried by the provider's row, flow `secret`; the program that keeps it is not a concept of the standard, beyond a tool name in `SIGNIN_TOOLS` | **Decided (review)** |
| R6 | No transition: the engine writes the new words in the same lot, nothing reads the old ones | **Decided (review)** |
| R7 | Changing the embeddings after `Ready` follows the path of changing the mind (PR #84); no second mechanism | **Decided (review)** |
| R8 | The answer of the step `options` after `Ready` is a named exception of `POST /api/charts/answer` (section 2) | **Decided (review)** |
| P | The field `default` and rule 4b, the check `embeddings` for the cloud providers, the shape of `suggests`, the rules, the sketches of section 3 | **Proposed** |

## Problem

RFC 0003 §11 listed what the old install window did and the onboarding lost. Two of those rows are options, not
steps everyone must take: the cloud embeddings and the memory import, plus 1Password. Today the standard has no way
to say either:

- **The embeddings are a literal.** The part `memory` of `engine/chart.json` says `"embeddings": "ollama"`. The
  executor `setup.alta-apply` already accepts `embeddings: ollama | cloud`, `embeddings_provider: openai | voyage`
  and a secret `embeddings_key`, but no chart can offer the choice: a `choice` value would pick a provider, which the
  standard refuses (`chart.need-instead`), and the key has no sign-in to live in.
- **A chart cannot offer another chart.** `requires.charts` installs a chart first, always. Nothing says "these
  charts go well with this one; the owner may add them now". An onboarding that wants to offer them must write a
  quest by hand, which RFC 0003 removed.

## Proposal

### 1. The need `embeddings` (the need and its default: decided, D2; the kind and its providers: R1; the rest: proposed)

**A fourth need kind.** `NEED_KINDS` becomes `mind`, `channel`, `browser`, `embeddings`. The id `embeddings` is its
own kind; `embeddings-<anything>` takes it, as for the others. No feature in this version (`NEED_FEATURES.embeddings`
is empty). Default `why`: "It needs a way to index its memory for search." / « Il a besoin d'un moyen d'indexer sa
mémoire pour la recherche. » What leaves the machine through a cloud provider: `files` (the text of the memory's
pages; `NEED_DATA.embeddings`).

**Its providers** (closed table, rows added to `PROVIDERS`, in recommendation order):

| Provider | Kind | Local | Service (hosts, account, data) | Sign-ins | Proof | Repairs |
|---|---|---|---|---|---|---|
| `ollama` | embeddings | yes; about 1 GB of disk for `qwen3-embedding:0.6b` | none | none | `embeddings { provider: ollama }` | `model.pull { model: qwen3-embedding:0.6b }`, `service.restart { id: ollama }` |
| `openai` | embeddings | no | OpenAI API (`api.openai.com`), paid, files | a key, flow `secret` (below) | `embeddings { provider: openai }` | `signin.again` |
| `voyage` | embeddings | no | Voyage AI (`api.voyageai.com`), paid, files | a key, flow `secret` | `embeddings { provider: voyage }` | `signin.again` |

The two cloud rows are those the engine already knows (`embeddings_provider: openai | voyage`); others (Mistral,
Cohere, Google) are left for later. A provider's id is unique across kinds: `openai` is the embeddings API with a key,
`codex` stays the mind through a ChatGPT sign-in.

**The key is a sign-in of the provider's row** (R5), as a mind's sign-in is Claude's or Codex's (RFC 0003 decision
2: a provider carries its whole connection): `need-openai` and `need-voyage`, `use: "signin.cli"`, flow `secret`,
with a tool of `SIGNIN_TOOLS` whose status command says a key for that provider is set (exit code only, the key never
read back). The key goes from the page to the owner's server, then on standard input to the program that keeps it, as
every `secret` flow does (alta-chart §5). The tool's name is the only place that program appears. The part `memory`
no longer takes `embeddings_key`.

**The proof** is the check `embeddings { provider }` (cheap, read only): the memory's configured embedding model
belongs to that provider, and for a cloud provider, a key is set (its content is never read). The check is being
added now in a separate pull request, limited to `ollama`, where it replaces the alive proof `embeddings-model` (which
read `model { mind: "local" }`, the runtime's default mind). Lot (a) extends it to `openai` and `voyage`.

**Local by default, with no question: a need's `default`.** A new optional field of a need:

```
Need { …, default?: "<provider id>" }     a candidate bound with no question when the owner has no default of the kind
```

It is a new rule of `bind`, between 4 and 5: **4b**, the need's `default` is a candidate and nothing of rules 0 to
4 applies: bound, no question; the step shows the binding line and "change". So a first install binds `ollama`
silently; an owner who later picked `openai` (rule 4, their default of the kind) is not asked either. It is a
candidate only if the machine can carry it: on a machine too small for the model, rule 5 or 6 asks.

**Why `prefer` is not enough.** `prefer` only orders the candidates and preselects one: under rule 6 the need step is
still asked (RFC 0003 §2), which is what `alta-os` wants for its channel (`prefer: ["world"]`, asked with the inbox
preselected), so making `prefer` bind with no question would remove that question from every chart that uses it.
`prefer` recommends (asked, preselected); `default` decides (bound, shown with "change"). Lot (a) writes this into
alta-chart §4a: `default` in the `Need` block with this sentence, rule 4b in "Binding", and the line "Defaults stay
out of the chart" narrowed to what it means (`reuse: "owner"`, `optional: false`, still warned by
`chart.need-default`).

**What changes in `engine/chart.json`:**

```json
"needs": { "mind": {}, "channel": { "prefer": ["world"] }, "embeddings": { "default": "ollama" } },
"parts": [ …, { "id": "memory", "do": "setup.alta-apply",
  "args": { "part": "memory", "embeddings": "need:embeddings" },
  "requires": ["machine", "mind", "need:embeddings"], … } ]
```

- The literal `"ollama"` goes; the part reads the engine's word of the bound provider. The executor's closed list for
  `embeddings` becomes `ollama | openai | voyage` (so `chart.ref-kind` holds), and `embeddings_provider` goes: the
  word says the provider. The engine's answers file keeps the key `embeddings`, with these three words; the engine
  writes them in the same lot, and nothing reads `cloud` (R6).
- The alive proof `embeddings-model` and the repair `pull-embeddings` leave the chart: the provider's row carries its
  proof and repairs, once per world, as for the mind (alta-chart §4a). `ollama-up` stays (it also serves a local
  mind). `models: ["qwen3-embedding:0.6b"]` moves to the `ollama` row.
- The owner profile gains `owner.embeddings` (the engine's answers key `embeddings`), written by the need step of a
  `system` chart (RFC 0003 §7).
- The consent line: "Alta OS will index its memory on this machine · change" / « Alta OS indexera sa mémoire sur
  cette machine · changer ». With a cloud provider, the generated service row and the locality line say what leaves
  the machine, as for a mind.
- Generated steps: `need-embeddings` placed right before `part-memory` (RFC 0003 §3), then `signin-need-openai` when
  a cloud provider is picked. In `core.settle`, `from.needs` gains `embeddings`.

### 2. A system chart suggests optional charts: `suggests` and the step "Options" (the step, skippable, each chart with its own consent: decided, D3; the shape: proposed)

A new optional field of a chart:

```
suggests?: [ { chart: string, why: Text } ]     kind system only; 1 to 8 entries
```

- `chart` is a chart id (`^[a-z][a-z0-9-]{1,40}$`), not this chart, not one of its `requires.charts`, no repeat.
- `why` says in one sentence what the chart adds. It is a chart text: it addresses nobody (`chart.texts-address`).

**The generated step `options`.** `chartToQuests` adds one step, id `options`, selector `options`, **after the
`ready-<n>` steps**: the required parts are `Ready` before it is shown.

- Kind `choice` with `many: true` (new, below): one choice per suggested chart **available in the catalogue and not
  installed yet**, in the order of `suggests`; its words are the suggested chart's `title`, its hint the entry's
  `why`. A chart the catalogue has but this machine cannot install is shown greyed with its reason (alta-chart §15),
  never picked.
- **No available chart, no step.** When no suggested chart is in the catalogue (or all are installed), the step is not
  generated at all: nothing to skip, no empty screen. This is the case at the release (D5), when no optional chart
  exists yet.
- **It can be skipped.** "Not now" / « Pas maintenant » answers with no chart. The step is done once answered,
  with any number of charts, zero included.
- **Nothing runs through it.** Each chosen chart is installed by **its own install quest**
  (`<branch>.<chart id>.install`), which the step unlocks: its consent, its sign-ins, its plan cards, its proofs. The
  step writes only the answer.
- The answer is kept in the release record of the suggesting chart, `options: string[]` (the chart ids chosen,
  possibly empty). The step is proven by `chart { id, options: true }`: the record holds an answer. It returns no
  value.
- **How the answer is written after `Ready`** (R8). `POST /api/charts/answer` answers 409 once the release is `Ready`,
  and the step comes after the ready proofs. One named exception of that route: the body `{ id, options: string[] }`,
  behind the capability `install`, accepted when the release is `Ready` and has no `options` yet. It writes only that
  list into the current `release.json`: no value, no binding, no new revision, no plan, and the revision's history
  record (never rewritten once `Ready`) and `valuesDigest` are untouched. Each id must be a chart of `suggests`
  offered by the step on this machine (else 400); a second answer is 409; a value or a need answered after `Ready`
  stays 409.
- A chart added to the catalogue after the answer does not bring the step back: it shows in the catalogue.

**`many`.** A new field of a step, `many?: true`, only on a generated `choice` step (today only `options`): the
answer is a list of choice ids. A file that writes it is refused (`step.many`). A renderer shows boxes and one button.

**`from` and the journeys.** `from` gains `options?: true`; `quest.from-cover` asks for it in exactly one quest once
the chart has `suggests`. A journey shows the step with the selector `"options"`, and rewords a chart with
`steps.options.choices.<chart id>`. For `alta-os`: `core.settle` names `options: true`, after `ready: true`.

```json
{ "id": "settle", "kind": "quest", "quest": "core.settle",
  "only": ["need:channel", "value:slug", "ready", "options"],
  "steps": { "options": { "title": { "en": "Add more now?", "fr": "En ajouter maintenant ?" } } } }
```

**`alta.system/1`.** No change to the document. The step `options` is never a todo (`releaseTodos` skips it): a
chart not chosen is not something left to do. A chosen chart, once installed, is a release like any other.

### 3. Sketches of the two charts (after the release, D5; all proposed)

**`memory-import`**, kind `module`, requires `alta-os`, locality `local`, privacy `personal`.

```json
"values": {
  "source": { "kind": "choice", "label": { "en": "The source", "fr": "La source" },
    "choices": [ { "id": "chatgpt", "label": { "en": "A ChatGPT export", "fr": "Un export ChatGPT" } },
                 { "id": "claude",  "label": { "en": "A Claude export",  "fr": "Un export Claude" } },
                 { "id": "obsidian", "label": { "en": "An Obsidian vault", "fr": "Un coffre Obsidian" } } ] },
  "path": { "kind": "path", "label": { "en": "The export file or folder", "fr": "Le fichier ou le dossier exporté" },
    "hint": { "en": "Usually in Downloads", "fr": "En général dans Téléchargements" } } },
"parts": [ { "id": "import", "do": "memory.import", "args": { "source": "$source", "path": "$path" },
  "undo": "archive", "proof": [ { "type": "memory", "source": "$source" } ] } ],
"proofs": { "ready": [ { "type": "part", "id": "import" } ] }
```

One action, `memory.import`, and its proof. What the standard cannot say yet:

- `memory.import` takes `source: obsidian` only: `chatgpt` and `claude` (their export archives) are new values of a
  closed list, and a new parser in the engine.
- No check proves an import. Proposed: `memory { source }`, read only: the memory holds pages from that source (a
  count above zero; never a page's content).
- An import is done once; a part is a desired state. Re-applying on an upgrade must not import twice (the executor
  skips what is there), and its sync (RFC 0004) has nothing to compare: `unknown`, health from the proof.
- `undo: archive` needs the pages imported to be tagged by the import, which the memory does not do today.

**`secrets-1password`**, kind `module`, requires `alta-os`. A sketch only (R4): the kind `secrets` is not part of
this RFC. What it brings to the standard: probably **a secrets
provider**, so that every key Alta keeps (a channel's token, the embeddings key, the backup's keys) goes to one store
the owner chose.

- A fifth need kind `secrets` (a later RFC), providers `keychain` (local, macOS; the default) and `1password` (local
  app, `op` CLI; opt-in, it reaches every item of the vaults it is given).
- A sign-in tool `op` (flow `tool-browser`: the 1Password app's own approval), status `op whoami`; proof
  `signin { tool: op }`.
- The chart's part makes `1password` the owner's default of the kind `secrets` (`owner.secrets`).

What the standard cannot say yet:

- A chart that is not `system` cannot set the owner's default of a kind; only a `system` chart's need step writes
  `owner.<kind>` (RFC 0003 §7).
- No part or executor reads a secret from a store: today a secret goes to the target program's own store, and the
  executors and the engine take it on standard input. A secrets provider means the engine and the adapter fetch it
  (`op read`), which is a change of alta-chart §5 and AGENTS.md §2, not only a chart.
- A need kind whose binding changes where other charts' secrets live is a widening for those charts (§8): how their
  consent shows it again is open.

## Rules

New or changed rules of `alta lint` (SDK `rules.ts`, each with its fix and its errors-page anchor), all proposed:

- `chart.need-kind` (widened): `embeddings` is a kind.
- `chart.need-default-provider` (error): `default` that is not a candidate of the need (its kind, inside `accept`), or
  `default` with `model`. Fix: a provider id of the kind.
- `chart.suggests` (error): `suggests` on a chart that is not of kind `system`; not a list, empty, or more than 8; an
  entry with a key other than `chart` and `why`; a chart id that is ill-formed, this chart, one of `requires.charts`,
  or twice; a `why` that is not a Text in English and French. Fix: as written. (warning): a suggested chart the
  catalogue does not have, when `alta lint` knows the charts (`env.charts`).
- `chart.texts-address` (widened): a `suggests` entry's `why`.
- `step.many` (error): `many` on a step of a file. Fix: remove it; the game sets it on the step it generates.
- `quest.from` (widened): `options: true` on a quest whose chart has no `suggests`. `quest.from-cover` (widened):
  `options` named by no quest or by two, once the chart has `suggests`.
- `beat.only` (widened): the selector `options` on a beat whose quest's `from` does not name it.
- `check.chart` (widened): `chart { id, options: true }` on a chart with no `suggests`, or with `value` or `need`.
- `system.todo-step` (widened): a todo whose step is `options`.

Schemas: `alta.chart` (`suggests`, a need's `default`, the kind `embeddings`), `alta.quests` and `alta.game`
(`from.options`, `many` refused in a file), `alta.onboarding` (the selector). The check `embeddings` in
`runs-routes-checks`. The generated reference (`npm run docs:gen`).

## Compatibility

- Nothing of these formats is released: they change in place, with no migration. A chart without `suggests` or an
  `embeddings` need is unchanged.
- Adding a need to a chart is a widening (§8): the upgrade of `alta-os` that adds `embeddings` shows the consent
  again. Rule 4b binds it to `ollama`, which its part already runs: the plan has nothing to do, and the consent line
  says nothing leaves the machine.
- Changing the provider after the release is `Ready` follows exactly the path of changing the mind (R7, the path (c)
  of PR #84): a new revision by plan, then the consent (alta-chart §14, "A provider changed after Ready"). No second
  mechanism: the need `embeddings` goes through it like the mind and the channel. The part `memory`'s plan card says that the memory is indexed
  again, and with a cloud provider that it costs money.

## Security and privacy

- `suggests` adds no executor, no check that writes, no route; the answer of `options` widens an existing route by
  one body that writes a list of chart ids only (section 2). The step `options` runs nothing: each chart keeps its
  consent, sign-ins and plan cards. A suggested chart is only a line until the owner opens its install.
- Only a `system` chart, of origin `alta`, may suggest: a community chart cannot push other charts into the
  onboarding.
- The cloud embeddings send the memory's text to the provider: the consent step's service row says it (`files`), and
  the default stays local with no question.
- The key of a cloud provider follows AGENTS.md §2: page, the owner's server, the standard input of the program that
  keeps it; never a value, never logged. The check `embeddings` never reads it.
- The release record keeps the chart ids chosen in `options`, never anything about them.

## How it is shown

- The consent of `alta-os` gains one line: "Alta OS will index its memory on this machine · change" / « Alta OS
  indexera sa mémoire sur cette machine · changer ». "change" lists the providers with their service rows.
- After the ready proofs, when at least one suggested chart is in the catalogue: a step "Options" with one box per
  chart (its title, the `why`), and "Not now". Each box chosen opens that chart's install quest, consent first.
- `alta template alta-os` prints `need-embeddings` and, when the catalogue has a suggested chart, `options`.

## Alternatives

- **A `choice` value for the embeddings** (RFC 0003 §11 row 2 as first filed): a value that picks a provider, refused
  by the standard (`chart.need-instead`); the key would stay a secret input of a part.
- **Ask the embeddings during the onboarding** (rule 6, recommended first): refused by D2 (no question).
- **`requires.charts` with `optional: true`** to offer a chart: `requires` says what must come first; it would install
  on the consent's yes, without the chart's own consent step at the end.
- **A hand-written step "Options" in `core.settle`**: the onboarding would know chart ids the chart does not; RFC 0003
  removed that path.
- **One boolean step per suggested chart** instead of `many`: as many questions as charts, and no single "Not now".

## Implementation and examples

The timing is D5: lots (a) and (b) before the release, each split into small pull requests; lot (c) after. The
engine part of (a) merges only once the engine tests (`zsh engine/tests/run.sh`) are green on macOS CI.

| Lot | What | Where | When |
|---|---|---|---|
| (a1) | The kind `embeddings`, its three rows and their sign-ins (flow `secret`), the need's `default` and rule 4b, alta-chart §4a as above, the check `embeddings` extended to `openai` and `voyage`; lint, schemas, docs | `core/charts/needs.ts`, `core/runs/signin.ts`, `server/checks/`, `packages/sdk`, `docs/standards/` | before the release |
| (a2) | The engine: the executor's closed list `ollama \| openai \| voyage`, `embeddings_provider` and `embeddings_key` removed from the part, the new words written; `engine/chart.json` reads `need:embeddings`; `core.settle` names the need. **Green engine tests on macOS CI before it merges** | `engine/`, `core/runs/executors.ts`, `server/exec/alta.mjs`, `content/branches.json` | before the release |
| (b1) | `suggests`, the step `options` with `many`, `from.options`, the selector, `chart { id, options }`, the todo rule, lint and schemas; **a test of the step with a fixture chart** (a `system` chart suggesting a fixture module of the test catalogue: the step appears; with an empty catalogue, no step) and an example under `examples/` | `core/charts/quests.ts`, `core/quests/`, `core/onboarding/`, `core/system/todo.ts`, `packages/sdk`, `packages/ui-core`, `tests/charts*.test.ts`, `tests/onboarding.test.ts` | before the release |
| (b2) | The answer of `options` after `Ready` (R8) in `POST /api/charts/answer`, and its test: accepted once on a `Ready` release with the capability `install`; only `options` written (values, bindings, revision, history record and `valuesDigest` unchanged); an id outside the step's choices 400; a second answer 409; a value or a need after `Ready` still 409; without the capability refused | `server/routes/charts.mjs`, `server/charts/`, `tests/` | before the release |
| (c) | The charts `memory-import` and `secrets-1password`, the gaps of section 3 (sources of `memory.import`, the checks `memory` and `signin { tool: op }`, the kind `secrets`), then `alta-os` lists them in `suggests` | `modules/`, `engine/`, `core/` | after the release |

## Open questions

None. The timing is D5; the kind's name, the cloud providers, `many`, `suggests` on `system` only and the kind
`secrets` are R1 to R4; `default` is kept, with the reason in section 1.

## Changes during comment

- 2026-12-07, while drafting: the owner chose the timing on a decision card (17:56 UTC), D5; it moved from the open
  questions to the decided points.
- 2026-12-08, review of the draft: accepted with R1 to R8. The open questions are closed (R1 to R4). Section 1 says
  why `prefer` is not enough and what lot (a) changes in alta-chart §4a; the key is a sign-in of the provider's row,
  and the program that keeps it is no longer named outside `SIGNIN_TOOLS`; the transition for the old words is
  removed; a change after `Ready` follows the mind's path (PR #84); the answer of `options` after `Ready` is a named
  exception of `POST /api/charts/answer`, with its test (lot b2); lots (a) and (b) are split, and the engine part of
  (a) waits for green engine tests on macOS CI; the bug of the alive proof `embeddings-model` left the open
  questions: it is fixed in a separate pull request that adds the check `embeddings` for `ollama`.
