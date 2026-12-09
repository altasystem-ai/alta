# RFC 0009: Step kinds of an app, registered in code

| | |
|---|---|
| State | accepted (by the owner, 2026-12-09) |
| Format | the steps' kinds (`core/steps/step.ts`, [runs-routes-checks](../docs/standards/runs-routes-checks.md#app-step-kinds)), `alta.game/0.3` and `alta.quests/0.3` ([the game's own step kinds](../docs/standards/alta-game-0.3.md#world-step-kinds)). Breaking: nothing released reads them yet |
| Issue | none (asked by the owner on 2026-12-09) |
| Authors | the maintainers |

## Problem

RFC 0008 took the game's check types out of the protocol, and left one question open: the protocol's step kinds still
held the game's `mission`. `STEP_KINDS` listed it next to `manual` and `check`; the protocol's `Step` carried its field
(`mission: MissionSpec`, with the game's agents); `checkStep` held its rules (`step.mission-brief`,
`step.mission-kind`); the `provenBy` chain, the quest evaluation and the hints of `alta lint` each knew that a step of
kind `mission` is proven by the check `mission`; and the protocol's step schema imported the game's agents
(`MISSION_AGENTS`) for its enum.

A second app could not add a step only its page plays (a note to write, a form of its own) without a change to the
protocol, and a reader of the protocol had to know the game's missions to read a step.

## Proposal

1. **The protocol's step kinds are its own.** `STEP_KINDS` keeps `manual`, `choice`, `check`, `action`, `command` and
   `link`. `mission` leaves it, and so does its field from the protocol's `Step` and its step schema.
2. **An app registers its own step kinds, in code**, at its composition points (its server, its client, the entry of
   the SDK that carries its formats), never from a file, the same way as its check types:

   ```ts
   registerStepKind({
     kind: string,                    // /^[a-z][a-z0-9-]{1,31}$/, not a protocol kind
     app: string,                     // the app id, dotted like an extension's: "alta.world"
     entry: string,                   // what a script imports to register it: "@altasystem/sdk/world"
     field?: string,                  // the step field that belongs to this kind: "mission"
     problems?(at, step): string[],   // the rules of a step of this kind
     proof?: Check,                   // what proves such a step without a check of its own: { type: "mission" }
   })
   ```

   A second registration by the same app replaces the first; a protocol kind, a kind another app holds, an app id that
   is not dotted, or a `field` that is a field of the protocol's steps or of another kind throws. `stepKindIds()` and
   `isStepKind()` read the protocol's kinds and the registered ones; `stepProof(step)` is the step's `check`, else its
   kind's `proof`. `@altasystem/sdk` exports `registerStepKind(def, info?)`, `info` adding the kind's description to
   `STEP_KIND_INFO` (now a list of `{ kind, means, space, field? }`, like `CHECK_TYPES`).
3. **`checkStep` runs a registered kind's rules**, and refuses its `field` on a step of another kind
   (`<field> only on a <kind> step`). It still checks only the format of a kind it does not know: a renderer may draw a
   kind of its own (the game's client features do).
4. **The proof a kind comes with is read in one place** (`stepProof`): the `provenBy` chain, the quest evaluation, the
   rule that a quest of some types is proven by the machine, and the hint of `step.proven-by` use it.
5. **Alta World registers `mission`** in `core/world/steps.ts` (app `alta.world`, field `mission`, proof the check
   `mission`), imported by `core/quests/standard.ts` (so the server and the client have it) and by
   `@altasystem/sdk/world`. `MissionSpec` moves there, added to `Step` by a type augmentation of the World file. Its
   rules move into the kind's `problems`: `step.mission-brief`, and the two rules `alta lint` added on top of the
   validator (`mission.agent`, `mission.text`), which the validator, and so the server, now checks too. The four are
   World's rules (`/world/reference/errors`), its field descriptions World's, and its JSON Schema part (the kind in the
   enum, the field, the rule that ties them) is in World's schemas (`alta.game`, `alta.quests`).
6. **A kind met where its app is not registered** is refused by `alta lint` (`step.kind`), with the entry that registers
   it when the SDK knows it (`APP_STEP_KIND_ENTRIES`, `announceStepKinds`), and the hint lists the kinds known here.

## Rules

| Rule | Level | Says | Fix |
|---|---|---|---|
| `step.kind` | error | "kind unknown mission: a step kind of the app alta.world, not registered here (import @altasystem/sdk/world to register it)", or "kind unknown x (manual, choice, …)" | import the entry that registers the app's kinds, or use a kind of the protocol |
| `step.mission-brief`, `step.mission-kind` | error | unchanged; now World's | unchanged |
| `mission.agent`, `mission.text` | error | unchanged; now also checked by the validator, not only by `alta lint` | unchanged |

## Compatibility

- Breaking for a reader of the protocol alone: a step of kind `mission` is refused by `alta lint` until the app is
  registered, and the protocol's `Step` type no longer has `mission`. Nothing released reads them, and every reader in
  the repository registers World where it reads the game's files.
- A quest pack is unchanged: `alta lint` registers World, as the game does. A mission step whose agent is unknown, or
  whose brief is longer than 4000 characters, was refused by `alta lint` and is now refused by the server too.
- A chart's install plan never built a `mission` step; it still cannot.

## Security and privacy

A step kind is code: nothing from a file, a pack or a download adds one, as for check types and executors. An app's
kind runs nothing: it describes a step its own page plays, and its proof is a check of the same app, never a chart's
proof. It widens no plan, risk or consent.

## How it is shown

Nothing changes for the person who installs or plays. The global docs list the protocol's step kinds (the "Closed
lists" page), World's docs list the game's (its "Check types" page gains "The game's step kinds" and the agents of a
mission), and the errors pages move the two rules.

## Alternatives

- **Keep `mission` in the protocol, marked as the game's.** The state before: a protocol that knows one app, and its
  schema importing that app's agents.
- **A smaller mechanism: only a list of extra kind names.** It would leave the field rules, the field-on-another-kind
  rule and the implicit proof hard-coded in the protocol, for `mission` by name; the registry is what removes them.
- **One registry for step kinds and check types.** They differ: a check type proves a step, a step kind is what the step
  is. They share the shape (app, entry, announce, refusal naming the entry), on purpose.
- **Let a pack declare a step kind.** Refused: a kind is played by code of the app's page.

## Implementation and examples

`core/steps/step.ts` (the registry, `stepProof`), `core/world/steps.ts` (World's kind), `core/quests/standard.ts`,
`client/quests/rail.ts`, `packages/sdk` (`registerStepKind`, `STEP_KIND_INFO`, `APP_STEP_KIND_ENTRIES`, World's
`WORLD_STEP_KIND_INFO`, rules, descriptions, schemas, explain), the generated pages (the global "Closed lists", World's
"Check types"). Examples: the mission examples (`examples/mission/`, `examples/minimal/mission.fragment.json`) are
unchanged and still pass. Tests: `tests/app-steps.test.ts`.

## Open questions

- `Step.agent` (the agent who speaks on a step) stays a field of the protocol's steps; it names a role of the app's
  renderer, not of the protocol.

## Changes during comment

None.
