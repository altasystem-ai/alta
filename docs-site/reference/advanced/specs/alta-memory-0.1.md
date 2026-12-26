---
title: "alta.memory/0.1: the memory a chart keeps for its owner"
type: "reference"
---

# alta.memory/0.1: the memory a chart keeps for its owner

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-memory-0.1.md"><code>docs/standards/alta-memory-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/memory/memory.ts`](/reference/advanced/core-api/memory-memory) (the document, `checkMemory`, the limits, `memoryIndex`, `memoryPage`, `memoryMoments`),
[`docs/standards/schemas/alta.memory.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.memory.schema.json); on the server [`server/memory/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/memory/store.mjs) (finding and reading it),
[`server/memory/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/memory/index.mjs), the routes [`server/routes/memory.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/memory.mjs); the client `packages/ui-core/src/flows/memory.ts`; the
page `desktop/src/memory/`. Tests: [`tests/memory.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/memory.test.ts), `desktop/tests/memory.test.ts`, [`tests/e2e/memory.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/memory.spec.ts).
Example: [`content/demo/memory.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/memory.demo.json) (invented). Proposal: RFC 0083 (`rfcs/0083-the-memory-a-chart-keeps.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A chart may read what its owner said and wrote (conversations, recordings, notes) and keep it as **pages**: an idea, a
project, a person, an experience, a book, each with its path moment by moment. The document of this standard is what
it gives to be shown. The page Memory of Alta OS draws it; it knows no chart by name.

## 1. The chart

A chart says that it keeps a memory, and which of its flows do what, in `extensions["alta.os"].memory`
([alta-os-extension-0.1](alta-os-extension-0.1) §1a):

```json
"extensions": { "alta.os": { "memory": { "import": "import-sources", "follow": "follow-sources", "ask": ["answer-questions"] } } }
```

The memory of a space is the one of the first chart (by id) installed in it that declares one.

## 2. The document

`memory/memory.json` in the own folder of the chart's instance (`~/.local/share/alta/spaces/<space>/charts/<chart>/`),
64 MB at most, written whole by a script step of a flow ([alta-flow-0.1](alta-flow-0.1) §7), best under another name
then renamed. A chart that has kept sources and read none yet writes it with no page: the app then says how far the
reading is.

```
Memory {
  schema: "alta.memory/0.1"
  at: ISO date                       when it was written
  counts: { sources, read }          the sources kept, and those already read
  stopped?: true                     nothing is read until the owner chooses how much: what arrives is kept and waits
  sources: [ { id, kind, title } ]   kind: one word (audio, video, photo, note, chatgpt, claude, …)
  pages: [ Page ]                    5,000 at most
  links: [ [page id, page id, weight] ]   weight: how many sources speak of both
  followed?: [ Followed ]            the sources looked at on their own
  questions?: [ { statement, why? } ]     what waits for the owner's answer
}
Page {
  id, title: string                  one line
  kind: "idea" | "project" | "person" | "experience" | "book"
  about?: string                     what it is, in a sentence
  today?, evolution?: string         where it is now, how it changed: written by an AI from the path
  whose?: { is: "owner" | "person" | "other" | "unknown", person?, sure }
  path: [ Moment ]                   1 to 2,000, from the oldest to the newest
}
Moment {
  date: YYYY-MM-DD
  source: string                     an id of `sources`
  said: string                       what the source says of the page
  quote?: string                     words found in the source, as they were said
  who?: string                       who says them: `owner`, or the label of the voice; left out: not known
  change?: string                    what this moment changes
}
Followed { id, title, on, looked?, arrived?, taken, waiting, problem? }
```

`whose.sure` is false when a reader understood it and nobody confirmed it: the page says so. `alta lint memory.json`
checks a document.

| Rule | When |
|---|---|
| `memory.schema` | the file is not an object, or not of this version |
| `memory.field` | a field is missing, malformed, too long or unknown, or a path is not sorted by date |
| `memory.ref` | a moment names a source that is not listed, a link names a page that is not there, or an id is used twice |

## 3. The routes

Read only, no capability, behind the token like every route. The document is read when it is a regular file of the
folder, reached through no link, within the size, and it passes `checkMemory`.

```
GET /api/memory?space=<id>                         200, one of
  { state: "none", offers: [ { chart, title } ] }  no chart of the space keeps one; those of the catalog that would
  { state: "empty", chart, title, flows, … }       no page yet; the counts and the followed sources when it wrote them
  { state: "broken", chart, title, flows, problems }
  { state: "ready", chart, title, flows, at, counts, pages, links, followed, questions }
GET /api/memory/page?space=<id>&id=<page>          200 { page }: its path, each moment with its source, and `spoken`:
                                                   how many quotes are the owner's, how many are others', whose voices; 404
GET /api/memory/moments?space=<id>&from=<YYYY-MM>&to=<YYYY-MM>   200 { moments }: 300 at most, oldest first
```

In the index a page has no path, and an `about` it lacks is its `today`, else what its latest moment says: it has `first`, `last`, `moments` (how many) and `months` (`[YYYY-MM, moments]`), which
is what a graph, a timeline and a replay draw. `counts.kinds` counts the sources by kind. With `--demo` the memory is
the example space's ([`content/demo/memory.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/memory.demo.json)).

## 4. The page

`#memory` in the menu of Alta OS: the graph (a point a page, a link a thread, the replay month by month), the timeline
by quarter, the list, each with one page open beside it; the questions, answered in place when a flow of `ask` put
them; the sources, the state of the last import, and the start of `import` and `follow`; the owner's voice.
