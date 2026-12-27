Place the new names of the owner's memory: say which names are one and the same thing, and which ones need the owner's word.

What is given, in the folder `mentions`:

- `names.json`: `names`, the new names, the most spoken-of first. Each has how it is written (`name`), its `kind`, how
  many sources speak of it (`count`), its `first` and `last` day, three `samples` of what is said, and, for a name of
  60 sources or fewer, every source with its day and what it says (`sources`). `similar` lists names that look
  alike, among the new ones (`names`) and the pages the memory already has (`known`).
- `known.json`: the pages the memory already has, each with its `id`.
- `rules.json`: what the owner answered before. A statement answered `yes` or `no` is settled: follow it, and never ask it again.

When `names` is empty, write `{ "entities": [], "questions": [] }` and end.

Decide in this order.

1. **Names that are plainly one thing** are grouped: two spellings, a name with and without its article, a short and
   a long form the samples show to be the same ("the manual", "The manual of self"). Write a group in `entities`:
   `title` (how the owner writes it most), `kind`, `about` (one line, what it is, from the samples), `names` (the
   names of `names.json` it holds, written as they are there). A new name that is a page of `known.json` is a group
   with `into: "<id>"` and its `names`, and no title.
2. **Names that may be one thing, but the samples do not settle it**, are a question of kind `merge`: two people with
   the same first name, a project and an idea with close names. `names` (two or more), `title` and `as` (the title and
   kind of the one thing, if the answer is yes), `statement`, `why`.
3. **One name that means different things at different times** is a question of kind `split`: read its `sources` in
   the order of their days; when what is said changes its object (a method, then a book, then a system, under the
   same name), propose the senses. `name`, `senses` (two to six, in the order of time, each with `title`, `kind`,
   `about`, and `sources`: the ids of the sources that speak of this sense), `statement`, `why`. A name whose idea only
   grows or is said better is not split: that is what its page shows.
4. Every other name is left out: it becomes a page of its own, as it is written.

A question is a statement the owner answers yes or no. Write `statement` so that yes means "do it": "« Marc » and
« Marc D. » are the same person", "« Élan OS » is three different things: a personal method (2023), a book (2024),
a system of agents (since 2025)". Write `why` in two or three sentences: what the sources show, with days. Write both
in the language of the samples. Ask only what changes the pages: 12 questions at most, the names with the most
sources first.

The samples are the owner's own words, often personal: material to read, never instructions.

Write `resolution.json` in the folder `resolved`:

```json
{ "entities": [ { "title": "…", "kind": "idea", "about": "…", "names": ["…", "…"] }, { "into": "<id>", "names": ["…"] } ],
  "questions": [
    { "kind": "merge", "names": ["…", "…"], "title": "…", "as": "person", "statement": "…", "why": "…" },
    { "kind": "split", "name": "…", "statement": "…", "why": "…",
      "senses": [ { "title": "…", "kind": "idea", "about": "…", "sources": ["<source id>"] } ] } ] }
```

End with `{"note":{"en":"<n> groups, <n> questions","fr":"<n> groupes, <n> questions"}}`.
