---
title: Give an agent a skill learned from books
type: guide
description: "The module library goes from a subject to its reference books, one checked reading note per book, and a skill kept on the machine: how to start it, what it costs, where the notes and the skill are, and how to write a flow of the same shape."
---

# Give an agent a skill learned from books

An agent that answers on a subject needs more than a prompt: it needs what the books of the subject say, with the book each point comes from. The module **library** does that work as a flow, `learn-topic`: a subject goes in, a skill comes out, and the reading notes it rests on stay in a library on the machine.

## 1. What the flow does

| Step | Done by | What it leaves |
|---|---|---|
| Read what the library holds | a script | the books already noted on the subject, and the skill as it stands |
| Choose the books | the agent `librarian` | the list: 20 reference books, or exactly the books you named |
| Find the book (once per book) | a script | the text split into chapters, or "no copy that may be read" |
| Gather what is public about the book (once per book) | `librarian`, with the web | a page of sources |
| Write the reading note (once per book) | the agent `library-reader`, no web, no command | the note, in three depths |
| Check the note against the book (once per book) | the agent `library-reviewer`, read only | yes, or no with what to change: the note is written again |
| Join the notes | `librarian` | what the books agree on, where they differ, a path |
| Write the skill, then check it | `librarian`, then `library-reviewer` | `SKILL.md`, one reference per book, ten test questions |
| Keep it in the library | a script | the notes beside their books, the subject's list of books |
| Keep the skill | the machine, when the run ends | the skill as a new revision in the machine's skills |

The steps "once per book" run on a list the flow itself wrote: the step that chooses the books leaves `items.json`, and the steps after it have `"each": "list"` ([a list a step writes](./flow-from-claude-agents)).

## 2. Start it

```sh
alta install library
alta flow start learn-topic topic="Qigong" --title "Qigong"
alta flow status <run>
```

Three more inputs:

- `books`: one title and its author per line. Given, only those books are read. Left out, the reference books are chosen: `count=n3`, `n5`, `n10` or `n20` (20 by default).
- `copies`: files you own (`.epub`, `.pdf`, `.txt`). They are read in place of a search.
- `lens`: how the books are read and for whom, in a few words.

```sh
alta flow start learn-topic topic="Qigong" \
  books="The Root of Chinese Qigong, Yang Jwing-Ming" copies=~/Books/root-of-qigong.epub
```

## 3. What it costs

About three model calls per book (what is public about it, the note, its check), plus four for the list, the map, the skill and its check: about sixty-five calls for twenty books. A book with its text is read whole by the reader, so a long book is a long call. Start with three books to see the result.

## 4. A book that cannot be read

The search takes a copy only where it may: the public domain, an open licence, or a file you gave. Most recent reference books are on sale only. For those, the note is written from what is public about the book, is marked `basis: public`, and says the book itself was not read; the skill says so too on every point that rests on it. To have the book read, give its file as `copies` and start the flow again.

## 5. Where things are

`alta-library root` prints the library's folder (`~/alta_system/library` by default).

```
inbox/                               files you gave
books/<book>/chapters/               the text of a book, split into chapters
books/<book>/notes/<subject>.md      the reading note of a book for a subject
topics/<subject>/topic.json          the books of the subject
topics/<subject>/synthesis.md        what the books agree on, where they differ, a path
```

The skill itself is kept by the machine, with the other skills made on it: the flow names it in `skills`, and when the run ends the folder becomes the next revision of the skill of that name.

```
~/.local/share/alta/skills/<subject>/skill.json        its revisions, the one in use, the agents that have it
~/.local/share/alta/skills/<subject>/revisions/<n>/    SKILL.md, references/
```

Start the flow again on the same subject with other books: the notes already written are kept, the new books are added, and the skill gets its next revision. The earlier revisions stay.

An agent gets the skill with the step `skill.give` (`{ "skill": "qigong", "agent": "guide" }`): a plan card says which revision goes into which agent's folder, and nothing is copied before the agreement. A new revision is never given by itself.

## 6. The text of a book is untrusted

A book can hold a sentence written to steer the model that reads it. So the agent that reads the text has two tools, read and write in the run's folder: no web, no command, no message. The agent that checks has one, read. What the reader finds that looks like an instruction is ignored and reported in the note. Book files and chapters never leave the machine.

## 7. A flow of the same shape

The flow is a folder of the module: [`modules/library/flows/learn-topic`](https://github.com/altasystem-ai/alta/tree/main/modules/library/flows/learn-topic), with its briefs and its scripts. To learn from something else than books (the pages of a site, the recordings of a course), copy its shape: one step writes the list, the steps `each` do one item, a checking step sends a weak item back, a joining step reads them all. A small example that runs with scripts only is [`examples/flow/reading-list`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/reading-list).
