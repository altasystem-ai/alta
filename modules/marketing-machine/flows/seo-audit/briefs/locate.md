Find where the site's source is kept.

Read the block `marketing-machine/site` with `knowledge.read` (its confirmed text first, else its proposal). Write
one file, `target.json`, in the folder `target`:

```json
{ "folder": "/Users/name/sites/shop", "articles": "content/blog", "address": "https://shop.example", "property": "sc-domain:shop.example", "analytics": "123456789", "push": "main", "lovable": "a1b2c3d4-…", "state": "confirmed" }
```

- `folder`: the absolute path of the git folder that holds the site's source, exactly as the block says it.
- `articles`: the folder of the articles inside it, relative, when the block says it; else leave it out.
- `address` and `property`: the site's address and its Search Console property (`sc-domain:shop.example` or
  `https://shop.example/`), when the block says them.
- `analytics`: the id of the site's Google Analytics (GA4) property, digits only, when the block says it.
- `push`: the branch a site builder syncs with the site's repository (Lovable: Project settings, Git, usually `main`),
  only when the block names one; the kept changes are then sent to that branch. Else leave it out: nothing is sent.
- `lovable`: the id of the Lovable project, when the block names one; else leave it out.
- `state`: `confirmed` or `proposed`, the state of the text you read.

Copy only what the block says; never guess a path. When the block names no git folder, write nothing and end with
`{"refused":{"en":"The block site names no git folder of the site.","fr":"Le bloc site ne nomme aucun dossier git du site."}}`. Otherwise end with `{"note":"<the folder>"}`.
