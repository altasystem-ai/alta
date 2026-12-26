# RFC 0084: The memory of a space is in GBrain

| | |
|---|---|
| State | accepted |
| Format | `alta.memory/0.2` (replaces `alta.memory/0.1`) |
| Issue | none |
| Authors | the maintainers |

## Problem

RFC 0083 had a chart write its memory as one document for the page Memory, built from files of its own, while the
machine already has a brain, GBrain, that holds pages with a summary, a dated history, links, the names of a person and
facts with their origin. The memory was then kept twice, and the brain only indexed a copy: what an agent learnt in
GBrain never reached the page, and what the owner saw was not what the agents read.

## Proposal

- **GBrain is the memory.** A chart writes each page in a source of the brain, one a space; the format of the pages is
  the one of GBrain, with a few fields of ours in the frontmatter and a fixed form for a moment (its source, its quote,
  what it changes).
- **The server reads the Markdown GBrain keeps** in the folder of that source, which GBrain itself names. It is the
  record GBrain writes and indexes from, facts included.
- **The chart keeps beside it only what the brain has no place for**: how far the reading is, the sources followed, the
  questions that wait. One small document, `memory/state.json`.
- The routes and the page Memory keep their form.

## Alternatives

- **One command of GBrain a page.** Each costs about a second; a graph of some thousand pages would never open.
- **A server of GBrain kept by Alta OS.** One more program to watch for what is a reading of files; and its answers are
  made for an agent, page by page, not for a graph.
- **Alta's own document, written from GBrain.** A second copy again, late by one run.

## Compatibility

None is kept: `memory/memory.json` and `alta.memory/0.1` are gone. A chart that wrote them writes its pages in GBrain.
