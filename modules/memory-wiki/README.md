# memory-wiki: years of conversations, notes and recordings, kept as a wiki

An agent chart (`kind: "agent"`, installed once per space): one agent, `archivist`, and three flows that turn what a
person kept over the years (ChatGPT and Claude exports, notes, photos of handwritten pages, voice recordings, videos)
into a memory with two parts: `raw/`, where every source is kept once, as it came, with its day; and `wiki/`, one page
per idea, project, person, experience and book, that tells how it changed over time, each moment with its date and a
link to the source. The agent only reads sources and writes JSON answers; fixed scripts of the chart check each answer
and write every page.

```sh
alta lint --strict modules/memory-wiki
alta install modules/memory-wiki --space <space>   # the plan first; --yes runs it
```

## The memory folder

`~/Alta Memory/` (`~/Alta Memory/<space>/` in a space other than the first):

| | |
|---|---|
| `inbox/` | where the exports and files are dropped when the flow is given no folder; it is only read |
| `raw/<kind>/<year>/<id>.*` | each source once (`chatgpt`, `claude`, `note`, `photo`, `audio`, `video`): the file as it came, its text as Markdown (a conversation, a transcript), and a record `<id>.json` (`memory-wiki.source/1`: where it came from, its day and whether the day comes from the source or from the file, when it was archived, read and indexed) |
| `wiki/<kind>s/<id>.md` | a page: what it is today, how it changed (one dated moment per source, oldest first, with what changed and a link to the source), the pages it is linked to |
| `wiki/index.md`, `wiki/timeline.md`, `wiki/log.md` | every page with its first and last day; every moment month by month; what each run did |
| `state/` | what the scripts keep between runs: the entities and their names, the readings of the sources, the questions that wait, the answers already given (`rules.json`), the graph a page can draw (`graph.json`, `memory-wiki.graph/1`) |

## What the chart ships

| | |
|---|---|
| `agents/archivist/` | the agent (`SOUL.md`, `AGENTS.md`): reads and writes files of the run, nothing else (no command, no web, no message) |
| `flows/import-sources/` | started by a person, with a folder (optional) and a language. Archives what is new, puts the recordings into words, packs the sources in lots, has the agent read each lot (who, what, when, with a quote), places the names, has the agent write the synthesis of each page that changed, writes the wiki, and gives `raw/` and `wiki/` to gbrain. A run takes 100 lots at most; the rest waits for the next run. One lot that fails does not stop the others |
| `flows/answer-questions/` | starts on the event `chart.memory-wiki.questions.asked`. A name the agent is not sure of (two names that may be one person, one name used for several things over the years) is held out of the pages and shown to the owner as a statement to keep or to leave. Each answer is kept as a rule and applied at every later import: a question is asked once. An import never waits for an answer |
| `flows/transcribe-elevenlabs/` | started by a person who has an ElevenLabs key, before an import of the same folder: the recordings and videos are archived and put into words by ElevenLabs, each voice told apart. A flow of its own because a flow's secret is asked when a run starts: the import needs none |
| `flows/compare-transcripts/` | started by a person with a few recordings (the Plaud account's transcripts of the same recordings are read when Plaud is connected; transcripts made elsewhere can be given too): each engine writes its text, and the agent marks them (words, names, voices told apart, times) and says which one to use for one voice and for several |

## The page of the memory

Each publication writes a dashboard (`alta-dashboard-0.1`, RFC 0069) in the folder of the chart's instance,
`~/.local/share/alta/spaces/<space>/charts/memory-wiki/dashboards/memory.html`, shown in the Dashboards of the space:
the graph of the pages in three dimensions (turned, zoomed, filtered by kind, searched, replayed over the years), the
card of a page with what it is today, how it changed and its path moment by moment with the source of each, every
moment month by month, the questions that wait, and the state of the import. The page is one file that asks nothing of
the network. A memory too large for one page (512 KB) is shown by its pages with the most moments and the start and
the end of each path; the wiki holds everything.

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

Optional: the memory is added and works without it. The same words are on the chart's setting "Plaud's program is
connected on this machine", in English and in French.

1. **What it is.** `plaud` is Plaud's own program for a terminal (the npm package `@plaud-ai/cli`, published by
   Plaud). The memory runs three of its commands, all of which only read: `recordings list`, `recordings get` and
   `recordings content`.
2. **Install it**, in a terminal: `npm install -g @plaud-ai/cli` (Node and npm are needed).
3. **Connect it**, once: `plaud login`. A page of Plaud opens in the browser and asks to allow the program. Plaud
   shows "Unverified application" on that page, for its own program too.
4. **What is allowed**: reading every recording and every transcript of the account. The memory sends nothing to
   Plaud: no sound, no text, no page.
5. **Where the session is kept**: by Plaud's program, in `~/.plaud`. The memory keeps no key and no session of Plaud.
6. **End it**: `plaud logout`. The next import then says "Plaud is not connected (plaud login)" and goes on with the
   other ways above.
7. **Have it watched** (optional): tick the setting "Plaud's program is connected on this machine". The machine then
   checks, read only, that the program is still installed (the proof `plaud-program`: the program is looked up, never
   run). The transcripts are read whenever the program is connected, with the setting ticked or not.

The install and the sign-in are typed by the owner: the standard has no executor that installs an npm package and
`plaud` is not a tool of the sign-in table, so the chart offers neither as a step, and its proof says "installed",
not "connected".

## Limits of this version

- The texts of the sources and the photos of notes are read by the agent's model: they leave the machine when the
  model is not a local one.
- `unzip` reads an export left as a `.zip`; `ffmpeg` and `ffprobe` are needed for recordings and videos; `sips`
  (macOS) turns HEIC photos into JPEG.
- A page is written for a project, a person, an experience or a book as soon as it is named, and for an idea once two
  sources speak of it.
- The flows start on an event and run many steps, which needs Inngest (module `flows-inngest`).
- In the brain, the memory is a source of its own: `alta-memory` (searched with the rest of the brain) for the first
  space, `alta-memory-<space>` (searched only by name) for another. `gbrain sources remove <id>` takes it away whole.
  A space whose name is too long for a source id keeps its first letters and a mark of its whole name; the step's
  note gives the id.
- gbrain sends a search that names no source to the only source that has a folder when no default is chosen. So,
  before the memory's source is added, the step sets the brain's own source as its default
  (`gbrain sources default default`) when nothing is chosen, and says so in its note; a default already chosen is
  kept. To undo it after the memory's source is removed: `gbrain config unset sources.default`.
- Played on a real machine with an invented sample: the import, the answers to the questions, a second import and a
  transcript of the Plaud account, up to the pages. The index in the brain was played by hand in a temporary brain,
  not yet by the flow; ElevenLabs and the comparison were not played there.
