# RFC 0083: The memory a chart keeps for its owner

| | |
|---|---|
| State | accepted; its document is replaced by RFC 0084 |
| Format | `alta.memory/0.1` (new), `extensions["alta.os"].memory` |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart that keeps the owner's memory could only show it as a dashboard (RFC 0069): one self-contained page of 512 KB,
in a frame that reaches nothing. A memory of some thousand moments does not fit: paths were cut, then pages left out.
The frame cannot start an import, answer a question nor record a voice. And the owner had to know that the memory was
one dashboard among others: nothing in the menu named it, and an empty memory showed nothing at all.

## Proposal

- The chart writes **data**, not a page: one document, `memory/memory.json`, in the folder of its instance. The
  server checks it and gives it in parts (an index, one page, some months).
- The chart says in `extensions["alta.os"].memory` which of its flows import, follow the sources, and ask.
- Alta OS has a page **Memory** in its menu that draws any such document, and says how to begin when there is none.

## Alternatives

- **A larger dashboard.** The limit protects the window from a page nobody reviewed; and the frame would still be
  closed to the flows, the questions and the microphone.
- **An app for Alta OS** (RFC 0017). It would bring its own server for what is a reading of one file, and be one more
  thing to install before anything is seen.
- **Reading the wiki's files.** The page would know the folder of one chart; another memory could not be shown.

## Compatibility

`views` was required in `alta.os`; an extension may now have `views`, `memory`, or both. A chart valid before is
valid after. The dashboard that memory-wiki wrote is no longer written.
