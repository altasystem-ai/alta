---
title: "The plan card and the player's consent"
type: concept
description: "Nothing acts on a player's machine before its owner says yes on a plan card, and no agent or pack can say it for them."
---

# The plan card and the player's consent

Nothing changes on a player's machine before they say yes. Every action shows a plan card first, and only the player can accept it: not a quest pack, not a store item, not an agent.

<svg class="alta-diagram" viewBox="0 0 480 360" role="img" aria-labelledby="ct-title-en">
  <title id="ct-title-en">The plan card: an action is proposed, the card shows the plan, the player agrees, the action runs, a check proves it. An agent can propose, but stops before the player's yes.</title>
  <defs><marker id="ct-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="300" height="60" rx="10"/>
  <text x="40" y="34">Proposed</text><text class="dim" x="40" y="54">by a quest, an item or an agent</text>
  <path class="line" d="M170 68V84" marker-end="url(#ct-arrow-en)"/>
  <rect class="box" x="20" y="88" width="300" height="60" rx="10"/>
  <text x="40" y="114">The plan card</text><text class="dim" x="40" y="134">what runs, what changes, how to undo</text>
  <path class="line" d="M170 148V164" marker-end="url(#ct-arrow-en)"/>
  <rect class="box player" x="20" y="168" width="300" height="60" rx="10"/>
  <text x="40" y="194">The player says yes</text><text class="dim" x="40" y="214">in the game, nowhere else</text>
  <path class="line" d="M170 228V244" marker-end="url(#ct-arrow-en)"/>
  <rect class="box" x="20" y="248" width="300" height="48" rx="10"/>
  <text x="40" y="277">It runs</text>
  <path class="line" d="M170 296V308" marker-end="url(#ct-arrow-en)"/>
  <rect class="box" x="20" y="312" width="300" height="44" rx="10"/>
  <text x="40" y="339">A check proves it</text>
  <path class="line" d="M20 158H460" stroke-dasharray="4 4"/>
  <text class="dim" x="340" y="148">an agent stops here</text>
</svg>

## What the card says

Before anything runs, the card says in plain words what will run, what it will change, whether it can be undone and how, and what it needs from the player: a name, a choice, sometimes a token typed in a password field. A step that changes nothing, like opening a pane of the system settings, runs in one click without a card.

## Who may act, and when

An action runs only if three things hold. The step names an action from the game's closed list: a pack never contains a command. The owner of the machine started the game with that capability: installing, setting up, sending an agent; each one is off until they turn it on. And the player accepts the card. If a capability is off, the card says so and which switch would turn it on.

Take a store item that installs a workflow. The item lists the action; the game shows the card with the exact workflow, version and how to remove it; the player agrees; the game runs it, then checks that the workflow is there.

## Agents propose, players decide

The player's own agents can be sent on missions, and a coding agent can write content through the author tools. Neither can accept a plan card. An agent may propose an action; the card waits in the game until the player answers. A secret typed in a card goes only to the player's own machine and straight to the program that needs it.

## Undo, never delete

Every action that writes says how it is undone. An undo turns things off or archives them: it never deletes and never installs something new.

## What it means for you

- Describe actions with the closed list of executors; the card is written for you from it.
- Expect any action to wait for a yes, and design the step so it makes sense to the player before it runs.
- Never ask for a secret anywhere but a `secret` input.

<NextSteps :items="[
  { title: 'The game does it, the player agrees', text: 'Why a step runs only after a yes.', link: '/concepts/do-it', kind: 'concept' },
  { title: 'Make a step that does it', text: 'An executor, a check and the player’s yes.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Executors', text: 'The closed list of what a step may run.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
]" />
