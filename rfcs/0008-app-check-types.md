# RFC 0008: Check types of an app, registered in code

| | |
|---|---|
| State | accepted (by the owner, 2026-12-09) |
| Format | the steps' check types (`core/steps/checks.ts`, [runs-routes-checks](../docs/standards/runs-routes-checks.md#app-check-types)), `alta.game/0.3` and `alta.quests/0.3` ([the game's own check types](../docs/standards/alta-game-0.3.md#world-check-types)), the executors' closed list. Breaking: nothing released reads them yet |
| Issue | none (asked by the owner on 2026-12-09) |
| Authors | the maintainers |

## Problem

RFC 0007 took the game out of `alta.chart/0.1`, and left one question open: the protocol's closed list of check types
still held the game's own (`entity`, `world`, `mission`, `seen`, `item`), and its executors held `item.data`. A step of
any app could prove with `seen { key: "trailer" }`, a check only the game's client can answer; the protocol's
validator checked the fields of the game's map (`world { kind }`), the server kept a list of the types it must not run
(`CORE_TYPES`), and the chart validator kept another of the types a proof must not use (`GAME_ONLY_CHECKS`).

A second app (a company dashboard) could not add a check its own page answers without a change to the protocol, and
a reader of the protocol had to know the game's checks to read a step.

## Proposal

1. **The protocol's check types are its own.** `CHECK_TYPE_IDS` keeps the types a machine or any renderer answers:
   `answer` and `host` (the renderer), and the checks the server reads. `entity`, `world`, `mission`, `seen` and
   `item` leave it.
2. **An app registers its own check types, in code**, at its composition points (its server, its client, the entry of
   the SDK that carries its formats), never from a file:

   ```ts
   registerCheckType({
     type: string,                     // /^[a-z][a-z0-9-]{1,31}$/, not a protocol type
     app: string,                      // the app id, dotted like an extension's: "alta.world"
     entry: string,                    // what a script imports to register it: "@altasystem/sdk/world"
     answeredBy: "renderer" | "server" | "renderer-or-server",
     problems?(at, check): string[],   // the field rules of a check of this type
     sentences?, variant?, defaults?,  // its sentence in content/copy/<lang>/system.json
   })
   ```

   A second registration by the same app replaces the first; a protocol type, a type another app holds, or an app id
   that is not dotted throws. `checkTypeIds()`, `isCheckType()`, `answeredBy()` and `RENDERER_CHECKS` read the
   protocol's types and the registered ones. `@altasystem/sdk` exports `registerCheckType(def, info?)`, `info` adding
   the type's description to `CHECK_TYPES`.
3. **The server never runs a type answered by the renderer alone** (`answeredBy(type) === "renderer"`): it reads that
   from the registry, and keeps no list of its own.
4. **A chart's proof reads the machine**: `answer` and every app type are refused in a proof (`chart.proof-check`).
5. **Alta World registers its five types** in `core/world/checks.ts` (app `alta.world`), imported by
   `core/quests/standard.ts` (so the server and the client have them) and by `@altasystem/sdk/world`. Their rules
   `check.entity`, `check.world` and `check.seen` move to World's errors page, and their JSON Schema enum to World's
   schemas (`alta.game`, `alta.quests`); the protocol's step schema lists the protocol's types only.
6. **A type met where its app is not registered** is refused by `check.type`, with the entry that registers it when the
   SDK knows it (`APP_CHECK_ENTRIES`, `announceCheckTypes`).
7. **The executor `item.data` is removed.** It had no implementation; since RFC 0007 content is data only and an app's
   data lives in a chart's `extensions`.

## Rules

| Rule | Level | Says | Fix |
|---|---|---|---|
| `check.type` | error | "unknown check type seen: a check type of the app alta.world, not registered here (import @altasystem/sdk/world to register it)", or "unknown check type x" | import the entry that registers the app's types, or use a type of the protocol |
| `chart.proof-check` | error | "`seen` is a check of the app alta.world, not of the machine: a proof reads the machine"; "answer is what the owner answered, not the machine" | prove with a check the server reads |
| `check.entity`, `check.world`, `check.seen` | error | unchanged; now World's (`/world/reference/errors`) | unchanged |

## Compatibility

- Breaking for a reader of the protocol alone: a step with `entity`, `world`, `mission`, `seen` or `item` is refused
  until the app is registered. Nothing released reads them, and every reader in the repository registers World where
  it reads the game's files.
- A quest pack is unchanged: `alta lint` registers World, as the game does.
- A chart could not prove with these types before (`GAME_ONLY_CHECKS`); it still cannot.
- `item.data` was never run; no chart of the repository used it.

## Security and privacy

A check type is code: nothing from a file, a pack or a download adds one, as for executors. An app's type changes
nothing a chart may do: it cannot be a proof, so it never widens a plan, a risk or a consent.

## How it is shown

Nothing changes for the person who installs. `alta template` and the consent step show only the protocol's words (the
consent also has a rendering of its own: `alta template --consent`, and `consent` in `--json`). The docs list the
protocol's check types on the global "Check types" page, and World's on its own page of the World docs.

## Alternatives

- **Keep the game's types in the protocol, marked game-only.** It was the state before: two lists to keep in step, and
  a protocol that knows one app.
- **Let a pack declare a check type.** Refused: a check type is code that reads the machine or the page, and nothing
  from a file is run.
- **One registry for check types and extensions.** They differ: an extension is data in a chart, a check type a way to
  prove a step.

## Implementation and examples

`core/steps/checks.ts` (the registry), `core/world/checks.ts` (World's types), `core/charts/chart.ts` (the proof rule),
`core/system/titles.ts` (the sentences), `server/game.mjs` and `server/checks/index.mjs` (no list of their own),
`packages/sdk` (`registerCheckType`, `APP_CHECK_ENTRIES`, World's `WORLD_CHECK_INFO` and rules), the generated pages
(the global "Check types" page, World's "Check types" page). Example: `examples/sdk/steps.mjs` registers an app's type
and checks a step with it. Tests: `tests/app-checks.test.ts`.

## Open questions

- The step kind `mission` and its agents (`MISSION_AGENTS`) still sit in the protocol's step kinds. Closed by
  [RFC 0009](0009-app-step-kinds.md): an app registers its step kinds the same way, and World registers `mission`.

## Changes during comment

None.
