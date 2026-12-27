---
title: "The game does it, the player agrees"
type: concept
description: Why a step of Alta does the work for the player, asks before it acts, and proves the result instead of trusting a click.
---

# The game does it, the player agrees

A step that the machine can do is done by the game, not by the player: it asks what it needs, shows what will run, and runs only after the player says yes. Then it proves the result by reading the machine, so a quest is never finished on a click alone.

<svg class="alta-diagram" viewBox="0 0 480 452" role="img" aria-labelledby="do-it-title">
  <title id="do-it-title">From the form to the proof: the step asks, the card shows the plan, the player agrees, the executor runs, the check proves it.</title>
  <defs><marker id="do-it-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="68" rx="10"/>
  <text x="40" y="36">1. The step asks</text><text class="dim" x="40" y="58">inputs: a small form, checked in the page and on the machine</text>
  <path class="line" d="M240 76V96" marker-end="url(#do-it-arrow)"/>
  <rect class="box" x="20" y="100" width="440" height="68" rx="10"/>
  <text x="40" y="128">2. The card shows the plan</text><text class="dim" x="40" y="150">what will run, what it changes, how to undo it</text>
  <path class="line" d="M240 168V188" marker-end="url(#do-it-arrow)"/>
  <rect class="box player" x="20" y="192" width="440" height="68" rx="10"/>
  <text x="40" y="220">3. The player agrees</text><text class="dim" x="40" y="242">nothing runs before; a secret goes only to their machine</text>
  <path class="line" d="M240 260V280" marker-end="url(#do-it-arrow)"/>
  <rect class="box" x="20" y="284" width="440" height="68" rx="10"/>
  <text x="40" y="312">4. The executor runs</text><text class="dim" x="40" y="334">a fixed command of a closed list, allowed by the owner</text>
  <path class="line" d="M240 352V372" marker-end="url(#do-it-arrow)"/>
  <rect class="box" x="20" y="376" width="440" height="68" rx="10"/>
  <text x="40" y="404">5. The check proves it</text><text class="dim" x="40" y="426">it only reads; the step is done when it passes</text>
</svg>

## Three kinds of steps

Every step of a quest is one of three things. **The game does it**: installing a program, changing a setting, connecting a channel. The step shows its plan card, with a button that names the action. **You choose**: a preference only the player has, such as the time of a morning brief; the choice feeds a later step. **It is yours**: speaking, approving a window of the system, picking up your phone, creating an account on another site. Only these keep a button that says "I did it", and only when nothing on the machine can show it.

Take "Connect Telegram". Creating the bot happens in Telegram, so that step is the player's. Pasting the bot's token, connecting the channel and approving the phone are the game's: the step asks for the token in a password field, the card says it will run `openclaw channels add`, and once the player agrees, the game runs it and then checks that the channel has an account.

## Why the file cannot say what to run

A pack names an action from a **closed list** of executors; it never contains a command. The game knows each executor's exact command, what it writes, and how to undo it, and it runs one only if the owner of the machine started the game with that capability. A pack from a stranger can therefore offer actions, never invent them. The same goes for proofs: a check type is read-only by design and never returns a value read from the machine.

## Secrets never stay

A token, a key or a one-time code is typed by the player in the card, in a password field. It goes once to the player's own machine and straight to the program, by its standard input or its own secret store. The game never keeps it, never shows it again, never writes it in the save or a log, and your pack cannot prefill it or store it.

## What it means for you

- Give every step the machine can do an executor and a check: the check, not the run, completes the step.
- Mark the rest with why only the player can do it, and help anyway: open the right pane, then prove it.
- Ask for secrets with a `secret` input; never write one in a file.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'An executor, its inputs and a check.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Executors', text: 'The closed list of what a step may run.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
  { title: 'Check types', text: 'What the protocol proves on the machine; the game adds its own.', link: 'https://docs.altasystem.ai/reference/standards/checks', kind: 'reference' },
]" />
