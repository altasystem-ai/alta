---
title: "Daily and repeatable quests"
type: guide
split: true
aside: false
description: "Quests that come back: each day, each week, or whenever the player wants, with a small reward each time."
---

# Daily and repeatable quests

You write quests that come back: a daily review, a weekly plan, an inbox sweep the player runs when they want. Each has a `type`, a rhythm, and a small reward; the machine proves each round, so a round is never won by a click.

<Prereqs time="15 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one.
- A step proven by the machine: see [Prove a step with a check](/guides/quests/prove-with-checks).

</Prereqs>

<Steps>

<Step title="Choose the type" id="type">

`type` says how a quest lives. Without it, a quest is a `campaign`: done once.

| `type` | Comes back | Reward |
|---|---|---|
| `campaign` | never | its `reward`, plus 10 per step |
| `instant` | never; one step | 10 to 30 |
| `daily` | each day or each week, at a local time | up to 60 a day for the whole branch |
| `repeatable` | when the player turns it in again | up to 30 |

An `instant` quest is one step and a small reward: a quick win.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/5 -->
```json [focus.game.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Reset it each day" id="daily">

A `daily` quest needs `reset`: `every` is `day` or `week`, and `at` is the player's local time, `HH:MM` (04:00 when left out). At that time the quest starts again, empty. A day the player skips costs nothing: there is no streak and no penalty.

At least one step must be proven by the machine: a `check` (not `answer`) or a mission.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/2 -->
```json [focus.game.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Or each week" id="weekly">

A weekly quest is a `daily` with `every: "week"` and a `weekday`, from 1 (Monday) to 7 (Sunday). Here a mission proves it: the step is done when the agent comes back with the week's priorities.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/3 -->
```json [focus.game.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Let the player repeat it" id="repeatable">

A `repeatable` quest is turned in by the player, then waits `repeat.cooldownS` seconds before the next round; `repeat.max` is the number of rounds in all, not per day. Its reward is 30 at most, and a step is proven by the machine.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/4 -->
```json [focus.game.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Give them a branch of their own" id="branch">

The daily quests of one branch give 60 experience a day in all, and the main branch already uses its share. Put your daily quests in a branch of your own: a game file (`alta.game`) with its acts, skills and quests, which reaches players as a [chart](/guides/quest-pack).

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/acts -->
```json [focus.game.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="check">

Check the file. A daily quest without `reset`, one without a machine proof, or a branch whose daily quests give more than 60 a day is refused: <ErrorRef id="quest.daily-reset" />, <ErrorRef id="quest.machine-proof" />, <ErrorRef id="branch.daily-xp-cap" />. A repeatable quest above 30 is refused too: <ErrorRef id="quest.repeatable-xp" />.

<template #code>

```sh [Terminal]
alta lint examples/quest-pack/focus.game.json
```

```text [Output]
ok   examples/quest-pack/focus.game.json (game)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev examples/chart-data/evening-pack">

This chart adds a branch with a daily quest. Open the address it prints, press <kbd>L</kbd>, then the **Evening routine** tab: its daily quest says when it resets. The **Today** list gathers the daily quests of every branch.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| A step proven by the machine in every daily and repeatable quest | An `answer` or a manual step as the only proof |
| A small reward that adds up over weeks | A daily quest that gives more than a campaign step |
| `reset.at` in the player's local time | A time meant for one time zone |
| A cooldown that matches the task (an hour for an inbox) | A repeatable the player can farm in a minute |

Three more types are written by the game or by the player's tools, rarely by hand: `repair` (an entity of the map in error, proven by an `entity` check), `system` (a measure of the machine), and `personal` (a task of the owner). Their rules are on the [quests](/reference/standards/quests) page.

## Go further

- [Quests](/reference/standards/quests): `type`, `reset` and `repeat`, field by field.
- [Closed lists](https://docs.altasystem.ai/reference/standards/closed-lists#quest-types): every quest type.
- [Errors](https://docs.altasystem.ai/reference/errors#standard-quests): every rule of quests.

<NextSteps :items="[
  { title: 'Package a quest pack', text: 'Ship a branch of your own.', link: '/guides/quest-pack', kind: 'guide' },
  { title: 'Send an agent on a mission', text: 'A step an agent proves.', link: '/guides/missions/send-agent', kind: 'guide' },
  { title: 'One step per system', text: 'macOS, Linux, hosted.', link: '/guides/quests/per-os', kind: 'guide' },
]" />
