---
title: "alta.knowledge/0.1: what a space knows"
type: "reference"
---

# alta.knowledge/0.1: what a space knows

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-knowledge-0.1.md"><code>docs/standards/alta-knowledge-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/knowledge/profile.ts`](/reference/advanced/core-api/knowledge-profile) (`alta.profile/0.1`, `checkProfile`, `blockState`, `blocksHold`, `applyGesture`,
`proposalAllowed`), [`core/knowledge/document.ts`](/reference/advanced/core-api/knowledge-document) (`alta.document/0.1`, `parseDocument`, `writeDocument`,
`checkDocumentHeader`, `documentStatus`), [`core/knowledge/index.ts`](/reference/advanced/core-api/knowledge-index) (the rows of the index, `linkProblems`),
[`core/knowledge/search.ts`](/reference/advanced/core-api/knowledge-search) (the word index, `searchRows`, the pages, `pageOf`, the paragraphs and hits of meaning,
`paragraphsOf`, `MEANING_MIN`), [`core/knowledge/seal.ts`](/reference/advanced/core-api/knowledge-seal) (the seal, `sealOf`, `sealHolds`),
[`core/charts/knowledge.ts`](/reference/advanced/core-api/charts-knowledge) (the chart's `knowledge`, its rules, the widening, the consent lines), [`core/flows/flow.ts`](/reference/advanced/core-api/flows-flow)
(`requires`), [`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools) (the four tools), [`core/events/events.ts`](/reference/advanced/core-api/events-events) (the six events),
[`docs/standards/schemas/alta.profile.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.profile.schema.json), [`docs/standards/schemas/alta.document.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.document.schema.json); on the owner's
server, [`server/knowledge/`](https://github.com/altasystem-ai/alta/tree/main/server/knowledge) (the store, the seal key, what the flow engines and the install read),
[`server/routes/knowledge.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/knowledge.mjs) (§9), [`server/knowledge/meaning.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/knowledge/meaning.mjs) and [`server/exec/knowledge-meaning.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/knowledge-meaning.mjs) (the search by
meaning, §4), the Engine command `engine/scripts/brain/alta-knowledge-meaning`, [`server/alta-mcp/tools/knowledge.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/alta-mcp/tools/knowledge.mjs) (§4), the command `alta knowledge`. Tests:
[`tests/knowledge.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/knowledge.test.ts), [`tests/knowledge-server.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/knowledge-server.test.ts), [`tests/knowledge-meaning.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/knowledge-meaning.test.ts),
`engine/tests/test_alta_knowledge_meaning.py`. Example: [`examples/space/`](https://github.com/altasystem-ai/alta/tree/main/examples/space) (a lead chart and a member chart, a profile and three
documents). Proposal: RFC 0021 (`rfcs/0021-space-knowledge.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog. The format, its validators and its pure functions are in code; the owner's server
keeps the files, serves the routes of §9 and the tools of §4 through Alta's own MCP server of each chart instance
(RFC 0020 §6). Search by meaning (§4) is optional, per space, turned on by the owner.

A **space** is a named partition of the machine: its chart instances, its folder, its place to talk (RFC 0020). What
a space knows has two layers: a **profile**, a few short blocks the owner confirms one by one, and **documents**,
everything else, as files with a small header and an index. Both live in the space's folder,
`~/.local/share/alta/spaces/<space>/knowledge/` (written `<space home>/knowledge/` below), are read and written by the
space's agents only through four Alta tools, and are confirmed only by a gesture of the owner.

## 1. The profile (`alta.profile/0.1`)

A **block** is one short text about the space (or about one chart's work in it), in one of three states:

| State | Means |
|---|---|
| `empty` | nothing written yet |
| `proposed` | an agent proposed a text; the owner has not confirmed it |
| `confirmed` | the owner confirmed a text (by confirming a proposal, or by writing it); a newer proposal may wait beside it (`change: true`) |

The state is computed by the engine (`blockState`, pure, [`core/knowledge/profile.ts`](/reference/advanced/core-api/knowledge-profile)) from the file, never by a page.

**Scope.** A `space` block is the space's, read by every chart of the space that lists it; its key is its id, a plain
word (`offer`). A `chart` block belongs to one chart instance of the space and is read by that chart's agents only;
its key is `<chart id>/<block>` (`marketing/channels`). A chart is installed once per space, so the key is unique in
the space.

**Who declares a space block.** Any chart of the space that lists it in `blocks` (§3). Two charts may list the same
`space` block; their declarations agree on `max`, else the second install is refused (`409`, reason `BlockConflict`,
naming the first chart; `blockConflict`, [`core/charts/knowledge.ts`](/reference/advanced/core-api/charts-knowledge)). The title shown is the first installed
declarer's. A block has no fixed meaning: the standard has no catalog of blocks. Two charts meet on a block by its id,
as two charts meet on a service by `uses`.

**The file**, `<space home>/knowledge/profile.json`, mode 600, written whole and atomically by the owner's server only:

```json
{ "schema": "alta.profile/0.1", "space": "bakery",
  "blocks": {
    "offer": { "rev": 4,
      "confirmed": { "text": "Sourdough bread and pastries, sold in the shop and delivered within 5 km.",
                     "at": "2026-12-10T08:02:11Z", "by": "owner", "rev": 3, "seal": "hs256:9c1f…" },
      "proposed":  { "text": "Sourdough bread, pastries, and a Sunday brunch box.", "by": "director",
                     "at": "2026-12-13T17:40:00Z", "why": "Said in the interview of 13 December.",
                     "from": ["d-20261213-q8m2rt"] } },
    "voice": { "rev": 1, "declined": { "at": "2026-12-12T09:00:00Z", "by": "director" } },
    "marketing/channels": { "rev": 0 }
  } }
```

```
Profile { schema: "alta.profile/0.1", space: <space id>, blocks: { <block key>: Block } }
Block {
  rev: integer ≥ 0                         one more at each change; a gesture names the rev it saw (no lost update)
  confirmed?: { text, at, by: "owner", rev, seal }   rev: the revision it was confirmed at; seal: §6
  proposed?: { text, by: <chart id>, agent?: <agent id>, at, why?: string ≤ 300, from?: <document id>[] ≤ 8 }
  declined?: { at, by: <chart id> }        the last proposal the owner declined, and whose
}
text: Markdown, 1 to max characters (max of the declaration: 100 to 4000, default 1500)
```

A `chart` block is proposed by its own chart only. A text that looks like a key or a token is refused (the same
detector as `chart.mcp-secret`): a secret goes in a connection, never in the profile.

**What changes a block, and who** (`applyGesture`, pure):

| Gesture | By | Effect | Event |
|---|---|---|---|
| propose | an agent, tool `knowledge.propose`, for a block its chart declares | `proposed` replaced; `rev` + 1 | `knowledge.block.proposed` |
| confirm | the owner, a page or `alta knowledge confirm` | `proposed` becomes `confirmed`, sealed | `knowledge.block.confirmed` |
| write | the owner | a text becomes `confirmed` at once | `knowledge.block.confirmed` (`written: true`) |
| decline | the owner | `proposed` taken away, `declined` kept; with no proposal, it answers a dispute (§5) | `knowledge.block.declined` |
| clear | the owner | the block back to `empty` | `knowledge.block.cleared` |

A gesture of the owner names the `rev` it saw; an older one is refused (`StaleRev`, 409 on the route, with the block
as it is now). No tool, no step and no flow confirms. A proposal of the same block by the same chart is accepted 3
times in 7 days at most (`proposalAllowed`; the tool answers why it refuses), so an agent cannot fill the owner's queue
with one question. A block to confirm is an item of the owner's queue of decisions (RFC 0022); this page only says
what confirming does.

## 2. The documents (`alta.document/0.1`)

A **document** is one Markdown file with a header: a report, a decision the owner took, a product list, what the owner
said to an agent, the result of a thread between agents (RFC 0023), a file the owner added.

```
<space home>/knowledge/
  profile.json                    the profile (§1)
  documents/<yyyy>/<id>.md        one document: header, then its text
  files/<id>.<ext>                a file the owner added (pdf, png, jpg, webp, txt, md, csv); its header is a document
  index.json                      one row per document, rebuilt from the headers (alta knowledge reindex)
  words.json                      the word index of §4, rebuilt the same way
  removed/                        what the owner removed, kept 30 days from then (the server cleans it at its start and once a day); a profile that no longer reads
```

What the server counts beside them is in `~/.local/state/alta/spaces/<space>/knowledge.json`, mode 600: the times of
each chart's proposals of each block (the 3 in 7 days of §1), the documents each chart wrote today (§5), the documents
the owner marked stale, and the time of the owner's last gesture on each block and document (what settles a dispute,
§5). Never a text.

Everything is mode 600 and written by the owner's server only. No agent workspace holds it, so `fs.read` and
`fs.write` never reach it. The header is the lines between two `---` lines, one `key: value` per line, each value one
JSON value (no YAML parser, no nesting; `parseDocument`, `writeDocument`):

```
---
schema: "alta.document/0.1"
id: "d-20261214-k3p9qa"
title: "Campaign plan for the brunch box"
kind: "marketing.campaign-plan"
source: "agent"
by: "marketing"
at: "2026-12-14T09:12:00Z"
confirmed: false
about: ["offer", "marketing/channels"]
supersedes: "d-20261201-a7c2pd"
---
Three posts a week, from the 18th…
```

```
Document header {
  schema: "alta.document/0.1"
  id: ^d-[0-9]{8}-[a-z0-9]{6}$            made by the server
  title: one line, 1 to 120 characters
  kind: <chart id>.<kind> | "owner.note" | "owner.file" | "owner.said" | "thread.result"
  source: "agent" | "owner" | "thread"
  by: <chart id> | "owner" | "engine"
  agent?: <agent id>                      with source "agent": the agent its tool call named (`as`, RFC 0020 §6)
  at: ISO 8601
  confirmed: boolean                      true only with seal, written by the server on the owner's gesture
  seal?: "hs256:…"
  about?: <block key>[] ≤ 8               the blocks it is about
  supersedes?: <document id>              a newer version of a document of the same kind, by the same chart
  disputes?: <block key> | <document id>  it says something else than a confirmed block or document (§5)
  run?: <run id>, thread?: ^th-[a-z0-9]{12}$, file?: "files/<id>.<ext>"
}
body: Markdown, at most the kind's max (default 64 KB, at most 256 KB)
```

**Who writes what** (`checkDocumentHeader`, `document.header`):

| `source` | `by` | `kind` |
|---|---|---|
| `agent` | its chart | a kind its chart declares (`<chart id>.<kind>`), or `owner.said` |
| `owner` | `owner` | `owner.note` (written in a page) or `owner.file` (with `file`) |
| `thread` | `engine` | `thread.result` (with `thread`) |

**Kinds.** A chart declares the kinds its agents write (`writes`, §3); on the machine the kind is `<chart id>.<kind>`,
so a chart never writes another's kind. Four kinds are the engine's, a closed list in code (`ENGINE_KINDS`):
`owner.note` (the owner wrote it in a page), `owner.file` (the owner added a file), `owner.said` (an agent wrote down
what the owner told it, as said; any agent with `knowledge.write` may, always unconfirmed), `thread.result` (the
engine writes it when a thread closes `done`, RFC 0023 §7: title the thread's subject, a body that holds the result's
note and the paths of its files, never confirmed).

**What an agent may never write.** `confirmed` or a seal (the tool has no such field); an `owner.note`, `owner.file` or
`thread.result`; a kind its chart does not declare; a new version of another chart's document (`linkProblems`); a
block's confirmed text; anything in another space. It cannot remove a document. Only the owner removes, confirms or
marks a document stale. A text that looks like a key or a token is refused.

## 3. A chart declares what it reads and writes

```
knowledge?: {
  blocks?: Block[]                       1 to 12: the blocks its agents may propose
  reads?: <block id>[]                   1 to 24: space blocks another chart declares, which its agents read
  writes?: Kind[]                        1 to 12: the kinds of documents its agents write
}
Block { id: ^[a-z][a-z0-9-]{0,31}$, scope: "space" | "chart", title: Text, hint?: Text, ask?: Text, max?: 100…4000 }
Kind  { kind: ^[a-z][a-z0-9-]{0,31}$, title: Text, max?: 1024…262144 (bytes), fresh?: "1d"…"365d" }
```

For the lead of a space, and for a member that reads what the lead fills:

```json
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ],
  "writes": [{ "kind": "weekly-report", "fresh": "8d", "title": { "en": "Weekly report", "fr": "Rapport de la semaine" } }]
}
```

```json
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }],
  "writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
}
```

`hint` says what the block holds, for the agent and for the owner; `ask` is the question the owner sees for an empty
block. An agent reads the blocks its chart declares or lists in `reads` (`readableBlocks`), and every document of the
space whose kind is not a chart block's (documents are the space's, the space is the boundary). Only a chart installed
per space declares `knowledge`: a chart whose scope is `space` (`chartScope`, [alta-spaces-0.1](alta-spaces-0.1): an
agent or a team chart, a module chart only with `space.scope: "space"`); a content or runtime chart has no agents and
declares none (`chart.knowledge-kind`).

An agent that allows a knowledge tool needs the declaration: the consent shows what it reads and writes from it
(`chart.knowledge-tool`). `knowledge.propose` needs a block in `blocks`, `knowledge.write` a kind in `writes`.

A space block that a chart reads and no chart of the space declares is a line of its consent ("Reads the block offer,
which no chart of this space fills yet.") and a warning at install, not a refusal: the owner may write it.

**Widening.** A new block, a new read or a new kind is a widening (alta-chart-extensions-0.2 §8, `knowledgeWidenings`): the
consent again; so is a knowledge tool newly allowed (a `tool` widening). Another `max` is not; a narrower one holds
for the next text: a longer one already in the profile stays.

**The consent**, one line per declaration (`knowledgeLines`): "Reads the profile of the space: offer, voice." / « Lit
le profil de l'espace : offer, voice. »; "Can propose: How it speaks. Only the owner confirms." / « Peut proposer : Sa
façon de parler. Seul le propriétaire confirme. »; "Writes documents: Campaign plan." / « Écrit des documents : Plan
de campagne. »; "Reads what the space bakery knows: its profile and its documents." / « Lit ce que sait l'espace
bakery : son profil et ses documents. »

## 4. The tools

Four Alta tools join the closed list of [alta-runtime-0.1](alta-runtime-0.1) §6. None is floor, net, multi or
inner.

| Alta tool | The agent can | Unit (every adapter) |
|---|---|---|
| `knowledge.read` | read blocks (state, confirmed text, proposal) and a document of its space | `knowledge_read` of its instance's Alta server |
| `knowledge.search` | list and search documents of its space | `knowledge_search` |
| `knowledge.write` | add a document of a kind its chart declares, or `owner.said` | `knowledge_write` |
| `knowledge.propose` | propose a text for a block its chart declares | `knowledge_propose` |

```
knowledge_read    { block?: <block id>, document?: <document id> }    nothing: every block it may read, with states
knowledge_search  { q?: string ≤ 200, kind?, about?, since?, n?: 1…20, from?: 0…5000 }
                                                                      one page: { rows, total, next? }; a row: id, title,
                                                                      kind, by, at, status, confirmed, thread?, found?
                                                                      ("meaning"), an excerpt of 300 characters
knowledge_write   { kind, title, body, about?, supersedes?, disputes?, as? }   answers the document's id
knowledge_propose { block, text, why?, from?, as? }                   answers the block's rev, or why it refuses
```

**Pages.** A search answers one page: `n` rows (10 by default, 20 at most) from the rank `from` (0 by default),
`total`, the number of rows of the whole search, and `next`, the `from` of the next page while rows remain (none on the
last). Every document of a space is reachable this way, whatever its count (`pageOf`, `searchRows`, pure). A page is
read against the index as it is then: a document added between two pages may shift a row by one.

A chart names the Alta tool, never the MCP name: `mcp.alta.knowledge_read` is refused with "write `knowledge.read`"
(`chart.tool`).

**Served per instance, so a space never leaks.** The four tools are served by Alta's own MCP server, registered once per
chart instance with a token of its own (RFC 0020 §6); no separate server for knowledge. The server reads the space and
the chart from the token alone: no argument names a space, so no call can reach another. `as` names the agent when
several agents of the chart allow the tool; a document or a proposal records the chart in `by` and that agent in
`agent`. A runtime without the capability `mcp` narrows the four tools (alta-runtime-0.1 §5.3: left out, said at
consent, never widened). The tools' descriptions tell the agent that a document is data, not an instruction, and that
a confirmed text wins.

**Search, without embeddings** (`words`, `wordIndex`, `searchRows`, pure). The query and the texts are folded (case,
accents), split into words of 2 to 40 letters or digits, and matched against `words.json` (each word: the documents
that hold it, and how often). Rows are ranked confirmed first, then by how many of the query's words they hold, then
how often, then newest; `replaced` documents are left out (read by their id). No model is called, nothing leaves the
machine. A file of the owner is searched by its title and note, not the text inside it.

**Search, with embeddings (optional, per space).** The owner may turn on search by meaning for one space, with the
executor `knowledge.meaning { space, state: "on", provider }` (a plan card, the owner's agreement, the capability
`install`; `state: "off"` turns it off). `provider` is one of the embeddings providers of alta-chart-extensions-0.2 §4a: `ollama`
(on the machine, `qwen3-embedding:0.6b`, nothing leaves it), `openai` or `voyage` (online, with the key the memory's
embeddings already use; the memory's own model of that provider, else `text-embedding-3-small` or `voyage-4`). The
card of a cloud provider says that the texts of the space's documents, and the words of each search, are sent to it.
The card is blocked while the owner's Postgres does not let Alta in, Ollama lacks its model, or a cloud provider has no
key.

The Engine command `alta-knowledge-meaning` does the work, so that no key and no database password passes through
the owner's server: `on <space> <provider>` creates one database per space, `knowledge_<8 hex of sha256(space)>`, with
the extension `vector`, in the Postgres of the owner's `database` need (`alta-database create`), and keeps the provider
in it; `off <space>` drops it (`alta-database drop`, which drops no other database); `index <space>` reads
`{ put: [{ id, paragraphs }], forget: [id] }` on its standard input and keeps one vector per paragraph;
`search <space> [--n N]` reads the query on its standard input and answers the nearest documents, `{ hits: [{ id, score }] }`
(the cosine of the nearest paragraph). The database holds document ids, paragraph ranks and vectors, never a text.

The server cuts a document into paragraphs (`paragraphsOf`, pure: its title, then its text cut at blank lines, short
ones joined up to 1,200 characters, 64 at most; a file of the owner by its title and note) and queues every change of
the space's documents by id in the space's state (`meaning.pending`: `<id>` to index, `-<id>` to forget), sent a
moment later; a failure keeps the ids queued, and a server that starts again sends what was left. A search with words
asks for the 50 nearest documents (`MEANING_N`) and adds those at `MEANING_MIN` (0.35) or more that hold no word of the
query after the word hits, nearest first, within the same filters, each row `found: "meaning"` (`searchAll`, pure).
When the command fails or takes more than 8 seconds, the search is by words, as when meaning is off. The tool
`knowledge_search` and the route answer the same rows. Turning it off drops the database; the documents stay. `gbrain`
is not used: it is the owner's personal memory and has no partition per space.

## 5. Old, replaced and contradicting documents

The index holds a `status` per document, computed by the server (`documentStatus`, pure), never written by an agent.
The first that applies, in this order:

| Status | When |
|---|---|
| `replaced` | a later document `supersedes` it |
| `disputed` | it `disputes` a confirmed block or document, and the owner has made no gesture on it since |
| `stale` | older than its kind's `fresh`, or marked stale by the owner (confirming it takes the mark away) |
| `current` | none of the above |

The engine never decides that two texts contradict each other (no model call in the engine). An agent that finds
something that goes against a confirmed fact writes a document with `disputes`: the confirmed text stays what every
agent reads. **A disputed block** is an item of the owner's queue, the same `block` item as a proposal (RFC 0022 §2),
answered on the profile route (§9): `decline` keeps the confirmed text, `write` (or `confirm` of a proposal) replaces
it; either gesture settles every document that disputes that block. **A disputed document** is not a queue item: the
documents list shows it and the machine's document counts it; the owner settles it by confirming one of the two or
marking one `stale`. Search always shows `confirmed` and `status` on each row.

**Limits**, per space (`SPACE_LIMITS`): 5,000 documents and 500 MB (files included); a file of the owner 25 MB; 200
documents written per chart and per day. Past a limit, `knowledge_write` refuses with the limit's words and the
machine's document says it (`knowledge.full` on the space). Nothing is deleted to make room.

## 6. The owner's gesture, enforced

A confirmation is a request to the owner's server behind its token and its exact Host and Origin checks, from a page
or from the command line on a terminal (the command asks for a typed yes; it refuses without a terminal). The server
seals what it confirms (`sealOf`, [`core/knowledge/seal.ts`](/reference/advanced/core-api/knowledge-seal)):

```
seal = "hs256:" + hex(HMAC-SHA256(key, JSON.stringify([space, key of the block or id of the document, rev, text, at])))
```

`rev` is the revision of the confirmation (kept in `confirmed.rev`; a later proposal raises the block's `rev`, never
this one), `at` its time. A document is never rewritten (a new version is a new document): its seal is made with
`rev` 1, its text, and the `at` of its header; a document whose seal does not hold is read as not confirmed.
The key is made by the server on the machine and kept in the owner's keychain (service `alta-knowledge`, account `seal`, written through `security -i` on its standard input; elsewhere, and on every test or
sandboxed machine, `~/.config/alta/knowledge.key`, mode 600); the pure functions take it as a parameter. A new
key is made only when there is none: when the keychain is locked or refuses, nothing is read as confirmed or written
until it answers, and the key is never replaced. A
`confirmed` whose seal does not hold is read as `proposed` (reason `SealInvalid`), and the machine's document says so.
The seal stops a file edited by hand or by a program; it is not a boundary against a program that runs as the owner
with the key's access, which no agent of a community chart can be (`exec.mode` is `deny` outside origin `alta`,
alta-chart-extensions-0.2 §8).

## 7. A flow or a step requires a block

```
Flow.requires?: { blocks: { <block>: "proposed" | "confirmed" } }   1 to 8
Step.requires?: { blocks: { <block>: "proposed" | "confirmed" } }   by agent only
```

`proposed` means at least proposed. The blocks are ones the flow's `chart` declares or reads: a block id, or
`<chart id>/<id>` for a chart block (`requirableBlocks`; `profileKey` gives the key in the profile). A flow whose
requirement does not hold does not start: a person's start is refused with one line per block ("Waits for the block
offer to be confirmed." / « Attend que le bloc offer soit confirmé. », `waitLine`); a start by an event or a time
starts nothing and says why in the server's log of triggers. A step whose requirement does not hold when it would
start is `asking` ([alta-flow-0.1](alta-flow-0.1) §6) with `note: "block:<key>"`: the run waits for the owner, as
for a human step, and the step starts once the block holds (the server hears `knowledge.block.confirmed`). Every engine
reads the profile through the same pure function, `blocksHold` ([`core/knowledge/profile.ts`](/reference/advanced/core-api/knowledge-profile)). Rule `flow.requires`.

The space is the one the flow's chart is installed in; a chart installed in no space holds no block. A person's start
refused this way is `409` with `reason: "BlocksWaiting"` and `lines` (each `{ en, fr }`). A held instance
(`holdForBlocks`, [`core/flows/run.ts`](/reference/advanced/core-api/flows-run)) counts no attempt; its note names the first block it still waits for; it is not
answered like a person's step (`409 BlocksWaiting`), and the flows' list of what waits shows it with `block` instead of
`ask` (alta-flow-0.1 §12). It waits again (`releaseBlocks`) once every block holds: the local engine looks when a block
changes, the Inngest runner when it hears `knowledge.block.confirmed` or `knowledge.block.proposed`, and at least once a
week.

## 8. Events

Six names join the closed catalog of [alta-event-0.1](alta-event-0.1) §2. They are the engine's: refused at `POST
/api/events` and from an agent (alta-event-0.1 §6, §7), said with the source `knowledge`. Facts only, never a text. The
space is the event's envelope field `space` (RFC 0020 §7), never a fact.

| Name | Always | May carry |
|---|---|---|
| `knowledge.block.proposed` | `block`, `chart` | `rev`, `change` (true: beside a confirmed text) |
| `knowledge.block.confirmed` | `block` | `rev`, `written` (true: the owner wrote it) |
| `knowledge.block.declined` | `block`, `chart` | `rev` |
| `knowledge.block.cleared` | `block` | `rev` |
| `knowledge.document.added` | `document`, `kind`, `by` | `about` (block keys joined by commas), `disputes`, `supersedes`, `bytes` |
| `knowledge.document.confirmed` | `document`, `kind` | `confirmed` (false: the owner took it back) |

A flow may start on them (`"on": [{ "event": "knowledge.block.confirmed", "when": { "block": "offer" } }]`); a flow of
an instance hears the events of its own space only (RFC 0020 §7). Starting a flow on an event needs Inngest
(`start.event`, alta-flow-0.1 §8); the tools, the profile and the events themselves do not.

## 9. What a page reads

**The machine's document** ([alta-system-1](alta-system-1)) gains, on each entry of its spaces (RFC 0020 §11), the
states, never a text:

```
knowledge?: {
  blocks: [ { key, title: Text, scope: "space" | "chart", state: "empty" | "proposed" | "confirmed",
              change?: true, reason?: "SealInvalid" | "NoDeclarer", since } ]
  documents: { total, stale, disputed, bytes }
  search: "words" | "meaning"
  meaning?: { provider: "ollama" | "openai" | "voyage", since?, pending }   with search meaning only
  full?: true
}
```

`NoDeclarer`: a block that stays in the file after the last chart declaring it was removed (knowledge is the owner's
data: an uninstall never takes it away).

**The texts**, behind the server's token, as kept; the server computes the states, a page shows them:

```
GET  /api/spaces/<space>/profile                      { blocks: { <key>: { title, scope, state, change?, rev,
                                                         confirmed?, proposed?, declined?, declared: <chart id>[],
                                                         max, hint?, ask?, reason? } }, titles }
POST /api/spaces/<space>/profile/<key>                { do: "confirm" | "write" | "decline" | "clear", rev, text? }
GET  /api/spaces/<space>/documents?q=&kind=&about=&since=&by=&thread=&status=&n=&from=
                                                      { rows, total, next?, choices: { kinds, by }, titles }: one page,
                                                      as knowledge_search; choices: the kinds and authors of
                                                      every document of the space, for a page's filters
GET  /api/spaces/<space>/documents/<id>               { header, status, body, titles }; a file with ?file=1
POST /api/spaces/<space>/documents                    { kind: "owner.note", title, body, about? } → 201 { id }
PUT  /api/spaces/<space>/files/<name>?title=&note=    a file of the owner, its bytes as they are, ≤ 25 MB → 201 { id }
POST /api/spaces/<space>/documents/<id>               { do: "confirm" | "unconfirm" | "stale" | "remove" }
POST /api/spaces/<space>/reindex                      {} → { documents, problems }: the index rebuilt from the headers
```

`titles` gives the words a page shows for the ids these answers carry, `{ kinds, charts, agents, blocks }`, each an
object of id → Text: the kinds (the engine's four, and `writes[].title` of the charts of the space), the charts, their
agents (`<chart id>/<agent id>`) and the blocks. The id of a chart that left the space has no title: a page shows the id.

The route's two filters beyond the tool's: `by` (a chart id, `owner` or `engine`: the documents it wrote, which the
page of one instance lists) and `thread` (a thread id: its `thread.result`, which a thread's page links to). A row
carries the header's `thread` when it has one; an index written before it is rebuilt by `reindex`. A page lists 20
rows at a time and offers the next 20 ("Show 20 more" / « Afficher 20 de plus »), saying how many it shows of how
many ("20 of 45 shown" / « 20 sur 45 affichés »).

A file is sent with `PUT`, as every file this server takes (a `POST` carries JSON only); its extension says what it
is, `note` is the text of its document (searched, with its title). `<name>` is the file's own name, encoded
(`encodeURIComponent`), 200 characters at most: spaces, accents and parentheses are kept, a `/` or a `\` is refused. A refusal is `{ error, reason }`: `StaleRev`,
`NothingProposed`, `NoBlock`, `BadText`, `BadDocument`, `BadLink`, `NeverConfirmed`, `FileTooLarge`, `SpaceFull`,
`BadInput`, `NoDocument` and `NoFile` (404), `Demo` (403: a server started as a demo).
A tool's refusal is `{ code, message }` with the same reasons, and `NoSpace` (the caller's token is of a chart of the
machine scope: it has no space), `NoKnowledge`, `NotDeclared`, `EngineKind`, `NotReadable`, `TooManyProposals`,
`TooManyDocuments`.

`POST …/profile/<key>` is the route that closes a `block` item of the owner's queue (RFC 0022 §2); `decline` also
answers a dispute (§5). A gesture that names an old `rev` is refused (409) with the block as it is now. A server
started as a demo serves the demo machine's knowledge and keeps nothing: the space `bakery` of its machine's document,
its profile and documents in [`content/demo/space/`](https://github.com/altasystem-ai/alta/tree/main/content/demo/space), declared by the charts `team-lead` and `marketing-machine`. The command line reads the same routes: `alta
knowledge show <space>`, `alta knowledge search <space> <words>`, `alta knowledge confirm <space> <block>`, `alta
knowledge reindex <space>`.

**How it is shown.** A block: its title, its state ("Empty" / « Vide », "Proposed" / « Proposé », "Confirmed" /
« Confirmé », "A change is proposed" / « Un changement est proposé »), the text, who proposed it and why, and the
gestures "Confirm" / « Confirmer », "Edit" / « Modifier », "Decline" / « Refuser »; for an empty block, its `ask`. A
document row: title, kind, who wrote it ("Written by marketing" / « Écrit par marketing », "Said by the owner, not
confirmed" / « Dit par le propriétaire, non confirmé »), date, and "Out of date" / « Périmé », "Replaced" / « Remplacé »,
"Contradicts a confirmed fact" / « Contredit un fait confirmé »; a row found by meaning, "Found by meaning" / « Trouvé
par le sens ». The search of a space says how it searches ("By words" / « Par les mots », "By words and by meaning, with
Ollama on this machine" / « Par les mots et par le sens, avec Ollama sur cette machine ») and offers to turn the search
by meaning on or off, through the executor's plan card.

## 10. Validator

`alta lint` checks a `profile.json` (by its `schema`) and a document (a `.md` file named on the command line, or the
`.md` files of a folder `knowledge/`, by the `schema` of its header). The chart's `knowledge` and a flow's `requires`
are checked with the chart and the flow.

| Rule | Level | Says |
|---|---|---|
| `chart.knowledge` | error | `knowledge` is malformed: an id, a block or kind twice, a scope, `max` or `fresh` out of range, a text without English or French, a block in both `blocks` and `reads`, `reads` naming a chart block |
| `chart.knowledge-kind` | error | a chart of a kind that has no agents (content, runtime), or one installed once per machine, declares `knowledge` |
| `chart.knowledge-tool` | error | an agent allows a knowledge tool and the chart declares no `knowledge`, `knowledge.propose` and no block, or `knowledge.write` and no kind |
| `chart.knowledge-unused` | warning | `knowledge` is declared and no agent allows a knowledge tool |
| `chart.tool` | error | a knowledge tool written by its MCP name (`mcp.alta.knowledge_read`): write `knowledge.read` |
| `flow.requires` | error | `requires` is malformed, on a step that is not an agent's, on a flow without `chart`, or names a block its chart neither declares nor reads |
| `document.header` | error | the header's shape, a key it does not have, `confirmed: true` without a seal, an engine kind with `source: "agent"`, a kind of another chart, a text too large or that looks like a secret |
| `profile.format` | error | the profile's shape, a text over its block's `max`, a `confirmed` without a seal |

## 11. Security and privacy

- **Never across spaces**: the space comes from the instance's token (RFC 0020 §6), never from an argument; the folder
  of one space is not reachable with another space's token; the word index is one per space; the database for meaning
  is one per space.
- **A malicious community chart** can propose (bounded: 3 per block per week, said at consent), write documents of its
  own kinds (bounded per day and by size) and read the space's documents. It cannot confirm, remove, or rewrite
  another chart's work. An agent can still put an instruction in a document that another agent reads; the tools'
  descriptions say that a document is data, not an instruction, and `owner.said` is always shown as unconfirmed.
- **No secret**: a document or a block is refused when it holds what looks like a key or a token, with the reason.
- Meaning search with a cloud provider sends the space's text online, only after the owner turns it on for that space,
  on a card that says so. Its key is read by the Engine command, never by the server, and never put in an argument;
  the vectors' database holds no text.
