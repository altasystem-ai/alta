# RFC 0068: Where a section of an output is shown

| | |
|---|---|
| State | accepted |
| Format | one key of the sections of `output` in `alta.chart/0.1` (`renderings`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An edition of `output` ([RFC 0057](0057-what-a-chart-makes.md)) is made in several renderings from the same data, and every
section goes in all of them. Some sections make sense in one only: a line of sources, useful at the foot of a page, was read
aloud after the last words of an audio brief. Asking the model to leave it out works on some days only.

## Proposal

**`renderings`** on a section, a list among the renderings of the output: where the section is shown. Absent: everywhere, as
before. `"sources": { "type": "text", "renderings": ["page", "message"], ... }` is written and never said aloud.

The model still fills the section once. Alta leaves it out of the other renderings.

## What does not change

What the owner may change in the preferences, what is cut to fit the page, and `renderings` on an edition.

## Left out

The choice of the owner's agent, section by section: an edition's own `renderings` and the list of sections are enough.
