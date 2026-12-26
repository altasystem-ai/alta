# RFC 0085: A sentence the owner adds to a page of the memory

| | |
|---|---|
| State | accepted |
| Format | `alta.os` (`memory.note`), `alta.memory/0.2` (the other names and the facts of a page) |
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
- The flow writes through GBrain (`gbrain remember`, `user_said`): the table of facts stays GBrain's, the chart never
  writes it and keeps it when it writes the page again.

## Alternatives

- **A route of the server that calls GBrain.** An action that changes the machine would then live outside the flows,
  with its own approval and its own journal; a flow already has both, and an author can ship another one.
- **A file of the chart for the owner's words.** A second place for what GBrain holds, which its agents would not read.

## Compatibility

Additive: `note` is optional, a page without names or facts gives neither field.
