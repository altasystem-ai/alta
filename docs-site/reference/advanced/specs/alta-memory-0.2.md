---
title: "alta.memory/0.2: the memory of a space, in GBrain"
type: "reference"
---

# alta.memory/0.2: the memory of a space, in GBrain

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-memory-0.2.md"><code>docs/standards/alta-memory-0.2.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/memory/brain.ts`](/reference/advanced/core-api/memory-brain) (one page of GBrain read, the pages put together), [`core/memory/memory.ts`](/reference/advanced/core-api/memory-memory) (the state,
`checkMemory`, the limits, `memoryIndex`, `memoryPage`, `memoryMoments`), [`docs/standards/schemas/alta.memory.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.memory.schema.json);
on the server [`server/memory/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/memory/store.mjs) (finding and reading it), [`server/memory/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/memory/index.mjs), the routes
[`server/routes/memory.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/memory.mjs); the client `packages/ui-core/src/flows/memory.ts`; the page `desktop/src/memory/`. Tests:
[`tests/memory.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/memory.test.ts), `desktop/tests/memory.test.ts`, [`tests/e2e/memory.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/memory.spec.ts). Proposal: RFC 0084
(`rfcs/0084-the-memory-is-in-gbrain.md`); the other names, the facts and the sentence the owner adds: RFC 0085
(`rfcs/0085-a-sentence-added-to-a-page.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A chart may read what its owner said and wrote (conversations, recordings, notes) and keep it as **pages**: an idea, a
project, a person, an experience, a book, each with its path moment by moment. The pages are in **GBrain**, the brain
of this machine, where every agent finds them; nothing keeps a second copy. This standard says how a page is written
there, what the chart keeps beside it, and how the page Memory of Alta OS reads both.

## 1. The chart

A chart says that it keeps a memory, and which of its flows do what, in `extensions["alta.os"].memory`
([alta-os-extension-0.1](alta-os-extension-0.1) §1a):

```json
"extensions": { "alta.os": { "memory": { "import": "import-sources", "follow": "follow-sources", "ask": ["answer-questions"], "note": "note-page", "settle": "settle-fact" } } }
```

`note` is the flow that keeps what the owner adds to a page from the screen: it is started with two text inputs, `page`
(the id of the page) and `said` (the sentence), and writes it in GBrain as the owner's own words (`gbrain remember`,
source `user_said`). The page then shows it among its facts.

`settle` is the flow that applies what the owner decides of a line of a page: `page`, `row` (the number of the line in
the table of facts), `decision` (`keep`: it is confirmed; `drop`: it is taken away; `correct`: it is replaced by `said`,
the owner's sentence). A line replaced gets another number: the page is read again after the flow.

The memory of a space is the one of the first chart (by id) installed in it that declares one.

## 2. The pages, in GBrain

One source of GBrain a space, with a folder. The chart writes through GBrain (`gbrain put`, `timeline-add`,
`edit_page`); GBrain keeps each page as a Markdown file of that folder, `<slug>.md`, and indexes it. The slug is the id
of the page. The files are what the server reads: they hold everything the page shows, facts included.

```markdown
---
type: person                 the type of GBrain
title: Nadia Ferrand
alta_kind: person            idea, project, person, experience, book, or source
whose: owner                 a project or a book: owner, person, other, unknown
whose_person: …              with `whose: person`
whose_by: words              owner (the owner said it), words (said in a source), reading (understood)
---

What it is, in a sentence.

## Executive Summary
Where it is now.

## How it changed
How it changed.

<!-- timeline -->

## Timeline
- **2026-12-21** | [[sources/audio/2026/rec-0042]] — What the source says of the page.
  « Words found in the source, as they were said » (owner)
  Change: what this moment changes.
```

- **A moment** is a line of the Timeline: the day, the source as a link to its page, a dash, what it says. Under it,
  indented: the quote between « and », then who says it in parentheses (`owner`, or the label of the voice; `?` or
  nothing: not known); and `Change:`, the same word in every language. Any other line goes on with what was said. A line
  that names no source, as someone adds one by hand, is kept, with GBrain as its source.
- **A source** read has a page too: `alta_kind: source`, its `kind` (audio, note, chatgpt, …), its `title`, and under
  them what it says, which a page can open. A source
  kept and not read yet has none.
- **The kind** is `alta_kind`. Without it, the type of GBrain tells (`person`, `project`, `concept`, `book`, or `media`
  with `subtype: book`): a page another agent wrote in the source is shown as well. Any other page is left out.
- **The first paragraph**, above the sections, says what the page is. A paragraph all in italics is a note of who wrote
  the page, for who reads the file: it is not shown as its text. A `\` before a mark (`\|`, `\[`) is not shown either.
- **The other names** of a page are its `aliases`, as GBrain keeps them.
- **The facts** of a page are the lines of the table GBrain keeps under `## Facts`, between its two marks
  (`gbrain:facts:begin`, `gbrain:facts:end`): the `claim`, the day it is true since (`valid_from`) and where it comes
  from (`source`). The chart never writes this table: `gbrain remember` does, and GBrain gives a fact to every agent
  that searches or recalls. Where a fact comes from says who stands behind it:
  - `user_said`: the owner's own words, added or confirmed by hand (`by: "owner"`);
  - `user_said · false`: the owner's word that something is false (`by: "owner"`, `denied: true`): what the owner
    left out is said false, since the text of a page or of a source may still say it;
  - `<page of the source> · <owner | people/<slug> | none> · said`: read in a source, as it was said (`by: "sources"`);
  - `… · understood` or `… · contested`: understood by a reader, or the readings disagree: it waits for the owner
    (`by: "brain"`, `open: true`, and `contested: true`);
  - `… · ended`, in place of the last part or after `user_said`: what a later sentence ended (a move, a stop, a
    change of mind). It is told as what was said before, after the others (`ended: true`); the owner keeps it as
    current, leaves it out or corrects it;
  - anything else: a fact another agent kept (`by: "brain"`).
  A fact read in a source says who speaks in its own sentence ("The owner said: …", "Understood by an AI from a
  source, said by no one: …"), since the sentence is what an agent receives. A claim that was rejected, or said by a
  voice nobody named, is not written. A fact read in a source and a fact of the owner's own have `row`, the number of
  their line, by which the owner settles them: a line that waits is kept, left out or corrected; another is left out
  or corrected; a line said false is corrected only. A line struck out or with a `valid_until` was replaced or forgotten: it is not shown.
- **A link** between two pages weighs how many sources speak of both, and one more when a page names the other
  (`[[people/nadia-ferrand]]`).

`whose.sure` is false when a reader understood it and nobody confirmed it: the page says so. Limits: 5,000 pages, 2,000
moments, 200 facts and 20 other names a page, 50,000 sources, 40,000 links (the heaviest), 2 MB a file.

## 3. The state, beside the brain

What GBrain does not hold is `memory/state.json`, in the own folder of the chart's instance
(`~/.local/share/alta/spaces/<space>/charts/<chart>/`), 4 MB at most, written whole by a script step of a flow
([alta-flow-0.1](alta-flow-0.1) §7), best under another name then renamed.

```
State {
  schema: "alta.memory/0.2"
  at: ISO date                       when it was written
  source?: string                    the id of the source of GBrain; left out until the first page is written
  counts: { sources, read, kinds }   the sources kept, those already read, and those kept by kind: [ [ "audio", 12 ] ]
  stopped?: true                     nothing is read until the owner chooses how much: what arrives is kept and waits
  followed?: [ { id, title, on, looked?, arrived?, taken, waiting, problem? } ]    the sources looked at on their own
  questions?: [ { statement, why? } ]     what waits for the owner's answer
}
```

`taken` counts the sources kept that came from the one followed: those of `followed` together are never more than
`counts.sources`. `waiting` is what the last look found there and did not take. `problem` is why the last look failed, said
as a step says it ([alta-flow-0.1](alta-flow-0.1) §5.3): `{ en, fr }`, or one string when the words are the same in both.

`alta lint state.json` checks one.

| Rule | When |
|---|---|
| `memory.schema` | the file is not an object, or not of this version |
| `memory.field` | a field is missing, malformed, too long or unknown |
| `memory.ref` | two followed sources have the same id |

## 4. The routes

Read only, no capability, behind the token like every route. The state is read when it is a regular file reached
through no link and it passes `checkMemory`. The folder of its `source` is the one `gbrain sources list` names, never
one the state would name. Its Markdown files are listed at each look; only those that changed are read again.

```
GET /api/memory?space=<id>                         200, one of
  { state: "none", offers: [ { chart, title } ] }  no chart of the space keeps one; those of the catalog that would
  { state: "empty", chart, title, flows, … }       no page yet; the counts and the followed sources when it wrote them
  { state: "broken", chart, title, flows, problems }   the state does not pass, or GBrain does not say where the source is
  { state: "ready", chart, title, flows, at, counts, pages, links, followed, questions }
GET /api/memory/page?space=<id>&id=<page>          200 { page }: its path, each moment with its source, and `spoken`:
                                                   how many quotes are the owner's, how many are others', whose voices;
                                                   `names` and `facts` ([ { said, by, since?, row?, open?, contested?, denied?, ended? } ], the owner's first) when it has some; 404
GET /api/memory/source?space=<id>&id=<source>      200 { source: { id, kind, title, says, cut? } }: what a source says, for one
                                                   with `text: true`; `cut`: only its first 2 MB; 404
GET /api/memory/moments?space=<id>&from=<YYYY-MM>&to=<YYYY-MM>   200 { moments }: 300 at most, oldest first
```

In the index a page has no path, and an `about` it lacks is its `today`, else what its latest moment says: it has
`first`, `last`, `moments` (how many) and `months` (`[YYYY-MM, moments]`), which is what a graph, a timeline and a
replay draw. A page without a moment has the day it was written as `first` and `last`. With `--demo` the memory is the
example space's ([`content/demo/memory.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/memory.demo.json), invented).

## 5. The page

`#memory` in the menu of Alta OS: the graph (a point a page, a link a thread, the replay month by month), the timeline
by quarter, the list, each with one page open beside it; the questions, answered in place when a flow of `ask` put
them; the sources, the state of the last import, and the start of `import` and `follow`; the owner's voice. On an open page, a field adds a sentence
to it when the chart names a `note` flow and the server may start flows. What waits for the owner is shown apart, each
line with what settles it (keep, drop, correct) when the chart names a `settle` flow.
