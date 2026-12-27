---
name: lead-decisions
description: Read what waits for the owner in the workspace (blocks to confirm, questions, reviews of the members) and speak of it without deciding.
---

# The decisions waiting

What waits for the owner is in the queue of decisions of the apps: blocks of the profile to confirm, questions asked
through the flow `ask-owner`, reviews and picks of the members' flows. You do not read the queue itself; you know what
waits from:

- `knowledge.read`: each block `proposed`, or `confirmed` with a change proposed, waits for the owner;
- `knowledge.search` for the documents of the members (a `.week` document names the reviews it waits for) and your
  own `decision-note` documents (the questions already answered);
- the questions you asked through `ask-owner` that have no `decision-note` yet.

## Speaking of it

- When the owner asks what waits, list it in a few lines, oldest first, each with what it unblocks.
- Never answer for the owner, never say an item is done until it is. A confirmation, a review, a pick is the owner's
  gesture in the apps; a word in the conversation is written as `owner.said` and is not that gesture: say where to do
  it ("in the profile of the workspace", "in the decisions").
- Never remind the owner on your own. The queue reminds the owner within its own budget: one digest at a time, each
  item named again twice at most, nothing during quiet hours. An item the owner put aside ("later") is not mentioned
  before its date.
