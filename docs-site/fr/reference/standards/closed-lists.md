---
title: "Listes fermées"
type: "reference"
outline: [2,2]
---


# Listes fermées

Les seules valeurs qu'un fichier peut écrire dans ces champs. Elles grandissent avec le standard, jamais depuis un pack.

<p class="alta-lang-note">Les descriptions sont en anglais, comme les messages de la CLI.</p>

Les [exécuteurs](/fr/reference/standards/executors) et les [types de vérification](/fr/reference/standards/checks) ont leur page.

## Sortes d'étape {#step-kinds}

`kind` d'une étape.

| Sorte | Sens |
|---|---|
| `action` | The game does it: a Do it button, a plan card, the executor of `run`, then the `check` proves it. |
| `check` | Proven by the machine alone: the step completes when its `check` passes. |
| `choice` | The player picks one of `choices`; the answer is kept (`saves`) and can feed later steps. |
| `manual` | Only the player can do it, and the step says why (`human`); a helper `run` and a `check` may still help. |
| `command` | A command the player copies into their own terminal (`cmd`, per system), proven by a `check`. |
| `link` | Opens an https page (`open`), for reading or for an action on another site. |
| `mission` | Sends an agent away with written instructions (`mission`); done when it comes back with an answer. |

## Sortes de champ {#input-kinds}

`kind` d'un champ (`inputs[]`).

| Sorte | Sens |
|---|---|
| `text` | A text field: 1 to `max` characters (default 200, at most 2000), no control character, an optional anchored `pattern`. |
| `choice` | Buttons or a list: one of `choices` (the same shape as a choice step's). |
| `email` | An e-mail field: a plain address, 254 characters at most. |
| `path` | A path that starts with `~/` or `/Volumes/`, without `..`; `must` says if it must exist, be a folder or a file. |
| `number` | A number field: a finite number between `min` and `max`. |
| `boolean` | A box: true or false. |
| `secret` | A password field: never prefilled, never kept, never shown again; it only feeds an argument the executor declares secret. |

## Pourquoi une étape reste au joueur (`human`) {#human}

Obligatoire sur une étape `manual` depuis `alta.quests/0.3`.

| Raison | Sens | Par exemple |
|---|---|---|
| `speak` | The player must speak or record themselves. | Say hello out loud. |
| `approve` | A window of the system or of a provider asks for the player's agreement. | Allow the microphone; accept Google's consent page. |
| `device` | Another device, or a physical gesture. | Send a message from your phone. |
| `external` | An action on a third-party site or app. | Create a bot with BotFather. |
| `judge` | The player's opinion, agreement or listening. | This voice suits me; I agree to voice cloning. |
| `before` | It happens before the game exists. | Download and open Alta. |

## Types de quête {#quest-types}

`campaign` · `daily` · `repeatable` · `instant` · `repair` · `system` · `personal`

## Sortes d'entité {#entity-kinds}

`core` · `agent` · `module` · `proposed` · `automation` · `automation-orphan` · `device` · `account` · `interface` · `market` · `peer`

## Agents d'une mission {#mission-agents}

`daemon` · `architect` · `operator` · `reviewer` · `guardian`
