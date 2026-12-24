# RFC 0058: A join goes on without the items that failed

| | |
|---|---|
| State | accepted |
| Format | one field of a step of `alta.flow/0.1` (`partial`), one field of `alta.flow-step/0.1` (`left`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A flow reads twenty sources, one step per source, then joins the notes. One source fails for good: its page is gone, or
its text cannot be read. The nineteen others go on, but the join waits for every item, so nothing comes out of the run
until a person takes it up again. For a list a step found by itself, that is the usual case, not the exception.

Writing the failure as a success ("no text") hides it from the run, and every author has to invent it again.

## Proposal

1. **`partial: true`** on a step with no `each` that comes directly after a step with one. It starts once every item is
   done or lost, as long as one is done. An item is lost when one of its steps failed for good.
2. **`left`** tells that step which items are missing and why: in the input of a script, and as a paragraph of the
   message to an agent. What it reads holds the other items only.
3. The run ends `done`. The failed instances stay in its state with their errors.

Without `partial`, a join waits for every item, as it does now.

## What does not change

Retries and verdicts, which come before an item is lost; the run fails when no item is left.
