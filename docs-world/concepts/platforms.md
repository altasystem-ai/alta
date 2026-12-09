---
title: "Platforms"
type: concept
description: "macOS, Linux, Windows and hosted worlds: how content says where it runs, and how the game hides what does not fit."
---

# Platforms

A world runs on a player's Mac, on a Linux machine, or hosted for them on a server they never see. Content says where it works; the game shows each player only what fits their machine, and says why the rest is not there.

<svg class="alta-diagram" viewBox="0 0 480 292" role="img" aria-labelledby="pf-title-en">
  <title id="pf-title-en">Where content runs: a file declares its systems and needs, the host describes itself, and the game compares them: the quest is shown, adapted with one step per system, or marked unavailable with its reason.</title>
  <defs><marker id="pf-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="210" height="84" rx="10"/>
  <text x="36" y="36">Your content</text><text class="dim" x="36" y="60">systems, needs,</text><text class="dim" x="36" y="80">hosted or not</text>
  <rect class="box" x="250" y="8" width="210" height="84" rx="10"/>
  <text x="266" y="36">The player's host</text><text class="dim" x="266" y="60">system, chip, local</text><text class="dim" x="266" y="80">or hosted, what it has</text>
  <path class="line" d="M125 92V112H355V92"/>
  <path class="line" d="M240 112V132" marker-end="url(#pf-arrow-en)"/>
  <rect class="box player" x="20" y="136" width="440" height="60" rx="10"/>
  <text x="40" y="162">The game compares</text><text class="dim" x="40" y="182">before showing anything</text>
  <path class="line" d="M87 196V220" marker-end="url(#pf-arrow-en)"/>
  <path class="line" d="M240 196V220" marker-end="url(#pf-arrow-en)"/>
  <path class="line" d="M393 196V220" marker-end="url(#pf-arrow-en)"/>
  <rect class="box" x="20" y="224" width="134" height="60" rx="10"/><text x="34" y="259">Shown</text>
  <rect class="box" x="173" y="224" width="134" height="60" rx="10"/><text x="187" y="250">Adapted</text><text class="dim" x="187" y="272">a step per system</text>
  <rect class="box" x="326" y="224" width="134" height="60" rx="10"/><text x="340" y="250">Unavailable</text><text class="dim" x="340" y="272">with its reason</text>
</svg>

## The host

Every world knows its host: the system (`macos`, `linux`, `windows`), the chip, whether it runs on the player's own machine or hosted, and what it has: a screen, sound, a keychain, a terminal, devices nearby. A hosted world is a Linux server with none of those: no window to open, no microphone, no keychain.

## What content declares

A quest, a branch or a store item can declare its `support`: the systems it runs on, the needs it has, and whether it works hosted. Without it, the content is meant for every host. When a quest does not fit, the game marks it unavailable and says why in words: the wrong system, a need the host lacks, a hosted world; a quest of an optional act that does not fit never blocks the story.

## One step per system

Often the goal is the same everywhere and only the way differs. A step can then say `os` to appear on one system only, or give a value per system: a different command, a different setting to open. Executors say where they run too, and some do not run in a hosted world at all; the plan card then explains why instead of failing.

Take "Allow the microphone". On a Mac, the step opens the right pane of System Settings and checks the permission. On Linux there is no such pane, so the step is hidden. In a hosted world, the quest is unavailable, because there is no microphone to allow.

## What it means for you

- Declare `support` when your content does not work everywhere, and say which needs it has.
- Use `os` or a value per system rather than a step that half works.
- Try your content as a hosted player would: add `&host=hosted` to the address `alta world dev` prints.

<NextSteps :items="[
  { title: 'One step per system', text: 'macOS, Linux, a hosted world: one step each.', link: '/guides/quests/per-os', kind: 'guide' },
  { title: 'Support', text: 'The support block, field by field.', link: 'https://docs.altasystem.ai/reference/standards/support', kind: 'reference' },
  { title: 'Executors', text: 'The closed list of what a step may run.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
]" />
