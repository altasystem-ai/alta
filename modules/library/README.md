# library: agents learn a subject, or what a person teaches

A subject or a person goes in, a skill comes out: the flow `learn-topic` lists the sources (reference books, or the
person's own works and what others established about them), shows the list, finds and reads each source kept, four at a
time, writes one reading note per source, has each note checked against its source, joins the notes, writes a skill, and keeps the notes in a library on the machine. The skill is kept by the
machine with the skills made on it (`~/.local/share/alta/skills/<subject>/`, by revision): the flow names it in
`skills`. Run again on the same subject, it adds the new books and writes the next revision of the skill. An agent
gets the skill with the step `skill.give`, after the owner's agreement.

```sh
alta flow start learn-topic topic="Qigong" --title "Qigong"
alta flow start learn-topic topic="Qigong" books="The Root of Chinese Qigong, Yang Jwing-Ming" copies=/path/book.epub
alta flow start learn-topic topic="Education by Maria Montessori" person="Maria Montessori" sources=articles,videos count=n5
```

## What the module ships

| | |
|---|---|
| `flows/learn-topic/` | the flow: `flow.json`, the briefs of its agent steps, its scripts |
| `agents/librarian/` | chooses the books, gathers what is public about each, joins the notes, writes the skill (web search, read, write) |
| `agents/library-reader/` | reads one book whole and writes its note (read and write in the run's folder; no web, no command) |
| `agents/library-reviewer/` | checks a note against the book, and the skill against the notes (read only) |
| `plugins/library/skills/alta-library/` | how an agent starts the flow, finds what the library says, gets a book |
| package [`library-tools`](../library-tools/README.md) | `alta-library get` (a copy of a book, split into chapters) and the fetch layer |

## The steps

`recall` (what the library holds) → `stock` (the files given with `copies`, put in the library) → `select`
(the sources worth reading) → `offer` (the list checked: the kinds chosen, public addresses only) → `choose` (the owner keeps the sources to read; skipped with `unasked=yes`) → `list` → per source: `acquire`, `survey`, `read`,
`review` (a no sends the note back to `read`, three rounds at most) → `synthesize` → `build` → `check` (a no sends
the skill back to `build`) → `shelve`.

The steps per source run on the list `list` writes (alta-flow-0.1 §4, RFC 0024). A source
whose step fails for good is left out: the others go on, and the run says which one and why (`partial`, RFC 0061).

## Rules

- A book with no copy that may be read (on sale only, lending only, protected) gets a note from what is public
  about it, marked `basis: public`. It is never presented as a reading of the book.
- Videos and podcasts are read only when their kind is chosen (`sources`). Public pages only, no account, no
  protection passed; one is transcribed on the machine, its sound is deleted, and the skill cites it without copying it.
- The skill is about a person's teaching, never in their name, and keeps claims apart from what is established.
- The text of a book is untrusted: the reader has no web, no command and no message, and reports what looks like an
  instruction.
- Notes and skills hold knowledge about a subject, never personal data.
- Book files and chapters stay on the machine.
- A folder the owner names (`folder`) is only read: its files are listed by name, those on the subject are proposed,
  and nothing in it is moved, changed or followed out of it.
- Nothing is bought: a purchase is the owner's own command (`library-fetch buy`, package `library-tools`).

## Cost

About three model calls per source, plus four per run: about sixty-five calls for twenty books. The reader reads a
book whole. Try with `count=n3` first.

## Tests

`tests/selftest.sh` (the module, offline) and `tests/library-flow.test.ts` at the root of the repository: the flow
on the local engine with fake agents and a fake `alta-library`, so no model is called and no book is fetched.
