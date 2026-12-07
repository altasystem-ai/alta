---
title: "alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words"
type: "reference"
---

# alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-onboarding-0.3.md"><code>docs/standards/alta-onboarding-0.3.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/onboarding/onboarding.ts`](/reference/advanced/core-api/onboarding-onboarding) (`checkOnboarding`, `beatShows`, `beatDone`), `packages/ui-core/src/flows/journey.ts`
(`journey`: the locks below). Tests: [`tests/onboarding.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/onboarding.test.ts), [`tests/ui-journey.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/ui-journey.test.ts). Everything of [alta.onboarding/0.2](alta-onboarding-0.2) still holds; this page says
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

In [`examples/journey/onboarding.json`](https://github.com/altasystem-ai/alta/blob/main/examples/journey/onboarding.json), `core.settle` and `core.voice` require `core.wake`: their steps are locked
until the guide's `wake` steps are done. `core.wake` requires `core.launch`, which this guide does not play: it is
open from the start.

## 0.3 adds a step's own words

A line of `steps` (0.2: `scene`, `chapter`, `beat`) may also give the guide's own words for that step:

| Field | Type | Meaning |
|---|---|---|
| `title` | text (`{ "en": …, "fr": … }`, English required) | the step's title in this guide, in place of the quest's |
| `hint` | text | the step's hint in this guide, in place of the quest's |

The quest is not changed: its own title and hint stay for any other guide, and its checks, inputs and runs are the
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

## Validation

`checkOnboarding` refuses, in addition to the rules of 0.2 (rule ids of `alta lint` in brackets):

1. `only`, or a step's `title`, `hint`, `choices` or `inputs`, in a file that declares 0.1 or 0.2
   (`onboarding.v3-field`);
2. `only` on a beat that is not a `quest` beat, empty, with a value that is not a step id, or naming a step twice
   (`beat.only`);
3. a key of `steps` that is not in `only`: a line for a step the guide never shows (`beat.only`);
4. with `opts.game`: a step id that is not a step of the beat's quest, or steps out of the quest's order (`beat.only`);
5. a step's `title` that is not a text with English (`beat.step-title`).
6. a step's `choices` that is not an object of choice ids, a choice with neither `label` nor `hint`, a key other than
   those two, or a value that is not a text; with `opts.game`, an id that is not a choice of that step of the beat's
   quest (`beat.step-choice`);
7. the same for `inputs`, against the step's `inputs` (`beat.step-input`).
