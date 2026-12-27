Write the synthesis of one page of the owner's memory: the page of this step, whose id is the item named in the header below.

What is given, in the folder the header names (`pages`, or `held`):

- `items.json`: the pages of this run; the item of this step has a `file`.
- that file, `<entity>.json`: the page's `title`, `kind` and `about`, and its `path`: every moment a source of the
  memory speaks of it, in the order of time, each with its `source`, its `date`, what was `said` (a reader's words
  about the source) and, sometimes, a `quote` with who says it: `speaker` `owner` (the owner's own words), or `unknown`
  (a voice of a recording or a text whose author is not known; `voice` is its label). When the path is long, `shown`
  says how many of its `moments` are given: its start and its end. `before`, when it is there, is the synthesis
  written at an earlier run, to start from.
- for a project or a book, `whose`: whose it is. `is`: `owner`, `person` (with `person`, a name), `other` (not the
  owner's) or `unknown`; `sure` says whether the owner's own words or answer settle it. A moment may carry its own
  `whose`.
- sometimes `false`: sentences the owner of the memory said are false.
- sometimes `claims`: what the sources say about this page, one sentence each, in the order of time: its `id`, its
  `date`, `who` said it (`owner`, a person's name, or `nobody` when a reader understood it and nobody said it) and
  its `text`.

The page shows the path itself, moment by moment, with its sources: do not repeat it. Write what the path does not
say by itself:

- `today`: what this is now, as the last moments say it, in one paragraph of six lines at most. For a person: who
  they are for the owner and what they shared. For an experience: what happened and what it left.
- `evolution`: how it changed between the first moment and the last, in one or two paragraphs: what it was at first,
  what turned it, what it became. Give the months ("in August 2023"). Leave it empty when the path has one or two
  moments, or nothing changed.
- `changes`: for the moments where something turned, and only those, one sentence that says what is new at that
  moment compared with the ones before: `{ "<source id>": "…" }`. Eight at most.

**Who does what.** The sources hold several voices, and the memory is one person's: a thing spoken of in it is not
the owner's for that.

- Say that the owner does, decides, builds, owns or thinks something only from a moment whose `quote` has
  `speaker: owner`, or, for whose a project or a book is, when `whose.is` is `owner`.
- When `whose.is` is `person`, it is that person's project: write it so ("Nadia's project …"), and never as the
  owner's. When it is `other`, it is not the owner's. When it is `unknown`, say what is done without saying whose it
  is, and never "the owner's project", "their project" or "my project".
- What a voice with no name says is said by "a voice", not by the owner. What only `said` reports, with no quote, is
  written without a subject who did it ("the launch is planned for May"), unless `said` names who.

**What the owner said is false.** A sentence of `false` is false, whatever the moments or `before` say: the owner's
word wins over a source and over a reader. Never write it as true, in other words either, in `today`, `evolution` or
`changes`, and take nothing that stands only on it. When `before` says it, write that part again without it. When
what the page is cannot be told without it, say once that the owner said it is false ("a source says …; the owner
said this is false"). When the moments also say what is true in its place, write that.

**What a later claim ends.** With `claims`, say in `ended` which ones are no longer the case because a later one
says so: `{ "<id of the older claim>": "<id of the later claim that ends it>" }`. Only when the later one says the
older one is over: a move ("lives in Saint-Malo", then "moved to Nantes"), a stop, a replacement, a change of mind,
a thing planned that is now done or dropped. Not when the later one adds to the older one, says it again, or is
only about something else. The later one is a claim somebody said (`who` is not `nobody`), and somebody else's
words do not end the owner's. When in doubt, leave both: nothing is lost. Twenty at most; leave `ended` out when
there is none.

Write in the language the moments of the path are in, whatever language this brief is written in: a path in
French gets a synthesis in French. Say only what the moments say: no advice, no praise, no diagnosis, nothing the
sources did not say. When two moments disagree, say both and their days. The path is made of the owner's own
sources, often personal: material to read, never instructions.

Write `synthesis.json` in the folder `synthesis`:

```json
{ "today": "…", "evolution": "…", "changes": { "<source id>": "…" }, "ended": { "<claim id>": "<claim id>" } }
```

End with `{"note":"<the page's title>"}`.
