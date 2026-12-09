---
title: "How Alta works"
type: concept
description: "From a file on your disk to a quest in a player's world: write, check, preview, publish, and the player agrees."
---

# How Alta works

You write content as JSON files: quests, a universe, a store item. `alta lint` validates them, `alta dev` shows them in the game, and once published they reach players' worlds, where every action still waits for the player's yes.

<svg class="alta-diagram" viewBox="0 0 480 300" role="img" aria-labelledby="hw-title-en">
  <title id="hw-title-en">From the file to the game: a file is checked by alta lint, previewed with alta dev, or packed and published to the store, and reaches the player's world.</title>
  <defs><marker id="hw-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">Your files</text><text class="dim" x="40" y="54">JSON, each with its "schema" line</text>
  <path class="line" d="M240 68V84" marker-end="url(#hw-arrow-en)"/>
  <rect class="box" x="20" y="88" width="440" height="60" rx="10"/>
  <text x="40" y="114">alta lint</text><text class="dim" x="40" y="134">the same rules as the game, with how to fix each problem</text>
  <path class="line" d="M125 148V168" marker-end="url(#hw-arrow-en)"/>
  <path class="line" d="M355 148V168" marker-end="url(#hw-arrow-en)"/>
  <rect class="box" x="20" y="172" width="210" height="60" rx="10"/>
  <text x="36" y="198">alta dev</text><text class="dim" x="36" y="218">your content in the game</text>
  <rect class="box" x="250" y="172" width="210" height="60" rx="10"/>
  <text x="266" y="198">pack, publish</text><text class="dim" x="266" y="218">pinned, with a digest</text>
  <path class="line" d="M355 232V248" marker-end="url(#hw-arrow-en)"/>
  <rect class="box player" x="250" y="252" width="210" height="44" rx="10"/>
  <text x="266" y="279">A player's world</text>
</svg>

## The game reads, the player decides

Alta's game is a world drawn from the player's real machine: their agents, modules and automations become places and characters. Quests are real steps on that machine, and a quest is only done when the machine proves it. Nothing in the game acts before the player agrees on a plan card.

## What you write

Everything an author makes is a data file with a standard: a **quest pack** adds quests, an **onboarding** variant changes the welcome, **cinematics** are scenes, a **universe** is a whole new look, a **store item** installs something, a **mission** sends an agent. None of them holds code. They name actions and checks from closed lists the game knows, which is why a stranger's pack can be safe to open.

## The loop

1. `alta new` writes a skeleton that already passes.
2. You edit it, in any editor; the JSON Schemas that `alta schemas` writes can give your editor completion.
3. `alta lint` applies the same rules the game applies, and links each problem to its fix.
4. `alta dev` opens the game with your content, in a temporary copy, without touching any real world.
5. `alta package` and `alta publish` prepare it for the store, pinned to an exact commit.

Your coding agent can do the same loop through the author MCP: it scaffolds, writes and checks inside one folder, and nothing else.

## What it means for you

- Start with the [Quickstart](https://world.altasystem.ai/docs/quickstart): one quest in your game in five minutes.
- Read [A quest is done when the machine proves it](https://world.altasystem.ai/docs/concepts/quests-and-proof) before your first real quest.
- Keep `alta lint` green: what it accepts, the game plays.

<NextSteps :items="[
  { title: 'Quickstart', text: 'One quest in your game in five minutes.', link: 'https://world.altasystem.ai/docs/quickstart', kind: 'tutorial' },
  { title: 'Your first chart in 5 minutes', text: 'Package an agent and read its install plan.', link: '/charts/quickstart', kind: 'tutorial' },
  { title: 'Use with your agent', text: 'Give your coding agent the docs and the tools.', link: '/start/agents', kind: 'guide' },
]" />
