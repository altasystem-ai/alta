---
title: "A quest is done when the machine proves it"
type: concept
description: "Quests are made of steps; a step is done when a check reads the machine and passes, not when the player clicks."
---

# A quest is done when the machine proves it

A quest is a goal on the player's real machine, cut into steps. A step is done when its check reads the machine and passes: the player's word, or the end of a command, is never the proof.

<svg class="alta-diagram" viewBox="0 0 480 250" role="img" aria-labelledby="qp-title-en">
  <title id="qp-title-en">Anatomy of a quest: a branch holds acts, an act holds quests, a quest holds steps. A step may run an action, after the player agrees, and is proven by a check that only reads.</title>
  <defs><marker id="qp-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="101" height="64" rx="10"/><text x="34" y="34">Branch</text><text class="dim" x="34" y="56">a storyline</text>
  <path class="line" d="M121 40H131" marker-end="url(#qp-arrow-en)"/>
  <rect class="box" x="133" y="8" width="101" height="64" rx="10"/><text x="147" y="34">Act</text><text class="dim" x="147" y="56">a chapter</text>
  <path class="line" d="M234 40H244" marker-end="url(#qp-arrow-en)"/>
  <rect class="box" x="246" y="8" width="101" height="64" rx="10"/><text x="260" y="34">Quest</text><text class="dim" x="260" y="56">a goal</text>
  <path class="line" d="M347 40H357" marker-end="url(#qp-arrow-en)"/>
  <rect class="box player" x="359" y="8" width="101" height="64" rx="10"/><text x="373" y="34">Step</text><text class="dim" x="373" y="56">one thing</text>
  <path class="line" d="M409 72V100H125V128" marker-end="url(#qp-arrow-en)"/>
  <path class="line" d="M355 100V128" marker-end="url(#qp-arrow-en)"/>
  <rect class="box" x="20" y="132" width="210" height="104" rx="10"/>
  <text x="36" y="160">run (optional)</text><text class="dim" x="36" y="184">acts on the machine,</text><text class="dim" x="36" y="204">only after the player</text><text class="dim" x="36" y="224">says yes</text>
  <rect class="box player" x="250" y="132" width="210" height="104" rx="10"/>
  <text x="266" y="160">check</text><text class="dim" x="266" y="184">only reads the machine;</text><text class="dim" x="266" y="204">the step is done when</text><text class="dim" x="266" y="224">it passes</text>
</svg>

## Branches, acts, quests, steps

A **branch** is a storyline, like the one that brings a new machine to life. It is cut into **acts**, and each act holds **quests**: "Give your agent a name", "Talk from your phone". A quest has a few **steps**, each one small thing: choose a name, connect a channel, say hello. Your quest pack adds quests to a branch, or brings a branch of its own.

## The check is the proof

Each step that the machine can see carries a `check`: is this program installed, does the agent have a name, is the channel connected. A check only reads, and never returns what it read. When it passes, the step is done; if the thing it checks goes away later, the quest shows as reopened, and the experience points stay.

The step may also carry a `run`: an action of a closed list that the game does for the player, after they agree on a plan card. The run is how the step gets done; the check is how the game knows. Take "Give your agent a name": the step asks for the name, runs the naming action once the player says yes, and is proven when the machine reports an agent with a name.

## Types and cycles

Most quests are done once (`campaign`). Some come back: a `daily` quest resets at a time of day, without streaks or penalties; a `repeatable` one is turned in and can be done again after a cooldown. Others are made by the game itself: a `repair` quest appears when something on the machine breaks, and disappears when it is fixed.

## When only the player can do it

Speaking aloud, accepting a system window or creating an account on another site cannot be done by the machine. Such a step is `manual` and says why (`human`). Even then the game helps, opening the right setting, and proves the result when it can, so "I did it" stays a last resort.

## What it means for you

- Give every step the machine can see a check; it is what finishes the step.
- Add a `run` when the game can do the work, and leave to the player only what is theirs.
- Pick the quest type for the rhythm you want; the game handles the clock and the rewards.

<NextSteps :items="[
  { title: 'Prove a step with a check', text: 'The check that finishes a step.', link: '/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Make a step that does it', text: 'An executor, a check and the player’s yes.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Daily and repeatable quests', text: 'A quest that comes back on a clock.', link: '/guides/quests/daily-repeatable', kind: 'guide' },
]" />
