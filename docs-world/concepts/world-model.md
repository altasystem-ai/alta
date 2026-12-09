---
title: "The world model"
type: concept
description: "Everything in a player's world is something real on their machine, named with neutral words that each universe draws and renames."
---

# The world model

Everything a player sees in their world is something real on their machine: an agent, a module, an automation, a linked account. The game reads it, gives it a neutral kind and a state, and lets the universe decide how it looks and what it is called.

<svg class="alta-diagram" viewBox="0 0 480 360" role="img" aria-labelledby="wm-title-en">
  <title id="wm-title-en">From the machine to the screen: the machine is read into a map, the map becomes neutral entities, and a universe draws and names them.</title>
  <defs><marker id="wm-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">1. The machine</text><text class="dim" x="40" y="58">agents, modules, automations, accounts, devices</text>
  <path class="line" d="M240 76V96" marker-end="url(#wm-arrow-en)"/>
  <rect class="box" x="20" y="100" width="440" height="68" rx="10"/>
  <text x="40" y="128">2. The system map</text><text class="dim" x="40" y="150">read only: what exists, its state, where it was read</text>
  <path class="line" d="M240 168V188" marker-end="url(#wm-arrow-en)"/>
  <rect class="box player" x="20" y="192" width="440" height="68" rx="10"/>
  <text x="40" y="220">3. Neutral entities</text><text class="dim" x="40" y="242">a kind (module, automation…) and a state (running, paused…)</text>
  <path class="line" d="M240 260V280" marker-end="url(#wm-arrow-en)"/>
  <rect class="box" x="20" y="284" width="440" height="68" rx="10"/>
  <text x="40" y="312">4. A universe draws them</text><text class="dim" x="40" y="334">its own names, shapes and colours; same entities</text>
</svg>

## Read, never invented

The game starts from a system map: a file that lists what is installed and running on the machine, with where each fact was read. Every entity keeps its real name (a module id, an automation name), its state and its provenance: measured, stale, declared or an example. Something with no source is drawn as a mock-up and marked as such, so the player never mistakes a picture for their machine.

## Neutral kinds

Entities have a small, closed set of kinds: `core` (the main agent, the one you talk to), `agent` (the agents around it), `module`, `proposed`, `automation`, `device`, `account`, `interface` (a way to talk to the system, like voice or a chat app), `market` and `peer`. Their states are just as plain: running, paused, degraded, absent, and a few more.

Take an automation that sends a morning brief. On the machine it is a scheduled job. In the world model it is an entity of kind `automation`, state `running`, with its period. In the ocean universe it may be a current; in the space universe, an orbit. The quest that asks the player to turn it on does not care: it checks the entity, not the picture.

## Why neutral words

Because the same content works in every universe. A quest pack, a store item or a guide written with neutral words plays the same under any skin, and a universe can be added without touching a single quest. That is also why the words of one universe never appear in neutral content: the docs and `alta lint` keep them apart.

## What it means for you

- Write quests and checks against entities and their states, never against what a universe calls them.
- Use the kinds of the [closed list](https://docs.altasystem.ai/reference/standards/closed-lists#entity-kinds); a pack cannot add one.
- To change how the world looks or what things are called, write a universe, not a quest.

<NextSteps :items="[
  { title: 'Universes', text: 'A universe renames, it does not change the game.', link: '/concepts/universes', kind: 'concept' },
  { title: 'Prove a step with a check', text: 'The check that finishes a step.', link: '/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'The game\'s check types', text: 'What only the game proves: entities, the world model, missions.', link: '/reference/standards/checks', kind: 'reference' },
]" />
