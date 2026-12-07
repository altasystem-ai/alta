---
title: "alta.onboarding/0.3: a guide that shows some steps of a quest"
type: "reference"
---

# alta.onboarding/0.3: a guide that shows some steps of a quest

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-onboarding-0.3.md"><code>docs/standards/alta-onboarding-0.3.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/onboarding/onboarding.ts`](/reference/advanced/core-api/onboarding-onboarding) (`checkOnboarding`, `beatShows`, `beatDone`). Tests: [`tests/onboarding.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/onboarding.test.ts),
`tests/ui-journey.test.ts`. Everything of [alta.onboarding/0.2](alta-onboarding-0.2) still holds; this page says
what 0.3 adds. RFC: 0002 (`rfcs/0002-onboarding-only.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A 0.1 or 0.2 file is read as is, and a 0.2 file declared 0.3 reads the same (tested on [`content/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/content/onboarding.json)).

## 0.3 adds `only` on a quest beat

| Field | Type | Meaning |
|---|---|---|
| `only` | `string[]`, at least one | the steps of the beat's quest this guide shows, by step id, in the quest's order |

A beat plays a whole quest. With `only`, the guide shows and waits for those steps alone: the others are neither
shown nor waited for by this guide. They stay steps of the quest: the quest itself is done only when its own steps
are (`evaluate` does not change), so a guide that leaves a step out moves on while the quest may still be open.

- A step named in `only` that is not shown on this host (`host`, `os`) or whose `when` does not hold with the answers
  given is skipped, as it would be without `only`.
- The beat is over (`beatDone`) when the quest is done, or when every required step it shows and that is present here
  is done or declared.
- An interface that is not the game, with no film and no map, writes its own guide over the same quests and leaves
  out the steps it has no use for (example: [`examples/journey/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/examples/journey/onboarding.json), which plays the setup steps of
  `core.wake`, `core.settle` and `core.voice` without the film). `journey()` of `@altasystem/ui-core` reads it.

```json
{ "id": "wake", "kind": "quest", "quest": "core.wake", "only": ["base", "machine", "mind", "name"] }
```

## Validation

`checkOnboarding` refuses, in addition to the rules of 0.2 (rule ids of `alta lint` in brackets):

1. `only` in a file that declares 0.1 or 0.2 (`onboarding.v3-field`);
2. `only` on a beat that is not a `quest` beat, empty, with a value that is not a step id, or naming a step twice
   (`beat.only`);
3. a key of `steps` that is not in `only`: a line for a step the guide never shows (`beat.only`);
4. with `opts.game`: a step id that is not a step of the beat's quest, or steps out of the quest's order (`beat.only`).
