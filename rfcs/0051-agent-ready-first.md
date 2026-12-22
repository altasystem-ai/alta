# RFC 0051: The agent opens as soon as it answers

| | |
|---|---|
| State | accepted |
| Format | one field of the `screens` of `alta.onboarding/0.3` (`ready`), one value of `lock` in the table of executors (`none`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An install opens the agent once its last line is done. The agent needs only its runtime, its model and its name; the
memory, the team, the flows and the voice take most of the time. A person waits for things the first conversation does
without.

Nothing in the guide says from which step the agent answers, so an interface cannot know it without a rule of its own.
And an action that only opens a window is refused while an install step runs, because every run holds the machine.

## Proposal

1. **`screens.ready`**, a step of an install line. Once it is done the agent answers, and an interface may open it. The
   other lines go on behind, in the same order and under the same agreement. A step that needs the person says so.
2. **`lock: "none"`** for an executor that writes nothing: its run holds no target, so it starts whatever else goes on.
   `app.open` has it.

Without `ready`, an interface opens the agent when everything is installed.

## What does not change

What is installed, its order, the single agreement, the plan of each step and its proof.
