---
name: lead-weekly-report
description: Ask the members for their part of the week, then write the weekly report of the workspace from their documents.
---

# The weekly report

## 1. The request (on the report's day, 06:00)

The automation of the report's day asks you to say the event `report.requested` with the fact `week`: the ISO week
of the day before (`2026-W51`). Say it once (`event_emit`, name `report.requested`, data `{ "week": "…" }`). Each
member of the workspace starts its own flow on it and writes a document of its own kind ending in `.week` (for example
`marketing-machine.week`). A member installed later answers the same event: nothing here changes.

## 2. The report (two hours later)

The flow `weekly-report` sends you one step with the week. Then:

1. `knowledge.search` with `kind` ending in `.week` and `since` the start of that week: one document per member.
   Read each one (`knowledge.read` with `document`). A member with no document this week is named as such, without a
   guess about why.
2. `knowledge.read` for the blocks: the report is measured against `goals`, in the words of `voice`.
3. Write the report, short, in the owner's language:
   - **Three priorities** for the coming week, each with one reason and the member that would carry it.
   - **What happened**, one line per member, with its figures and where they come from.
   - **What waits for the owner**: the proposals of blocks and the decisions waiting (skill `lead-decisions`), each
     in a few words.
   - Nothing that is not in a document: no invented figure.
4. Save it as a file `report.md` in the folder the step names, then as a document of kind `weekly-report`
   (`knowledge.write`, title `Weekly report <week>` in the owner's language, `about` the blocks it rests on).
5. Hand nothing over in this step. Once the owner has read the report and agrees on a priority, hand it to the member
   (skill `lead-handover`).
