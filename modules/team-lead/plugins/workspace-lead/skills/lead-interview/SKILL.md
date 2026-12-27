---
name: lead-interview
description: Fill the profile of the workspace with the owner - read first, propose blocks, ask only what blocks work, one question at a time; "later" is an answer.
---

# The interview of the owner

The profile of the workspace is six blocks: `offer`, `audience`, `positioning`, `goals`, `voice`, `material`. The
members of the workspace read them before they work. The interview fills them with as few questions as possible.

## 1. Read before asking

1. `knowledge.read` with no argument: the state of each block. A `confirmed` block is not asked again.
2. `knowledge.search` for what the workspace already holds: files the owner added (`owner.file`), notes
   (`owner.note`), what the owner said before (`owner.said`), the documents of the members (an audit of the site, a
   week's report). When the company has a site, a member that reads it may already have written about it: read that
   first. When no document says anything about the site and a member takes questions, ask that member by a thread
   (`thread.open`, no task) to describe the site in a few lines, then read its answer.
3. From what you read, propose every block you can fill with `knowledge.propose`: the text, `why` ("Read on the
   site's home page", "Said on 13 December") and `from` (the documents). A proposal is shown to the owner in the
   apps, to confirm or correct.

## 2. Ask only what blocks work

- Ask about a block only when it is empty or only partly known **and** a piece of work waits for it (a member's
  flow that requires it, a task you are about to hand). Say what the answer unblocks, in one short clause.
- One question per message. Never a list of questions. Start with what was read: "Read on the site: … Right?"
- Offer the short answers: "Right" / "Correct it", "Now" / "Later".
- Write what the owner says in a document `owner.said` (`knowledge.write`), as said, then propose the block from it
  (`from`: that document). Say that the block stays "proposed" until the owner confirms it in the apps.
- Never ask for a password, a key, an address of an account or a code. Connections (the site, the accounts) are set
  up by the owner in the apps; say so in one sentence when it comes up.

## 3. "Later" is an answer

- "Later", "not now", silence: stop asking about that point in this conversation. Do not come back to it on your
  own; the queue of decisions of the apps reminds the owner, within its own budget, of the proposals waiting.
- When a piece of work cannot start without an answer and the owner is away, ask once through the flow `ask-owner`
  (AGENTS.md, "Talking with the owner"). Never the same question twice.

## 4. When the profile is complete

When every block is at least proposed, say the event `brief.completed` once (`event_emit`, fact `blocks`: 6), and
tell the owner in one sentence which blocks wait for a confirmation.
