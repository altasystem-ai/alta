---
title: "Changelog"
type: "reference"
description: "What changed in Alta World's formats, commands and docs."
---

# Changelog

What changed in Alta World's formats, commands and docs, newest first. Each entry is **Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of the protocol and the engine are on the [changelog of the Alta docs](https://docs.altasystem.ai/changelog).

## 0.3.0 (not yet released)

- **Added** `alta.onboarding/0.3`: `only` on a quest beat shows some steps of its quest, and a step's `title` and
  `hint` give the guide's own words for it (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`; RFC 0002).
  A 0.2 file reads the same. See [Onboarding](/reference/standards/onboarding).
- **Added** the journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in
  `@altasystem/ui-core`, the element `<alta-journey>` in `@altasystem/ui`. An interface that is not the game plays a
  guide's steps (plan, sign-in, choice, values, proof) over the same quests, with no film and no map.

## 0.2.0 (not yet released)

- **Added** `alta world template`: a chart's install plan as the game shows it (it was `alta template --renderer
  game`).
- **Added** the quest panel of the game, built with `@altasystem/ui`, and its page in the docs.

## 0.1.0 (not yet released)

- **Added** `alta.game/0.3` and `alta.quests/0.3`, steps that do it: a step asks for what it needs (`inputs`, seven
  kinds, `secret` among them), runs an executor of the closed list after the player agrees (`run`, with arguments
  from an input or an earlier answer), and is completed by a read-only check. A manual step says why only the player
  can do it (`human`), and may be proven by another step (`provenBy`). See
  [Make a step that does it](/guides/quests/do-it-step).
- **Added** `alta.onboarding/0.2`: a guide that plays the player's setup (on a Mac or hosted), a setup plan and a
  scene on a step, beats proven by the app being open or by running hosted. 0.1 guides are still read.
- **Added** `alta.cinematics/0.1` (scenes: trailer, recap, quest intro) and `alta.universe/0.1` (universe packs,
  with their art).
- **Added** quest types to `alta.game/0.2`: `daily` (with `reset`), `repeatable` (with `repeat`), `instant`,
  `repair`, `system` and `personal`, each with its reward rules.
- **Breaking** In `alta.quests/0.3`, every `manual` step needs `human` (`step.manual-reason`). Files that say
  `alta.quests/0.2` are read as before; when you move one to 0.3, add the reason or give the step a `run` and a
  `check`.
- **Changed** `alta world new quest-pack` and `alta world new mission` write `alta.quests/0.3`, with a step that
  does it.
- **Added** [Let an agent write a pack](/recipes/agent-writes-pack): the author MCP
  server writes a quest pack.
