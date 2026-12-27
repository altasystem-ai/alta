---
title: Give an agent a skill learned from books or a person
type: guide
description: "Start the flow learn-topic: from a subject or a person to its sources, one checked reading note per source, and a skill an agent can be given."
---

# Give an agent a skill learned from books or a person

By the end of this page, the machine holds a skill on a subject, or on what a person teaches, written from its sources with one checked reading note per source, and one of your agents is given it.

An agent that answers on a subject needs more than a prompt: it needs what the books of the subject say, with the book each point comes from. The module **library** does that work as a flow, `learn-topic`: a subject goes in, a skill comes out, and the reading notes it rests on stay in a library on the machine.

<Prereqs time="10 minutes, then the run">

- A Mac with Alta OS and its Setup done up to **The flows engine**: [Install Alta OS](/start/alta-os).
- The `alta` command: [Install the CLI](/start/install).
- Python 3.10 or later on the Mac: the module's tools need it.

</Prereqs>

<Steps>

<Step title="Install the module and start a run" id="start">

```sh [Terminal]
alta install library --yes
alta flow start learn-topic topic="Qigong" count=n3 --title "Qigong"
alta flow status <run>
```

`alta flow start` prints the id of the run, to write in place of `<run>`. `count=n3` reads three sources, enough to see the result: [What it costs](#what-it-costs) says how many model calls a run makes. The run then waits with the list of what it found: `alta flow answer <run> choose --pick <id>,<id>` keeps the sources to read, and `unasked=yes` at the start reads them all. `alta flow status` shows the run step by step, and the **Flows** page of Alta OS shows the same run.

</Step>

<Step title="Choose the books" id="books">

Four more inputs decide what is read:

- `books`: a title and its author each, a semicolon or a new line between two. Given, only those books are read. Left out, the sources are chosen, reference books first, with articles and podcasts that can be read in full: `count=n3`, `n5`, `n10` or `n20` (20 by default).
- `copies`: files you own (`.epub`, `.pdf`, `.docx`, `.txt`). They are read in place of a search.
- `folder`: a folder of books on the Mac, by its full path. The books on the subject are proposed in the list; they are read where they are, and nothing in the folder is moved or changed. The text of a scanned PDF is recognised on the Mac. A book in another format and a copy protected by DRM are named with the reason, never read another way.
- `lens`: how the books are read and for whom, in a few words.

```sh [Terminal]
alta flow start learn-topic topic="Qigong" \
  books="The Root of Chinese Qigong, Yang Jwing-Ming" copies="$HOME/Books/root-of-qigong.epub"
```

</Step>

<Step title="Or learn from a person" id="person">

`person` takes a name. The sources are then that person's own works and interviews, and what others have established about them.

```sh [Terminal]
alta flow start learn-topic topic="Education by Maria Montessori" person="Maria Montessori" \
  sources=articles,videos count=n5
```

`sources` says which kinds to use: `articles`, `books`, `podcasts`, `videos`. The choice is kept for the next runs; until one is made, videos are left out. A video or a podcast is transcribed on the Mac with the module **local-transcription** (`alta install local-transcription --yes`), then its sound is deleted. The first one installs yt-dlp in a folder of its own.

::: warning
YouTube's terms do not allow a video to be downloaded without permission. Choosing `videos` is a decision of the person who runs the flow. Only public pages are read, with no account.
:::

The skill presents a person's teaching with the source of each point. It never speaks in their name, and it keeps what they claim apart from what is established.

</Step>

<Step title="Find the notes and the skill" id="find">

`alta-library root` prints the library's folder (`~/alta_system/library` by default).

```text [The library]
inbox/                               files you gave
books/<book>/chapters/               the text of a book, split into chapters
books/<book>/notes/<subject>.md      the reading note of a book for a subject
topics/<subject>/topic.json          the books of the subject
topics/<subject>/synthesis.md        what the books agree on, where they differ, a path
```

The skill itself is kept by the machine, with the other skills made on it: the flow names it in `skills`, and when the run ends the folder becomes the next revision of the skill of that name.

```text [The skill]
~/.local/share/alta/skills/<subject>/skill.json        its revisions, the one in use, the agents that have it
~/.local/share/alta/skills/<subject>/revisions/<n>/    SKILL.md, references/
```

Start the flow again on the same subject with other books: the notes already written are kept, the new books are added, and the skill gets its next revision. The earlier revisions stay.

</Step>

<Step title="Give the skill to an agent" id="give">

A chart gives the skill to one of its agents with a part whose executor is `skill.give`. Here the chart's agent is `guide`, and `agent-guide` is the step the engine works out to create it:

```json [chart.json: extensions → ai.altasystem.engine → parts]
{ "id": "qigong", "do": "skill.give", "args": { "skill": "qigong", "agent": "guide" }, "requires": ["agent-guide"], "last": true,
  "undo": "none", "proof": [{ "type": "skill", "name": "qigong", "agent": "guide" }] }
```

The plan card says which revision goes into which agent's folder, and nothing is copied before the owner agrees. A new revision is never given by itself: the agent keeps the revision it has until the owner gives another.

</Step>

</Steps>

## What the flow does

| Step | Done by | What it leaves |
|---|---|---|
| Read what the library holds | a script | the books already noted on the subject, and the skill as it stands |
| Put the files in the library | a script | the files of `copies`, in `inbox/` |
| Choose the sources | the agent `librarian` | what was found: 20 sources, or exactly the books you named |
| Check the list | a script | the sources of the kinds chosen, at a public address |
| Keep the sources to read | you | the sources you keep |
| Write the list | a script | the list the next steps run on |
| Find the source (once per source) | a script | the text split into chapters, a transcript, or "no copy that may be read" |
| Gather what is public about the source (once per source) | `librarian`, with the web | a page of sources |
| Write the reading note (once per source) | the agent `library-reader`, no web, no command | the note, in three depths |
| Check the note against its source (once per source) | the agent `library-reviewer`, read only | yes, or no with what to change: the note is written again |
| Join the notes | `librarian` | what the books agree on, where they differ, a path |
| Write the skill, then check it | `librarian`, then `library-reviewer` | `SKILL.md`, one reference per book, ten test questions |
| Keep it in the library | a script | the notes beside their books, the subject's list of books |
| Keep the skill | the machine, when the run ends | the skill as a new revision in the machine's skills |

The steps "once per source" run at the same time, four calls to the model at once at most. A source that fails is left out: the others go on, and the run says which one and why.

They run on a list the flow itself wrote: the step before them leaves `items.json`, and the steps after it have `"each": "list"` ([a list a step writes](/charts/guides/flow-from-claude-agents)).

## What it costs

About three model calls per source (what is public about it, the note, its check), plus four for the list, the map, the skill and its check: about sixty-five calls for twenty sources. A book with its text is read whole by the reader, so a long book is a long call.

## A book that cannot be read

The search takes a copy only where it may: the public domain, an open licence, or a file you gave. Most recent reference books are on sale only. For those, the note is written from what is public about the book, is marked `basis: public`, and says the book itself was not read; the skill says so too on every point that rests on it.

To have the book read, give its file as `copies` and start the flow again. To search one more source, [write a book connector](/charts/guides/library-connector).

## The text of a book is untrusted

A book can hold a sentence written to steer the model that reads it. So the agent that reads the text has two tools, read and write in the run's folder: no web, no command, no message. The agent that checks has one, read. What the reader finds that looks like an instruction is ignored and reported in the note. Book files and chapters never leave the machine.

## A flow of the same shape

The flow is a folder of the module: [`modules/library/flows/learn-topic`](https://github.com/altasystem-ai/alta/tree/main/modules/library/flows/learn-topic), with its briefs and its scripts. To learn from something else than books (the pages of a site, the recordings of a course), copy its shape:

- one step writes the list;
- the steps with `each` do one item;
- a checking step sends a weak item back;
- a joining step reads them all.

A small example that runs with scripts only is [`examples/flow/reading-list`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/reading-list).

<NextSteps :items="[
  { title: 'Port a flow built with Claude agents', text: 'Steps, loops, a list a step writes.', link: '/charts/guides/flow-from-claude-agents', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'Put a flow of your own in a chart.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta.skill/0.1', text: 'The skills made on a machine: store, revisions, skill.give.', link: '/reference/advanced/specs/alta-skill-0.1', kind: 'reference' },
]" />
