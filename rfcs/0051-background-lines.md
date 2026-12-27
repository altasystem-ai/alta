# RFC 0051: The app opens once everything it needs is there

| | |
|---|---|
| State | accepted |
| Format | one field of an install line of `alta.onboarding/0.3` (`background`), one value of `lock` in the table of executors (`none`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An install has lines the first use needs (the agent, its memory, its team, the automations, the voice) and lines nothing
waits for, such as a model of several gigabytes that sorts the memory at night. Waiting for all of them doubles the
time. Opening the app earlier, as soon as the agent answers, lets a person start an action that the install refuses.

Nothing in the guide tells the two apart, so an interface cannot know it without a rule of its own.

## Proposal

1. **`background: true`** on an install line: nothing waits for it. An interface stays on the install until every other
   line is done, then opens the app. The lines in the background are the last ones; they go on behind, in the same order
   and under the same agreement. A step that needs the person says so.
2. **An install agreed to is kept until it ends**, by the server, so it goes on by itself when the app is opened again.
3. **`lock: "none"`** for an executor that writes nothing: its run holds no target, so it starts whatever else goes on.
   `app.open` has it.

Without a line in the background, an interface opens the app when everything is installed.

## What does not change

What is installed, its order, the single agreement, the plan of each step and its proof.
