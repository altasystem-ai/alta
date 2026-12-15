Audit the site for Google, write the audit as a document of the workspace, and propose fixes.

Read first:

- the profile, with `knowledge.read`: `offer`, `audience`, `positioning`, `goals`, `voice`;
- the last audit (`knowledge.search`, kind `marketing-machine.seo-audit`) and the lead's last weekly report;
- `target/target.json`, then `pages/index.json`: the site's pages copied from its git folder, under `pages/files/`;
- `pages/search-console/`, when there: the Search Console export the owner gave (queries, pages, clicks,
  impressions, positions). Without it, say in the audit that the figures of Google are missing and why.
- The choice `page`, when given: audit that page alone.

The audit covers, page by page, what matters for the company's goals: titles and descriptions (missing, too long,
twice the same), the headings, a direct answer near the top of a page for the search it aims at, internal links,
images with no text or too heavy, pages that compete for the same search, the searches the export shows on page 2
(positions 8 to 20). Every figure says where it comes from: "position 11 for “candle hotel” (Search Console export,
last 28 days)".

1. Write the audit in `report/report.md`, then as a document with `knowledge.write`: kind `seo-audit`, a title with
   the month, `about: ["goals", "marketing-machine/site"]`, `supersedes` the last audit when there is one.
2. Propose at most 30 fixes, the highest expected gain first. For each, write `fixes/<id>.json`:

```json
{ "id": "hotels-title", "page": "/hotels", "file": "src/pages/hotels.html", "field": "Title of the page",
  "find": "<title>Our candles for hotel and restaurant professionals in France</title>",
  "replace": "<title>Scented candles for hotels · Shop</title>",
  "before": "Our candles for hotel and restaurant professionals in France", "after": "Scented candles for hotels · Shop",
  "gain": "Position 11", "source": "Search Console export, last 28 days" }
```

   `file` is a path of `pages/files/` relative to that folder (the same path in the site's git folder); `find` is
   text copied exactly from that file, found there once and only once; `replace` is what takes its place. A fix that
   cannot be written that way (an image to compress, a page to create) still gets its file, with `find` and
   `replace` left out: it is reported, never written.
3. Write `fixes/items.json`, the list the owner picks from, one item per fix, in the same order:

```json
{ "items": [ { "id": "hotels-title", "title": "/hotels · Title of the page · Position 11", "file": "hotels-title.json" } ] }
```

A pick needs one item at least: when the site needs no fix, write the audit, then end with
`{"refused":"The audit proposes no fix."}` instead (the audit document stays). Change nothing in the site: the fixes are written only after the owner keeps them. End with
`{"note":"<n> fixes proposed"}`.
