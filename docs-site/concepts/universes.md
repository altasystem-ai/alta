---
title: "A universe renames, it does not change the game"
type: concept
description: "A universe is a skin made of data: the same entities, quests and rules, under other names, shapes and colours."
---

# A universe renames, it does not change the game

A universe is how the world looks and what things are called. Underneath, every universe plays the same entities, the same quests and the same rules: switching universe changes the picture, never the game.

<svg class="alta-diagram" viewBox="0 0 480 236" role="img" aria-labelledby="un-title-en">
  <title id="un-title-en">One world, three universes: the same neutral entities (an agent, a module, an automation) are drawn by the ocean, space and fantasy universes side by side.</title>
  <defs><marker id="un-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box player" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">The same entities</text><text class="dim" x="40" y="58">agent · module · automation · account</text>
  <path class="line" d="M84 76V112" marker-end="url(#un-arrow-en)"/>
  <path class="line" d="M240 76V112" marker-end="url(#un-arrow-en)"/>
  <path class="line" d="M396 76V112" marker-end="url(#un-arrow-en)"/>
  <rect class="box" x="20" y="116" width="134" height="112" rx="10"/>
  <text x="34" y="142">Ocean</text><text class="dim" x="34" y="166">a reef</text><text class="dim" x="34" y="186">a creature</text><text class="dim" x="34" y="206">a current</text>
  <rect class="box" x="173" y="116" width="134" height="112" rx="10"/>
  <text x="187" y="142">Space</text><text class="dim" x="187" y="166">a galaxy</text><text class="dim" x="187" y="186">a planet</text><text class="dim" x="187" y="206">an orbit</text>
  <rect class="box" x="326" y="116" width="134" height="112" rx="10"/>
  <text x="340" y="142">Fantasy</text><text class="dim" x="340" y="166">a realm</text><text class="dim" x="340" y="186">a hall</text><text class="dim" x="340" y="206">a ritual</text>
</svg>

## Three skins, one state

The game ships with three universes: an ocean where the system is a reef, a space universe of planets and orbits, and an original fantasy realm. In the game, the player switches between them with a key, and everything stays in place: the same agents, the same quests, the same progress. Only the names, shapes, colours and texts change.

## A universe is data

A universe is a folder of data, never code. It gives a label to every neutral kind and state, its own texts in each language, and an art direction: a ground, particles, one shape per entity kind from a closed list of shapes, a palette and a font from a short list. It may bring its own welcome and its own cinematics, as long as they follow the same beats as the neutral ones.

It contains no address and no script, and it has a size limit. A universe that a stranger publishes can therefore change how the world looks, and nothing else.

## Words of its own

Each universe declares its **distinctive words**: the names that belong to it alone. `alta lint` refuses a universe whose distinctive word is one of the neutral words the game uses, or a name another universe already took. The rule also works the other way: neutral content, like a quest pack or the docs, never uses a word that belongs to one universe. That is what lets every pack play in every universe.

## What it means for you

- Write quests, items and guides with neutral words; they will read right in every universe.
- To give the world a new look and new names, write a universe, not a quest.
- Give your universe at least four distinctive words of its own, and keep them out of everything else.

<NextSteps :items="[
  { title: 'Create a universe', text: 'New names and a new look, the same game.', link: '/guides/universes/create', kind: 'guide' },
  { title: 'The world model', text: 'Entities and states every check reads.', link: '/concepts/world-model', kind: 'concept' },
  { title: 'Universe standard', text: 'Every field of a universe.', link: '/reference/standards/universe', kind: 'reference' },
]" />
