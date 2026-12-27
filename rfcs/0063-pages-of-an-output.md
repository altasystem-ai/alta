# RFC 0063: Where a page of an output starts

| | |
|---|---|
| State | accepted |
| Format | one key of the sections of an edition of `alta.chart/0.1` (`page`), the same key in the head of the preferences |
| Issue | none |
| Authors | the maintainers |

## Problem

An edition of `output` ([RFC 0057](0057-what-a-chart-makes.md)) is one list of sections that flow one after the other.
A printed brief is not read like that: a first page that never changes, a page to write on by hand, then the news. The
theme of the chart had to guess where pages start from the order of the sections, in CSS, and guessed wrong as soon as the owner
changed the order or added a section. And only the first page could have a title.

## Proposal

1. **`page`** on a section of an edition: a new page starts there. `true`, or the title at the top of that page. The author
   writes it in `editions.<id>.sections` (`{ "id": "agenda", "page": { "en": "The day", "fr": "Le jour" } }`), the
   owner's agent in the head of the preferences (`{ "id": "agenda", "page": "Le jour" }`).
2. A list of the owner's with no `page` keeps the pages of the chart; with one, it says them all.
3. When a section that opens a page has nothing in it that day, the next one of that page opens it. A page with nothing in it is not made.
4. In the document, each page is a `.sheet`, so that a theme can give each its own columns.
5. The preferences are measured as they are kept, 12,000 characters at most: what was accepted once is accepted again.

## What does not change

The most pages an edition takes, what is cut to fit them, the message and the speech.

## Left out

Columns, margins or sizes chosen section by section: that is the theme's work.
