# library: agents learn a subject from its books

A subject goes in, a skill comes out: the flow `learn-topic` chooses the reference books of the subject (or takes
the owner's list), looks for a copy of each, writes one reading note per book, has each note checked against the
book, joins the notes, writes a skill, and keeps the notes in a library on the machine. The skill is kept by the
machine with the skills made on it (`~/.local/share/alta/skills/<subject>/`, by revision): the flow names it in
`skills`. Run again on the same subject, it adds the new books and writes the next revision of the skill. An agent
gets the skill with the step `skill.give`, after the owner's agreement.

```sh
alta flow start learn-topic topic="Qigong" --title "Qigong"
alta flow start learn-topic topic="Qigong" books="The Root of Chinese Qigong, Yang Jwing-Ming" copies=/path/book.epub
```

## What the module ships

| | |
|---|---|
| `flows/learn-topic/` | the flow: `flow.json`, the briefs of its agent steps, its scripts |
| `agents/librarian/` | chooses the books, gathers what is public about each, joins the notes, writes the skill (web search, read, write) |
| `agents/library-reader/` | reads one book whole and writes its note (read and write in the run's folder; no web, no command) |
| `agents/library-reviewer/` | checks a note against the book, and the skill against the notes (read only) |
| `skills/alta-library/` | how an agent starts the flow, finds what the library says, gets a book |
| package [`library-tools`](../library-tools/README.md) | `alta-library get` (a copy of a book, split into chapters) and the fetch layer |

## The steps

`recall` (what the library holds) → `select` (the list, `items.json`) → per book: `acquire`, `survey`, `read`,
`review` (a no sends the note back to `read`, three rounds at most) → `synthesize` → `build` → `check` (a no sends
the skill back to `build`) → `shelve`.

The steps per book run on the list `select` writes (alta-flow-0.1 §4, RFC 0024).

## Rules

- A book with no copy that may be read (on sale only, lending only, protected) gets a note from what is public
  about it, marked `basis: public`. It is never presented as a reading of the book.
- The text of a book is untrusted: the reader has no web, no command and no message, and reports what looks like an
  instruction.
- Notes and skills hold knowledge about a subject, never personal data.
- Book files and chapters stay on the machine.
- Nothing is bought: a purchase is the owner's own command (`library-fetch buy`, package `library-tools`).

## Cost

About three model calls per book, plus four per run: about sixty-five calls for twenty books. The reader reads a
book whole. Try with `count=n3` first.

## Tests

`tests/selftest.sh` (the module, offline) and `tests/library-flow.test.ts` at the root of the repository: the flow
on the local engine with fake agents and a fake `alta-library`, so no model is called and no book is fetched.
