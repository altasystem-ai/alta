# RFC 0078: Alta's automations follow its versions

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` §13 (the check `automations`, the repair `automations.follow`), §14 (the reason `UpdateAsks`), `alta.system/1` §2 (the health of an update that is asked) |
| Issue | none (an automation refused on a Mac: its text was updated by hand, not the commands of its agent) |
| Authors | the maintainers |

## Problem

An update of Alta copies its files. The automations it made in the runtime at the install keep the text of that day, and
its agents the commands allowed that day. So a correction in an automation reaches a new install only. And when the text
alone is updated by hand, it may run a command its agent is refused: the automation then fails at every pass.

Two things stop a plain replacement. An automation changed by its owner must stay as it is. And a version that asks for
more than the owner agreed to waits for the owner (alta-chart §14).

## Proposal

### 1. Alta knows what it wrote

When the engine creates or updates one of its automations, it keeps a fingerprint of what the runtime then holds: the
agent, the text, the trigger, the hours and the tools. An automation that still has it was changed by nobody. One with
another fingerprint, or none, is its owner's.

### 2. The check `automations { state }`

- `current`: each automation nobody changed has the text of the version installed.
- `allowed`: each of the engine's agents may run every command its chart names.

A failure is `outdated`: what is there works, an update is due.

### 3. What runs alone

The repair `automations.follow`, of the class `safe`, gives the new text to the automations nobody changed. On stays on, off
stays off, but for those the engine itself paused because the AI of the machine was too slow: they are on again once the
AI is another one. It never allows a command.

### 4. What is asked

An automation whose agent lacks a command keeps its earlier text, which goes with the earlier commands. The proof `allowed`
has no repair, so the guard asks: the object is `degraded` with the reason `UpdateAsks`, and its todo is the step of the
agents, with its plan card: that step proves `allowed` too, so it is to do again until the agreement, and no automatic
drive runs it for that. Applying it adds the commands, then the text.

## Compatibility

An automation made before the fingerprint has none, and is left as it is. No code takes it over.

## Left out

- The automations of the charts, which their own updates carry (alta-chart §14).
- Taking back a command a new version no longer needs: the install says it and keeps it.
