# RFC 0085: A sentence the owner adds to a page of the memory

| | |
|---|---|
| State | accepted |
| Format | `alta.os` (`memory.note`, `memory.settle`), `alta.memory/0.2` (the other names and the facts of a page) |
| Issue | none |
| Authors | the maintainers |

## Problem

A page of the memory says what the sources say. When a source does not say who a person is for the owner, the page
can only say that it does not know, and the owner had no way to say it once and have it stay. GBrain already keeps
facts of a page with where each comes from, and the other names of a page; the page Memory showed neither.

## Proposal

- **A page gives its other names and its facts.** `GET /api/memory/page` adds `names` (the `aliases` GBrain keeps) and
  `facts` (`[ { said, by, since? } ]`), read from the table GBrain keeps under `## Facts` in the page's file. `by` is
  `owner` when the source of the line is `user_said`, `brain` otherwise. A line struck out or ended is left out.
- **A chart names the flow that keeps a sentence**: `extensions["alta.os"].memory.note`, a flow of the chart with two
  text inputs, `page` (the id of the page) and `said`. The page Memory starts it from an open page where the server
  may start flows, waits for its end and reads the page again.
- **Where a fact comes from says who stands behind it.** A fact a chart read in a source carries
  `<page of the source> · <owner | people/<slug> | none> · <said | understood | contested>` as its source, and says who
  speaks in its own sentence; such a fact has `row`, and one understood or contested is `open`. What the sources say
  is kept as facts, not as takes: GBrain gives facts to every agent that searches or recalls, and gives no take to an
  agent.
- **What the owner leaves out is said false, and the owner's own lines are settled too.** A fact the owner left
  out becomes the owner's word that it is false (`user_said · false`, `denied` on the page): taking the line away is
  not enough when the text of the page or of its source still says it. A line of the owner's own (`user_said`) has
  `row` as well: it is left out or corrected; a line said false is corrected only.
- **What a later sentence ended is told apart.** A fact whose source ends with `· ended` is still a fact of the
  page, told as what was said before: the page gives it last, with `ended`.
- **A chart names the flow that settles a line**: `extensions["alta.os"].memory.settle`, with the inputs `page`, `row`,
  `decision` (`keep`, `drop`, `correct`) and `said`. The page Memory starts it from a line that waits, or to correct or
  drop a line read in a source.
- The flow writes through GBrain (`gbrain remember`, `user_said`): the table of facts stays GBrain's, the chart never
  writes it and keeps it when it writes the page again.

## Alternatives

- **A route of the server that calls GBrain.** An action that changes the machine would then live outside the flows,
  with its own approval and its own journal; a flow already has both, and an author can ship another one.
- **A file of the chart for the owner's words.** A second place for what GBrain holds, which its agents would not read.

## Compatibility

Additive: `note` and `settle` are optional, a page without names or facts gives neither field.
