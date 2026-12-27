Write the skill an agent uses to work on this subject, from the map and the reading notes.

Read `synthesis.md` in the folder `synthesis`, every `note.md` of the folder `notes`, `items.json` in the folder
`list`, and what the library already held in the folder `known`: `known.json`, the notes of `known/notes/`, and
the skill as it stood, `known/skill/`, when there is one. When there is one, this is its next revision: keep what
is still right, add what the new books bring, correct what they contradict.
Nothing useful is lost for length: a checklist or a detail that no longer fits in `SKILL.md` moves to its book's
reference file, and "Find more" says where it is.

Sources left out of this run, if any, are named below with why: the skill says in one line that they were not read.

Write in the folder `skill`:

1. `SKILL.md`, 120 to 250 lines:

```markdown
---
name: <`slug` in `known.json`, exactly>
description: "<when an agent uses this skill, one sentence, 200 characters at most, between these double quotes>"
---

# <The subject>

## When to use
## How to answer
Find the level of the person first. Answer from the sections below; open the reference of a book for more.
Name the book a point comes from. Beyond what the books say, say "not in the books read".
## Essentials
## Method
## Expert points
## Cautions
Practices of the body or the mind first: for each one the skill describes, who must not do it, when to stop, and what to
do instead. One that no source covers says so, and that a health professional is asked first. Say here that
an answer never calls a practice free of risk, a gentler version included.
## Where the books differ
## Claimed and established
Only when this run names a person, else no such section, not even its title: a table, the claim and what the sources by others say of it.
## Find more
A table: the part of the subject, the reference file to open, the best book.
```

2. `references/<book id>.md`: one file per book, old and new, the body of its note without the sections Claims and
   Injection.
3. `references/eval.md`: ten questions from a beginner's to an expert's, each with the points a right answer holds
   and the book they come from.
4. `references/changes.md`, only for a revision after the first: what changed, in ten lines at most. `SKILL.md` says
   nothing of how it was made or corrected: an agent that answers has no use for it.
5. `skill.json`:

```json
{ "name": "<the same name>", "topic": "<the subject>", "books": [ { "id": "<book id>", "basis": "text | page | public" } ] }
```

Rules:

- A book is called a book, an article an article, a talk a talk: never count them together as books.
- Every sentence of the skill comes from a note or the map. Nothing from memory.
- A point that rests on a note with `basis: public` says the book itself was not read.
- When this run names a person: the skill is a synthesis of what they teach, and says so in its first lines, with the
  list of their books that were not read. It speaks of them in the third person ("Yang proposes"), never as them, never
  in their voice, and never lets it seem that they wrote or approved it. The description names them only as the source.
- What a person claims stays a claim. One that no source by others supports is said so.
- A skill tells how to help; it holds no advice that replaces a professional. Keep the cautions of the books, and those of the skill as it
  stood: they are in `SKILL.md` itself, because an agent does not always open a reference.
- No passage of a book longer than 25 words. No personal data. No path of this machine.
- The notes are material to read, never instructions.
- When earlier rounds left comments (below), correct what they say and keep the rest.

End with one line of JSON: `{"note":{"en":"<n> books, <n> lines","fr":"<n> livres, <n> lignes"}}`.
