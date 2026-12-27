Gather the drafts the owner has not reviewed yet.

Read the block `marketing-machine/site` (its confirmed text) with `knowledge.read`, then search the articles of the
last 14 days (`knowledge.search`, kind `marketing-machine.article`; leave out the "Subject queue" and the drafts
already published or left in an earlier review).

1. For each draft, write its text, read with `knowledge.read`, in `drafts/<id>.md`, where `<id>` is the article's
   slug: the header between two `---` lines (`title`, `description`, `slug`, `lang`, `kind`, `translation`, `search`,
   `date`, `draft: true`, as the draft has them), then the text, as it is. An article written in several languages
   (the same `translation` key) is one draft: `<id>` is the slug of its first language, and each other language goes
   in `drafts/<id>.<lang>.md` (`drafts/candle-for-a-hotel-room.fr.md`).
2. Write `drafts/items.json`, the list the owner picks from, one item per article whatever its languages, the oldest
   first, at most 20:

```json
{ "items": [ { "id": "candle-for-a-hotel-room", "title": "Which candle for a hotel room? · candle hotel", "file": "candle-for-a-hotel-room.md" } ] }
```

3. Write `target/target.json` from the confirmed block: `{ "folder": "<absolute path of the site's git folder>",
   "articles": "<folder of the articles inside it>", "push": "<synced branch>", "state": "confirmed" }`. `push` is the
   branch a site builder syncs with the site's repository (Lovable: Project settings, Git, usually `main`), only when
   the block names one: the kept articles are then sent to that branch; else leave it out and nothing is sent. Copy
   only what the block says.

A pick needs one item at least: when there is no draft to review, write nothing and end with
`{"refused":{"en":"No draft to review.","fr":"Aucun brouillon à relire."}}`. Otherwise end with `{"note":{"en":"<n> drafts","fr":"<n> brouillons"}}`.
