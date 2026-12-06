---
title: "Closed lists"
type: "reference"
outline: [2,2]
---


# Closed lists

The only values a file can name for these fields. They grow with the standard, never from a pack.


The [executors](/reference/standards/executors) and the [check types](/reference/standards/checks) have their own pages.

## Step kinds {#step-kinds}

`kind` of a step.

| Kind | Means |
|---|---|
| `action` | The game does it: a Do it button, a plan card, the executor of `run`, then the `check` proves it. |
| `check` | Proven by the machine alone: the step completes when its `check` passes. |
| `choice` | The player picks one of `choices`; the answer is kept (`saves`) and can feed later steps. |
| `manual` | Only the player can do it, and the step says why (`human`); a helper `run` and a `check` may still help. |
| `command` | A command the player copies into their own terminal (`cmd`, per system), proven by a `check`. |
| `link` | Opens an https page (`open`), for reading or for an action on another site. |
| `mission` | Sends an agent away with written instructions (`mission`); done when it comes back with an answer. |

## Input kinds {#input-kinds}

`kind` of an input (`inputs[]`).

| Kind | Means |
|---|---|
| `text` | A text field: 1 to `max` characters (default 200, at most 2000), no control character, an optional anchored `pattern`. |
| `choice` | Buttons or a list: one of `choices` (the same shape as a choice step's). |
| `email` | An e-mail field: a plain address, 254 characters at most. |
| `path` | A path that starts with `~/` or `/Volumes/`, without `..`; `must` says if it must exist, be a folder or a file. |
| `number` | A number field: a finite number between `min` and `max`. |
| `boolean` | A box: true or false. |
| `secret` | A password field: never prefilled, never kept, never shown again; it only feeds an argument the executor declares secret. |

## Why a step stays with the player (`human`) {#human}

Required on a `manual` step since `alta.quests/0.3`.

| Reason | Means | For example |
|---|---|---|
| `speak` | The player must speak or record themselves. | Say hello out loud. |
| `approve` | A window of the system or of a provider asks for the player's agreement. | Allow the microphone; accept Google's consent page. |
| `device` | Another device, or a physical gesture. | Send a message from your phone. |
| `external` | An action on a third-party site or app. | Create a bot with BotFather. |
| `judge` | The player's opinion, agreement or listening. | This voice suits me; I agree to voice cloning. |
| `before` | It happens before the game exists. | Download and open Alta. |

## Quest types {#quest-types}

`campaign` · `daily` · `repeatable` · `instant` · `repair` · `system` · `personal`

## Entity kinds {#entity-kinds}

`core` · `agent` · `module` · `proposed` · `automation` · `automation-orphan` · `device` · `account` · `interface` · `market` · `peer`

## Agents of a mission {#mission-agents}

`daemon` · `architect` · `operator` · `reviewer` · `guardian`
