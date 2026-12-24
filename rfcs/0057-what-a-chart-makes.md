# RFC 0057: What a chart makes, in blocks

| | |
|---|---|
| State | accepted |
| Format | one field of `alta.chart/0.1` (`output`), one key of an automation (`edition`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart that makes a brief or a report meets the same three difficulties, and each author solves them alone.

- **The layout.** Asked for HTML, a model gives another page each day: tick boxes that disappear, three pages where two
  were asked. The author ends up writing a template, then a second one for the message, then a third for the voice.
- **The owner's choices.** "Take the news out" in a text is a wish the model may forget. As a list of settings, it is
  always too short: nobody foresees the price of a coin at the top of the evening brief.
- **The next version.** A chart that changes its sections breaks what its owners chose, or cannot change.

The hook points of a chart (`hooks`) do not answer the second one: the owner fills them only where the author put them.

## Proposal

Three parties, one job each.

1. **The author** declares `output`: named sections, each of a block type, a page and its limits, the editions made of
   them. About 25 lines, no HTML, no schema.
2. **The owner's agent** chooses within them, in the conversation of [RFC 0056](0056-personalise-a-chart-in-conversation.md):
   sections, order, length, language, renderings. It may add a section of the owner's own, placed anywhere: written by
   the model from a sentence (`ask`), or given by a small program (`script`).
3. **The engine** has seven block types, and one renderer of each for a page, a message and a speech. At each run the
   model fills the blocks with data, and `alta-output` checks, lays out, counts the pages and cuts.

An automation names the `edition` it makes, and the engine writes the two commands before its message. A runtime needs
nothing new: any agent that can write a file and run a command can do it.

## Why the block types are the engine's

With a type and a template of each author's, every chart writes its own schemas, once per rendering, and no other program
can read what it makes. A closed list keeps a chart short, gives the three renderings to all of them, and lets an owner's
section look like the author's. The price: a page of an unusual shape waits for a new type. The theme (CSS) covers the look.

## Why the model does not cut or lay out

It cannot count pages. A program can, and it can say which section is too long. A refused document names each fault, so the
model corrects one thing; and `--as-is` always ends with something, since a brief that does not come is worse than
one with a section missing.

## The owner's programs

A program for a section is code an agent wrote for its owner, on their machine, like a hook of theirs: it never
comes with a chart, and a chart cannot ask for one. It has the same access to files and network as the agent that wrote
it; it is no sandbox. What the format adds is a contract: data of a known type, 10 seconds, no secret in its environment, a
real run before it is kept, and a failure that costs one section for one run.

## A new version of the chart

There is no version number to compare. The choices are read against the chart as it is at each run; `renamed` follows
a section that changed its id, the rest that no longer holds is set aside and said. A number would say that something
changed; reading says what.

## Prior art

Helm checks the values against a schema at install and upgrade. A2UI lets an agent compose only with a catalogue fixed in
advance. Adaptive Cards leaves the look to the application that shows the card. Portable Text renders the same blocks in several
formats. None covers a printed page, a voice and sections added by an agent together.

## What does not change

The `hooks` of a chart, its `values`, its `skills`. A chart that sends a plain message declares nothing.

## Left out

Sharing a program with the chart's author or with others; a picture or a chart as a block; the voice itself (the engine
gives the text to say) and the delivery of the files.
