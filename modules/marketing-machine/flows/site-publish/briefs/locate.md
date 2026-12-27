Find the Lovable project of the site.

Read the block `marketing-machine/site` with `knowledge.read`: its confirmed text only. Write one file, `target.json`,
in the folder `target`:

```json
{ "lovable": "1f2e3d4c-5b6a-4789-8abc-def012345678", "address": "https://shop.example", "push": "main" }
```

- `lovable`: the id of the Lovable project, exactly as the block says it (the part of the project's address in the
  Lovable editor after `/projects/`).
- `address`: the site's address, when the block says it.
- `push`: the branch the project syncs with, when the block says it.

Then write `target/items.json`, the one item the owner keeps to publish, or leaves:

```json
{ "items": [ { "id": "publish", "title": "Publish shop.example on Lovable", "file": "target.json" } ] }
```

Copy only what the block says; never guess an id. When the block names no Lovable project, write nothing and end
with `{"refused":{"en":"The block site names no Lovable project.","fr":"Le bloc site ne nomme aucun projet Lovable."}}`. Otherwise end with `{"note":"<the project id>"}`.
