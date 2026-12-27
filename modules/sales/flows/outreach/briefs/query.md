Turn the block `sales/targets` into today's search.

Read `sales/targets` and `offer` with `knowledge.read`. Write `query/query.json`:

```json
{ "tags": [["office", "company"], ["craft", "carpenter"]], "areas": ["Lyon", "Villeurbanne"], "max": 12,
  "avoid": ["example.com"], "roles": ["owner", "manager"], "signals": ["hiring", "new shop", "no online booking"] }
```

- `tags`: 1 to 6 OpenStreetMap tags `[key, value]` that name the kinds of companies of the block (keys such as
  `office`, `craft`, `shop`, `amenity`, `tourism`, `healthcare`; values as OpenStreetMap writes them, in English).
- `areas`: 1 to 3 towns or regions, by the name OpenStreetMap gives their administrative boundary. When the block
  names more, take the ones written to least in the last weeks (search the documents of kind `sales.prospects`).
- `max`: how many new companies to read today, 15 at most; the block `sales/sender` says how many first emails a day.
- `avoid`: the sites of the companies the block says never to write to.
- `roles`, `signals`: what the block says to look for on a site.

End with `{"note":{"en":"<the tags and areas, in one line>","fr":"<the same in French>"}}`.
