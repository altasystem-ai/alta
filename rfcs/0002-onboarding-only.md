# RFC 0002: A guide that shows some steps of a quest (`only`)

| | |
|---|---|
| State | accepted |
| Format | `alta.onboarding/0.3` (additive) |
| Issue | none (accepted by the owner's rule for this phase: no human review of format changes) |
| Authors | the maintainers |

## Problem

A beat of a guide plays a whole quest. An interface that is not the game (no film, no map, no narrator) cannot use
the same quests for its setup journey: the first step of `core.wake` is the game's film (`check: seen trailer`), and
the guide waits for it. The only way out today would be a copy of the quests without that step, which forks the
proofs and the executors the game and that interface must share.

## Proposal

An optional field of a quest beat:

```
only?: string[]     at least one; step ids of the beat's quest, each once, in the quest's order
```

The guide shows and waits for those steps alone; the others are neither shown nor waited for by this guide. They stay
steps of the quest: the quest's own state (`evaluate`) does not change. A step named in `only` that is not shown on
this host, or whose `when` does not hold, is skipped as before. The beat is over when the quest is done, or when every
required step it shows that is present here is done or declared (`beatDone`).

A line of `steps` may also give the guide's own words for a step, in place of the quest's:

```
steps.<id>.title?: Text    English required
steps.<id>.hint?:  Text
steps.<id>.choices?: { <choice id>: { label?: Text, hint?: Text } }
steps.<id>.inputs?:  { <input id>:  { label?: Text, hint?: Text } }
```

The quest keeps its own words for every other guide: an interface that is not the game says a step in neutral words
without a second copy of the quest.

## Rules

- `onboarding.v3-field` (error): `only`, or a step's `title`, `hint`, `choices` or `inputs`, in a file that declares 0.1 or 0.2. Fix: declare `alta.onboarding/0.3`.
- `beat.only` (error): `only` on a beat that is not a quest beat, empty, repeated, naming a step that is not one of
  the quest's, out of the quest's order, or a key of `steps` not in `only`. Fix: list step ids of the quest in its
  order.
- `beat.step-title` (error): a step's `title` that is not a text with English. Fix: `{ "en": "…", "fr": "…" }`.
- `beat.step-choice` (error): a step's `choices` naming a choice the quest's step does not have, or without a `label`
  or `hint` text. Fix: use a choice id of that step, with texts.
- `beat.step-input` (error): the same for `inputs`. Fix: use an input id of that step, with texts.

## Compatibility

Additive: a new minor, `alta.onboarding/0.3`. Every 0.2 file stays valid with the same meaning, and reads the same
declared 0.3. A reader of 0.2 refuses a 0.3 file (unknown schema string), as the reader rule says.

## Security and privacy

Nothing new runs: `only` hides steps from a guide and `title`, `hint`, `choices` and `inputs` are words (a field keeps its rules and where it is saved); it adds no executor, check or route, and proves nothing.

## How it is shown

The game draws only the named steps in its quest panel while the beat is played; the quest's journal still lists
every step. `<alta-journey>` of `@altasystem/ui` draws them as a list of steps with their state.

## Alternatives

- A second copy of the quests without the film: forks every proof and executor; refused.
- A flag on the quest step (`gameOnly`): mixes what an interface shows into the quest standard, which says what is
  true of the machine; refused.
- `skip: string[]` (the steps left out): reads well for one step, but the steps a new quest version adds would show up
  in every guide by default. `only` keeps a guide stable.

## Implementation and examples

`core/onboarding/onboarding.ts` (type, `checkOnboarding`, `beatShows`, `beatDone`), the game's guide
(`client/guide/guide.ts`, `client/quests/rail.ts`), the SDK (`rules.ts`, `explain.ts`, `kinds.ts`, `schemas.ts`), the
JSON schema, `docs/standards/alta-onboarding-0.3.md`, the example `examples/journey/onboarding.json`, and the
`journey()` machine of `@altasystem/ui-core`. Tests: `tests/onboarding.test.ts`, `tests/ui-journey.test.ts`.

## Open questions

None.

## Changes during comment

- `steps.<id>.choices.<choice id>` and `steps.<id>.inputs.<input id>` (`label`, `hint`): a guide rewords the choices
  and the fields of a step too, not only its title and hint (an interface with its own register could not say its
  choices otherwise). Additive, inside 0.3 (not released yet); rules `beat.step-choice`, `beat.step-input`.
