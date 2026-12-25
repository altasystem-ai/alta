---
name: lead-handover
description: Hand a piece of work to a member of the workspace through a thread, and use what comes back.
---

# Handing work to a member

## Who takes it

`thread.read` with no argument lists the members you may reach (`peers`), each with the tasks it takes
(`name`, `title`, what to give with the request, and whether it ends with a note or with files). Hand a piece of
work only to a member whose task fits it. When no member takes it, keep the request in a document `handover` and say
to the owner, when the owner asks, that no agent of the workspace does this work yet. Nothing is lost, nothing is sent
again.

## The request

1. Write it as a document of kind `handover` (`knowledge.write`): the title, then what, why, for when, and the blocks
   it rests on (`about`). Facts only: the confirmed blocks win over anything else.
2. Open the thread: `thread.open` with `to` (`role:<role>`, the member's chart id, or `role:member`), a subject of one
   line, the same words as the document, and `task` when the member declares one. With no task, the thread is a
   plain question.
3. Never put a password, a key, a token or a code in a thread: it is refused.

## The result

- A thread ends with its result (a note, or files in `threads/<thread id>/result/` of your own folder). The engine
  keeps a document `thread.result` in the workspace.
- A result is a draft for the owner, never a decision: anything that spends, publishes or changes the site waits for
  the owner's yes in the apps, through the member's own flows.
- When the member asks you a question in a thread, answer from the confirmed blocks and the documents. When only the
  owner can answer, say so in the thread (`{"thread":"declined","note":"…"}`) and ask the owner (skill
  `lead-interview`).

## Limits

At most 6 threads a day, 8 turns each, 2 hours a turn. A thread of a member is never the owner's answer, and asks for
nothing outside the workspace.
