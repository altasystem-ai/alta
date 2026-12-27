# memory-wiki: years of conversations, notes and recordings, kept as pages in the brain

A team chart (`kind: "team"`, installed once per space): the agent `archivist`, a second one, `memory-reviewer`, when the memory
is given a second AI, and six flows that turn what a
person kept over the years (ChatGPT and Claude exports, notes, photos of handwritten pages, voice recordings, videos)
into a memory with two parts: `raw/`, where every source is kept once, as it came, with its day; and the pages, one
per idea, project, person, experience and book, that tells how it changed over time, each moment with its date and a
link to the source. The agent only reads sources and writes JSON answers; fixed scripts of the chart check each answer
and write every page, in the brain of the machine (gbrain).

```sh
alta lint --strict modules/memory-wiki
alta install modules/memory-wiki --space <space>   # the plan first; --yes runs it
```

## The memory folder

`~/Alta Memory/` (`~/Alta Memory (<space>)/` in a space other than the first), which no other account of the machine can
read:

| | |
|---|---|
| `inbox/` | where the exports and files are dropped when the flow is given no folder; it is only read. A ChatGPT export cut into `conversations-000.json` and the next ones is read whole; an older export left beside a newer one takes nothing back |
| `raw/<kind>/<year>/<id>.*` | each source once (`chatgpt`, `claude`, `note`, `photo`, `audio`, `video`): the file as it came, its text as Markdown (a conversation, a transcript), and a record `<id>.json` (`memory-wiki.source/1`: where it came from, its day and whether the day comes from the source or from the file, when it was archived and read) |
| `brain/<folder>/<id>.md` | the pages as the brain of the machine (gbrain) keeps them: what it is today, how it changed, one dated moment per source with what changed and a link to the source. What a source or the agent says is written as plain words (no link, image or HTML of its own), and a quote is kept only when its words are in the source. This folder is the memory's source in the brain, written by gbrain itself. Nothing else of the memory is given to the brain (below, The pages in the brain) |
| `state/` | what the scripts keep between runs: the entities and their names, the readings of the sources, the questions that wait, the answers already given (`rules.json`), what each run did (`log.md`) |

## What the chart ships

| | |
|---|---|
| `agents/archivist/` | the agent (`SOUL.md`, `AGENTS.md`): reads and writes files of the run, nothing else (no command, no web, no message) |
| `flows/import-sources/` | started by a person, with a folder (optional) and a language. Archives what is new, puts the recordings into words, packs the sources in lots, has the agent read each lot (who, what, when, with a quote), places the names, has the agent write the synthesis of each page that changed, and writes the pages in the brain. A run takes 100 lots at most; the rest waits for the next run. One lot that fails does not stop the others |
| `flows/answer-questions/` | starts on the event `chart.memory-wiki.questions.asked`. A name the agent is not sure of (two names that may be one person, one name used for several things over the years) is held out of the pages and shown to the owner as a statement to keep or to leave. Each answer is kept as a rule and applied at every later import: a question is asked once. An import never waits for an answer |
| `flows/transcribe-elevenlabs/` | started by a person who has an ElevenLabs key, before an import of the same folder: the recordings and videos are archived and put into words by ElevenLabs, each voice told apart. A flow of its own because a flow's secret is asked when a run starts: the import needs none |
| `flows/compare-transcripts/` | started by a person with a few recordings (the Plaud account's transcripts of the same recordings are read when Plaud is connected; transcripts made elsewhere can be given too): each engine writes its text, and the agent marks them (words, names, voices told apart, times) and says which one to use for one voice and for several |
| `flows/follow-sources/` | starts every hour (on Inngest), or by a person who chooses the sources to follow: the recordings of the Plaud account, the sessions of Claude Code on this machine; the inbox folder is always followed. What is new is written as a note in `inbox/` (`inbox/plaud/`, `inbox/claude-code/`) and the event `chart.memory-wiki.sources.arrived` starts `import-sources` on the inbox. Nothing is taken twice (`state/follow.json`). |
| `flows/hear-voices/` | starts every hour (on Inngest); does nothing until the owner's voice is recorded. Listens on this machine to the recordings nobody listened to yet, keeps passage by passage whether the owner speaks (`state/heard/`), puts right what was read before, and the event `chart.memory-wiki.sources.arrived` starts `import-sources` |
| `flows/note-page/` | started from the page Memory with a page and a sentence the owner adds to it (who a person is, what a project is). Keeps the sentence in the brain as the owner's own words (`gbrain remember`, `user_said`), in the table of facts of that page. No model, nothing leaves the machine |

## Who said what

A reading keeps, for each source, what is affirmed in it (`state/claims/<id>.json`, `memory-wiki.claims/1`): one
sentence each, with who says it (`owner`, `person`, `assistant`, `unknown`), whether it is `stated` or `interpreted`,
the exact words, and where they are in the source. The scripts decide, not the agent:

- A claim is `stated` only when its quote is found word for word in one turn of the source; whose turn it is says who
  speaks. A quote found nowhere makes the claim an interpretation.
- What is interpreted is the reader's (`assistant`), whoever it is about: a decision, a commitment or a preference is
  the owner's only in the owner's own quoted words. What an AI proposed is the owner's only with the owner's words of
  agreement (`accepts`).
- In a recording a voice is the owner's only when `state/voices.json` says so: `{ "<source id>": { "owner": "<voice>" } }`
  for one recording, `{ "*": { "owner": ["<name>"] } }` for a name the owner gave their own voice. It is never guessed.
  Once the recording was listened to, what its sound says goes before any name (below, Who speaks in a recording).
- A note is the owner's words only when the import is told the owner wrote every note of the folder (the input
  `notes`); a photo of a handwritten page is. A text an AI wrote is never a source of the owner's words.
- In a page, "Today" and "How it changed" are marked as written by an AI, and each quote of the path says whose words
  it is.
- A long source is read whole, in parts.
- Coded and tried on the fakes; not yet played on a real machine.

## Who speaks in a recording

The label of a transcript is not proof: on real recordings, one label held two persons, and the name of the owner
covered passages of others. So the sound decides, with the module `owner-voice` (RFC 0082), on this machine only.

- The owner records their voice once, with the microphone. The flow `hear-voices` then completes the voiceprint with
  up to six recordings where the owner named their own voice, spread over time; a recording that does not agree with
  what is known is refused, and tried again once more is known. Erasing the voiceprint stops this until the voice is recorded again.
- Each recording is listened to once, 45 minutes of work an hour. The sound of a Plaud recording is taken from the
  account, listened to and deleted. Plaud's own segments are judged, shorter than the lines of the text.
- `state/heard/<source id>.json` (`memory-wiki.heard/1`): for each timed line, `at` and its `runs`, `[verdict, number of
  characters]`, in the order of the words; no word, no sound, no voiceprint. A recording that cannot be listened to
  has `why` instead of `lines`, and its labels count as before.
- `owner`: the passage is the owner's. `other` and `unsure`: it is nobody's known, even under the owner's name. A
  quote that runs over two verdicts is nobody's.
- What was read before the listening is put right: the speaker of each quote, and an owner's project that rested on
  words that are not theirs. A claim the owner settled is not touched.
- A recording about to be listened to is read after it (24 hours at most without a run, and never when Plaud cannot be
  reached). `state/hearing.json` says what waits and what stops it.
- Played to the end on a real Mac in a trial memory, with 15 real recordings (12.5 hours) and one take: the voiceprint
  completed from 6 of them, all 15 listened to in 7 minutes, a second run listening to nothing again. Of 137
  passages given to the owner, two other models agreed on 129 and were unsure of 8; of 134 given to others, none sounded
  like the owner to them. Nothing was checked by ear yet. Not played: a real microphone, the import started by the event, an
  account of a thousand recordings.

## Whose a project or a book is

A recording holds several voices, and the memory is one person's: a project someone speaks of in it is not the
owner's for that. Seen on a trial memory played with real programs: a page said a project was the owner's own, from
one moment said by a voice nobody named; the claims and the mentions were right, the synthesis was told that the
whole path was "the owner's own words".

- Each mention of a project or a book says whose the source says it is (`whose`: `owner`, `person` with the name,
  `unknown`). The script keeps `owner` only when the mention quotes the owner's own turn (the same rule as a claim);
  what a reader says of a voice nobody named is `unknown`.
- A page is the owner's only by such words (`by: "words"`) or by the owner's answer (`by: "owner"`). What a reader
  understood ("it is Nadia's") is shown as understood, not confirmed; sources that disagree settle nothing
  (`whoseOf`: `{ is, person?, by, sure }`, on the page and in what the agent of the synthesis reads).
- The agent that writes a synthesis is given who says each quote (speaker and voice) and whose the page is, and is
  told to say that the owner does, decides or owns something only from the owner's own quoted words or answer.
- The pages that are not settled are asked, the ones with the most moments first, 10 waiting at most at a time, by
  the flow `answer-questions`: "« X » is a project of the owner of this memory", kept or left. Left, the page is the
  person's the sources name, or simply not the owner's. An answer is kept and never asked again.
- Coded and tried on the fakes; not yet played with a real model nor on a real machine.

## A second reading

The chart asks, as an option, for a second AI (the need `mind-second`, kept `apart` from `mind`: never the provider of
the first, and used only once its provider is chosen). With it comes
the agent `memory-reviewer` and the flow `review-claims`, started by a person:

- `pick` takes the sources whose claims no other model reviewed yet, the oldest first, within what the day may read,
  and gives each one whole with its claims (not who read them).
- `review`: the reviewer reads each source again and gives one verdict per claim: `agreed`, or `disputed` with why
  (`not-said`, `more-than-quote`, `wrong-speaker`, `wrong-kind`, `wrong-date`, `other`), and what matters that no claim
  says (`missed`).
- `settle` keeps each verdict with its claim (`reviews`) and sets `review` to `agreed` or `disputed`. A verdict by the
  model that read the source counts for nothing. What was missed is checked against the source like any claim, then
  added with `found: "review"`; the same words of the same speaker as a disputed claim, said otherwise, are kept on
  that claim as `proposed`. `confirmed` and `refuted` stay the owner's words.
- Coded and tried on the fakes; not yet played on a real machine.

## A third reading

The chart asks, as an option, for a third AI (the need `mind-third`, kept `apart` from `mind`). With it comes the
agent `memory-arbiter` and the flow `arbitrate-claims`, started by a person:

- `pick` takes the sources that hold a `disputed` claim no third reading looked at, the oldest first, within what the
  day may read. Each one is given whole (of a long source, only the parts that hold such a claim), with each disputed
  claim alone: neither the objection, nor the other version, nor who said what. As many claims both readings agreed
  on go with them, so that nothing tells which ones are in question.
- `arbitrate`: the arbiter reads each source and gives one verdict per claim, on what the claim affirms and not on
  its words: `agreed` (the source says it; `right` holds better words when there are), or `disputed` with why (the
  claim affirms what the source does not; `right` holds what the source does say).
- `settle` keeps each verdict with its claim (`reviews`, `as: "third"`): what two readings of three say is kept. The
  claim becomes `agreed`, or `rejected`, with the arbiter's version as `proposed`. The verdicts about the claims both
  readings agreed on change nothing: the note of the step counts how many of them the arbiter disputes, which tells
  how severe it is. A verdict by a model that read the
  source or reviewed the claim counts for nothing, so the third AI must be another model than the first two.
  `confirmed` and `refuted` stay the owner's words, and a claim the owner settled is not touched.
- Played with real programs on a trial memory, the second reading disputed 28 claims of 162; read by hand, 10 of 20
  were disputed rightly, 5 wrongly, 5 could be argued: a disputed claim needs this third word. A first third
  reading, shown the objection, followed it: it rejected 24 of the 28, the 5 wrongly disputed among them, often for
  the wording alone. That is why the arbiter no longer sees the objection and judges the meaning. This second form
  was played with a real model on the same 28 claims: 19 agreed (8 with better words), 9 rejected, none of 28
  control claims disputed, and 4 of the 5 wrongly disputed claims kept. But it kept 7 of the 10 rightly disputed
  ones: 3 of them said more than the source (the arbiter wrote the truer sentence beside them and still agreed).
  The brief now says that a claim saying more, wider or firmer than the source is `disputed`, whatever sentence is
  given beside it; this last rule is not yet played with a real model. A claim a third reading kept with other
  words is shown to the owner among the first in `check-claims`.

## The owner's word, and the measure

The flow `check-claims`, started by a person, shows a few claims (10, 20 or 40) with their quote and the one they are
attributed to: first what is kept as the owner's own decisions, commitments and preferences, then what a second
reading disputed, a third rejected or a third kept with other words, then a fair sample of the rest.

- A claim kept is `confirmed`, a claim left is `refuted`. Only this flow writes these two words, and no later reading
  changes them. A claim settled is not shown again.
- Each answer is a measured point. `state/measure.json` (`memory-wiki.measure/1`) counts, of the claims the owner
  settled, how many were right (`asked`, `right`): for all, for the owner's decisions (`owner`), by what the last
  reading before the owner's word had said (`agreed`, `disputed`, `unreviewed`), and by basis (`said`, `interpreted`).
- The measure holds counts only, never a claim's words.
- Coded and tried on the fakes; not yet played on a real machine.

## The subjects that moved are read again

Every night (and when a person starts it), the flow `reread-topics` looks at the subjects that moved: the pages that
gained something from a source read since the last look. For each one, the older sources whose text holds one of its
names and that gave its page nothing are marked to be read again (`reread` in their record), the newest first, 10 at
most a subject, within a quarter of what a day may read. A source is marked once for a subject (`state/reread.json`).

- The import reads them after everything that was never read, with the subjects named to the reader (`focus`).
- What was kept of the source stays, and only what the reading says of these subjects is added: a mention that names
  one of them, a claim the reader marks as about one of them (`about`), kept with `found: "reread"`. A claim that says
  a kept one again (the same sentence, or quoted words inside a quote already kept or holding one) is left out, and so
  is a claim with no quote found in the source; the reader is given the claims already kept (`kept`) and asked not to
  say them again. A claim kept before is never changed, with what a second reading and the owner said of it.
- A conversation that went on and is imported again is read whole, and kept the same way: what was kept of it stays, and
  only what is new is added.
- A second reading takes such a source again for the added claims only.
- A source that was itself read again does not make a subject move: one look does not start the next.
- Played with a real model on a trial memory (0.6.4): the sources chosen were the right ones and nothing kept was
  lost, but 7 additions in 10 said again what was kept. With 0.6.5, which keeps the reading to the subjects, the same
  trial added 19 claims in place of 96, 8 of them still said again. 0.6.7 (no claim without a quote, the kept claims
  shown to the reader) is coded and tried on the fakes.

## What is read in a day

Reading uses the model of the agents. The import takes a choice, `daily` (about 6, 20, 60, 100 or 200 hours of
recordings a day, no limit, or nothing), kept for the next runs and for what arrives hour by hour. The characters given to
the agents are counted by day of the machine (`state/budget.json`); once the limit is reached the other sources wait
for another day, and a source already started is finished. Only what was read to the end is counted: a reading the model
refuses (its own limit of use) is taken again at the next run. Nothing is read while the owner never chose: an
arrival, the hourly look and the nightly rereading keep and archive, and wait for the choice. No agent is asked while
reading is stopped: no source is read, no name is grouped, no page is written again; what is due stays due. The choice `stop` puts
the reading back to nothing; it is kept in the memory (`state/settings.json`), so an update of the chart leaves it. Coded and tried on the fakes;
not yet played on a real machine.

## The page of the memory

The page Memory of Alta OS reads the pages in GBrain (`alta-memory-0.2`, RFC 0084). Each publication and each look at
the sources also writes what the brain does not hold in the folder of the chart's instance,
`~/.local/share/alta/spaces/<space>/charts/memory-wiki/memory/state.json`. The page shows the graph
of the pages, each page with its path and its sources, every moment over time, the questions that wait, the sources
followed and how far the reading is. The chart names the flows that page starts in
`extensions["alta.os"].memory` (`alta-os-extension-0.1` §1a). Tried on the fakes.

## Sources followed hour by hour

- **The inbox folder** (`~/Alta Memory/inbox`): a file dropped there enters the memory within the hour.
- **Plaud**: each recording of the account whose transcript is ready becomes a note, with its voices and its day.
  Plaud's program is connected once (below, Recordings). A recording Plaud has not finished waits for the next hour.
- **Claude Code**: each session of this machine (`~/.claude/projects`) becomes one note a day, once the day is over:
  what was typed and what Claude answered. The output of the tools, the thinking and the side conversations are left
  out; what looks like a key or a token is replaced by `[secret]`. A day with fewer than two typed messages is left out.
- **A conversation of ChatGPT or of Claude (the app)** has no way to be followed: their export is dropped in the inbox
  from time to time, and only what is new in it is read.
- The page of the memory lists them under Sources: followed or not, the last look, the last arrival, what waits.
- When the event could not be said (the server of the machine closed at that hour), the arrival stays owed and the
  next look says it. Each look writes the document of the memory again, so its Sources tab shows the last look.
- Played to the end on a real machine in a sandbox (its own home, engine, worker and brain, invented data): the
  sessions of Claude Code and a dropped note were seen, the event started the import by itself, the hourly look ran.
  Not played: the Plaud account by this flow, the installed app, the owner's real brain.

## Recordings

- A transcript left beside a recording (the same name with `.txt`, `.srt`, `.vtt`, `.md` or `.plaud.txt`) is taken as
  it is: this is the way for an app that transcribes but has no interface for programs.
- From the Plaud account, when Plaud's own program is connected: a recording Plaud already transcribed (made with a
  Plaud device, or dropped in the import page of Plaud's site) is found in the account by its name and its length, and
  its transcript is taken with its voices and times. Nothing is sent to Plaud by the flow. Two recordings of the
  account with the same name and length are not told apart: neither is taken. See [Connecting Plaud](#connecting-plaud).
- On the machine: `whisper-cli` and the model of the chart `local-transcription`. Nothing leaves the machine; voices
  are not told apart.
- ElevenLabs, with the flow `transcribe-elevenlabs`: only the sound is sent (a small file made with ffmpeg; a
  video's picture stays on the machine), the voices are told apart, and the key is the flow's secret
  `ELEVENLABS_API_KEY`, read by the engine and never written anywhere.

## Connecting Plaud

Optional: the memory is added and works without it. The chart offers it as an optional sign-in, "Plaud", with the same
words on its step, in English and in French.

1. **What it is.** `plaud` is Plaud's own program for a terminal (the npm package `@plaud-ai/cli`, published by
   Plaud). The memory runs three of its commands, all of which only read: `recordings list`, `recordings get` and
   `recordings content`.
2. **Install it.** When the program is not there, the sign-in's card offers "Install it first": after the agreement,
   `npm install -g --ignore-scripts --no-audit --no-fund @plaud-ai/cli@0.3.21` runs (Node.js with npm is needed; the
   card says so when it is missing). To remove it later: `npm uninstall -g @plaud-ai/cli`.
3. **Connect it**, once: the sign-in opens a Terminal window that runs `plaud login`. A page of Plaud opens in the
   browser and asks to allow the program. Plaud shows "Unverified application" on that page, for its own program too.
4. **What is allowed**: reading every recording and every transcript of the account. The memory sends nothing to
   Plaud: no sound, no text, no page.
5. **Where the session is kept**: by Plaud's program, in `~/.plaud`. The memory keeps no key and no session of Plaud.
6. **End it**: `plaud logout`. The next import then says "Plaud is not connected (plaud login)" and goes on with the
   other ways above.
7. **How the machine knows it is connected**: the proof of the sign-in runs `plaud recordings list --limit 1 --json`
   and reads only whether it ended well. Plaud's program has no command that answers without the network, so this
   proof asks Plaud's servers for one recording, and a machine that is offline reads as not connected. The transcripts
   are read whenever the program is connected, whether the sign-in was made from its step or typed in a terminal.

The install and the sign-in are in the standard's closed tables (the package `plaud` of `pkg.install`, the tool
`plaud` of `signin.cli`). Coded and tried on the fake programs of the tests; not tried with the real npm and the real
`plaud` yet.

## The pages in the brain

The brain of the machine (gbrain, which the memory part of Alta OS installs) is where the pages live: the last step of
`import-sources` and of `answer-questions` (`scripts/brain.mjs`) writes them there, each with `gbrain put`, its text
on stdin.

- The memory is a source of its own in the brain: `alta-memory` (searched with the rest of the brain) for the first
  space, `alta-memory-<space>` (searched only by name) for another; a space whose name is too long for a source id
  keeps its first letters and a mark of its whole name. Its folder is `brain/` in the memory folder, never the memory
  folder itself: the brain writes in the folders it is given, and the archive (`raw/`) is not its own.
  `gbrain sources remove <id>` takes the source away whole.
- gbrain sends a search that names no source to the only source that has a folder when no default is chosen. So,
  before the memory's source is added, the step sets the source gbrain uses that day as its default
  (`gbrain sources default <id>`) when nothing is chosen, and says so in its note; a default already chosen is kept.
- One page per idea (`ideas/`, type `concept`), project (`projects/`), person (`people/`), experience
  (`experiences/`, type `note`) and book (`media/books/`, type `media`), each with `alta_kind`, the other names of
  the thing as `aliases`, and, for a project or a book, `whose`, `whose_person` and `whose_by`. One page per source
  a page speaks of (`sources/<kind>/<year>/<id>`, type `source`, written as what came from outside:
  `--content-origin tool_output`). A source no page speaks of stays in `raw/` only.
- Every page says `facts_backstop: false`: gbrain does not read a page of the memory to make facts of its own from
  it (a model's reading, with no source and no one who said it). What a source says enters the brain by the facts
  of the memory and by the words of the owner, each with where it comes from. gbrain's switch for the whole brain
  (`facts.extraction_enabled`) is left as the owner set it.
- A page is gbrain's own shape. Above `<!-- timeline -->`: what it is, `## Executive Summary` (where it is now) and
  `## How it changed`, written by the agent. Below, `## Timeline`, the newest moment first:
  `- **YYYY-MM-DD** | [[sources/…]] — what the source says`, then, indented, the quote as `« … » (owner)` (or the
  label of the voice, or `?`) and `Change: …`. The link to the page of the source is what draws the graph: two pages
  are linked when a source speaks of both. What a source or the agent says is written as plain words: it makes no
  link, no heading and no table of the page.
- The tables of facts and of takes of a page (`<!--- gbrain:facts:begin -->`, `<!--- gbrain:takes:begin -->`) are
  the brain's and the owner's: what the owner had an agent remember, what was confirmed, and what the readings keep
  of a source (below). The step never writes them,
  and keeps them when it writes a page again. It keeps the same way what an agent of the machine or the owner added
  to the page in the brain: a section under another heading than its own, a moment whose source is not a page of a
  source of the memory.
- `state/brain.json` (`memory-wiki.brain/1`: the source, and a mark of the text of each page written) says what
  was written: a page whose text did not change is not written again, and a page the memory no longer has is
  deleted from the brain.
- Played to the end with the real gbrain (0.60.889.0, its own home, no key) on an invented memory: five pages
  written, read back by `gbrain timeline`, `links` and `list`; a second run wrote nothing; a fact the owner had it
  remember stayed on its page after the page was written again; words of a source shaped like a link made no link.
  Not played: the installed app, the owner's real brain, a brain on Postgres, a page larger than 256 KB.

### The claims as facts

What the readings keep of a source (`state/claims`) is written in the brain as facts (`gbrain call remember`), by
the step `facts` (`scripts/facts.mjs`, the same copy in `import-sources`, `answer-questions`, `review-claims`,
`arbitrate-claims`, `check-claims` and `settle-fact`): after the pages are written, and after each reading or word
of the owner. One fact per claim, on the page of what the claim is about (a person, a project, an idea, a book, an
experience) when the memory has that page in the brain, on the page of its source otherwise.

An agent that asks the brain (`recall`, `search`, `query`, a page) receives the words of a fact before anything
else. So each fact says in its own words who said it, and whether it was said, understood or contested:

| The claim | The fact | Its provenance |
| --- | --- | --- |
| the owner's own words, or an AI's proposal the owner accepted in their words | `The owner said: …` | `<source> · owner · said` |
| a person's words | `<Name> said: …` | `<source> · people/<slug> · said`, `none` in place of the page when the person has none |
| what a reader understood | `Understood by an AI from a source, said by no one: …`, always a `belief` | `<source> · none · understood` |
| disputed by a second reading | `Contested, two readings disagree: ` before the same words, a `belief` | `<source> · <the same> · contested` |
| `confirmed` by the owner | `The owner confirmed: …` | `user_said` |
| corrected by the owner | `The owner said: …`, with the owner's words | `user_said` |
| said by a voice nobody named, an AI's own words the owner did not accept | no fact | |
| `refuted` by the owner | `The owner said this is false: …`, a `fact` | `user_said · false` |
| `rejected` by two readings of three | no fact; the one that was written is forgotten | |

- The words are in the language of the memory (English, French). `<source>` is the slug of the page of the source.
  The kinds: `fact` → `fact`, `event` → `event`, `decision` and `commitment` → `commitment`, `preference` →
  `preference`, `belief` and `idea` → `belief`.
- Only what changed is written, with constant arguments: new facts by 20 (`remember` with `items`), a claim whose
  words, kind or standing changed with `replaces` (the old row is struck and says by which), a claim that gives no
  fact any more with `forget_fact` (the row stays in the page's file, struck and marked forgotten; the brain no
  longer gives it). Each claim keeps its fact (`fact: { page, id, text, kind, provenance }`): the register is the
  only place that knows which fact is which claim. 400 facts at most in a run; the rest waits for the next.
- The reading says what each claim is mostly about (`about`: one of the names the same reading found in the source,
  never who says it). A claim with no `about`, or about a name that has no page yet, is on the page of its source;
  it moves to the other page at the first run after that page exists. A claim kept before the reading said `about`
  takes it when its source is read again for a subject (`reread-topics`) and the reading finds the claim again.
- The flow `settle-fact` takes the owner's word on one fact seen on a page: its inputs are `page` (the slug of the
  page), `row` (the number of the row in the table of facts of the page), `decision` (`keep`, `drop` or `correct`)
  and `said` (the right words, for `correct`). It reads the row in the brain, finds the claim that gave that fact by
  its words, writes the owner's word in the register, then the steps `brain` and `facts` write the brain. `keep`:
  the claim is `confirmed`. `drop`: `refuted`, the fact becomes the owner's word that it is false. `correct`: the words given take the place of the claim
  (`corrected: { from, at }` keeps the first ones), as the owner's own. The fact is written again, so its row
  changes. A claim that was corrected counts as asked and not right in the measure. What the owner said is false
  stays so: `keep` and `drop` on it are refused, `correct` puts the owner's words in its place.
- A fact the owner added by hand (the flow `note-page`: `user_said`, and no claim gave it) is settled by the same
  flow: `drop` forgets it (`forget_fact`, its id found by `recall` of the page and its words), `correct` puts the
  words given in its place (`remember` with `replaces`), `keep` is refused since it is the owner's already. The words
  given for `correct` are the claim: words of the memory that say who speaks, left before it, are taken off.
- What the owner refuted is not only taken away. The text of a page (its summary, its timeline) and the text of a
  source may still say it, and an agent reads them. So the fact says it is false, and the page it is about and the
  page of its source say it before their text, under `## Said false by the owner` (the flows `settle-fact` and
  `check-claims` write the pages again before the facts).
- The text of the page is then written again without it. What the owner said is false about a page is part of what
  its synthesis was written from: a new word makes the synthesis due, and the agent that writes it is given the
  sentences (`false` in the page's file) and told never to write them as true. A refuted claim counts for the page
  it is `about`; one that names no page counts for the pages its source speaks of. `settle-fact` does it in the same
  run, for the pages its word changes (steps `synthesize` and `publish`, before `brain`); a word given elsewhere
  (`check-claims`) is taken at the next import. A row that is not an active
  fact, or a fact no claim of the memory gave (an agent's, the owner's own), is refused and nothing is changed.
- A later claim may end an older one ("lives in Saint-Malo", then "moved to Nantes"). The agent that writes the
  synthesis of a page is given the claims about it (`claims` in the page's file: `id` as `<source>/<claim>`, `date`,
  `who`, `text`) and says which ones a later one ends (`ended: { <older>: <later> }` in `synthesis.json`). It is
  kept only when the later one was said word for word by the owner or a named person (what a reader understood
  ends nothing), is not earlier in time, and does not end the owner's own word with somebody else's. The older
  claim keeps `ended: { by, at }`, and its fact is written again as what was said before: "No longer current since
  <day>, ended by: <the later claim> Before: <the fact as it was>", provenance `… · ended`. It holds while the later
  claim holds: rejected or said false, it ends nothing and the older fact is told as said again. `keep` or `correct`
  of the owner on an ended fact takes the ending away: the owner's word is the last one.
- Without gbrain, or before a page is in the brain, the step writes nothing and does not fail: the claims are kept.
  The claims of a source that has no page in the brain are counted in the note and in `facts.json` (`absent`,
  `pageless`), and so are the claims a voice nobody named said (`unheld`).
- A fact of these pages that no claim gave is never touched. The brain's own extraction of facts is off on the
  pages of the memory (`facts_backstop: false`).

## Limits of this version

- The texts of the sources and the photos of notes are read by the agent's model: they leave the machine when the
  model is not a local one.
- `unzip` reads an export left as a `.zip`; `ffmpeg` and `ffprobe` are needed for recordings and videos; `sips`
  (macOS) turns HEIC photos into JPEG.
- A page is written for a project, a person, an experience or a book as soon as it is named, and for an idea once two
  sources speak of it.
- The flows start on an event and run many steps, which needs Inngest (module `flows-inngest`).
- Played on a real machine with an invented sample: the import, the answers to the questions, a second import and a
  transcript of the Plaud account, up to the pages. ElevenLabs and the comparison were not played there.
