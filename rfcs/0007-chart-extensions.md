# RFC 0007: Chart extensions: a chart that does not derive from the game

| | |
|---|---|
| State | accepted (by the owner, 2026-12-09) |
| Format | `alta.chart/0.1` (breaking: kinds, fields and a category removed; `extensions` and the kind `content` added), `alta.catalog/0.2` and `alta.index/0.1` (the kind list), new page `alta-world-extension-0.1` |
| Issue | none (asked by the owner on 2026-12-09) |
| Authors | the maintainers |

## Problem

`alta.chart/0.1` says how something is installed on a machine, proven and repaired. Yet the format carried the game
inside it: three kinds (`quest-pack`, `universe`, `cosmetic`) that only the game reads, four fields (`spawn`,
`branch`, `universe`, `scene`) checked with the game's own standards, the folders `quests/` and `universe/`, the
category `game`, and `requires.skills` (quest skills the player has earned). The validator of the protocol imported
the quest, cinematics and world-model code to check them (three entries of layer debt in `tests/layers.test.ts`).

A second app (a company dashboard, another game) could not add its own data to a chart without a change to the
format, and could not read a chart without knowing the game's fields.

## Proposal

1. **Remove the game from the format.** The kinds `quest-pack`, `universe`, `cosmetic`; the fields `spawn`, `branch`,
   `universe`, `scene`; the folders `quests/` and `universe/`; the category `game`; `requires.skills`; the rules
   `chart.spawn`, `chart.quest-uid`, `chart.quest-override`.
2. **A neutral field `extensions`**, an object by app id:

   ```
   extensions?: { "<app id>": { … } }      app id: /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/
   ```

   The protocol checks the envelope only: the id, an object value, at most `MAX_EXTENSIONS` (8) and
   `EXTENSION_MAX_BYTES` (128 KB) each, its files under `extensions/<app id>/`. What is inside is checked by the app
   that registered a validator (`registerExtension`, `core/charts/extensions.ts`), at a composition point of the app,
   never by the protocol.
3. **A reader that does not know an extension** leaves it out, says so (warning `chart.extension-unknown`), and never
   fails an install because of it.
4. **Extensions never widen a chart.** Risk, locality, plan cards, proofs and widenings are computed without them;
   nothing in an extension is run.
5. **One neutral kind, `content`**: data only (no part, agent, automation, service, sign-in, capability, package other
   than data, runtime), local by construction, low risk, and at least one extension. It replaces the three game kinds.
6. **Alta World's extension**, `extensions["alta.world"]`, is defined by the app on its own page
   ([alta-world-extension-0.1](../docs/standards/alta-world-extension-0.1.md)): `spawn`, `quests`, `universe`,
   `scene`, `requires.skills`, and `words` (the game's words for the generated steps of the install plan).
7. **What describes the machine moves down**: the entity kinds of `alta.map` and the agent roles
   (`ENTITY_KINDS`, `AGENT_ROLES`) move to `core/platform/entities.ts`.

## Rules

| Rule | Level | Says | Fix |
|---|---|---|---|
| `chart.extension` | error | the envelope is wrong (id, value, size, count, a file outside its folder) | rename the app id, make the value an object, move the file under `extensions/<app id>/` |
| `chart.extension-unknown` | warning | no app here reads it: it is left out, and the chart installs without it | none needed; install the app, or remove the extension |
| `chart.kind` | error | a content chart without an extension, or a removed kind | use `content` with an extension |
| `chart.data-only` | error | a content chart that runs something | move the runnable parts to a `module` chart |
| `world.extension`, `world.spawn`, `world.quests`, `world.quest-uid`, `world.universe`, `world.scene`, `world.requires`, `world.words` | error | Alta World's checks (its page) | as each message says |

`chart.spawn`, `chart.quest-uid` and `chart.quest-override` become `world.spawn`, `world.quest-uid` and `world.quests`.

## Compatibility

Breaking, on purpose, while nothing is released: no compatibility reading, no alias, no migration shim. The schema id
stays `alta.chart/0.1`. A chart that used a removed kind or field is refused (`chart.kind`, `chart.unknown-key`); its
author moves the game fields into `extensions["alta.world"]` and sets the kind `content` (every chart of this
repository is migrated).

An older reader refuses `extensions` as an unknown key: there is no older reader outside this repository.

## Security and privacy

An extension is data. It cannot add a capability, an executor, a host or a kind of data that leaves the machine, so it
cannot make a chart riskier than its consent says. Its size and count are capped. An app validator is code of the app,
registered in code; a file never registers one.

## How it is shown

A player sees no change: the game reads the same quests, universe, scene and spawn, now from its extension. The kind
`content` is shown as "Content pack" / « Pack de contenu ». `alta lint` and `alta check` print the
`chart.extension-unknown` warning for an extension no app of the build reads.

## Alternatives

- Keep the game fields and add `extensions` beside them: the protocol would still import the game.
- A top-level field per app (`world`, `company`): an open list of top-level keys, and no common envelope.
- Extensions as files only (`extensions/<app id>/*.json`): harder to sign and to lint as one document; the folder stays
  for an app's assets, the object for its data.

## Implementation and examples

`core/charts/extensions.ts` (envelope and registry), `core/charts/chart.ts` (kind `content`), `core/world/extension.ts`
(Alta World's validator, registered when imported), the SDK rules and schemas, `alta chart new --kind content`, the
example `examples/chart-content/evening-words`, and `tests/chart-extensions.test.ts` (with a dummy `alta.company`
extension registered and removed).

## Open questions

- An index field that lists a chart's extensions, so that a store can filter on them.
- The game-only check types (`answer`, `entity`, `world`, `mission`, `seen`, `item`) and the executor `item.data`
  still sit in the protocol's closed lists. Resolved by [RFC 0008](0008-app-check-types.md): the game registers its
  check types in code, `answer` stays the protocol's (any renderer answers it), and `item.data` is removed.

## Changes during comment

None.
