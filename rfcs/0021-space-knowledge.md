# RFC 0021: What a space knows: a profile of blocks the owner confirms, and documents its agents share

| | |
|---|---|
| State | draft |
| Format | `alta.knowledge/0.1` (new: the profile `alta.profile/0.1` and the document header `alta.document/0.1`); `alta.chart/0.1` (`knowledge`, new); `alta.runtime/0.1` (Alta tools `knowledge.read`, `knowledge.search`, `knowledge.write`, `knowledge.propose`, new); `alta.flow/0.1` (`requires` on a flow and a step, new); `alta.event/0.1` (six `knowledge.…` names, new); `alta.system/1` (`knowledge` on a space, new); routes `/api/spaces/<space>/profile` and `/documents`, new |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

An owner runs several spaces on one machine (RFC 0020: a space is a named partition with an id, its chart instances
and a folder of its own; this RFC takes from that RFC the space, its id, its words, its folder
`~/.local/share/alta/spaces/<space>/`, written `<space home>` below (RFC 0020 §2), the space carried on an instance,
on an event's envelope and in the machine's document, and Alta's own MCP server per instance, §6 there). In each
space, a lead agent interviews the owner and keeps what the space is: who it serves, what it sells, how it speaks.
Member agents (marketing first) read that, write their own work (a campaign plan, a weekly report) and read each
other's. Today none of this can be written:

- **Nothing is shared between charts.** An agent writes in its own workspace (alta-runtime-0.1 §3, `locate`). The
  memory `gbrain` is the owner's personal one, one per machine (engine/STEPS.md, part `memory`), served to the main
  agent as `mcp.gbrain.recall` (alta-chart-0.1 §10a): it has no partition, so a space's facts would reach every
  other space. The Alta tool `memory.use` is "keep and search its own memory", an inner tool with no unit on OpenClaw
  (alta-runtime-0.1 §6): the runtime's own memory of one agent, not shared, not partitioned.
- **Nothing says who decided.** A fact an agent guessed and a fact the owner confirmed look the same. An agent could
  write "the offer is X" and every other agent would build on it.
- **Alta's own MCP server cannot tell spaces apart today.** `alta-event mcp` is registered once as `alta`, and the
  source of what it hears is `agent` or one fixed `--source` (alta-event-0.1 §7). RFC 0020 §6 registers it once per
  instance with a token that names the space and the instance; this RFC serves its tools there.

What an author wants to write, for the lead of a space and for a marketing member:

```json
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ],
  "writes": [{ "kind": "weekly-report", "fresh": "8d",
               "title": { "en": "Weekly report", "fr": "Rapport de la semaine" } }]
}
```

```json
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }],
  "writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
}
```

## Proposal

The knowledge of a space has two layers: a **profile**, a few short blocks the owner confirms one by one, and
**documents**, everything else, as files with a small header and an index. Both live in the space's folder, are read
and written by the space's agents only through four Alta tools served by their own instance's Alta server (RFC 0020
§6), and are confirmed only
by a gesture of the owner. The full text becomes a new page, `docs/standards/alta-knowledge-0.1.md`.

### 1. The profile

A **block** is one short text about the space (or about one chart's work in it), in one of three states:

| State | Means |
|---|---|
| `empty` | nothing written yet |
| `proposed` | an agent proposed a text; the owner has not confirmed it |
| `confirmed` | the owner confirmed a text (by confirming a proposal, or by writing it); a newer proposal may wait beside it (`change: true`) |

The state is computed by the engine (`blockState`, pure, `core/knowledge/profile.ts`) from the file, never by a page.

**Scope.** A `space` block is the space's, read by every chart of the space that lists it; its id is a plain word
(`offer`). A `chart` block belongs to one chart instance of the space and is read by that chart's agents only; on
disk and in the document its key is `<chart id>/<block>` (`marketing/channels`). A chart is installed once per space
(RFC 0020), so the key is unique in the space.

**Who declares a space block.** Any chart of the space that lists it in `blocks`. Two charts may list the same
`space` block (a lead and a member who may both propose it); their declarations must agree on `max`, else the second
install is refused (`409`, reason `BlockConflict`, naming the first chart). The title shown is the first installed
declarer's. A block has no fixed meaning in the protocol: the standard has no catalog of blocks, so it names no
business notion. Two charts meet on a block by its id, as two charts meet on a service by `uses` (alta-chart-0.1 §9).

**The file**, `<space home>/knowledge/profile.json`, mode 600, written whole and atomically by the server only:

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
Block {
  rev: integer ≥ 0                       one more at each change; a gesture names the rev it saw (no lost update)
  confirmed?: { text, at, by: "owner", rev, seal }   seal: "hs256:" + HMAC-SHA256 of space, key, rev, text, at (§6)
  proposed?: { text, by: <chart id>, agent?: <agent id>, at, why?: string ≤ 300, from?: <document id>[] ≤ 8 }
  declined?: { at, by: <chart id> }      the last proposal the owner declined, and whose
}
text: Markdown, 1 to max characters (max of the declaration: 100 to 4000, default 1500)
```

**What changes a block, and who.**

| Gesture | By | Effect | Event |
|---|---|---|---|
| propose | an agent, tool `knowledge.propose`, for a block its chart declares | `proposed` replaced | `knowledge.block.proposed` |
| confirm | the owner, a page or `alta knowledge confirm` | `proposed` becomes `confirmed`, sealed | `knowledge.block.confirmed` |
| write | the owner | a text becomes `confirmed` at once | `knowledge.block.confirmed` |
| decline | the owner | `proposed` taken away, `declined` kept | `knowledge.block.declined` |
| clear | the owner | the block back to `empty` | `knowledge.block.cleared` |

No tool, no step and no flow confirms. A proposal of the same block by the same chart is accepted 3 times in 7 days
at most (the tool answers why it refuses), so an agent cannot fill the owner's queue with one question. A block to
confirm is an item of the owner's queue of decisions (RFC 0022); this RFC only says what confirming does.

### 2. The documents

A **document** is one Markdown file with a header: a report, a decision the owner took, a product list, what the
owner said to an agent, the result of a thread between agents (RFC 0023), a file the owner added.

```
<space home>/knowledge/
  profile.json                    the profile (§1)
  documents/<yyyy>/<id>.md        one document: header, then its text
  files/<id>.<ext>                a file the owner added (pdf, png, jpg, webp, txt, md, csv); its header is a document
  index.json                      one row per document, rebuilt from the headers (alta knowledge reindex)
  words.json                      the word index of §4, rebuilt the same way
  removed/                        what the owner removed, kept 30 days
```

Everything is mode 600 and written by the server only. No agent workspace holds it, so `fs.read` and `fs.write`
never reach it. The header is the lines between two `---` lines, one `key: value` per line, each value one JSON value
(no YAML parser, no nesting):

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
  agent?: <agent id>                      with `by` a chart: the agent its tool call named (`as`, RFC 0020 §6)
  at: ISO 8601
  confirmed: boolean                      true only with seal, written by the server on the owner's gesture
  seal?: "hs256:…"
  about?: <block key>[] ≤ 8               the blocks it is about
  supersedes?: <document id>              a newer version of a document of the same kind, by the same chart
  disputes?: <block key> | <document id>  it says something else than a confirmed block or document (§5)
  run?: <run id>, thread?: <thread id>, file?: "files/<id>.<ext>"
}
body: Markdown, at most the kind's max (default 64 KB, at most 256 KB)
```

**Kinds.** A chart declares the kinds its agents write (`writes`, §3); on the machine the kind is
`<chart id>.<kind>`, so a chart never writes another's kind. Four kinds are the engine's, a closed list in code:
`owner.note` (the owner wrote it in a page), `owner.file` (the owner added a file), `owner.said` (an agent wrote down
what the owner told it, as said; any agent with `knowledge.write` may, always unconfirmed), `thread.result` (the
engine writes it when a thread closes `done`, RFC 0023 §7: title the thread's subject, `source: "thread"`, `by:
"engine"`, `thread` its id, a body that holds the result's note and the paths of its files, never confirmed).

**What an agent may never write.** `confirmed` or a seal (the tool has no such field); an `owner.note`,
`owner.file` or `thread.result`; a kind its chart does not declare; a new version of another chart's document; a
block's confirmed text; anything in another space. It cannot remove a document. Only the owner removes, confirms or
marks a document stale.

### 3. A chart declares what it reads and writes

```
knowledge?: {
  blocks?: Block[]                       1 to 12: the blocks its agents may propose
  reads?: <block id>[]                   1 to 24: space blocks another chart declares, which its agents read
  writes?: Kind[]                        1 to 12: the kinds of documents its agents write
}
Block { id: ^[a-z][a-z0-9-]{0,31}$, scope: "space" | "chart", title: Text, hint?: Text, ask?: Text, max?: 100…4000 }
Kind  { kind: ^[a-z][a-z0-9-]{0,31}$, title: Text, max?: 1024…262144 (bytes), fresh?: Duration (1d to 365d) }
```

`hint` says what the block holds, for the agent and for the owner; `ask` is the question the owner sees for an empty
block. An agent reads the blocks its chart declares or lists in `reads`, and every document of the space whose kind is
not a chart block's (documents are the space's, the space is the boundary). A chart that declares `knowledge` is one
installed per space (RFC 0020); a content or runtime chart declares none.

A space block that a chart reads and no chart of the space declares is a line of its consent ("Reads the block
offer, which no chart of this space fills yet.") and a warning at install, not a refusal: the owner may write it.

### 4. The tools

Four Alta tools join the closed list of alta-runtime-0.1 §6. None is floor, net, multi or inner.

| Alta tool | The agent can | Unit (every adapter) |
|---|---|---|
| `knowledge.read` | read blocks (state, confirmed text, proposal) and a document of its space | `knowledge_read` of its instance's server |
| `knowledge.search` | list and search documents of its space | `knowledge_search` |
| `knowledge.write` | add a document of a kind its chart declares, or `owner.said` | `knowledge_write` |
| `knowledge.propose` | propose a text for a block its chart declares | `knowledge_propose` |

```
knowledge_read    { block?: <block id>, document?: <document id> }    nothing: every block it may read, with states
knowledge_search  { q?: string ≤ 200, kind?, about?, since?, n?: 1…20 }   rows: id, title, kind, by, at, status,
                                                                      confirmed, an excerpt of 300 characters
knowledge_write   { kind, title, body, about?, supersedes?, disputes?, as? }   answers the document's id
knowledge_propose { block, text, why?, from?, as? }                   answers the block's rev, or why it refuses
```

**Served per instance, so a space never leaks.** The four tools are served by Alta's own MCP server, registered
once per instance with a token of its own (RFC 0020 §6, which defines the name, the part `alta`, its proof and its
removal); no separate server for knowledge. The server reads the space and the chart from the token alone: no
argument names a space, so no call can reach another. Each manifest maps the four tools to units of the server
`alta` (OpenClaw: `"knowledge.read": "alta__knowledge_read"`), which the adapter writes with the instance's server at
`agent.render` (`alta-3f9a0c71e2__knowledge_read`). `as` names the agent when several agents of the chart allow the
tool (RFC 0020 §6); a document or a proposal records the chart in `by` and that agent in `agent`. A runtime without
the capability `mcp` narrows the four tools (§5.3 of alta-runtime-0.1: left out, said at consent, never widened).

**Search, without embeddings.** Words: the query and the texts are folded (case, accents), split into words, and
matched against `words.json` (each word: the documents that hold it, and how often). Rows are ranked confirmed first,
then by matches, then newest; `replaced` and `removed` documents are left out unless asked by id. No model is called,
nothing leaves the machine. This is the first version, and the only one a space needs.

**Search, with embeddings (optional, per space).** The owner may turn on search by meaning for one space. It reuses
what exists: the provider bound to the owner's `embeddings` need and the Postgres of the owner's `database` need with
the feature `vector` (alta-chart-0.1 §4a, "Embeddings" and "A database"). The engine creates one database per space,
`knowledge_<8 hex of sha256(space)>` (it fits the name grammar of `database.create`, runs-routes-checks), keeps one
vector per document paragraph there, and adds those hits to the word hits. A cloud provider sends the documents' text
online (`files`): the switch says so before it is turned on, and "100% local" offers only a local provider. Turning it
off drops the database. `gbrain` is not used: it is the owner's personal memory and has no partition per space.

### 5. Old, replaced and contradicting documents

The index holds a `status` per document, computed by the server (`documentStatus`, pure), never written by an agent:

| Status | When |
|---|---|
| `current` | none of the below |
| `replaced` | a later document `supersedes` it |
| `stale` | older than its kind's `fresh`, or marked stale by the owner |
| `disputed` | it `disputes` a confirmed block or document, and the owner has made no gesture on it since |

The engine never decides that two texts contradict each other (no model call in the engine). An agent that finds
something that goes against a confirmed fact writes a document with `disputes`: the confirmed text stays what every
agent reads. **A disputed block** is an item of the owner's queue, the same `block` item as a proposal (RFC 0022 §2),
answered on the profile route (§9): `decline` keeps the confirmed text, `write` (or `confirm` of a proposal) replaces
it; either gesture settles every document that disputes that block (`disputed` no longer). **A disputed document**
is not a queue item in this version: the documents list shows it and the machine's document counts it; the owner
settles it by confirming one of the two or marking one `stale`. Search always shows `confirmed` and `status` on each
row, and the tool's description tells the agent that a confirmed text wins.

**Limits**, per space: 5,000 documents and 500 MB (files included); a file of the owner 25 MB; 200 documents written
per chart and per day. Past a limit, `knowledge_write` refuses with the limit's words and the system document says it
(`knowledge.full` on the space). Nothing is deleted to make room.

### 6. The owner's gesture, enforced

A confirmation is a request to the owner's server behind its token and its exact Host and Origin checks, from a page
or from the command line on a terminal (the command asks for a typed yes; it refuses without a terminal). The server
seals what it confirms: an HMAC-SHA256 with a key it makes on the machine and keeps in the owner's keychain (service
`alta-knowledge`; on Linux a file of mode 600 in `~/.config/alta/`), as RFC 0015 keeps the database's password. A
`confirmed` whose seal does not verify is read as `proposed` (reason `SealInvalid`), and the system document says so.
The seal stops a file edited by hand or by a program; it is not a boundary against a program that runs as the owner
with the key's access, which no agent of a community chart can be (`exec.mode` is `deny` outside origin `alta`,
alta-chart-0.1 §8).

### 7. A flow or a step requires a block

```
Flow.requires?: { blocks: { <block key>: "proposed" | "confirmed" } }   1 to 8
Step.requires?: { blocks: { <block key>: "proposed" | "confirmed" } }   by agent only
```

`proposed` means at least proposed. The keys are blocks the flow's `chart` declares or reads. A flow whose
requirement does not hold does not start: a person's start is refused with one line per block ("Waits for the block
offer to be confirmed." / « Attend que le bloc offer soit confirmé. »); a start by an event or a time starts nothing
and says why in the server's log of triggers. A step whose requirement does not hold when it would start is `asking`
(alta-flow-0.1 §6) with `note: "block:<key>"`: the run waits for the owner, as for a human step, and the step starts
once the block holds (the server hears `knowledge.block.confirmed`). Both engines read the profile through the same
pure function (`blocksHold`, `core/knowledge/profile.ts`).

### 8. Events

Six names join the closed catalog of alta-event-0.1 §2. They are the engine's: refused at `POST /api/events` and from
an agent (alta-event-0.1 §6, §7), said with the source `knowledge`. Facts only, never a text. The space is the
event's envelope field `space` (RFC 0020 §7), never a fact.

| Name | Always | May carry |
|---|---|---|
| `knowledge.block.proposed` | `block`, `chart` | `rev`, `change` (true: beside a confirmed text) |
| `knowledge.block.confirmed` | `block` | `rev`, `written` (true: the owner wrote it) |
| `knowledge.block.declined` | `block`, `chart` | `rev` |
| `knowledge.block.cleared` | `block` | `rev` |
| `knowledge.document.added` | `document`, `kind`, `by` | `about`, `disputes`, `supersedes`, `bytes` |
| `knowledge.document.confirmed` | `document`, `kind` | `confirmed` (false: the owner took it back) |

A flow may start on them (`"on": [{ "event": "knowledge.block.confirmed", "when": { "block": "offer" } }]`); RFC 0020
§7 says that a flow of an instance hears the events of its own space only. Starting a flow on an event needs Inngest
(`start.event`, alta-flow-0.1 §8); the tools, the profile and the events themselves do not.

### 9. What a page reads

**The machine's document** (alta-system-1) gains, on each entry of `spaces` (RFC 0020 §11), the states, never a
text (§8 of alta-system-1: never a file's content):

```
knowledge?: {
  blocks: [ { key, title: Text, scope: "space" | "chart", state: "empty" | "proposed" | "confirmed",
              change?: true, reason?: "SealInvalid" | "NoDeclarer", since } ]
  documents: { total, stale, disputed, bytes }
  search: "words" | "meaning"
  full?: true
}
```

`NoDeclarer`: a block that stays in the file after the last chart declaring it was removed (knowledge is the owner's
data: an uninstall never takes it away). The validator gains the closed lists (`system.status`).

**The texts**, behind the server's token, as kept; the server computes the states, a page shows them:

```
GET  /api/spaces/<space>/profile                      { blocks: { <key>: { title, scope, state, change?, rev,
                                                         confirmed?, proposed?, declared: <chart id>[] } } }
POST /api/spaces/<space>/profile/<key>                { do: "confirm" | "write" | "decline" | "clear", rev, text? }
GET  /api/spaces/<space>/documents?q=&kind=&status=&n= { rows }, the same rows as knowledge_search
GET  /api/spaces/<space>/documents/<id>               { header, status, body }; a file with ?file=1
POST /api/spaces/<space>/documents                    { kind: "owner.note", title, body, about? }
PUT  /api/spaces/<space>/files/<name>?title=&note=    a file of the owner, as it is
POST /api/spaces/<space>/documents/<id>               { do: "confirm" | "unconfirm" | "stale" | "remove" }
POST /api/spaces/<space>/reindex                      {}: the index rebuilt from the headers
```

`POST …/profile/<key>` is the route that closes a `block` item of the owner's queue (RFC 0022 §2); `decline` also
answers a dispute (§5). A gesture that names an old `rev` is refused (409) with the block as it is now. A server
started as a demo serves the demo machine's knowledge and keeps nothing. The command line reads the same routes: `alta
knowledge show <space>`, `alta knowledge search <space> <words>`, `alta knowledge confirm <space> <block>`, `alta
knowledge reindex <space>`.

## Rules

| Id | Level | Says | Fix |
|---|---|---|---|
| `chart.knowledge` | error | `knowledge` is malformed: an id, a block or kind twice, a scope, `max` or `fresh` out of range, a text without English or French, a block in both `blocks` and `reads`, `reads` naming a chart block | Write `"knowledge": { "blocks": [{ "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" } }] }`. |
| `chart.knowledge-kind` | error | a chart of a kind that has no agents (content, runtime), or one not installed per space (RFC 0020), declares `knowledge` | Take `knowledge` away, or make the chart one installed per space. |
| `chart.knowledge-tool` | error | an agent allows `knowledge.propose` and the chart declares no block, or `knowledge.write` and it declares no kind | Declare the blocks or kinds, or take the tool away; name `knowledge.read`, never the server. |
| `chart.knowledge-unused` | warning | `knowledge` is declared and no agent allows a knowledge tool | Allow `knowledge.read` to the agents that use it. |
| `flow.requires` | error | `requires` is malformed, on a step that is not an agent's, on a flow without `chart`, or names a block its chart neither declares nor reads | Write `"requires": { "blocks": { "offer": "confirmed" } }` with a block of `knowledge`. |
| `document.header` | error | `alta lint` on a document: the header's shape, a key it does not have, `confirmed: true` without a seal, an engine kind with `source: "agent"` | Let the server write the header; a document written by hand is an `owner.note` added through the page. |
| `profile.format` | error | `alta lint` on `profile.json`: its shape, a text over its block's `max`, a `confirmed` without a seal | Change blocks through the page or `alta knowledge`, never by hand. |

`chart.tool` reads the four new tools from `TOOLS`, and refuses `mcp.alta.knowledge_*` (one more case: "Write
`knowledge.read` (an Alta tool)."), as RFC 0023 does for its tools; a server id or a tool name that starts with
`alta-` is RFC 0020's `chart.mcp-alta`. Each rule gets its fix in `packages/sdk/src/rules.ts` and its anchor on the
errors page.

## Compatibility

- Additive for charts and flows: without `knowledge` or `requires` they stay valid. Validators refuse unknown keys, so
  a chart that uses them sets `requires.alta` to the version that ships them. The adapter manifests need no new field:
  the four tools map to units of Alta's server `alta`, which RFC 0020 §6 rewrites per instance.
- A new block, a new read, a new kind, or a knowledge tool newly allowed is a widening (alta-chart-0.1 §8): the
  consent again. A wider `max` is not; a narrower one is refused while a text is longer.
- An installed machine: RFC 0020's space `default` gets an empty `knowledge/` folder and an empty profile at the
  first start of the server that ships this. Nothing migrates: no chart has knowledge today, and `gbrain` stays the
  owner's personal memory, untouched. No shim is kept.

## Security and privacy

- **Never across spaces**: the space comes from the instance's token (RFC 0020 §6), never from an argument; the folder
  of one space is not reachable with another space's token; the search index is one per space; the database for
  meaning is one per space. A thread (RFC 0023) never carries a document of another space because there is no tool to
  read one.
- **A malicious community chart** can propose (bounded: 3 per block per week, said at consent), write documents of
  its own kinds (bounded per day and by size) and read the space's documents. It cannot confirm, remove, or rewrite
  another chart's work. What it reads is what the owner put in that space: the consent line says so ("Reads what the
  space bakery knows: its profile and its documents."). An agent can still put an instruction in a document that
  another agent reads; the tools' descriptions say that a document is data, not an instruction, and `owner.said` is
  always shown as unconfirmed.
- **No secret**: a document or a block is refused when it holds what looks like a key or a token (the same detector
  as `chart.mcp-secret`), with the reason; the owner is told to use a connection (RFC 0020) instead.
- Meaning search with a cloud provider sends the space's text online, only after the owner turns it on for that space.

## How it is shown

- The consent step, one line per declaration: "Reads the profile of the space: offer, voice." / « Lit le profil de
  l'espace : offer, voice. »; "Can propose: How it speaks. Only the owner confirms." / « Peut proposer : Sa façon de
  parler. Seul le propriétaire confirme. »; "Writes documents: Campaign plan." / « Écrit des documents : Plan de
  campagne. »
- A block in a page: its title, its state ("Empty" / « Vide », "Proposed" / « Proposé », "Confirmed" / « Confirmé »,
  "A change is proposed" / « Un changement est proposé »), the text, who proposed it and why, and the gestures
  "Confirm" / « Confirmer », "Edit" / « Modifier », "Decline" / « Refuser ». For an empty block, its `ask`.
- A document row: title, kind, who wrote it ("Written by marketing" / « Écrit par marketing », "Said by the owner,
  not confirmed" / « Dit par le propriétaire, non confirmé »), date, and "Out of date" / « Périmé », "Replaced" /
  « Remplacé », "Contradicts a confirmed fact" / « Contredit un fait confirmé ».
- A step that waits: "Waits for the block offer to be confirmed." / « Attend que le bloc offer soit confirmé. »
- The switch: "Search by meaning: the text of the documents goes to OpenAI to be indexed." / « Recherche par sens :
  le texte des documents part chez OpenAI pour être indexé. »

## Alternatives

- **`gbrain` with a source per space.** One database and one process for every space, with the owner's personal
  facts beside them: a query or a bug would cross spaces. Refused.
- **`memory.use`.** The runtime's own memory of one agent (inner, alta-runtime-0.1 §6): not shared between charts,
  not readable by a page, no confirmation.
- **MCP names (`mcp.alta.knowledge_*`) instead of Alta tools**, as events are named. The validator and the consent
  would read a knowledge tool from an MCP name; Alta tools let `chart.knowledge-tool` check them against `knowledge`.
- **A server of its own for knowledge** (`alta-k-<hash>`, first drafted here). One identity per instance serves events,
  knowledge and threads alike (RFC 0020 §6).
- **A closed catalog of blocks in the standard.** It would name business notions. Charts declare blocks and meet on
  their ids.
- **Let the lead agent confirm.** The point of a confirmed fact is that the owner said it.
- **A database for documents from the start.** Files and an index are enough for thousands of documents, are
  readable and backed up as they are, and the index can be rebuilt.

## Implementation and examples

`core/knowledge/{profile,document,index,search}.ts` (formats, states, `blocksHold`, `documentStatus`, the word index,
pure), `core/charts/knowledge.ts` (the field, the generated part, the rules, the widening, the consent lines),
`core/runtimes/tools.ts` and `runtimes/lib/tools.mjs` (four tools, the unit rule), `core/flows/run.ts` (`requires`),
`core/events` (the six names), `core/system/document.ts` (the `knowledge` block), `server/knowledge/` (store, seal,
routes; its four tools in RFC 0020's `server/alta-mcp/`), the CLI, the SDK
(schemas `alta.profile`, `alta.document`, rules, errors page), the page `docs/standards/alta-knowledge-0.1.md` and an
author guide in English and French. Examples: `examples/space/` (a lead chart with two space blocks and a weekly
report kind, a member chart that reads them and writes campaign plans, a profile and three documents). Tests with a
temporary `HOME`: two spaces that never see each other, a forged seal, a stale `rev`, a step that waits for a block.

## Open questions

Which agent of a chart really wrote a document, and whether the owner's server must run for the tools, are RFC 0020's
open questions 3 and 6.

1. **Text inside the owner's PDFs.** Recommended: not searched in this version (title and the owner's note only); a
   local extractor later, as a provider.
2. **Should a member chart propose a change to a space block declared by the lead?** Recommended: only by declaring
   the block too (same `max`), so the consent shows it.
3. **Meaning search by default when a local embeddings provider is bound?** Recommended: no, off until the owner
   turns it on for a space; words are enough to start.

## Changes during comment

- 2026-12-14, wave 1 (the formats, the validators, the pure functions, the rules, the tools as declarations, the
  events, the schemas and the docs; no route, no MCP serving, no keychain, no search by meaning). The code changed
  the text on these points:
  - `confirmed` carries its own `rev`, the `rev` the seal covers. A seal over the block's `rev` broke as soon as an
    agent proposed again (a proposal raises the block's `rev`, the confirmed text stays).
  - A `decline` with no proposal answers a dispute: it names the chart that disputes (`disputedBy`), so the event
    `knowledge.block.declined` has its `chart`. Without a proposal or `disputedBy` the gesture is refused
    (`NothingProposed`).
  - `chart.knowledge-tool` also refuses an agent that allows a knowledge tool when the chart declares no `knowledge`.
    A key `knowledge` does not have is `chart.unknown-key`, as for every other field; a title, `hint` or `ask` in one
    language only is `chart.knowledge`, not `chart.texts`.
  - The order of a document's status, when several hold: `replaced`, then `disputed`, then `stale`, then `current`.
  - Event facts are scalars (alta-event-0.1): `about` is said as the keys joined by commas.
  - A flow or a step names a block by its id, or `<chart>/<id>` for another chart's chart block; it must be one the
    flow's chart declares or reads (`flow.requires`, a rule of the flow format).
  - The runtime manifests do not map the four tools yet: until they do, every adapter narrows them (alta-runtime-0.1
    §5.3), which the table of §6 shows.
  - `alta lint` checks a document given by its path, or every `.md` file under a folder named `knowledge`.
- 2026-12-14, wave 2 (the owner's server: the store, the seal key, the routes, the four tools served per instance, the
  flow engines, the install, the machine's document, `alta knowledge`; still no search by meaning). The code changed
  the text on these points:
  - A file of the owner is sent with `PUT /api/spaces/<space>/files/<name>?title=&note=` (the server takes JSON only in
    a `POST`, a file as it is in a `PUT`, as for the flows' uploads); `note` is the text of its document.
  - `POST /api/spaces/<space>/reindex` is the route `alta knowledge reindex` calls.
  - A document's seal is made with `rev` 1 and the `at` of its header (a document is never rewritten); a confirmed
    document whose seal does not hold is read as not confirmed.
  - What the server counts (proposals per block and chart, documents per chart and day, the owner's stale marks and the
    time of the owner's last gesture on each block and document) is `~/.local/state/alta/spaces/<space>/knowledge.json`.
  - On Linux, and on every test or sandboxed machine, the seal key is `~/.config/alta/knowledge.key`, mode 600.
  - `knowledge` on a space of the machine's document is absent when no chart of the space declares knowledge and the
    space keeps no block nor document; `since` of an empty block is when the space's knowledge was made, or the last
    gesture on it.
  - A person's start refused for blocks is `409 BlocksWaiting` with its `lines`; a held step is not answered as a
    person's step (`409 BlocksWaiting`); the flows' list of what waits shows a held step with `block` instead of `ask`
    (alta-flow-0.1 §12). The Inngest runner wakes on `knowledge.block.confirmed` and `knowledge.block.proposed`, and
    reads the profile at least once a week.
  - The consent's knowledge lines are a field of the consent (`knowledge`, `PlanConsent`) and part of its text.
